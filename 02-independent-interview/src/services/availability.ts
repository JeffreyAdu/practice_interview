import type { Booking, Conflict, DateRange, MaintenanceWindow } from '../types';

// TODO: find the bookings and maintenance windows that conflict with a requested range.
export function findConflicts(
  requested: DateRange,
  bookings: Booking[],
  maintenance: MaintenanceWindow[],
): Conflict[] {
  throw new Error('TODO: findConflicts is not implemented');
}
