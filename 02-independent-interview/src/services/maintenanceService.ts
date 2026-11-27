import type { Equipment, MaintenanceDueItem } from '../types';

/** Equipment is "due soon" once it has used this share of its service interval. */
export const DUE_SOON_RATIO = 0.9;

// TODO: report equipment that is due soon or overdue for its scheduled service.
export function getMaintenanceDue(equipment: Equipment[]): MaintenanceDueItem[] {
  throw new Error('TODO: getMaintenanceDue is not implemented');
}
