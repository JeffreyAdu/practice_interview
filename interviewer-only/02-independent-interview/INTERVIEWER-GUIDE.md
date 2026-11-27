# INTERVIEWER ONLY - Independent Technical Assessment (Equipment Scheduling and Maintenance)

> Do not share this file, or anything else in `interviewer-only/`, with the candidate.
> The candidate project is `02-independent-interview/`. Reference implementations are in `./reference-solution/`, laid out with the same paths as the candidate project.

---

## 1. Business scenario

**Ridgeline Civil** shares seven heavy-equipment units across projects P-100, P-200 and P-300:

| Unit | Asset tag | Category | Status | Notes in fixtures |
|---|---|---|---|---|
| EQ-101 | CAV-EX-201 | Excavator | IN_SERVICE | Booked 03-02 to 03-13 and 03-23 to 04-03; a cancelled booking 03-16 to 03-20; planned service 03-19 to 03-20 |
| EQ-102 | CAV-EX-202 | Excavator | IN_SERVICE | Overdue for service. Telematics returns **500** |
| EQ-103 | CAV-CR-310 | Crane | IN_SERVICE | Telematics reading is **lower** than stored (meter regression) |
| EQ-104 | CAV-LD-415 | Loader | OUT_OF_SERVICE | Repair in progress. Telematics reading is **older** than stored (stale) |
| EQ-105 | CAV-TH-520 | Telehandler | IN_SERVICE | Exactly 90% through its interval (due soon) |
| EQ-106 | CAV-GN-610 | Generator | RETIRED | Must not be booked or synced |
| EQ-107 | CAV-EX-203 | Excavator | IN_SERVICE | New. Not registered with telematics (**404**) |

Date ranges are **inclusive calendar days**. This is stated in `src/types` and in a comment in `src/utils/dateRange.ts`.

## 2. What this assessment measures

This session checks whether the guided-session skills **transfer** to a new domain with less help:

| Guided session (workforce) | This assessment (equipment) |
|---|---|
| Designing new tables, M:N junction | Reviewing an existing schema, a temporal and append-only readings table, DB-level overlap prevention |
| `fetchAllSites` with partial failure | `syncEngineHours` with partial failure plus business rules on each result |
| Validation and dedupe rules | Stale/regression rules, status filtering |
| Overtime arithmetic defect | Inclusive date-range boundary defect |
| WHERE vs HAVING, LEFT JOIN filter bug | Off-by-one date arithmetic, month clipping, self-join, LEFT JOIN plus HAVING |
| Assignment race condition | Double-booking race condition |

Give less guidance than in the guided session. Answer clarifying questions, but do not suggest approaches unless the candidate is stuck for more than 3-4 minutes. Note when you gave a hint.

## 3. Before the session

```bash
cd 02-independent-interview
npm install
npm run typecheck   # clean
npm test            # expected starting state: 12 passed, 15 failed (27 total)
npm start           # runs; each unfinished step prints "FAILED  TODO: ..."
npm run db          # runs; two queries print "(not written yet)"
```

All 15 failures are intentional (`TODO` errors or the planted defect). With the reference files copied over the project, all 27 tests pass.

## 4. Timing (core = 57 minutes)

| Time | Task | Tests that should turn green |
|---|---|---|
| 0-3 | Orientation: candidate reads the README, runs `npm test` | - |
| 3-11 | **Task 1:** schema review and design | - (discussion plus `npm run db`) |
| 11-16 | **Task 2:** debug the failing `rangesOverlap` test | `dateRange.test.ts` (1) |
| 16-26 | **Task 3:** implement `findConflicts` | `bookingService.test.ts` (7) |
| 26-40 | **Task 4:** implement `syncEngineHours` | `telematics.test.ts` (5) |
| 40-50 | **Task 5:** SQL. Fix `equipment_utilisation_march`, then write `overlapping_bookings` | - (`npm run db`) |
| 50-57 | **Task 6:** production reliability discussion | - |
| 57-60 | Candidate questions | - |

**Calibration:** a solid intermediate candidate completes Tasks 2-4 (13 tests), does one SQL query well and holds a good Task 6 discussion. Finishing everything, plus an optional follow-up, is a strong result. If the candidate falls behind, cut Task 5 to a single query or discuss it verbally. Do not cut Task 6.

---

## 5. Tasks

### Task 1 - Schema review and design (8 min)

**Prompt:** "Open `database/schema.sql`. This is what was migrated from the spreadsheets. What would you change, and how would you store the engine-hour readings we receive from telematics?"

**Issues to listen for:**
- No `CHECK (end_date >= start_date)` on bookings or maintenance.
- Free-text `status`, `category` and `maintenance_type` (use CHECK, a lookup table or an ENUM).
- **Nothing prevents double-booking at the database level.** The strong answer is a Postgres `EXCLUDE USING gist (equipment_id WITH =, daterange(start_date, end_date, '[]') WITH &&) WHERE (status <> 'CANCELLED')` with `btree_gist`. An acceptable answer is a transaction with `SELECT ... FOR UPDATE` on the equipment row.
- No index on `(equipment_id, start_date, end_date)`.
- `maintenance_records` mixes planned windows with service history. A completed service with a NULL `engine_hours_at_service` is possible.
- Readings table: append-only, keyed by unit, with `recorded_at` vs `received_at`, source, accepted/rejected flag, a unique key for idempotent re-ingestion, and an index for "latest reading". Then: "Do we keep `equipment.engine_hours`?" (A denormalised cache is a fair choice if they can explain the trade-off.)

**Follow-up:** "The seed data already contains overlapping bookings. How do you introduce the exclusion constraint safely?" (Exclusion constraints cannot be added as `NOT VALID`, so the existing data must be clean first. Detect the overlaps with Task 5's `overlapping_bookings` query, have the project owners resolve them, then add the constraint. It takes a lock while it validates, so run it in a quiet window.)

### Task 2 - Debug `rangesOverlap` (5 min)

**Prompt:** "One `dateRange` test fails. Find and fix the cause."
- Defect: `a.start < b.end && b.start < a.end` is correct for half-open ranges. For **inclusive** ranges it must be `<=`.
- Look for: reading the test name and the type docs, reasoning with a concrete example, and confirming that the "back-to-back ranges" test still passes after the fix.
- Ask: "Why are ISO date strings safe to compare with `<=`?" (Fixed-width, big-endian format.) "When would you prefer half-open ranges?" (Timestamps and hourly bookings. They compose without gaps or overlaps.)

### Task 3 - Implement `findConflicts` (10 min)

**Prompt:** "Implement `findConflicts` in `src/services/availability.ts`. `BookingService.requestBooking` already uses it." If asked, give these rules:
- Return **every** conflict, not just the first.
- `CANCELLED` bookings never conflict. `TENTATIVE` and `CONFIRMED` bookings do.
- Maintenance windows that are `PLANNED` or `IN_PROGRESS` block the equipment. `COMPLETED` and `CANCELLED` do not.
- Use the `Conflict` discriminated union in `src/types`.

**What to look for:** `filter` then `map` into the union with correct literal `kind` values (watch for widening, e.g. annotating `Conflict[]`); reuse of `rangesOverlap`; no mutation.

**Follow-ups:**
- "A manager wants to move an existing booking to new dates. What changes?" (Exclude the booking's own id. Add an `excludeBookingId` parameter.)
- "Should a TENTATIVE booking block a CONFIRMED request?" (A business question. Possible answers: a priority rule, or a tentative-hold expiry.)

### Task 4 - Implement `syncEngineHours` (14 min)

**Prompt:** "Implement `syncEngineHours` in `src/pipelines/telematicsSync.ts`. It pulls the latest engine hours for the fleet and updates our records." Give these rules when asked, or after 2 minutes:
1. Do not request readings for `RETIRED` equipment.
2. Request readings **concurrently**.
3. If the API fails for a unit, record it in `failed` with a reason and carry on with the others.
4. If the reading's `recordedAt` is not newer than the stored `engineHoursRecordedAt`, skip it as `STALE_READING`. Check this first. A null stored timestamp means any reading is newer.
5. If the reading's `engineHours` is lower than the stored value, skip it as `METER_REGRESSION`. Do not change the stored value.
6. Otherwise update `engineHours` and `engineHoursRecordedAt` and add the unit to `updated`.

**Expected result:** updated EQ-101 and EQ-105; skipped EQ-103 (METER_REGRESSION) and EQ-104 (STALE_READING); failed EQ-102 (500) and EQ-107 (404); 6 API calls.

**What to look for:** `Promise.allSettled` (transferred from the guided session) with results mapped back by index; `unknown` reason handling; timestamps compared with `Date.parse` or ISO strings; a save through the repository rather than mutating the fetched object (the repository returns copies).

**Follow-ups:**
- "500 units. The provider allows 10 requests per second." (Bounded concurrency, rate limiting, `Retry-After`, backoff.)
- "404 for a brand-new unit: is that a failure?" (Arguably not. It might be a 'not registered' status that needs a different alert.)
- "The sync runs on two servers at once. Can a newer reading be overwritten by an older one?" (Yes, through a lost update. Use a conditional `UPDATE ... WHERE recorded_at < $new` or optimistic concurrency with a version column.)
- "Why keep rejected readings?" (Audit, diagnosing a replaced ECU, and support conversations with the OEM.)

### Task 5 - SQL (10 min)

Run `npm run db`.

**5a. Debug `equipment_utilisation_march`:** "The numbers do not match the booking calendar."
- Bug 1: `end_date - start_date` drops a day for inclusive ranges, so the single-day booking for CAV-EX-202 shows 0. Add `+ 1`.
- Bug 2: bookings crossing a month boundary are not clipped to March. Use `LEAST(end, '2026-03-31') - GREATEST(start, '2026-03-01') + 1`.
- **Gotcha worth probing:** Postgres `LEAST`/`GREATEST` ignore NULLs. After a naive clipping fix, units with **no** bookings show 31 days. A candidate who runs the query and catches this shows good verification habits. The fix is `FILTER (WHERE b.booking_id IS NOT NULL)` or a `CASE`.
- Expected: CAV-CR-310 24, CAV-EX-201 21, CAV-TH-520 7, CAV-EX-202 1, others 0.
- Ask: "Why is CAV-CR-310 at 24 days when it can only be on site once a day?" (Overlapping legacy bookings are double-counted, which leads into 5b. `generate_series` over distinct days fixes it.)

**5b. Write `overlapping_bookings`:** pairs of non-cancelled bookings that double-book the same unit.
- Expect a self-join on `equipment_id`, `a.booking_id < b.booking_id` (each pair once, no self-match), an inclusive overlap predicate, and cancelled bookings excluded.
- Expected: (B-4990, B-5004) on CAV-CR-310 and (B-5001, B-5008) on CAV-EX-201. The second pair shares only 2026-03-13, so it tests the boundary again.

**Optional 5c. `equipment_due_for_service`:** LEFT JOIN to completed scheduled services, `MAX`, `COALESCE` for never-serviced units, `HAVING`. Expected: CAV-EX-202 620, CAV-EX-203 512, CAV-LD-415 500.

### Task 6 - Production reliability discussion (7 min)

Pick 3-4:
1. **Double booking under concurrency.** "Two project managers request EQ-101 for overlapping dates at the same moment. Walk through `requestBooking`." Look for check-then-act, a transaction, `SELECT ... FOR UPDATE` on the equipment row, or the exclusion constraint as the final safety net, mapping the constraint violation (SQLSTATE 23P01) to a `CONFLICT` response.
2. **Idempotency.** "The client times out and retries the booking request. What happens?" (A duplicate booking. Use an idempotency key stored with a unique constraint.)
3. **Telematics provider outage for 6 hours.** Look for retries with backoff, a circuit breaker, a stale-data indicator on the dashboard, alerts, and not blocking bookings.
4. **Observability.** Metrics (sync success rate, readings rejected by reason, age of the latest reading per unit), structured logs with the equipment id, and alerts on overdue units still booked.
5. **Scheduling the sync.** Cron vs queue, overlapping runs, leader election or a lock, and backfill.
6. **Foundry mapping.** Telematics arrives through a data connection into a raw dataset. A transform applies the stale/regression rules. The ontology has Equipment, Booking and MaintenanceWindow objects. A booking Action has validation (the conflict check). A Workshop app shows the schedule.

---

## 6. Optional follow-ups (only if core tasks are finished)

| Follow-up | Where | Reference |
|---|---|---|
| Implement `getMaintenanceDue`: exclude RETIRED; `hoursSince = engineHours - lastServiceEngineHours`; OVERDUE if `>= interval`, DUE_SOON if `>= 90%`; return only non-OK units, most urgent (highest fraction used) first | `src/services/maintenanceService.ts`, `tests/maintenance.test.ts` (2 tests) | `reference-solution/src/services/maintenanceService.ts` |
| Block booking of units that are, or will be, overdue for service. Discuss how you would forecast engine hours. | `bookingService.ts` | Discussion |
| React: show a "Conflict" badge on bookings in `EquipmentBookingList` that overlap another active booking. Write a test for it. | `frontend/components/EquipmentBookingList.tsx` | `reference-solution/frontend/components/EquipmentBookingList.tsx` |
| Add a timeout (`AbortSignal.timeout`) and a retry with backoff to `TelematicsClient` | `src/integrations/telematicsClient.ts` | Discussion |
| Bounded concurrency (at most N in flight) for the sync, verified with `mockFetch.maxConcurrentRequests` | `telematicsSync.ts` | Discussion |
| Reschedule an existing booking (exclude itself from conflicts) | `availability.ts`, `bookingService.ts` | Discussion |
| Write the readings table and an `INSERT ... ON CONFLICT DO NOTHING` | `database/schema.sql` | `reference-solution/database/schema.sql` |

## 7. Defects and incomplete functionality (candidate project)

| Item | Type | Location | Detected by |
|---|---|---|---|
| `rangesOverlap` uses `<` for inclusive ranges | Defect | `src/utils/dateRange.ts` | `dateRange.test.ts`, then the boundary test in `bookingService.test.ts` |
| `equipment_utilisation_march`: off-by-one, no month clipping | Defect | `database/queries.sql` | `npm run db` |
| No DB-level overlap protection, missing CHECKs | Design gap | `database/schema.sql` | Review |
| Check-then-act race in `requestBooking` | Design gap | `src/services/bookingService.ts` | Discussion |
| `findConflicts` | TODO | `src/services/availability.ts` | `bookingService.test.ts` |
| `syncEngineHours` | TODO | `src/pipelines/telematicsSync.ts` | `telematics.test.ts` |
| `getMaintenanceDue` | TODO (optional) | `src/services/maintenanceService.ts` | `maintenance.test.ts` |
| `overlapping_bookings`, `equipment_due_for_service` | TODO | `database/queries.sql` | `npm run db` |

## 8. Assessment rubric

Score 1-4 per area. Weighting reflects a systems-design-focused interview.

| Area (weight) | 1 | 2 | 3 (meets) | 4 (strong) |
|---|---|---|---|---|
| Data modelling (15%) | Misses obvious gaps | Finds CHECK/index gaps only | Identifies the double-booking gap, designs a sensible readings table | Exclusion constraint, idempotent ingestion key, safe migration plan |
| Debugging (10%) | Random edits | Fixes with a hint | Finds the boundary bug from the test name and semantics, verifies no regressions | Explains inclusive vs half-open trade-offs |
| TypeScript business logic (20%) | Does not compile or uses `any` | Works, loose types | Correct discriminated union, clean filter/map, status rules right | Anticipates reschedule and priority rules |
| Async and integration (20%) | Sequential awaits that abort on the first error | Concurrent but loses failures | `allSettled`, correct per-unit outcomes, stale before regression | Raises rate limits, timeouts, lost-update protection unprompted |
| SQL (15%) | Cannot aggregate correctly | Fixes the off-by-one only | Fixes utilisation and writes a correct self-join | Catches the LEAST/NULL gotcha, mentions daterange operators or distinct-day counting |
| Production reliability (15%) | No awareness | Generic answers ("add logging") | Concrete race and idempotency remedies, sensible failure handling | Prioritised, quantified design with monitoring and runbook thinking |
| Communication and prioritisation (5%) | Silent, stuck | Explains when asked | Thinks aloud, manages time, asks targeted questions | Negotiates scope, makes trade-offs explicit |

**Indicative outcome:** a weighted average of 2.8 or above with no 1s is a hire signal for an intermediate role. Record whether hints were needed.

## 9. Reference solutions and reasoning

Files in `reference-solution/` mirror the candidate project:

| File | Reasoning |
|---|---|
| `src/utils/dateRange.ts` | `<=` on both comparisons for inclusive ranges |
| `src/services/availability.ts` | Two filter/map chains into the `Conflict` union; status sets make the blocking rules explicit |
| `src/pipelines/telematicsSync.ts` | Filter out retired units; `allSettled`; a pure `decide()` keeps the rules testable; stale before regression; save a copy; comments on rate limiting and the conditional update |
| `src/services/maintenanceService.ts` | Pure function; ratio-based sort |
| `frontend/components/EquipmentBookingList.tsx` | Optional conflict badge (pairwise O(n²) is fine for one unit's bookings) |
| `database/schema.sql` | CHECKs, indexes, the commented exclusion constraint (seed contains overlaps), `engine_hour_readings` |
| `database/queries.sql` | All four queries with expected output and the LEAST/NULL gotcha |

To verify:

```bash
cp -r 02-independent-interview /tmp/verify02
cp -r interviewer-only/02-independent-interview/reference-solution/. /tmp/verify02/
cd /tmp/verify02 && npm test && npm run db && npm start
```
