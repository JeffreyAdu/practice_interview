import type { Employee, ProjectLabourSummary, TimesheetEntry, WeeklyHoursBreach } from '../types';
import type { EmployeeRepository, ProjectRepository, TimesheetRepository } from '../repositories';
import { roundCurrency } from '../utils/money';

export const OVERTIME_THRESHOLD_HOURS = 8;
export const OVERTIME_MULTIPLIER = 1.5;

/**
 * Labour cost of a single timesheet entry.
 * Hours beyond the daily threshold are paid at the overtime multiplier.
 * Contractors invoice a flat hourly rate and are not paid overtime.
 */
export function calculateEntryCost(
  hours: number,
  employee: Pick<Employee, 'hourlyRate' | 'employmentType'>,
): number {
  if (employee.employmentType !== 'CONTRACTOR' && hours > OVERTIME_THRESHOLD_HOURS) {
    return roundCurrency(hours * employee.hourlyRate * OVERTIME_MULTIPLIER);
  }
  return roundCurrency(hours * employee.hourlyRate);
}

// TODO: total hours per employee id.
export function totalHoursByEmployee(entries: TimesheetEntry[]): Map<string, number> {
  throw new Error('TODO: totalHoursByEmployee is not implemented');
}

export class LabourCostService {
  constructor(
    private readonly employees: EmployeeRepository,
    private readonly projects: ProjectRepository,
    private readonly timesheets: TimesheetRepository,
  ) {}

  // TODO: labour cost summary for a single project.
  async getProjectLabourSummary(projectId: string): Promise<ProjectLabourSummary> {
    throw new Error('TODO: getProjectLabourSummary is not implemented');
  }

  // TODO: employees whose total hours in any week exceed maxHours.
  async findEmployeesOverWeeklyHours(maxHours: number): Promise<WeeklyHoursBreach[]> {
    throw new Error('TODO: findEmployeesOverWeeklyHours is not implemented');
  }
}
