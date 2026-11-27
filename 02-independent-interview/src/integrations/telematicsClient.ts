import type { EngineHoursReading } from '../types';

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export class TelematicsApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'TelematicsApiError';
  }
}

interface EngineHoursResponse {
  asset_tag: string;
  engine_hours: number;
  recorded_at: string;
  source: string;
}

/** Client for the equipment manufacturer's telematics API (engine hours, location, fault codes). */
export class TelematicsClient {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async getEngineHours(assetTag: string): Promise<EngineHoursReading> {
    const response = await this.fetchFn(
      `${this.baseUrl}/assets/${encodeURIComponent(assetTag)}/engine-hours`,
      { headers: { Accept: 'application/json' } },
    );
    if (!response.ok) {
      throw new TelematicsApiError(
        response.status,
        `Telematics API returned ${response.status} for asset ${assetTag}`,
      );
    }
    const body = (await response.json()) as EngineHoursResponse;
    return { assetTag: body.asset_tag, engineHours: body.engine_hours, recordedAt: body.recorded_at };
  }
}
