import type { Booking, Equipment, MaintenanceWindow } from '../types';

/** Map-backed stand-in for a database table. Async to mirror a real data-access layer. */
class InMemoryStore<T extends { id: string }> {
  protected readonly rows = new Map<string, T>();

  constructor(seed: T[] = []) {
    for (const row of seed) this.rows.set(row.id, { ...row });
  }

  async findById(id: string): Promise<T | undefined> {
    const row = this.rows.get(id);
    return row ? { ...row } : undefined;
  }

  async findAll(): Promise<T[]> {
    return [...this.rows.values()].map((row) => ({ ...row }));
  }

  async save(row: T): Promise<void> {
    this.rows.set(row.id, { ...row });
  }
}

export class EquipmentRepository extends InMemoryStore<Equipment> {}

export class BookingRepository extends InMemoryStore<Booking> {
  async findByEquipment(equipmentId: string): Promise<Booking[]> {
    return (await this.findAll()).filter((b) => b.equipmentId === equipmentId);
  }
}

export class MaintenanceRepository extends InMemoryStore<MaintenanceWindow> {
  async findByEquipment(equipmentId: string): Promise<MaintenanceWindow[]> {
    return (await this.findAll()).filter((m) => m.equipmentId === equipmentId);
  }
}
