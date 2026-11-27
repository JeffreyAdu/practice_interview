import { describe, expect, it } from 'vitest';
import { getMaintenanceDue } from '../src/services/maintenanceService';
import { seedEquipment } from '../src/seed';

describe('getMaintenanceDue', () => {
  it('lists due-soon and overdue equipment, most urgent first', () => {
    expect(getMaintenanceDue(seedEquipment)).toEqual([
      { equipmentId: 'EQ-102', assetTag: 'CAV-EX-202', hoursSinceService: 620, serviceIntervalHours: 500, status: 'OVERDUE' },
      { equipmentId: 'EQ-104', assetTag: 'CAV-LD-415', hoursSinceService: 500, serviceIntervalHours: 500, status: 'OVERDUE' },
      { equipmentId: 'EQ-105', assetTag: 'CAV-TH-520', hoursSinceService: 225, serviceIntervalHours: 250, status: 'DUE_SOON' },
    ]);
  });

  it('excludes retired equipment', () => {
    const ids = getMaintenanceDue(seedEquipment).map((item) => item.equipmentId);
    expect(ids).not.toContain('EQ-106');
  });
});
