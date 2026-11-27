import equipmentFixture from '../fixtures/equipment.json';
import bookingsFixture from '../fixtures/bookings.json';
import maintenanceFixture from '../fixtures/maintenance.json';
import type { Booking, Equipment, MaintenanceWindow } from './types';
import { BookingRepository, EquipmentRepository, MaintenanceRepository } from './repositories';

export const seedEquipment = equipmentFixture as Equipment[];
export const seedBookings = bookingsFixture as Booking[];
export const seedMaintenance = maintenanceFixture as MaintenanceWindow[];

export function createSeededRepositories() {
  return {
    equipment: new EquipmentRepository(seedEquipment),
    bookings: new BookingRepository(seedBookings),
    maintenance: new MaintenanceRepository(seedMaintenance),
  };
}
