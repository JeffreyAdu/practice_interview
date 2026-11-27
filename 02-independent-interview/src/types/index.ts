// Core domain types for equipment scheduling and maintenance.

export type EquipmentCategory = 'EXCAVATOR' | 'CRANE' | 'LOADER' | 'TELEHANDLER' | 'GENERATOR';

export type EquipmentStatus = 'IN_SERVICE' | 'OUT_OF_SERVICE' | 'RETIRED';

export interface Equipment {
  id: string; // e.g. "EQ-101"
  assetTag: string; // tag used by the telematics provider, e.g. "CAV-EX-201"
  category: EquipmentCategory;
  model: string;
  status: EquipmentStatus;
  engineHours: number;
  engineHoursRecordedAt: string | null; // ISO-8601 timestamp of the stored reading
  serviceIntervalHours: number;
  lastServiceEngineHours: number;
}

/** Calendar-day range. Both start and end days are included. Format YYYY-MM-DD. */
export interface DateRange {
  start: string;
  end: string;
}

export type BookingStatus = 'TENTATIVE' | 'CONFIRMED' | 'CANCELLED';

export interface Booking extends DateRange {
  id: string;
  equipmentId: string;
  projectId: string;
  status: BookingStatus;
  requestedBy: string;
}

export type MaintenanceType = 'SCHEDULED_SERVICE' | 'REPAIR' | 'INSPECTION';

export type MaintenanceStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface MaintenanceWindow extends DateRange {
  id: string;
  equipmentId: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
}

export type Conflict =
  | { kind: 'BOOKING'; bookingId: string; projectId: string; range: DateRange }
  | { kind: 'MAINTENANCE'; maintenanceId: string; type: MaintenanceType; range: DateRange };

export interface EngineHoursReading {
  assetTag: string;
  engineHours: number;
  recordedAt: string; // ISO-8601 timestamp
}

export interface TelematicsSyncReport {
  updated: string[]; // equipment ids
  skipped: { equipmentId: string; reason: 'STALE_READING' | 'METER_REGRESSION' }[];
  failed: { equipmentId: string; reason: string }[];
}

export type ServiceStatus = 'OK' | 'DUE_SOON' | 'OVERDUE';

export interface MaintenanceDueItem {
  equipmentId: string;
  assetTag: string;
  hoursSinceService: number;
  serviceIntervalHours: number;
  status: ServiceStatus;
}
