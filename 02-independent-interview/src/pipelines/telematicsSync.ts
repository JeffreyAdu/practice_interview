import type { TelematicsSyncReport } from '../types';
import type { TelematicsClient } from '../integrations/telematicsClient';
import type { EquipmentRepository } from '../repositories';

export interface TelematicsSyncDependencies {
  client: TelematicsClient;
  equipment: EquipmentRepository;
}

// TODO: update stored engine hours from the telematics provider.
export async function syncEngineHours(deps: TelematicsSyncDependencies): Promise<TelematicsSyncReport> {
  throw new Error('TODO: syncEngineHours is not implemented');
}
