import { describe, expect, it } from 'vitest';
import { BookingService, type BookingRequest } from '../src/services/bookingService';
import { findConflicts } from '../src/services/availability';
import { createSeededRepositories, seedBookings, seedMaintenance } from '../src/seed';

function setup() {
  const repos = createSeededRepositories();
  return { repos, service: new BookingService(repos.equipment, repos.bookings, repos.maintenance) };
}

function request(overrides: Partial<BookingRequest> = {}): BookingRequest {
  return {
    equipmentId: 'EQ-101',
    projectId: 'P-300',
    start: '2026-04-06',
    end: '2026-04-10',
    requestedBy: 'priya.nair',
    ...overrides,
  };
}

describe('BookingService.requestBooking - validation', () => {
  it.each([
    ['unknown equipment', { equipmentId: 'EQ-999' }, 'EQUIPMENT_NOT_FOUND'],
    ['retired equipment', { equipmentId: 'EQ-106' }, 'EQUIPMENT_UNAVAILABLE'],
    ['an end date before the start date', { start: '2026-04-10', end: '2026-04-06' }, 'INVALID_RANGE'],
  ] as const)('rejects %s', async (_label, overrides, code) => {
    const { service } = setup();
    await expect(service.requestBooking(request(overrides))).rejects.toMatchObject({ code });
  });
});

describe('findConflicts', () => {
  const eq101Bookings = seedBookings.filter((b) => b.equipmentId === 'EQ-101');
  const eq101Maintenance = seedMaintenance.filter((m) => m.equipmentId === 'EQ-101');

  it('returns no conflicts for a free period', () => {
    expect(findConflicts({ start: '2026-04-06', end: '2026-04-10' }, eq101Bookings, eq101Maintenance)).toEqual([]);
  });

  it('reports overlapping bookings and maintenance windows', () => {
    const conflicts = findConflicts({ start: '2026-03-10', end: '2026-03-25' }, eq101Bookings, eq101Maintenance);

    expect(conflicts).toHaveLength(3);
    expect(conflicts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'BOOKING', bookingId: 'B-5001' }),
        expect.objectContaining({ kind: 'BOOKING', bookingId: 'B-5002' }),
        expect.objectContaining({ kind: 'MAINTENANCE', maintenanceId: 'M-7001' }),
      ]),
    );
  });

  it('ignores cancelled bookings', () => {
    expect(findConflicts({ start: '2026-03-16', end: '2026-03-18' }, eq101Bookings, eq101Maintenance)).toEqual([]);
  });

  it('ignores completed maintenance', () => {
    const eq102Maintenance = seedMaintenance.filter((m) => m.equipmentId === 'EQ-102');
    expect(findConflicts({ start: '2026-03-10', end: '2026-03-12' }, [], eq102Maintenance)).toEqual([]);
  });
});

describe('BookingService.requestBooking - availability', () => {
  it('creates a tentative booking when the equipment is free', async () => {
    const { repos, service } = setup();

    const booking = await service.requestBooking(request());

    expect(booking).toMatchObject({ equipmentId: 'EQ-101', projectId: 'P-300', status: 'TENTATIVE' });
    expect(await repos.bookings.findById(booking.id)).toEqual(booking);
  });

  it('rejects a request that starts on the last day of an existing booking', async () => {
    const { service } = setup();

    await expect(service.requestBooking(request({ start: '2026-03-13', end: '2026-03-16' }))).rejects.toMatchObject({
      code: 'CONFLICT',
      conflicts: [expect.objectContaining({ bookingId: 'B-5001' })],
    });
  });

  it('rejects a request that overlaps planned maintenance', async () => {
    const { service } = setup();

    await expect(service.requestBooking(request({ start: '2026-03-18', end: '2026-03-19' }))).rejects.toMatchObject({
      code: 'CONFLICT',
      conflicts: [expect.objectContaining({ kind: 'MAINTENANCE', maintenanceId: 'M-7001' })],
    });
  });
});
