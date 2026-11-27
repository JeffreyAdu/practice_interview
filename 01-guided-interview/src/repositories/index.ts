import type { Employee, Project, ProjectAssignment, TimesheetEntry } from '../types';
import { InMemoryRepository } from './InMemoryRepository';

export { InMemoryRepository, type Repository } from './InMemoryRepository';

export class EmployeeRepository extends InMemoryRepository<Employee> {}

export class ProjectRepository extends InMemoryRepository<Project> {
  async findByCode(code: string): Promise<Project | undefined> {
    return this.items.find((project) => project.code === code);
  }
}

export class TimesheetRepository extends InMemoryRepository<TimesheetEntry> {
  async findByProject(projectId: string): Promise<TimesheetEntry[]> {
    return this.items.filter((entry) => entry.projectId === projectId);
  }

  async findByEmployee(employeeId: string): Promise<TimesheetEntry[]> {
    return this.items.filter((entry) => entry.employeeId === employeeId);
  }
}

/** Assignments have no surrogate id; they are identified by employee + project. */
export class AssignmentRepository {
  private readonly assignments: ProjectAssignment[] = [];

  constructor(seed: ProjectAssignment[] = []) {
    this.assignments.push(...seed.map((a) => ({ ...a })));
  }

  async find(employeeId: string, projectId: string): Promise<ProjectAssignment | undefined> {
    return this.assignments.find((a) => a.employeeId === employeeId && a.projectId === projectId);
  }

  async findByEmployee(employeeId: string): Promise<ProjectAssignment[]> {
    return this.assignments.filter((a) => a.employeeId === employeeId);
  }

  async findByProject(projectId: string): Promise<ProjectAssignment[]> {
    return this.assignments.filter((a) => a.projectId === projectId);
  }

  async add(assignment: ProjectAssignment): Promise<void> {
    this.assignments.push({ ...assignment });
  }
}
