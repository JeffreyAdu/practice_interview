import { describe, expect, it } from 'vitest';
import { EmployeeRepository, ProjectRepository, TimesheetRepository } from '../src/repositories';
import {
  LabourCostService,
  calculateEntryCost,
  totalHoursByEmployee,
} from '../src/services/labourCostService';
import { makeEmployee, makeEntry, makeProject } from './helpers';

describe('calculateEntryCost', () => {
  it('charges standard hours at the hourly rate', () => {
    expect(calculateEntryCost(8, { hourlyRate: 40, employmentType: 'FULL_TIME' })).toBe(320);
  });

  it('charges contractors a flat rate regardless of hours', () => {
    expect(calculateEntryCost(10, { hourlyRate: 65, employmentType: 'CONTRACTOR' })).toBe(650);
  });

  it('applies the overtime multiplier only to hours beyond the threshold', () => {
    // 8h x 40 + 2h x 40 x 1.5
    expect(calculateEntryCost(10, { hourlyRate: 40, employmentType: 'FULL_TIME' })).toBe(440);
  });
});

describe('totalHoursByEmployee', () => {
  it('sums hours per employee', () => {
    const totals = totalHoursByEmployee([
      makeEntry({ employeeId: 'EMP-2001', hours: 8 }),
      makeEntry({ employeeId: 'EMP-2002', hours: 5 }),
      makeEntry({ employeeId: 'EMP-2001', hours: 6.5 }),
    ]);

    expect(totals.get('EMP-2001')).toBe(14.5);
    expect(totals.get('EMP-2002')).toBe(5);
    expect(totals.size).toBe(2);
  });

  it('returns an empty map for no entries', () => {
    expect(totalHoursByEmployee([]).size).toBe(0);
  });
});

function buildService() {
  const employees = new EmployeeRepository([
    makeEmployee({ id: 'EMP-2001', fullName: 'Alex Rivera', hourlyRate: 40, employmentType: 'FULL_TIME' }),
    makeEmployee({ id: 'EMP-2002', fullName: 'Jordan Blake', hourlyRate: 60, employmentType: 'CONTRACTOR' }),
  ]);
  const projects = new ProjectRepository([
    makeProject({ id: 'P-900', code: 'TEST-SITE', labourBudget: 1000 }),
    makeProject({ id: 'P-901', code: 'OTHER-SITE' }),
  ]);
  const timesheets = new TimesheetRepository([
    makeEntry({ employeeId: 'EMP-2001', projectId: 'P-900', workDate: '2026-03-09', hours: 8 }),
    makeEntry({ employeeId: 'EMP-2001', projectId: 'P-900', workDate: '2026-03-10', hours: 10 }),
    makeEntry({ employeeId: 'EMP-2002', projectId: 'P-900', workDate: '2026-03-10', hours: 5 }),
    makeEntry({ employeeId: 'EMP-2001', projectId: 'P-901', workDate: '2026-03-11', hours: 4 }),
  ]);
  return new LabourCostService(employees, projects, timesheets);
}

describe('LabourCostService.getProjectLabourSummary', () => {
  it('summarises hours and cost per employee for one project', async () => {
    const summary = await buildService().getProjectLabourSummary('P-900');

    expect(summary).toMatchObject({
      projectId: 'P-900',
      projectCode: 'TEST-SITE',
      budget: 1000,
      totalHours: 23,
      totalCost: 1060,
    });
    expect(summary.lines).toEqual([
      { employeeId: 'EMP-2001', employeeName: 'Alex Rivera', hours: 18, cost: 760 },
      { employeeId: 'EMP-2002', employeeName: 'Jordan Blake', hours: 5, cost: 300 },
    ]);
  });

  it('rejects an unknown project', async () => {
    await expect(buildService().getProjectLabourSummary('P-404')).rejects.toThrow(/P-404/);
  });
});

describe('LabourCostService.findEmployeesOverWeeklyHours', () => {
  it('reports employees whose weekly total exceeds the limit', async () => {
    const employees = new EmployeeRepository([
      makeEmployee({ id: 'EMP-2001' }),
      makeEmployee({ id: 'EMP-2002' }),
    ]);
    const days = ['2026-03-09', '2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13'];
    const timesheets = new TimesheetRepository([
      ...days.map((workDate) => makeEntry({ employeeId: 'EMP-2001', workDate, hours: 9 })),
      ...days.map((workDate) => makeEntry({ employeeId: 'EMP-2002', workDate, hours: 7 })),
      makeEntry({ employeeId: 'EMP-2002', workDate: '2026-03-15', hours: 8 }),
      makeEntry({ employeeId: 'EMP-2001', workDate: '2026-03-16', hours: 4 }),
    ]);
    const service = new LabourCostService(employees, new ProjectRepository([makeProject()]), timesheets);

    const breaches = await service.findEmployeesOverWeeklyHours(40);

    expect(breaches).toEqual([
      { employeeId: 'EMP-2001', weekStart: '2026-03-09', hours: 45 },
      { employeeId: 'EMP-2002', weekStart: '2026-03-09', hours: 43 },
    ]);
  });
});
