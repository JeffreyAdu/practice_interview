import type {
  IngestionReport,
  RawTimesheetRecord,
  TimesheetEntry,
  ValidationContext,
  ValidationResult,
} from '../types';
import type { TimeTrackingClient } from '../integrations/timeTrackingClient';
import type { EmployeeRepository, ProjectRepository, TimesheetRepository } from '../repositories';

// TODO: validate a raw record received from the time-tracking API.
export function validateRawRecord(
  raw: RawTimesheetRecord,
  context: ValidationContext,
): ValidationResult {
  throw new Error('TODO: validateRawRecord is not implemented');
}

/** Converts a validated raw record into the internal TimesheetEntry shape. */
export function transformRecord(
  raw: RawTimesheetRecord,
  projectIdByCode: Map<string, string>,
): TimesheetEntry {
  const projectId = projectIdByCode.get(raw.project_code);
  if (!projectId) {
    throw new Error(`Unknown project code: ${raw.project_code}`);
  }

  return {
    id: raw.entry_id,
    employeeId: raw.employee_ref.trim().toUpperCase(),
    projectId,
    workDate: raw.work_date,
    hours: Number(raw.minutes_worked) / 60,
    source: raw.device === 'kiosk' ? 'SITE_KIOSK' : 'MOBILE_APP',
    updatedAt: raw.last_modified,
  };
}

// TODO: remove duplicate entries received from the time-tracking API.
export function deduplicateEntries(entries: TimesheetEntry[]): {
  entries: TimesheetEntry[];
  duplicatesRemoved: number;
} {
  throw new Error('TODO: deduplicateEntries is not implemented');
}

export interface IngestionDependencies {
  client: TimeTrackingClient;
  employees: EmployeeRepository;
  projects: ProjectRepository;
  timesheets: TimesheetRepository;
  today: string;
}

/** Pulls timesheets for the given sites, validates and cleans them, then stores them. */
export async function runIngestion(
  deps: IngestionDependencies,
  siteIds: string[],
): Promise<IngestionReport> {
  const { records, failures } = await deps.client.fetchAllSites(siteIds);

  const [projects, employees] = await Promise.all([deps.projects.findAll(), deps.employees.findAll()]);
  const projectIdByCode = new Map(projects.map((p) => [p.code, p.id]));
  const context: ValidationContext = {
    knownProjectCodes: new Set(projectIdByCode.keys()),
    knownEmployeeIds: new Set(employees.map((e) => e.id)),
    today: deps.today,
  };

  const rejected: IngestionReport['rejected'] = [];
  const valid: TimesheetEntry[] = [];

  for (const raw of records) {
    const result = validateRawRecord(raw, context);
    if (!result.valid) {
      rejected.push({ entryId: raw.entry_id, errors: result.errors });
      continue;
    }
    valid.push(transformRecord(raw, projectIdByCode));
  }

  const { entries, duplicatesRemoved } = deduplicateEntries(valid);
  await deps.timesheets.saveMany(entries);

  return {
    sitesRequested: siteIds.length,
    sitesFailed: failures,
    received: records.length,
    rejected,
    duplicatesRemoved,
    saved: entries.length,
  };
}
