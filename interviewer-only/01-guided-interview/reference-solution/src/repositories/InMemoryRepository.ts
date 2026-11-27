export interface Repository<T extends { id: string }> {
  findById(id: string): Promise<T | undefined>;
  findAll(): Promise<T[]>;
  save(entity: T): Promise<void>;
  saveMany(entities: T[]): Promise<void>;
  count(): Promise<number>;
}

/**
 * Simple in-memory stand-in for a database-backed repository.
 * Methods are async so callers are written the same way they would be against a real database.
 */
export class InMemoryRepository<T extends { id: string }> implements Repository<T> {
  protected readonly items: T[] = [];

  constructor(seed: T[] = []) {
    this.items.push(...seed.map((item) => ({ ...item })));
  }

  async findById(id: string): Promise<T | undefined> {
    return this.items.find((item) => item.id === id);
  }

  async findAll(): Promise<T[]> {
    return [...this.items];
  }

  // FIX: save is an upsert (INSERT ... ON CONFLICT (id) DO UPDATE), which makes re-running ingestion idempotent.
  async save(entity: T): Promise<void> {
    const index = this.items.findIndex((item) => item.id === entity.id);
    if (index === -1) {
      this.items.push({ ...entity });
    } else {
      this.items[index] = { ...entity };
    }
  }

  async saveMany(entities: T[]): Promise<void> {
    for (const entity of entities) {
      await this.save(entity);
    }
  }

  async count(): Promise<number> {
    return this.items.length;
  }
}
