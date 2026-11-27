-- Reporting queries. Each query starts with a "-- name:" line.
-- Run all:   npm run db
-- Run one:   npm run db -- overlapping_bookings

-- name: upcoming_bookings
-- Confirmed and tentative bookings from 2026-03-16 onwards, with project and equipment details.
SELECT b.booking_id, e.asset_tag, p.project_code, b.start_date, b.end_date, b.status
FROM equipment_bookings b
JOIN equipment e ON e.equipment_id = b.equipment_id
JOIN projects p ON p.project_id = b.project_id
WHERE b.status <> 'CANCELLED'
  AND b.end_date >= DATE '2026-03-16'
ORDER BY b.start_date, e.asset_tag;

-- name: equipment_utilisation_march
-- Days each unit was on confirmed bookings during March 2026.
-- Reported issue: the numbers do not match the booking calendar.
SELECT e.asset_tag, e.category, COALESCE(SUM(b.end_date - b.start_date), 0) AS booked_days
FROM equipment e
LEFT JOIN equipment_bookings b
  ON b.equipment_id = e.equipment_id
 AND b.status = 'CONFIRMED'
 AND b.start_date <= DATE '2026-03-31'
 AND b.end_date >= DATE '2026-03-01'
GROUP BY e.asset_tag, e.category
ORDER BY booked_days DESC, e.asset_tag;

-- name: overlapping_bookings
-- TODO: pairs of bookings that double-book the same equipment.


-- name: equipment_due_for_service
-- TODO: active equipment that has used its full service interval since its last completed scheduled service.
