import { TelematicsClient } from './integrations/telematicsClient';
import { MOCK_TELEMATICS_BASE_URL, createMockTelematicsFetch } from './integrations/mockTelematicsApi';
import { syncEngineHours } from './pipelines/telematicsSync';
import { BookingService } from './services/bookingService';
import { getMaintenanceDue } from './services/maintenanceService';
import { createSeededRepositories } from './seed';

async function step(name: string, action: () => unknown): Promise<void> {
  try {
    const result = await action();
    console.log(`\n== ${name} ==`);
    console.dir(result, { depth: 4 });
  } catch (error) {
    console.log(`\n== ${name} == FAILED`);
    console.log(`   ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function main(): Promise<void> {
  const repos = createSeededRepositories();
  const bookings = new BookingService(repos.equipment, repos.bookings, repos.maintenance);
  const client = new TelematicsClient(MOCK_TELEMATICS_BASE_URL, createMockTelematicsFetch());

  console.log(`Fleet loaded: ${(await repos.equipment.findAll()).length} units`);

  await step('Book EQ-101 for P-300, 2026-04-06 to 2026-04-10', () =>
    bookings.requestBooking({
      equipmentId: 'EQ-101',
      projectId: 'P-300',
      start: '2026-04-06',
      end: '2026-04-10',
      requestedBy: 'priya.nair',
    }),
  );
  await step('Telematics sync', () => syncEngineHours({ client, equipment: repos.equipment }));
  await step('Maintenance due', async () => getMaintenanceDue(await repos.equipment.findAll()));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
