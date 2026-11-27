import { describe, expect, it } from 'vitest';
import { EmployeeRepository, ProjectRepository, TimesheetRepository } from '../src/repositories';
import { makeEmployee, makeEntry, makeProject } from './helpers';

describe('InMemoryRepository', () => {
  it('finds an entity by id', async () => {
    const repo = new EmployeeRepository([makeEmployee({ id: 'EMP-2001' }), makeEmployee({ id: 'EMP-2002' })]);

    expect((await repo.findById('EMP-2002'))?.id).toBe('EMP-2002');
    expect(await repo.findById('EMP-0000')).toBeUndefined();
  });

  it('does not let callers mutate stored entities through findAll', async () => {
    const repo = new ProjectRepository([makeProject()]);

    const all = await repo.findAll();
    all.pop();

    expect(await repo.count()).toBe(1);
  });

  it('updates an existing entity when saving one with the same id', async () => {
    const repo = new EmployeeRepository([makeEmployee({ id: 'EMP-2001', hourlyRate: 40 })]);

    await repo.save(makeEmployee({ id: 'EMP-2001', hourlyRate: 44 }));

    expect(await repo.count()).toBe(1);
    expect((await repo.findById('EMP-2001'))?.hourlyRate).toBe(44);
  });
});

describe('TimesheetRepository', () => {
  it('filters entries by project', async () => {
    const repo = new TimesheetRepository([
      makeEntry({ projectId: 'P-100' }),
      makeEntry({ projectId: 'P-200' }),
      makeEntry({ projectId: 'P-100' }),
    ]);

    const entries = await repo.findByProject('P-100');

    expect(entries).toHaveLength(2);
    expect(entries.every((e) => e.projectId === 'P-100')).toBe(true);
  });
});
