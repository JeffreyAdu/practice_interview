import { describe, expect, it } from 'vitest';
import { TelematicsApiError, TelematicsClient } from '../src/integrations/telematicsClient';
import { MOCK_TELEMATICS_BASE_URL, createMockTelematicsFetch } from '../src/integrations/mockTelematicsApi';
import { syncEngineHours } from '../src/pipelines/telematicsSync';
import { createSeededRepositories } from '../src/seed';

describe('TelematicsClient', () => {
  it('maps the engine-hours response', async () => {
    const client = new TelematicsClient(MOCK_TELEMATICS_BASE_URL, createMockTelematicsFetch());

    await expect(client.getEngineHours('CAV-EX-201')).resolves.toEqual({
      assetTag: 'CAV-EX-201',
      engineHours: 4962.5,
      recordedAt: '2026-03-16T05:40:00Z',
    });
  });

  it('throws a TelematicsApiError for error responses', async () => {
    const client = new TelematicsClient(MOCK_TELEMATICS_BASE_URL, createMockTelematicsFetch());

    await expect(client.getEngineHours('CAV-EX-202')).rejects.toBeInstanceOf(TelematicsApiError);
    await expect(client.getEngineHours('CAV-UNKNOWN')).rejects.toMatchObject({ status: 404 });
  });
});

describe('syncEngineHours', () => {
  function setup() {
    const repos = createSeededRepositories();
    const mockFetch = createMockTelematicsFetch();
    const client = new TelematicsClient(MOCK_TELEMATICS_BASE_URL, mockFetch);
    return { repos, mockFetch, deps: { client, equipment: repos.equipment } };
  }

  it('updates equipment with newer readings', async () => {
    const { repos, deps } = setup();

    const report = await syncEngineHours(deps);

    expect([...report.updated].sort()).toEqual(['EQ-101', 'EQ-105']);
    expect(await repos.equipment.findById('EQ-101')).toMatchObject({
      engineHours: 4962.5,
      engineHoursRecordedAt: '2026-03-16T05:40:00Z',
    });
  });

  it('skips stale readings and meter regressions without changing stored values', async () => {
    const { repos, deps } = setup();

    const report = await syncEngineHours(deps);

    expect(report.skipped).toEqual(
      expect.arrayContaining([
        { equipmentId: 'EQ-103', reason: 'METER_REGRESSION' },
        { equipmentId: 'EQ-104', reason: 'STALE_READING' },
      ]),
    );
    expect(report.skipped).toHaveLength(2);
    expect((await repos.equipment.findById('EQ-103'))?.engineHours).toBe(2210);
  });

  it('reports failed assets and still processes the rest', async () => {
    const { deps } = setup();

    const report = await syncEngineHours(deps);

    expect(report.failed.map((f) => f.equipmentId).sort()).toEqual(['EQ-102', 'EQ-107']);
    expect(report.updated.length).toBeGreaterThan(0);
  });

  it('does not request readings for retired equipment', async () => {
    const { mockFetch, deps } = setup();

    await syncEngineHours(deps);

    expect(mockFetch.calls).toHaveLength(6);
    expect(mockFetch.calls.some((url) => url.includes('CAV-GN-610'))).toBe(false);
  });

  it('requests readings concurrently', async () => {
    const { mockFetch, deps } = setup();

    await syncEngineHours(deps);

    expect(mockFetch.maxConcurrentRequests).toBeGreaterThan(1);
  });
});
