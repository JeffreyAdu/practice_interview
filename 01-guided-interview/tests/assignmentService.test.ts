import { describe, expect, it } from 'vitest';
import {
  AssignmentService,
  type AssignEmployeeInput,
} from '../src/services/assignmentService';
import { createSeededRepositories } from '../src/seed';

function setup() {
  const repos = createSeededRepositories();
  const service = new AssignmentService(repos.employees, repos.projects, repos.assignments);
  return { repos, service };
}

function input(overrides: Partial<AssignEmployeeInput> = {}): AssignEmployeeInput {
  return {
    employeeId: 'EMP-1003',
    projectId: 'P-100',
    role: 'LABOURER',
    allocationPercent: 50,
    startDate: '2026-03-16',
    endDate: null,
    ...overrides,
  };
}

describe('AssignmentService.assignEmployee', () => {
  it('assigns an available employee to an active project', async () => {
    const { repos, service } = setup();

    await service.assignEmployee(input());

    expect(await repos.assignments.find('EMP-1003', 'P-100')).toBeDefined();
  });

  it('rejects an unknown employee', async () => {
    const { service } = setup();

    await expect(service.assignEmployee(input({ employeeId: 'EMP-0000' }))).rejects.toMatchObject({
      code: 'EMPLOYEE_NOT_FOUND',
    });
  });

  it.each([
    ['an inactive employee', { employeeId: 'EMP-1006' }, 'EMPLOYEE_INACTIVE'],
    ['an unknown project', { projectId: 'P-999' }, 'PROJECT_NOT_FOUND'],
    ['a completed project', { projectId: 'P-400' }, 'PROJECT_NOT_ASSIGNABLE'],
    ['an existing assignment', { employeeId: 'EMP-1003', projectId: 'P-200' }, 'ALREADY_ASSIGNED'],
    ['a zero allocation', { allocationPercent: 0 }, 'INVALID_ALLOCATION'],
    ['an allocation above 100%', { allocationPercent: 120 }, 'INVALID_ALLOCATION'],
  ] as const)('rejects %s', async (_label, overrides, code) => {
    const { service } = setup();

    await expect(service.assignEmployee(input(overrides))).rejects.toMatchObject({ code });
  });

  it('rejects an assignment that takes an employee above 100% allocation', async () => {
    const { service } = setup();

    // EMP-1005 is already 50% on P-100 and 50% on P-200, both open-ended.
    await expect(
      service.assignEmployee(input({ employeeId: 'EMP-1005', projectId: 'P-300', role: 'SITE_MANAGER', allocationPercent: 20, startDate: '2026-06-01' })),
    ).rejects.toMatchObject({ code: 'OVER_ALLOCATED' });
  });

  it('ignores existing assignments that have ended before the new one starts', async () => {
    const { repos, service } = setup();

    // EMP-1002 is 60% on P-100 (open-ended) and 40% on P-200 until 2026-04-30.
    await service.assignEmployee(
      input({ employeeId: 'EMP-1002', projectId: 'P-300', role: 'ELECTRICIAN', allocationPercent: 40, startDate: '2026-06-01' }),
    );

    expect(await repos.assignments.find('EMP-1002', 'P-300')).toBeDefined();
  });
});
