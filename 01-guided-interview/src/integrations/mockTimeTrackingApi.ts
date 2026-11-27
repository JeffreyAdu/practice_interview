import siteNorth from '../../fixtures/time-tracking-api/SITE-NORTH.json';
import siteRiver from '../../fixtures/time-tracking-api/SITE-RIVER.json';
import type { FetchFn } from './timeTrackingClient';

export const MOCK_TIME_TRACKING_BASE_URL = 'https://timetracking.example.test/api/v1';

export interface MockRoute {
  status: number;
  body: unknown;
  delayMs?: number;
}

export interface MockFetch extends FetchFn {
  calls: string[];
  maxConcurrentRequests: number;
}

const DEFAULT_ROUTES: Record<string, MockRoute> = {
  'SITE-NORTH': { status: 200, body: siteNorth, delayMs: 25 },
  'SITE-RIVER': { status: 200, body: siteRiver, delayMs: 40 },
  'SITE-HARBOUR': {
    status: 503,
    body: { error: 'SERVICE_UNAVAILABLE', message: 'Harbour site gateway is offline' },
    delayMs: 10,
  },
};

const SITE_PATH = /\/sites\/([^/]+)\/timesheets$/;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Creates a fetch-compatible function that serves fixture data instead of calling the real API.
 * Routes are keyed by site id; any unknown site returns 404.
 */
export function createMockTimeTrackingFetch(overrides: Record<string, MockRoute> = {}): MockFetch {
  const routes = { ...DEFAULT_ROUTES, ...overrides };
  let inFlight = 0;

  const mockFetch = (async (url: string) => {
    mockFetch.calls.push(url);
    inFlight += 1;
    mockFetch.maxConcurrentRequests = Math.max(mockFetch.maxConcurrentRequests, inFlight);
    try {
      const siteId = decodeURIComponent(SITE_PATH.exec(new URL(url).pathname)?.[1] ?? '');
      const route = routes[siteId] ?? {
        status: 404,
        body: { error: 'NOT_FOUND', message: `Unknown site ${siteId}` },
      };
      await sleep(route.delayMs ?? 5);
      return new Response(JSON.stringify(route.body), {
        status: route.status,
        headers: { 'Content-Type': 'application/json' },
      });
    } finally {
      inFlight -= 1;
    }
  }) as MockFetch;

  mockFetch.calls = [];
  mockFetch.maxConcurrentRequests = 0;
  return mockFetch;
}
