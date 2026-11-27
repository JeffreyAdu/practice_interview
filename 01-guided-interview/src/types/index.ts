// Core domain types for the workforce management application.

export type Trade =
  | 'CARPENTER'
  | 'ELECTRICIAN'
  | 'PLUMBER'
  | 'LABOURER'
  | 'OPERATOR'
  | 'SITE_MANAGER';

export type EmploymentType = 'FULL_TIME' | 'APPRENTICE' | 'CONTRACTOR';

export interface Employee {
  id: string; // e.g. "EMP-1001"
  fullName: string;
  email: string;
  trade: Trade;
  employmentType: EmploymentType;
  hourlyRate: number; // CAD
  active: boolean;
}

export type ProjectStatus = 'PLANNED' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETE';

export interface Project {
  id: string; // e.g. "P-100"
  code: string; // code used by external field systems, e.g. "HWY7-BRIDGE"
  name: string;
  siteId: string;
  status: ProjectStatus;
  labourBudget: number; // CAD
  startDate: string; // YYYY-MM-DD
  endDate: string | null;
}

export interface ProjectAssignment {
  employeeId: string;
  projectId: string;
  role: Trade;
  allocationPercent: number;
  startDate: string; // YYYY-MM-DD
  endDate: string | null; // null = open-ended
}

export interface Equipment {
  id: string;
  assetTag: string;
  category: 'EXCAVATOR' | 'LOADER' | 'CRANE' | 'GENERATOR' | 'TELEHANDLER';
  hourlyCost: number;
  currentProjectId: string | null;
}

export type TimesheetSource = 'SITE_KIOSK' | 'MOBILE_APP';

export interface TimesheetEntry {
  id: string; // id assigned by the time-tracking system
  employeeId: string;
  projectId: string;
  workDate: string; // YYYY-MM-DD
  hours: number;
  source: TimesheetSource;
  updatedAt: string; // ISO-8601 timestamp
}

/** Record shape returned by the external time-tracking API. */
export interface RawTimesheetRecord {
  entry_id: string;
  employee_ref: string;
  project_code: string;
  work_date: string;
  minutes_worked: number | string | null;
  device: string;
  last_modified: string;
}

export interface TimesheetApiResponse {
  site_id: string;
  generated_at: string;
  records: RawTimesheetRecord[];
}

export type ValidationResult = { valid: true } | { valid: false; errors: string[] };

export interface ValidationContext {
  knownProjectCodes: Set<string>;
  knownEmployeeIds: Set<string>;
  today: string; // YYYY-MM-DD
}

export interface LabourCostLine {
  employeeId: string;
  employeeName: string;
  hours: number;
  cost: number;
}

export interface ProjectLabourSummary {
  projectId: string;
  projectCode: string;
  budget: number;
  totalHours: number;
  totalCost: number;
  lines: LabourCostLine[];
}

export interface WeeklyHoursBreach {
  employeeId: string;
  weekStart: string; // Monday, YYYY-MM-DD
  hours: number;
}

export interface IngestionReport {
  sitesRequested: number;
  sitesFailed: { siteId: string; reason: string }[];
  received: number;
  rejected: { entryId: string; errors: string[] }[];
  duplicatesRemoved: number;
  saved: number;
}
