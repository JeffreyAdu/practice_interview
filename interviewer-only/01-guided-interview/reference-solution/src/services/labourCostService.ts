import type {
  Employee,
  LabourCostLine,
  ProjectLabourSummary,
  TimesheetEntry,
  WeeklyHoursBreach,
} from '../types';
import type { EmployeeRepository, ProjectRepository, TimesheetRepository } from '../repositories';
import { roundCurrency } from '../utils/money';
import { startOfWeek } from '../utils/dates';

export const OVERTIME_THRESHOLD_HOURS = 8;
export const OVERTIME_MULTIPLIER = 1.5;

export function calculateEntryCost(
  hours: number,
  employee: Pick<Employee, 'hourlyRate' | 'employmentType'>,
): number {
  if (employee.employmentType === 'CONTRACTOR' || hours <= OVERTIME_THRESHOLD_HOURS) {
    return roundCurrency(hours * employee.hourlyRate);
  }
  // FIX: only the hours above the threshold attract the multiplier.
  const standard = OVERTIME_THRESHOLD_HOURS * employee.hourlyRate;
  const overtime = (hours - OVERTIME_THRESHOLD_HOURS) * employee.hourlyRate * OVERTIME_MULTIPLIER;
  return roundCurrency(standard + overtime);
}

export function totalHoursByEmployee(entries: TimesheetEntry[]): Map<string, number> {
  return entries.reduce((totals, entry) => {
    totals.set(entry.employeeId, (totals.get(entry.employeeId) ?? 0) + entry.hours);
    return totals;
  }, new Map<string, number>());
}

export class LabourCostService {
  constructor(
    private readonly employees: EmployeeRepository,
    private readonly projects: ProjectRepository,
    private readonly timesheets: TimesheetRepository,
  ) {}

  async getProjectLabourSummary(projectId: string): Promise<ProjectLabourSummary> {
    const [project, entries, employees] = await Promise.all([
      this.projects.findById(projectId),
      this.timesheets.findByProject(projectId),
      this.employees.findAll(),
    ]);
    if (!project) {
      throw new Error(`Project ${projectId} not found`);
    }

    const employeeById = new Map(employees.map((e) => [e.id, e]));
    const lineByEmployee = new Map<string, LabourCostLine>();

    for (const entry of entries) {
      const employee = employeeById.get(entry.employeeId);
      if (!employee) {
        throw new Error(`Timesheet ${entry.id} references unknown employee ${entry.employeeId}`);
      }
      const line = lineByEmployee.get(employee.id) ?? {
        employeeId: employee.id,
        employeeName: employee.fullName,
        hours: 0,
        cost: 0,
      };
      line.hours += entry.hours;
      // Overtime is assessed per entry (per day), so cost each entry rather than total hours.
      line.cost = roundCurrency(line.cost + calculateEntryCost(entry.hours, employee));
      lineByEmployee.set(employee.id, line);
    }

    const lines = [...lineByEmployee.values()].sort((a, b) => b.cost - a.cost);

    return {
      projectId: project.id,
      projectCode: project.code,
      budget: project.labourBudget,
      totalHours: lines.reduce((sum, line) => sum + line.hours, 0),
      totalCost: roundCurrency(lines.reduce((sum, line) => sum + line.cost, 0)),
      lines,
    };
  }

  async findEmployeesOverWeeklyHours(maxHours: number): Promise<WeeklyHoursBreach[]> {
    const entries = await this.timesheets.findAll();

    const hoursByEmployeeWeek = new Map<string, WeeklyHoursBreach>();
    for (const entry of entries) {
      const weekStart = startOfWeek(entry.workDate);
      const key = `${entry.employeeId}|${weekStart}`;
      const bucket = hoursByEmployeeWeek.get(key) ?? { employeeId: entry.employeeId, weekStart, hours: 0 };
      bucket.hours += entry.hours;
      hoursByEmployeeWeek.set(key, bucket);
    }

    return [...hoursByEmployeeWeek.values()]
      .filter((bucket) => bucket.hours > maxHours)
      .sort((a, b) => b.hours - a.hours || a.employeeId.localeCompare(b.employeeId));
  }
}
