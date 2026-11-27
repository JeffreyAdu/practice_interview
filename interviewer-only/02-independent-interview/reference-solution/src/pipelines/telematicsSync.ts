import type { Equipment, EngineHoursReading, TelematicsSyncReport } from '../types';
import type { TelematicsClient } from '../integrations/telematicsClient';
import type { EquipmentRepository } from '../repositories';

export interface TelematicsSyncDependencies {
  client: TelematicsClient;
  equipment: EquipmentRepository;
}

type Decision = 'UPDATE' | 'STALE_READING' | 'METER_REGRESSION';

function decide(unit: Equipment, reading: EngineHoursReading): Decision {
  // Order matters: an older reading is stale regardless of its value.
  if (
    unit.engineHoursRecordedAt !== null &&
    Date.parse(reading.recordedAt) <= Date.parse(unit.engineHoursRecordedAt)
  ) {
    return 'STALE_READING';
  }
  // Hour meters only go up. A lower value usually means a replaced ECU or a bad unit mapping and
  // needs a human to review it rather than silently resetting service calculations.
  if (reading.engineHours < unit.engineHours) {
    return 'METER_REGRESSION';
  }
  return 'UPDATE';
}

export async function syncEngineHours(deps: TelematicsSyncDependencies): Promise<TelematicsSyncReport> {
  const units = (await deps.equipment.findAll()).filter((unit) => unit.status !== 'RETIRED');

  // allSettled so one failing asset does not abort the whole sync. For a large fleet this should be
  // bounded (e.g. 5-10 requests at a time) to respect the provider's rate limits.
  const results = await Promise.allSettled(units.map((unit) => deps.client.getEngineHours(unit.assetTag)));

  const report: TelematicsSyncReport = { updated: [], skipped: [], failed: [] };

  for (const [index, result] of results.entries()) {
    const unit = units[index]!;

    if (result.status === 'rejected') {
      const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
      report.failed.push({ equipmentId: unit.id, reason });
      continue;
    }

    const decision = decide(unit, result.value);
    if (decision !== 'UPDATE') {
      report.skipped.push({ equipmentId: unit.id, reason: decision });
      continue;
    }

    // In a real database: UPDATE ... WHERE equipment_id = $1 AND (engine_hours_recorded_at IS NULL
    // OR engine_hours_recorded_at < $recordedAt) so a concurrent sync cannot overwrite newer data.
    await deps.equipment.save({
      ...unit,
      engineHours: result.value.engineHours,
      engineHoursRecordedAt: result.value.recordedAt,
    });
    report.updated.push(unit.id);
  }

  return report;
}
