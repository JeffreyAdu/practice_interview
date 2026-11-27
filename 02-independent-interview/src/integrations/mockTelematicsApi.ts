import engineHoursFixture from '../../fixtures/telematics-api/engine-hours.json';
import type { FetchFn } from './telematicsClient';

export const MOCK_TELEMATICS_BASE_URL = 'https://telematics.example.test/v2';

export interface MockResponse {
  status: number;
  body: unknown;
  delayMs?: number;
}

export interface MockTelematicsFetch extends FetchFn {
  calls: string[];
  maxConcurrentRequests: number;
}

const ASSET_PATH = /\/assets\/([^/]+)\/engine-hours$/;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Fetch-compatible function serving fixture responses keyed by asset tag.
 * Unknown asset tags return 404.
 */
export function createMockTelematicsFetch(
  overrides: Record<string, MockResponse> = {},
): MockTelematicsFetch {
  const responses: Record<string, MockResponse> = {
    ...(engineHoursFixture as Record<string, MockResponse>),
    ...overrides,
  };
  let inFlight = 0;

  const mockFetch = (async (url: string) => {
    mockFetch.calls.push(url);
    inFlight += 1;
    mockFetch.maxConcurrentRequests = Math.max(mockFetch.maxConcurrentRequests, inFlight);
    try {
      const assetTag = decodeURIComponent(ASSET_PATH.exec(new URL(url).pathname)?.[1] ?? '');
      const mock = responses[assetTag] ?? {
        status: 404,
        body: { error: 'ASSET_NOT_FOUND', message: `No telematics unit registered for ${assetTag}` },
      };
      await sleep(mock.delayMs ?? 10);
      return new Response(JSON.stringify(mock.body), {
        status: mock.status,
        headers: { 'Content-Type': 'application/json' },
      });
    } finally {
      inFlight -= 1;
    }
  }) as MockTelematicsFetch;

  mockFetch.calls = [];
  mockFetch.maxConcurrentRequests = 0;
  return mockFetch;
}
