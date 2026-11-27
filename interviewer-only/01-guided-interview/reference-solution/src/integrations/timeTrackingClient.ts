import type { RawTimesheetRecord, TimesheetApiResponse } from '../types';

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export interface SiteFetchFailure {
  siteId: string;
  reason: string;
}

export interface MultiSiteFetchResult {
  records: RawTimesheetRecord[];
  failures: SiteFetchFailure[];
}

export class TimeTrackingApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'TimeTrackingApiError';
  }
}

/** Client for the third-party time-tracking system used by site kiosks and the mobile app. */
export class TimeTrackingClient {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async fetchSiteRecords(siteId: string): Promise<RawTimesheetRecord[]> {
    const response = await this.fetchFn(
      `${this.baseUrl}/sites/${encodeURIComponent(siteId)}/timesheets`,
      { headers: { Accept: 'application/json' } },
    );

    // FIX: fetch only rejects on network errors. HTTP error statuses must be checked explicitly.
    if (!response.ok) {
      throw new TimeTrackingApiError(
        response.status,
        `Time-tracking API returned ${response.status} for site ${siteId}`,
      );
    }

    const body = (await response.json()) as TimesheetApiResponse;
    if (!Array.isArray(body.records)) {
      throw new Error(`Unexpected response shape for site ${siteId}`);
    }
    return body.records;
  }

  async fetchAllSites(siteIds: string[]): Promise<MultiSiteFetchResult> {
    // allSettled (not all): one failing site must not discard the results of the others.
    const settled = await Promise.allSettled(siteIds.map((siteId) => this.fetchSiteRecords(siteId)));

    const records: RawTimesheetRecord[] = [];
    const failures: SiteFetchFailure[] = [];

    settled.forEach((result, index) => {
      const siteId = siteIds[index]!;
      if (result.status === 'fulfilled') {
        records.push(...result.value);
      } else {
        const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
        failures.push({ siteId, reason });
      }
    });

    return { records, failures };
  }
}
