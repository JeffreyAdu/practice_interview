import type {
  IngestionReport,
  RawTimesheetRecord,
  TimesheetEntry,
  ValidationContext,
  ValidationResult,
} from '../types';
import type { TimeTrackingClient } from '../integrations/timeTrackingClient';
import type { EmployeeRepository, ProjectRepository, TimesheetRepository } from '../repositories';
import { isIsoDate } from '../utils/dates';

const MAX_MINUTES_PER_ENTRY = 16 * 60;

function parseMinutes(value: RawTimesheetRecord['minutes_worked']): number | null {
  if (value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const minutes = Number(value);
  return Number.isFinite(minutes) ? minutes : null;
}

export function validateRawRecord(
  raw: RawTimesheetRecord,
  context: ValidationContext,
): ValidationResult {
  const errors: string[] = [];

  if (!raw.entry_id?.trim()) {
    errors.push('entry_id is required');
  }

  const employeeId = raw.employee_ref?.trim().toUpperCase() ?? '';
  if (!context.knownEmployeeIds.has(employeeId)) {
    errors.push(`unknown employee ${raw.employee_ref}`);
  }

  if (!context.knownProjectCodes.has(raw.project_code)) {
    errors.push(`unknown project code ${raw.project_code}`);
  }

  if (!isIsoDate(raw.work_date)) {
    errors.push(`invalid work_date ${raw.work_date}`);
  } else if (raw.work_date > context.today) {
    errors.push(`work_date ${raw.work_date} is in the future`);
  }

  const minutes = parseMinutes(raw.minutes_worked);
  if (minutes === null) {
    errors.push(`minutes_worked is missing or not numeric (${String(raw.minutes_worked)})`);
  } else if (minutes <= 0 || minutes > MAX_MINUTES_PER_ENTRY) {
    errors.push(`minutes_worked ${minutes} is outside 1-${MAX_MINUTES_PER_ENTRY}`);
  }

  return errors.length === 0 ? { valid: true } : { valid: false, errors };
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

export function deduplicateEntries(entries: TimesheetEntry[]): {
  entries: TimesheetEntry[];
  duplicatesRemoved: number;
} {
  const latestById = new Map<string, TimesheetEntry>();

  for (const entry of entries) {
    const existing = latestById.get(entry.id);
    // ISO-8601 UTC timestamps compare correctly as strings; Date.parse is safer if offsets vary.
    if (!existing || Date.parse(entry.updatedAt) > Date.parse(existing.updatedAt)) {
      latestById.set(entry.id, entry);
    }
  }

  return {
    entries: [...latestById.values()],
    duplicatesRemoved: entries.length - latestById.size,
  };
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
