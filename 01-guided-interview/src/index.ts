import { TimeTrackingClient } from './integrations/timeTrackingClient';
import {
  MOCK_TIME_TRACKING_BASE_URL,
  createMockTimeTrackingFetch,
} from './integrations/mockTimeTrackingApi';
import { runIngestion } from './pipelines/timesheetIngestion';
import { LabourCostService } from './services/labourCostService';
import { createSeededRepositories } from './seed';

const TODAY = '2026-03-16';
const SITE_IDS = ['SITE-NORTH', 'SITE-RIVER', 'SITE-HARBOUR'];

async function step(name: string, action: () => Promise<unknown>): Promise<void> {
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
  const client = new TimeTrackingClient(MOCK_TIME_TRACKING_BASE_URL, createMockTimeTrackingFetch());
  const labour = new LabourCostService(repos.employees, repos.projects, repos.timesheets);

  console.log(`Workforce data loaded: ${await repos.employees.count()} employees, ${await repos.projects.count()} projects`);

  await step('Timesheet ingestion', () => runIngestion({ client, ...repos, today: TODAY }, SITE_IDS));
  await step('Labour summary P-100', () => labour.getProjectLabourSummary('P-100'));
  await step('Weekly hours over 40', () => labour.findEmployeesOverWeeklyHours(40));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
