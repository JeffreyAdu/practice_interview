# Workforce Management - Guided Engineering Session

You are joining a team that builds operational software for **NorthBuild**, a mid-sized general contractor. NorthBuild runs several active construction sites and wants one place to see who is working where, how many hours they log, and what that labour costs each project.

Field crews record their hours on site kiosks and a mobile app, which are run by a third-party time-tracking provider. Employee and project master data are already in the platform. Equipment tracking is planned next.

This repository is an early, partially built version of that platform. Some parts work, some are unfinished and some may not behave as expected. Your interviewer will walk you through the session and introduce requirements as you go.

## Setup

Requirements: Node.js 20 or later. No database, Docker, API keys or network access are needed after install.

```bash
npm install
npm run typecheck   # TypeScript compile check (strict mode)
npm test            # run the test suite (some tests fail at the start; this is expected)
npm start           # run the application against mocked external data
npm run db          # run database/schema.sql, seed.sql and queries.sql on an in-memory PostgreSQL
```

Other useful commands:

```bash
npx vitest run tests/labourCost.test.ts   # run a single test file
npm run test:watch                         # re-run tests on save
npm run db -- labour_cost_by_project       # run a single named SQL query
```

> If `npm install` skips dev dependencies (for example because `NODE_ENV=production` is set), the bundled `.npmrc` forces them to install. Run `npm install --include=dev` if needed.

## Project layout

```text
src/
  types/          domain types
  repositories/   in-memory data access (stand-ins for database tables)
  integrations/   time-tracking API client and a mock of that API
  pipelines/      timesheet ingestion
  services/       business logic (labour cost, project assignments)
  utils/          date and money helpers
  seed.ts         loads fixture data into repositories
  index.ts        entry point for `npm start`
frontend/components/   React component used by the project dashboard
database/         PostgreSQL schema, seed data and reporting queries
fixtures/         sample master data and mocked API responses
tests/            Vitest test suite
scripts/          SQL runner used by `npm run db`
```

## Ground rules

- Work without AI assistants. Documentation for TypeScript, Node.js, React, PostgreSQL and MDN is fine.
- Think aloud. Explaining your reasoning and trade-offs matters as much as finished code.
- Ask clarifying questions whenever a requirement is ambiguous.
- Wait for your interviewer before starting. They will tell you where to begin.
