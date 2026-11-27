import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { EquipmentBookingList } from '../frontend/components/EquipmentBookingList';
import { seedBookings, seedEquipment } from '../src/seed';

const excavator = seedEquipment.find((e) => e.id === 'EQ-101')!;
const bookings = seedBookings.filter((b) => b.equipmentId === 'EQ-101');

describe('EquipmentBookingList', () => {
  it('lists bookings in date order', () => {
    const html = renderToStaticMarkup(<EquipmentBookingList equipment={excavator} bookings={bookings} />);

    const order = [...html.matchAll(/data-booking-id="([^"]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(['B-5001', 'B-5003', 'B-5002']);
  });

  it('shows an empty state', () => {
    const html = renderToStaticMarkup(<EquipmentBookingList equipment={excavator} bookings={[]} />);
    expect(html).toContain('No bookings.');
  });
});
