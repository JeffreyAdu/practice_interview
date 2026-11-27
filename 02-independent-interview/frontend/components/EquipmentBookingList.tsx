import type { Booking, Equipment } from '../../src/types';

interface EquipmentBookingListProps {
  equipment: Equipment;
  bookings: Booking[];
}

const STATUS_LABELS: Record<Booking['status'], string> = {
  TENTATIVE: 'Tentative',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
};

export function EquipmentBookingList({ equipment, bookings }: EquipmentBookingListProps) {
  const ordered = [...bookings].sort((a, b) => a.start.localeCompare(b.start));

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
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
