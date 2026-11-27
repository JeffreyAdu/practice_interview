import type { Equipment, MaintenanceDueItem, ServiceStatus } from '../types';

/** Equipment is "due soon" once it has used this share of its service interval. */
export const DUE_SOON_RATIO = 0.9;

function serviceStatus(hoursSinceService: number, interval: number): ServiceStatus {
  if (hoursSinceService >= interval) return 'OVERDUE';
  if (hoursSinceService >= interval * DUE_SOON_RATIO) return 'DUE_SOON';
  return 'OK';
}

export function getMaintenanceDue(equipment: Equipment[]): MaintenanceDueItem[] {
  return equipment
    .filter((unit) => unit.status !== 'RETIRED')
    .map((unit) => {
      const hoursSinceService = unit.engineHours - unit.lastServiceEngineHours;
      return {
        equipmentId: unit.id,
        assetTag: unit.assetTag,
        hoursSinceService,
        serviceIntervalHours: unit.serviceIntervalHours,
        status: serviceStatus(hoursSinceService, unit.serviceIntervalHours),
      };
    })
    .filter((item) => item.status !== 'OK')
    .sort(
      (a, b) =>
        b.hoursSinceService / b.serviceIntervalHours - a.hoursSinceService / a.serviceIntervalHours,
    );
}
