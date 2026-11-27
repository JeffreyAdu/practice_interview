-- REFERENCE QUERIES (interviewer only)

-- name: upcoming_bookings
SELECT b.booking_id, e.asset_tag, p.project_code, b.start_date, b.end_date, b.status
FROM equipment_bookings b
JOIN equipment e ON e.equipment_id = b.equipment_id
JOIN projects p ON p.project_id = b.project_id
WHERE b.status <> 'CANCELLED'
  AND b.end_date >= DATE '2026-03-16'
ORDER BY b.start_date, e.asset_tag;

-- name: equipment_utilisation_march
-- FIX 1: date subtraction excludes the end day; inclusive ranges need + 1 (single-day booking = 1 day).
-- FIX 2: clip each booking to March with GREATEST/LEAST, otherwise bookings spanning month ends
--        count days outside the month.
-- GOTCHA: PostgreSQL's LEAST/GREATEST ignore NULLs, so for units with no bookings
--          LEAST(NULL, '2026-03-31') - GREATEST(NULL, '2026-03-01') + 1 = 31. The FILTER (or a CASE on
--          b.booking_id IS NOT NULL) prevents unbooked units showing 31 days.
-- Expected: CAV-CR-310 24, CAV-EX-201 21, CAV-TH-520 7, CAV-EX-202 1, others 0.
-- Follow-up: CAV-CR-310's 24 days double-counts the overlap between B-4990 and B-5004 (see the next
-- query). Counting distinct days via generate_series(...) avoids that.
SELECT e.asset_tag,
       e.category,
       COALESCE(
         SUM(LEAST(b.end_date, DATE '2026-03-31') - GREATEST(b.start_date, DATE '2026-03-01') + 1)
           FILTER (WHERE b.booking_id IS NOT NULL),
         0) AS booked_days
FROM equipment e
LEFT JOIN equipment_bookings b
  ON b.equipment_id = e.equipment_id
 AND b.status = 'CONFIRMED'
 AND b.start_date <= DATE '2026-03-31'
 AND b.end_date >= DATE '2026-03-01'
GROUP BY e.asset_tag, e.category
ORDER BY booked_days DESC, e.asset_tag;

-- name: overlapping_bookings
-- Self-join; a.booking_id < b.booking_id reports each pair once and excludes a row matching itself.
-- Inclusive ranges overlap when a.start <= b.end AND b.start <= a.end.
-- Expected: (B-4990, B-5004) on CAV-CR-310 and (B-5001, B-5008) on CAV-EX-201 (they share 2026-03-13).
SELECT e.asset_tag,
       a.booking_id AS booking_a, a.start_date AS a_start, a.end_date AS a_end, a.status AS a_status,
       b.booking_id AS booking_b, b.start_date AS b_start, b.end_date AS b_end, b.status AS b_status
FROM equipment_bookings a
JOIN equipment_bookings b
  ON b.equipment_id = a.equipment_id
 AND a.booking_id < b.booking_id
 AND a.start_date <= b.end_date
 AND b.start_date <= a.end_date
JOIN equipment e ON e.equipment_id = a.equipment_id
WHERE a.status <> 'CANCELLED'
  AND b.status <> 'CANCELLED'
ORDER BY e.asset_tag, a.booking_id;
-- Postgres alternative: daterange(a.start_date, a.end_date, '[]') && daterange(b.start_date, b.end_date, '[]')

-- name: equipment_due_for_service
-- LEFT JOIN so never-serviced units (CAV-EX-203) are included, COALESCE treats them as serviced at 0 h.
-- Join condition (not WHERE) carries the type/status filter so the LEFT JOIN is preserved.
-- Expected: CAV-EX-202 620, CAV-EX-203 512, CAV-LD-415 500. (CAV-GN-610 is retired; CAV-EX-201 uses its
-- latest service at 4500, not the older 4000.)
SELECT e.asset_tag,
       e.status,
       e.engine_hours,
       COALESCE(MAX(m.engine_hours_at_service), 0)                  AS last_service_hours,
       e.engine_hours - COALESCE(MAX(m.engine_hours_at_service), 0) AS hours_since_service,
       e.service_interval_hours
FROM equipment e
LEFT JOIN maintenance_records m
  ON m.equipment_id = e.equipment_id
 AND m.maintenance_type = 'SCHEDULED_SERVICE'
 AND m.status = 'COMPLETED'
WHERE e.status <> 'RETIRED'
GROUP BY e.equipment_id, e.asset_tag, e.status, e.engine_hours, e.service_interval_hours
HAVING e.engine_hours - COALESCE(MAX(m.engine_hours_at_service), 0) >= e.service_interval_hours
ORDER BY hours_since_service DESC;
