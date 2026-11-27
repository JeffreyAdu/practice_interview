// Reference for the optional React follow-up: flag bookings that conflict with another active booking.
import type { Booking, Equipment } from '../../src/types';
import { rangesOverlap } from '../../src/utils/dateRange';

interface EquipmentBookingListProps {
  equipment: Equipment;
  bookings: Booking[];
}

const STATUS_LABELS: Record<Booking['status'], string> = {
  TENTATIVE: 'Tentative',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
};

function conflictingIds(bookings: Booking[]): Set<string> {
  const active = bookings.filter((b) => b.status !== 'CANCELLED');
  const ids = new Set<string>();
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const a = active[i]!;
      const b = active[j]!;
      if (rangesOverlap(a, b)) {
        ids.add(a.id);
        ids.add(b.id);
      }
    }
  }
  return ids;
}

export function EquipmentBookingList({ equipment, bookings }: EquipmentBookingListProps) {
  const ordered = [...bookings].sort((a, b) => a.start.localeCompare(b.start));
  const conflicts = conflictingIds(ordered);

  return (
    <section className="equipment-bookings">
      <h2>
        {equipment.assetTag} - {equipment.model}
      </h2>
      {ordered.length === 0 ? (
        <p>No bookings.</p>
      ) : (
        <ul>
          {ordered.map((booking) => (
            <li key={booking.id} data-booking-id={booking.id}>
              <span>{booking.projectId}</span> <span>{booking.start} to {booking.end}</span>{' '}
              <span className={`status status-${booking.status.toLowerCase()}`}>
                {STATUS_LABELS[booking.status]}
              </span>
              {conflicts.has(booking.id) && <strong className="conflict">Conflict</strong>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
