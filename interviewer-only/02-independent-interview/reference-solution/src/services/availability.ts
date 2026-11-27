import type { Booking, Conflict, DateRange, MaintenanceWindow } from '../types';
import { rangesOverlap } from '../utils/dateRange';

const BLOCKING_MAINTENANCE = new Set<MaintenanceWindow['status']>(['PLANNED', 'IN_PROGRESS']);

export function findConflicts(
  requested: DateRange,
  bookings: Booking[],
  maintenance: MaintenanceWindow[],
): Conflict[] {
  const bookingConflicts: Conflict[] = bookings
    .filter((booking) => booking.status !== 'CANCELLED')
    .filter((booking) => rangesOverlap(requested, booking))
    .map((booking) => ({
      kind: 'BOOKING',
      bookingId: booking.id,
      projectId: booking.projectId,
      range: { start: booking.start, end: booking.end },
    }));

  const maintenanceConflicts: Conflict[] = maintenance
    .filter((window) => BLOCKING_MAINTENANCE.has(window.status))
    .filter((window) => rangesOverlap(requested, window))
    .map((window) => ({
      kind: 'MAINTENANCE',
      maintenanceId: window.id,
      type: window.type,
      range: { start: window.start, end: window.end },
    }));

  return [...bookingConflicts, ...maintenanceConflicts];
}
