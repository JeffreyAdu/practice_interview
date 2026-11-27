# Equipment Scheduling and Maintenance - Technical Assessment

**Ridgeline Civil** owns a fleet of heavy equipment (excavators, cranes, loaders, telehandlers and generators) that is shared across its construction projects. Project managers book equipment for date ranges. The maintenance team takes units out of service for scheduled servicing and repairs.

Each unit reports engine hours through the manufacturer's telematics API. Scheduled servicing is due every fixed number of engine hours.

Today the bookings live in spreadsheets and units are regularly double-booked or sent to site when they are due for service. This repository is the start of a replacement scheduling service. Parts of it work, parts are unfinished and parts may not behave as described.

This is a **60-minute** session. You are not expected to finish everything. Your interviewer will tell you where to start and will introduce further requirements during the session.

## Setup

Requirements: Node.js 20 or later. No database, Docker, API keys or network access are needed after install.

```bash
npm install
npm run typecheck   # TypeScript compile check (strict mode)
npm test            # run the test suite (some tests fail at the start; this is expected)
npm start           # run the application against mocked telematics data
npm run db          # run database/schema.sql, seed.sql and queries.sql on an in-memory PostgreSQL
```

Other useful commands:

```bash
npx vitest run tests/bookingService.test.ts   # run a single test file
npm run test:watch                             # re-run tests on save
npm run db -- overlapping_bookings             # run a single named SQL query
```

> If `npm install` skips dev dependencies (for example because `NODE_ENV=production` is set), the bundled `.npmrc` forces them to install. Run `npm install --include=dev` if needed.

## Project layout

```text
src/
  types/          domain types
  repositories/   in-memory data access (stand-ins for database tables)
  integrations/   telematics API client and a mock of that API
  pipelines/      telematics synchronisation
  services/       booking, availability and maintenance logic
  utils/          date-range helpers
  seed.ts         loads fixture data into repositories
  index.ts        entry point for `npm start`
frontend/components/   React component used by the fleet dashboard
database/         PostgreSQL schema, seed data and reporting queries
fixtures/         sample fleet data and mocked API responses
tests/            Vitest test suite
```

## Ground rules

- Work without AI assistants. Documentation for TypeScript, Node.js, React, PostgreSQL and MDN is fine.
- Think aloud and ask clarifying questions.
- Prioritise. A well-reasoned partial solution is better than a rushed complete one.
