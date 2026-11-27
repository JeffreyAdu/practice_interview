import type { Employee, Project, RawTimesheetRecord, TimesheetEntry } from '../src/types';

export function makeEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: 'EMP-2001',
    fullName: 'Test Worker',
    email: 'test.worker@northbuild.example',
    trade: 'CARPENTER',
    employmentType: 'FULL_TIME',
    hourlyRate: 40,
    active: true,
    ...overrides,
  };
}

export function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'P-900',
    code: 'TEST-SITE',
    name: 'Test Project',
    siteId: 'SITE-TEST',
    status: 'ACTIVE',
    labourBudget: 1000,
    startDate: '2026-01-05',
    endDate: null,
    ...overrides,
  };
}

let entrySequence = 0;

export function makeEntry(overrides: Partial<TimesheetEntry> = {}): TimesheetEntry {
  entrySequence += 1;
  return {
    id: `TT-T-${String(entrySequence).padStart(4, '0')}`,
    employeeId: 'EMP-2001',
    projectId: 'P-900',
    workDate: '2026-03-09',
    hours: 8,
    source: 'SITE_KIOSK',
    updatedAt: '2026-03-09T23:00:00Z',
    ...overrides,
  };
}

export function makeRawRecord(overrides: Partial<RawTimesheetRecord> = {}): RawTimesheetRecord {
  return {
    entry_id: 'TT-N-9001',
    employee_ref: 'EMP-1001',
    project_code: 'HWY7-BRIDGE',
    work_date: '2026-03-10',
    minutes_worked: 480,
    device: 'kiosk',
    last_modified: '2026-03-10T23:00:00Z',
    ...overrides,
  };
}
