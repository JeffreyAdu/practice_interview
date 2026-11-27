import employeesFixture from '../fixtures/employees.json';
import projectsFixture from '../fixtures/projects.json';
import assignmentsFixture from '../fixtures/assignments.json';
import type { Employee, Project, ProjectAssignment } from './types';
import {
  AssignmentRepository,
  EmployeeRepository,
  ProjectRepository,
  TimesheetRepository,
} from './repositories';

export const seedEmployees = employeesFixture as Employee[];
export const seedProjects = projectsFixture as Project[];
export const seedAssignments = assignmentsFixture as ProjectAssignment[];

/** Creates repositories pre-loaded with fixture data. */
export function createSeededRepositories() {
  return {
    employees: new EmployeeRepository(seedEmployees),
    projects: new ProjectRepository(seedProjects),
    assignments: new AssignmentRepository(seedAssignments),
    timesheets: new TimesheetRepository(),
  };
}
