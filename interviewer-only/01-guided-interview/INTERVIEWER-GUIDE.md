# INTERVIEWER ONLY - Guided Engineering Session (Workforce Management)

> Do not share this file, or anything else in `interviewer-only/`, with the candidate.
> The candidate project is `01-guided-interview/`. Reference implementations are in `./reference-solution/`, laid out with the same paths as the candidate project.

---

## 1. Business scenario

**NorthBuild** is a general contractor with four projects:

| Project | Code | Site | Status |
|---|---|---|---|
| P-100 Highway 7 Overpass Rehabilitation | HWY7-BRIDGE | SITE-NORTH | ACTIVE |
| P-200 Riverside Mixed-Use Tower | RIV-TOWER | SITE-RIVER | ACTIVE |
| P-300 Harbour Logistics Warehouse | HBR-WAREHOUSE | SITE-HARBOUR | PLANNED |
| P-400 Elm Street School Renovation | ELM-SCHOOL | SITE-ELM | COMPLETE |

Six employees, including full-time staff, an apprentice, a contractor (EMP-1004) and an inactive employee (EMP-1006). A third-party time-tracking provider exposes one endpoint per site: `GET /sites/{siteId}/timesheets`. The mock serves fixture data. SITE-HARBOUR always returns **503**.

The platform must:
- ingest timesheets from every site, reject bad records, remove duplicates and store the rest,
- calculate labour cost per project (with overtime rules),
- assign employees to projects without over-allocating them,
- report through SQL and show a React labour table on the project dashboard.

## 2. Interview objectives

This session is guided. You are coaching and probing, not only observing. By the end you should know whether the candidate can:

1. Turn vague requirements into explicit assumptions and questions.
2. Design a normalised relational model with correct keys and constraints.
3. Write idiomatic, strictly typed TypeScript using array methods.
4. Use async/await and promise combinators correctly, including partial failure.
5. Validate, transform and deduplicate external data defensibly.
6. Write and debug SQL with joins, aggregation, GROUP BY and HAVING.
7. Reason about transactions and concurrency.
8. Read and change an unfamiliar React component.
9. Use tests to drive and verify changes, and debug from failing output.
10. Discuss architecture, performance and trade-offs at an intermediate level.

## 3. Before the session

```bash
cd 01-guided-interview
npm install
npm run typecheck   # should be clean
npm test            # expected starting state: 17 passed, 36 failed (53 total)
npm start           # runs; each unfinished step prints "FAILED  TODO: ..."
npm run db          # runs; two queries print "(not written yet)"
```

All 36 failures are intentional. They are either `TODO: ... is not implemented` errors or assertion failures from planted defects. None are infrastructure errors. With every reference file copied over the project, all 53 tests pass.

## 4. Suggested timing (60 minutes)

The material covers more than 60 minutes on purpose. Follow the **core path** and pull in the optional stages if the candidate is fast or the conversation needs a different angle.

| Time | Stage | Core? |
|---|---|---|
| 0-5 | 1. Requirements and assumptions | Core |
| 5-15 | 2. Relational data modelling (`database/schema.sql`) | Core |
| 15-23 | 3. TypeScript, array methods, overtime defect | Core |
| 23-33 | 4. Async integration: `response.ok` defect, `fetchAllSites` | Core |
| 33-40 | 5. Validation, transformation, deduplication | Core (validation can be partial) |
| 40-43 | 6. Repository defect and idempotency | Core (short) |
| 43-51 | 7. SQL: aggregation, HAVING, LEFT JOIN debugging | Core |
| 51-55 | 8. Transactions and concurrency (assignment service) | Core (discussion) |
| - | 9. React component | Optional, or swap with 7 |
| 55-60 | 10. Architecture and trade-offs, candidate questions | Core |

If time runs short, discuss a stage verbally instead of coding it.

---

## 5. Stage-by-stage guide

### Stage 1 - Requirements and assumptions (5 min)

**Opening prompt:** "NorthBuild wants to know what labour costs each project, using hours logged on site. Before looking at the code, what would you want to clarify?"

**Good questions to listen for:**
- What is the source of truth for employees, projects and hours? Who corrects bad data?
- How is overtime defined: per day, per week, per employee type? Does it differ for contractors?
- Can one employee work on several projects on the same day? Can they be on several projects at once?
- How often is data ingested? Is it batch or real-time? How late can corrections arrive?
- What should happen to invalid records: drop, quarantine, alert?
- Currency, time zones, rounding rules.

**Then give the assumptions** (read aloud):
- Overtime is 1.5x for hours above 8 **in a single entry**. Contractors are never paid overtime.
- An employee can be assigned to several projects. Total allocation for overlapping periods may not exceed 100%.
- The time-tracking API can resend an entry. Corrections keep the same `entry_id` with a newer `last_modified`.
- All money is CAD. All dates are site-local calendar dates.

### Stage 2 - Relational data modelling (10 min)

**Prompt:** "Open `database/schema.sql`. Review the existing tables, then design the two TODO areas: employee assignments to projects, and equipment allocated to projects."

**Requirements to introduce progressively:**
1. An employee can be assigned to many projects and a project has many employees. Each assignment has a role, an allocation percentage and start/end dates.
2. Equipment units have an asset tag and an hourly cost. A unit is allocated to one project at a time, but the allocation history must be kept.
3. "Look at `projects` again. Riverside Developments has two projects. Anything you would change?"

**Planted schema issues (do not point them out; see how many the candidate finds):**

| Issue | Why it matters |
|---|---|
| `hourly_rate REAL` | Floating point for money. Use `NUMERIC(8,2)`. |
| `timesheet_entries.project_id` has no FK | Orphaned timesheets are possible. |
| `email`, `project_code` not `UNIQUE` | `project_code` is the natural key the integration uses for lookups. |
| No `CHECK`s on `trade`, `status`, `hours`, date order | Invalid states can be stored. Discuss CHECK vs lookup table vs Postgres ENUM. |
| `client_*` columns on `projects` | Repeating group, which is a transitive dependency (3NF violation). Extract a `clients` table. |
| No indexes on `timesheet_entries (project_id, work_date)` / `(employee_id, work_date)` | Reporting queries scan the whole table. |
| `Equipment.currentProjectId` in `src/types` | Loses history. Compare with an allocations table. |

**Follow-up questions:**
- Why is `project_assignments` a separate table? What is its primary key? (**Composite** `(employee_id, project_id)`.) What breaks if an employee leaves a project and later rejoins? (The composite key collides: add `start_date` to the key or use a surrogate key plus a unique constraint.)
- Surrogate vs natural keys: why might `project_code` be a poor primary key? (Codes get renamed; external systems own them.)
- Can a CHECK constraint enforce "total allocation <= 100%"? (No, it spans rows. Use a transaction with locking, a trigger, or SERIALIZABLE isolation.)
- How would you stop the same unit being allocated to two projects at once? (Exclusion constraint on `daterange` with `btree_gist`, or application locking.)
- When would you denormalise deliberately? (Reporting and analytics read models, Foundry datasets, materialised views.)

**Reference:** [reference-solution/database/schema.sql](reference-solution/database/schema.sql). It loads with the starter seed. To check: copy it over `database/schema.sql` and run `npm run db`.

### Stage 3 - TypeScript and array methods (8 min)

**Prompt 1:** "Implement `totalHoursByEmployee` in `src/services/labourCostService.ts`. Run `npx vitest run tests/labourCost.test.ts`."
- Look for `reduce` into a `Map`, `?? 0`, no mutation of inputs, correct return type.
- Follow-up: "`Map` vs `Record<string, number>`? Why might `noUncheckedIndexedAccess` matter here?"

**Prompt 2:** "One `calculateEntryCost` test fails. Find out why."
- Defect: the multiplier is applied to **all** hours instead of only the hours above 8 (10 h x 40 = 600 instead of 440).
- Watch whether they read the test, reproduce the calculation by hand, and fix it without breaking the contractor case.

**Prompt 3:** "Implement `getProjectLabourSummary`." Requirements, read aloud:
- Throw if the project does not exist.
- One line per employee who logged time on that project: total hours and total cost.
- Cost uses `calculateEntryCost` **per entry**, because overtime is assessed per entry.
- Lines sorted by cost, highest first. Totals are the sums of the lines.

**Follow-ups:**
- "Why not cost the employee's total hours in one call?" (Overtime is per entry. 2 x 9 h is not the same as 18 h.)
- "This loads every employee. What would you do with 50,000 employees?" (Fetch only the ids referenced. Or push aggregation into SQL.)
- "`Promise.all` for the three repository calls: is that safe? What if one rejects?"
- "Floating point: is `roundCurrency` adequate? Where could `0.1 + 0.2` bite?" (Integer cents, or decimal types in the DB.)

### Stage 4 - Async integration (10 min)

**Prompt 1:** "`TimeTrackingClient.fetchSiteRecords` has a failing test. What is wrong?"
- Defect: there is no `response.ok` check. `fetch` only rejects on network errors, so a 503 body is parsed as JSON and `body.records` is `undefined`.
- A strong candidate also validates the response shape (`Array.isArray(body.records)`) and throws a typed error that includes the status.

**Prompt 2:** "Implement `fetchAllSites`." Requirements:
- Fetch all requested sites **concurrently**.
- One site failing must not lose data from the others. Return the combined records plus a `failures` list containing the site id and a reason that includes the HTTP status.

**What to look for:** `Promise.allSettled`, or `Promise.all` with a per-promise `.catch` that maps to a result. Mapping results back to site ids by index. Narrowing on `result.status`. Handling `reason` being `unknown`.

**Follow-ups:**
- "`Promise.all` vs `allSettled` vs `any` vs `race`: when would you use each?"
- "There are 300 sites. Fire 300 requests at once?" (Bounded concurrency with a small pool or `p-limit`, plus provider rate limits.)
- "A site hangs for 2 minutes. What happens?" (Nothing times out. Use `AbortSignal.timeout(ms)` and pass `signal` to fetch.)
- "Retry the 503?" (Retry idempotent GETs with exponential backoff and jitter, honour `Retry-After`, and use a circuit breaker for a site that is persistently down.)
- "How do you test this without the network?" (Inject `fetchFn`, which this code base already does. Mention MSW or a local stub as alternatives.)

### Stage 5 - Validation, transformation, deduplication (7 min)

**Prompt:** "Implement `validateRawRecord`." Validation rules, read aloud:
1. `entry_id` is required (non-blank).
2. `employee_ref`, after trimming and upper-casing, must be a known employee id.
3. `project_code` must be a known project code.
4. `work_date` must be a real `YYYY-MM-DD` date and not after `today`.
5. `minutes_worked` may be a number or a numeric string. It is invalid if missing, non-numeric, `<= 0` or `> 960` (16 h).
6. Report **all** errors for a record, not just the first.

Then: "Implement `deduplicateEntries`. If the same `entry_id` appears more than once, keep the version with the latest `updatedAt`."

**What to look for:**
- Pure functions, an errors array, a discriminated-union return.
- Edge cases: `Number('')` is `0`, `Number(null)` is `0`, `Number('abc')` is `NaN`. Strong candidates use `Number.isFinite` and handle `''` explicitly.
- Reusing `isIsoDate`. String comparison of ISO dates works because they are fixed-width.
- Dedupe with a `Map` in O(n), not nested loops.

**Follow-ups:**
- "Validation and transformation both normalise `employee_ref`. Is the duplication a problem?" (Parse once into a validated type. "Parse, don't validate.")
- "The kiosk and the mobile app both record the same shift with **different** `entry_id`s. Is that a duplicate?" (A natural-key duplicate on `(employee, project, date)`. That is a business decision: flag it for review rather than silently drop it.)
- "Rejected records: what happens to them in production?" (A quarantine table or dead-letter queue, surfaced to site admins with metrics and alerts.)
- "Comparing `updatedAt` strings: when does that break?" (Mixed timezone offsets. Use `Date.parse`.)

### Stage 6 - Repository defect and idempotency (3 min)

**Prompt:** "Run `tests/repositories.test.ts` and `runIngestion` > 'can be re-run without duplicating'. Why do these fail?"
- Defect: `InMemoryRepository.save` always pushes, so re-running ingestion doubles the rows.
- Fix: make `save` an upsert by `id`.
- Discussion: map to `INSERT ... ON CONFLICT (entry_id) DO UPDATE ... WHERE excluded.updated_at > timesheet_entries.updated_at`. Explain why idempotent pipelines matter (retries, replays, backfills).

When stages 4-6 are done, the ingestion report should be: 3 sites requested, SITE-HARBOUR failed, 15 received, 6 rejected (TT-N-0005/6/7/8, TT-R-0004/5), 2 duplicates removed, 7 saved. TT-N-0002 is stored at 9 h, the later correction.

### Stage 7 - SQL (8 min)

Run `npm run db`. The candidate edits `database/queries.sql`.

1. **`labour_cost_by_project`:** total hours and cost (hours x rate) for **every** project.
   - Expect `LEFT JOIN`, `COALESCE`, and `GROUP BY` on the project key.
   - Expected: HWY7-BRIDGE 126.00 h / 6444.00, RIV-TOWER 34.50 h / 1394.00, HBR-WAREHOUSE and ELM-SCHOOL 0.
2. **`employees_over_40_hours_per_week`:** employees with more than 40 hours in a week.
   - Expect `date_trunc('week', work_date)` (Monday-based), `GROUP BY` employee and week, `HAVING SUM(hours) > 40`.
   - Expected: Amara Okafor 44 and Daniel Kowalski 44, both in week 2026-03-09. Daniel only exceeds 40 if Sunday 03-15 falls in the week of 03-09.
   - Ask: "WHERE vs HAVING?"
3. **Debug `project_hours_by_trade`:** "Projects with no hours logged yet do not appear."
   - Cause 1: `WHERE e.active = TRUE` filters out the NULL-extended rows, which turns the LEFT JOIN into an inner join. Move the predicate into the `ON` clause.
   - Cause 2: `COUNT(*)` counts the NULL row as 1. Use `COUNT(t.entry_id)`.
   - Ask: "Should historical hours from inactive employees be excluded at all?" (This is a business question, not a SQL one.)

**Follow-ups:** the index that would serve query 2; `EXPLAIN ANALYZE`; materialised views or a reporting table; how this maps to a Foundry dataset/transform pipeline (aggregations computed in transforms, not on request).

**Reference:** [reference-solution/database/queries.sql](reference-solution/database/queries.sql).

### Stage 8 - Transactions and concurrency (4 min)

**Prompt:** "`AssignmentService.assignEmployee` only checks that the employee exists. Here are the rules." Read aloud:
- Employee must exist (done) and be **active**: `EMPLOYEE_INACTIVE`.
- Project must exist (`PROJECT_NOT_FOUND`) and be PLANNED or ACTIVE (`PROJECT_NOT_ASSIGNABLE`).
- `allocationPercent` must be between 1 and 100: `INVALID_ALLOCATION`.
- An employee cannot be assigned twice to the same project: `ALREADY_ASSIGNED`.
- The new allocation plus allocations of the employee's assignments that **overlap in time** may not exceed 100%: `OVER_ALLOCATED`. A null end date means open-ended.

If time is short, have them code only the simple checks and talk through the overlap rule.

**Key discussion: "Two managers assign EMP-1003 to different projects at the same moment. Each request reads 50%, adds 50% and saves. What happens?"**
- A race (check-then-act): both pass validation and the employee ends up at 150%.
- Remedies:
  - Run the read and write in **one transaction**.
  - `SELECT ... FROM employees WHERE employee_id = $1 FOR UPDATE` serialises requests for that employee.
  - Or use `SERIALIZABLE` isolation and retry on serialization failure (40001).
  - Or use an advisory lock.
  - The composite PK still catches `ALREADY_ASSIGNED` races.
- Where should the transaction boundary be? Around the whole use case, in the service layer, not inside each repository call. Discuss a unit-of-work pattern or passing a transaction client into repositories.

### Stage 9 - React component (optional, 5 min)

**Prompt:** "Open `frontend/components/ProjectLabourTable.tsx`. Product reports that the footer total looks wrong, and they also want a warning when a project is over budget."
- Defect: `total` sums `line.hours` rather than cost. The simplest fix is to use `summary.totalCost`.
- Feature: show text containing "Over budget" when `totalCost > budget`. Strong candidates also show the amount and use `role="alert"`.
- Also notice: `key={index}` should be `key={line.employeeId}`. Ask why index keys cause bugs when rows are sorted or filtered.

**Follow-ups:** "How would this component get its data?" Look for a container with `useEffect` plus `AbortController`, or a data library (React Query or SWR); loading, error and empty states; memoising sorting with `useMemo`; and why the business logic should stay in the service rather than the component.

### Stage 10 - Testing, debugging, architecture (5 min)

**Questions:**
- "Which tests here are unit tests and which are integration tests? What is missing?" Missing examples: contract tests for the external API, a test for retry/timeout behaviour, SQL tests.
- "`findEmployeesOverWeeklyHours` fails for one employee. Debug it." `startOfWeek` treats Sunday (`getUTCDay() === 0`) as the start of the *next* week. Fix: `(day + 6) % 7`. Watch for a hypothesis-driven approach: isolate the function, write a failing case, fix and re-run.
- "Ingestion runs every 15 minutes across 300 sites. Walk me through the production architecture." Look for a scheduler or queue, per-site jobs, idempotent upserts, a watermark or `since` parameter for incremental pulls, a dead-letter table, metrics and alerting, and a reprocessing/backfill path.
- "Where does Palantir Foundry fit?" Raw datasets are ingested via connectors. Transforms (validation, dedupe) produce clean datasets. The ontology defines Employee, Project, Assignment and Timesheet objects with links. Actions perform assignments with validation. Workshop apps replace the React dashboard.
- "What would you refactor first?" Shared normalisation between validation and transformation, typed errors, removing `currentProjectId`, making transaction boundaries explicit.

---

## 6. Defect catalogue (candidate project)

| # | Location | Defect | Detected by |
|---|---|---|---|
| D1 | `src/services/labourCostService.ts` `calculateEntryCost` | Overtime multiplier applied to all hours | `labourCost.test.ts` |
| D2 | `src/integrations/timeTrackingClient.ts` `fetchSiteRecords` | No `response.ok` check | `timeTrackingClient.test.ts` |
| D3 | `src/repositories/InMemoryRepository.ts` `save` | Appends instead of upserting | `repositories.test.ts`, `ingestion.test.ts` |
| D4 | `src/utils/dates.ts` `startOfWeek` | Sunday maps to the following Monday | `dates.test.ts`, weekly hours test |
| D5 | `frontend/components/ProjectLabourTable.tsx` | Footer sums hours, not cost; index keys | `ProjectLabourTable.test.tsx` |
| D6 | `database/queries.sql` `project_hours_by_trade` | WHERE on outer-joined table; `COUNT(*)` | `npm run db` output |
| D7 | `database/schema.sql` | REAL money, missing FK/UNIQUE/CHECK/indexes, denormalised client | Review |

## 7. Incomplete functionality (TODOs)

| Function | File | Tests |
|---|---|---|
| `totalHoursByEmployee` | `src/services/labourCostService.ts` | `labourCost.test.ts` |
| `LabourCostService.getProjectLabourSummary` | same | `labourCost.test.ts` |
| `LabourCostService.findEmployeesOverWeeklyHours` | same | `labourCost.test.ts` (also needs D4) |
| `TimeTrackingClient.fetchAllSites` | `src/integrations/timeTrackingClient.ts` | `timeTrackingClient.test.ts`, `ingestion.test.ts` |
| `validateRawRecord`, `deduplicateEntries` | `src/pipelines/timesheetIngestion.ts` | `ingestion.test.ts` |
| Assignment business rules | `src/services/assignmentService.ts` | `assignmentService.test.ts` |
| Budget warning | `frontend/components/ProjectLabourTable.tsx` | `ProjectLabourTable.test.tsx` |
| `project_assignments`, equipment tables | `database/schema.sql` | Review / `npm run db` |
| `labour_cost_by_project`, `employees_over_40_hours_per_week` | `database/queries.sql` | `npm run db` |

## 8. Competency areas and rubric

Score each area 1-4. Not every area will be covered in depth. Mark it "not observed" rather than guessing.

| Area | 1 - Below | 2 - Developing | 3 - Meets (intermediate) | 4 - Strong |
|---|---|---|---|---|
| Requirements | Starts coding immediately | Asks a few surface questions | States assumptions, asks about edge cases (overtime, duplicates, failures) | Frames trade-offs and pushes back on ambiguous rules |
| Data modelling | Cannot identify entities or keys | Correct entities, weak keys/constraints | Junction table with composite PK, FKs, sensible types, spots 3+ schema issues | Discusses temporal modelling, exclusion constraints, normalisation trade-offs |
| TypeScript | Fights the type system, uses `any` | Works but loose types | Strict types, discriminated unions, narrowing, clear signatures | Designs types to make invalid states unrepresentable |
| Array methods / JS fluency | Loops with errors, mutates inputs | Correct but verbose | Idiomatic `map`/`filter`/`reduce`/`find`, `Map`/`Set`, no hidden mutation | Chooses data structures for complexity deliberately |
| Async / promises | Misses `await` or confuses sequencing | Uses `Promise.all` but loses partial results | `allSettled` or caught `all`, maps results to inputs, knows that `fetch` does not reject on 4xx/5xx | Timeouts, bounded concurrency, retries and idempotency unprompted |
| Data validation and pipelines | Validates only the happy path | Some rules, stops at first error | All rules, collects errors, O(n) dedupe, numeric-string edge cases | Raises quarantine, natural-key duplicates, observability |
| SQL | Cannot write a join plus aggregate | Inner join only, confuses WHERE/HAVING | LEFT JOIN with COALESCE, GROUP BY/HAVING, diagnoses the outer-join filter bug | Indexes, EXPLAIN, window functions, set-based thinking |
| Transactions and concurrency | Unaware of races | Recognises the race only when prompted | Explains check-then-act, transaction boundaries, row locking | Compares isolation levels, constraints vs locks, retry semantics |
| React | Cannot follow the component | Fixes the bug with guidance | Fixes the total, adds the warning, explains `key` | Discusses data fetching, state ownership and accessibility |
| Testing and debugging | Guesses and edits randomly | Reads failures but not systematically | Reproduces, isolates, fixes and re-runs; reads the test as spec | Proposes missing tests and contract tests |
| Communication | Silent or unclear | Explains when asked | Thinks aloud, structured explanations | Teaches. Summarises trade-offs crisply |

**Overall guidance for an intermediate role:** mostly 3s with no 1s in data modelling, async or SQL is a strong signal. Several 2s with good coachability (improves after a hint) is a borderline-positive result for a guided session.

## 9. Reference solutions and reasoning

All files are in `reference-solution/` with the same relative paths as the candidate project. To verify:

```bash
# from the repository root, in a throw-away copy:
cp -r 01-guided-interview /tmp/verify01
cp -r interviewer-only/01-guided-interview/reference-solution/. /tmp/verify01/
cd /tmp/verify01 && npm test && npm run db && npm start
```

Key reasoning (also commented inline in the reference files):
- **`fetchAllSites`:** `Promise.allSettled` keeps partial results. Results are mapped back to site ids by index. The reason includes the status from a typed error.
- **`validateRawRecord`:** collects all errors. `parseMinutes` treats `null`, `''` and `NaN` as missing. Dates are checked with `isIsoDate` and then compared with `today` as strings.
- **`deduplicateEntries`:** a `Map` keyed by id keeps the latest `Date.parse(updatedAt)`, which is O(n).
- **`getProjectLabourSummary`:** costs each entry, not the total, because overtime is per entry. Lines are sorted by cost descending.
- **`findEmployeesOverWeeklyHours`:** groups by `employeeId|weekStart` across all projects.
- **Assignment rules:** validation is ordered from cheapest to most expensive. Overlap is computed with open-ended handling. The inline comment covers the transaction and locking requirement.
- **Component:** uses `summary.totalCost`, a conditional `role="alert"` warning and stable keys.
- **SQL:** see the comments in `reference-solution/database/queries.sql` (expected outputs included).
