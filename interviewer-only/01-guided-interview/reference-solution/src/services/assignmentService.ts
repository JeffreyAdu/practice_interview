import type { ProjectAssignment, Trade } from '../types';
import type { AssignmentRepository, EmployeeRepository, ProjectRepository } from '../repositories';

export type AssignmentErrorCode =
  | 'EMPLOYEE_NOT_FOUND'
  | 'EMPLOYEE_INACTIVE'
  | 'PROJECT_NOT_FOUND'
  | 'PROJECT_NOT_ASSIGNABLE'
  | 'ALREADY_ASSIGNED'
  | 'INVALID_ALLOCATION'
  | 'OVER_ALLOCATED';

export class AssignmentError extends Error {
  constructor(
    public readonly code: AssignmentErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AssignmentError';
  }
}

export interface AssignEmployeeInput {
  employeeId: string;
  projectId: string;
  role: Trade;
  allocationPercent: number;
  startDate: string;
  endDate: string | null;
}

const ASSIGNABLE_STATUSES = new Set(['PLANNED', 'ACTIVE']);

/** Inclusive date ranges where null end means open-ended. */
function periodsOverlap(
  a: { startDate: string; endDate: string | null },
  b: { startDate: string; endDate: string | null },
): boolean {
  const aEndsBeforeB = a.endDate !== null && a.endDate < b.startDate;
  const bEndsBeforeA = b.endDate !== null && b.endDate < a.startDate;
  return !aEndsBeforeB && !bEndsBeforeA;
}

export class AssignmentService {
  constructor(
    private readonly employees: EmployeeRepository,
    private readonly projects: ProjectRepository,
    private readonly assignments: AssignmentRepository,
  ) {}

  async assignEmployee(input: AssignEmployeeInput): Promise<ProjectAssignment> {
    const employee = await this.employees.findById(input.employeeId);
    if (!employee) {
      throw new AssignmentError('EMPLOYEE_NOT_FOUND', `Employee ${input.employeeId} does not exist`);
    }
    if (!employee.active) {
      throw new AssignmentError('EMPLOYEE_INACTIVE', `Employee ${employee.id} is inactive`);
    }

    const project = await this.projects.findById(input.projectId);
    if (!project) {
      throw new AssignmentError('PROJECT_NOT_FOUND', `Project ${input.projectId} does not exist`);
    }
    if (!ASSIGNABLE_STATUSES.has(project.status)) {
      throw new AssignmentError('PROJECT_NOT_ASSIGNABLE', `Project ${project.id} is ${project.status}`);
    }

    if (
      !Number.isFinite(input.allocationPercent) ||
      input.allocationPercent <= 0 ||
      input.allocationPercent > 100
    ) {
      throw new AssignmentError('INVALID_ALLOCATION', 'Allocation must be between 1 and 100 percent');
    }

    if (await this.assignments.find(employee.id, project.id)) {
      throw new AssignmentError('ALREADY_ASSIGNED', `${employee.id} is already assigned to ${project.id}`);
    }

    // Simplification: sums every assignment overlapping the new period, which is conservative
    // (two existing assignments that never overlap each other are still summed together).
    const existing = await this.assignments.findByEmployee(employee.id);
    const overlappingAllocation = existing
      .filter((assignment) => periodsOverlap(assignment, input))
      .reduce((sum, assignment) => sum + assignment.allocationPercent, 0);

    if (overlappingAllocation + input.allocationPercent > 100) {
      throw new AssignmentError(
        'OVER_ALLOCATED',
        `${employee.id} would be ${overlappingAllocation + input.allocationPercent}% allocated`,
      );
    }

    // In a real database this check-then-insert must run in one transaction (with row locks on the
    // employee or SERIALIZABLE isolation) and the composite primary key must reject duplicates.
    const assignment: ProjectAssignment = { ...input };
    await this.assignments.add(assignment);
    return assignment;
  }
}
