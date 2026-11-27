import { describe, expect, it } from 'vitest';
import { TimeTrackingClient } from '../src/integrations/timeTrackingClient';
import {
  MOCK_TIME_TRACKING_BASE_URL,
  createMockTimeTrackingFetch,
} from '../src/integrations/mockTimeTrackingApi';

describe('TimeTrackingClient.fetchSiteRecords', () => {
  it('returns the records for a site', async () => {
    const mockFetch = createMockTimeTrackingFetch();
    const client = new TimeTrackingClient(MOCK_TIME_TRACKING_BASE_URL, mockFetch);

    const records = await client.fetchSiteRecords('SITE-NORTH');

    expect(records).toHaveLength(9);
    expect(mockFetch.calls).toEqual([`${MOCK_TIME_TRACKING_BASE_URL}/sites/SITE-NORTH/timesheets`]);
  });

  it('throws a descriptive error when the API responds with an error status', async () => {
    const client = new TimeTrackingClient(MOCK_TIME_TRACKING_BASE_URL, createMockTimeTrackingFetch());

    await expect(client.fetchSiteRecords('SITE-HARBOUR')).rejects.toThrow(/503/);
  });

  it('propagates network failures', async () => {
    const failingFetch = async () => {
      throw new TypeError('fetch failed');
    };
    const client = new TimeTrackingClient(MOCK_TIME_TRACKING_BASE_URL, failingFetch);

    await expect(client.fetchSiteRecords('SITE-NORTH')).rejects.toThrow('fetch failed');
  });
});

describe('TimeTrackingClient.fetchAllSites', () => {
  it('combines records from every reachable site and reports the failures', async () => {
    const client = new TimeTrackingClient(MOCK_TIME_TRACKING_BASE_URL, createMockTimeTrackingFetch());

    const result = await client.fetchAllSites(['SITE-NORTH', 'SITE-RIVER', 'SITE-HARBOUR']);

    expect(result.records).toHaveLength(15);
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]?.siteId).toBe('SITE-HARBOUR');
    expect(result.failures[0]?.reason).toMatch(/503/);
  });

  it('requests sites concurrently rather than one after another', async () => {
    const mockFetch = createMockTimeTrackingFetch();
    const client = new TimeTrackingClient(MOCK_TIME_TRACKING_BASE_URL, mockFetch);

    await client.fetchAllSites(['SITE-NORTH', 'SITE-RIVER']);

    expect(mockFetch.maxConcurrentRequests).toBe(2);
  });
});
