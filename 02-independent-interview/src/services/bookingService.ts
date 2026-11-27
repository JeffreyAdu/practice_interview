import type { Booking, Conflict } from '../types';
import type { BookingRepository, EquipmentRepository, MaintenanceRepository } from '../repositories';
import { isValidRange } from '../utils/dateRange';
import { findConflicts } from './availability';

export type BookingErrorCode = 'EQUIPMENT_NOT_FOUND' | 'EQUIPMENT_UNAVAILABLE' | 'INVALID_RANGE' | 'CONFLICT';

export class BookingError extends Error {
  constructor(
    public readonly code: BookingErrorCode,
    message: string,
    public readonly conflicts: Conflict[] = [],
  ) {
    super(message);
    this.name = 'BookingError';
  }
}

export interface BookingRequest {
  equipmentId: string;
  projectId: string;
  start: string;
  end: string;
  requestedBy: string;
}

export class BookingService {
  private sequence = 6000;

  constructor(
    private readonly equipment: EquipmentRepository,
    private readonly bookings: BookingRepository,
    private readonly maintenance: MaintenanceRepository,
  ) {}

  async requestBooking(request: BookingRequest): Promise<Booking> {
    const equipment = await this.equipment.findById(request.equipmentId);
    if (!equipment) {
      throw new BookingError('EQUIPMENT_NOT_FOUND', `Equipment ${request.equipmentId} does not exist`);
    }
    if (equipment.status === 'RETIRED') {
      throw new BookingError('EQUIPMENT_UNAVAILABLE', `Equipment ${equipment.id} is retired`);
    }
    if (!isValidRange(request)) {
      throw new BookingError('INVALID_RANGE', `Invalid date range ${request.start} to ${request.end}`);
    }

    const [existingBookings, maintenanceWindows] = await Promise.all([
      this.bookings.findByEquipment(equipment.id),
      this.maintenance.findByEquipment(equipment.id),
    ]);

    const conflicts = findConflicts(request, existingBookings, maintenanceWindows);
    if (conflicts.length > 0) {
      throw new BookingError('CONFLICT', `Equipment ${equipment.id} is not available`, conflicts);
    }

    this.sequence += 1;
    const booking: Booking = {
      id: `B-${this.sequence}`,
      equipmentId: equipment.id,
      projectId: request.projectId,
      start: request.start,
      end: request.end,
      status: 'TENTATIVE',
      requestedBy: request.requestedBy,
    };
    await this.bookings.save(booking);
    return booking;
  }
}
