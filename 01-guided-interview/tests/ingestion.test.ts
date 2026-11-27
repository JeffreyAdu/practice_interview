import { describe, expect, it } from 'vitest';
import { TimeTrackingClient } from '../src/integrations/timeTrackingClient';
import {
  MOCK_TIME_TRACKING_BASE_URL,
  createMockTimeTrackingFetch,
} from '../src/integrations/mockTimeTrackingApi';
import {
  deduplicateEntries,
  runIngestion,
  transformRecord,
  validateRawRecord,
} from '../src/pipelines/timesheetIngestion';
import { createSeededRepositories } from '../src/seed';
import type { ValidationContext } from '../src/types';
import { makeEntry, makeRawRecord } from './helpers';

const context: ValidationContext = {
  knownProjectCodes: new Set(['HWY7-BRIDGE', 'RIV-TOWER']),
  knownEmployeeIds: new Set(['EMP-1001', 'EMP-1002', 'EMP-1003']),
  today: '2026-03-16',
};

describe('transformRecord', () => {
  it('maps a raw record to a timesheet entry', () => {
    const entry = transformRecord(
      makeRawRecord({ employee_ref: ' emp-1003 ', minutes_worked: '510', device: 'mobile' }),
      new Map([['HWY7-BRIDGE', 'P-100']]),
    );

    expect(entry).toEqual({
      id: 'TT-N-9001',
      employeeId: 'EMP-1003',
      projectId: 'P-100',
      workDate: '2026-03-10',
      hours: 8.5,
      source: 'MOBILE_APP',
      updatedAt: '2026-03-10T23:00:00Z',
    });
  });
});

describe('validateRawRecord', () => {
  it('accepts a well-formed record', () => {
    expect(validateRawRecord(makeRawRecord(), context)).toEqual({ valid: true });
  });

  it('accepts numeric strings and untidy employee references', () => {
    const result = validateRawRecord(
      makeRawRecord({ employee_ref: ' emp-1003 ', minutes_worked: '450' }),
      context,
    );
    expect(result.valid).toBe(true);
  });

  it.each([
    ['missing minutes', { minutes_worked: null }],
    ['non-numeric minutes', { minutes_worked: 'abc' }],
    ['zero minutes', { minutes_worked: 0 }],
    ['more than 16 hours', { minutes_worked: 1200 }],
    ['unknown project', { project_code: 'RIV-PARKADE' }],
    ['unknown employee', { employee_ref: 'EMP-9999' }],
    ['impossible date', { work_date: '2026-02-30' }],
    ['future date', { work_date: '2026-12-01' }],
    ['missing entry id', { entry_id: '' }],
  ])('rejects a record with %s', (_label, overrides) => {
    const result = validateRawRecord(makeRawRecord(overrides), context);
    expect(result.valid).toBe(false);
  });

  it('reports every problem with a record, not just the first', () => {
    const result = validateRawRecord(
      makeRawRecord({ project_code: 'RIV-PARKADE', minutes_worked: null }),
      context,
    );

    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });
});

describe('deduplicateEntries', () => {
  it('keeps the most recently modified version of an entry', () => {
    const original = makeEntry({ id: 'TT-N-0002', hours: 8.5, updatedAt: '2026-03-09T23:05:40Z' });
    const correction = makeEntry({ id: 'TT-N-0002', hours: 9, updatedAt: '2026-03-10T08:15:00Z' });
    const other = makeEntry({ id: 'TT-N-0003' });

    const result = deduplicateEntries([correction, other, original]);

    expect(result.duplicatesRemoved).toBe(1);
    expect(result.entries).toHaveLength(2);
    expect(result.entries.find((e) => e.id === 'TT-N-0002')?.hours).toBe(9);
  });

  it('treats entries with different ids as distinct', () => {
    const result = deduplicateEntries([
      makeEntry({ id: 'TT-A', employeeId: 'EMP-1001', workDate: '2026-03-09' }),
      makeEntry({ id: 'TT-B', employeeId: 'EMP-1001', workDate: '2026-03-09' }),
    ]);

    expect(result.duplicatesRemoved).toBe(0);
    expect(result.entries).toHaveLength(2);
  });
});

describe('runIngestion', () => {
  function setup() {
    const repos = createSeededRepositories();
    const client = new TimeTrackingClient(MOCK_TIME_TRACKING_BASE_URL, createMockTimeTrackingFetch());
    return { repos, deps: { client, ...repos, today: '2026-03-16' } };
  }

  it('ingests all sites and produces an accurate report', async () => {
    const { repos, deps } = setup();

    const report = await runIngestion(deps, ['SITE-NORTH', 'SITE-RIVER', 'SITE-HARBOUR']);

    expect(report.sitesRequested).toBe(3);
    expect(report.sitesFailed.map((f) => f.siteId)).toEqual(['SITE-HARBOUR']);
    expect(report.received).toBe(15);
    expect(report.rejected.map((r) => r.entryId).sort()).toEqual([
      'TT-N-0005',
      'TT-N-0006',
      'TT-N-0007',
      'TT-N-0008',
      'TT-R-0004',
      'TT-R-0005',
    ]);
    expect(report.duplicatesRemoved).toBe(2);
    expect(report.saved).toBe(7);
    expect((await repos.timesheets.findById('TT-N-0002'))?.hours).toBe(9);
  });

  it('can be re-run without duplicating stored entries', async () => {
    const { repos, deps } = setup();

    await runIngestion(deps, ['SITE-NORTH', 'SITE-RIVER']);
    await runIngestion(deps, ['SITE-NORTH', 'SITE-RIVER']);

    expect(await repos.timesheets.count()).toBe(7);
  });
});
