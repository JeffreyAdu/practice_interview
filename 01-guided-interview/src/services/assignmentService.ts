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

    // TODO: enforce the remaining assignment business rules.

    const assignment: ProjectAssignment = { ...input };
    await this.assignments.add(assignment);
    return assignment;
  }
}
