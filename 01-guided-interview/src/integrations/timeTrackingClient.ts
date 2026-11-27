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
    const body = (await response.json()) as TimesheetApiResponse;
    return body.records;
  }

  // TODO: fetch timesheet records for several sites.
  async fetchAllSites(siteIds: string[]): Promise<MultiSiteFetchResult> {
    throw new Error('TODO: fetchAllSites is not implemented');
  }
}
