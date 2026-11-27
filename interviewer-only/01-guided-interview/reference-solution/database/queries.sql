-- REFERENCE QUERIES (interviewer only)

-- name: employees_on_project
SELECT DISTINCT e.employee_id, e.full_name, e.trade
FROM employees e
JOIN timesheet_entries t ON t.employee_id = e.employee_id
JOIN projects p ON p.project_id = t.project_id
WHERE p.project_code = 'HWY7-BRIDGE'
ORDER BY e.full_name;

-- name: labour_cost_by_project
-- LEFT JOIN keeps projects with no time logged; COALESCE turns their NULL sums into 0.
-- Simple cost (no overtime). Expected: HWY7-BRIDGE 126.00 h / 6,444.00; RIV-TOWER 34.50 h / 1,394.00;
-- HBR-WAREHOUSE and ELM-SCHOOL 0 / 0.
SELECT p.project_code,
       p.labour_budget,
       COALESCE(SUM(t.hours), 0)                                  AS total_hours,
       COALESCE(ROUND(SUM(t.hours * e.hourly_rate::numeric), 2), 0) AS labour_cost
FROM projects p
LEFT JOIN timesheet_entries t ON t.project_id = p.project_id
LEFT JOIN employees e ON e.employee_id = t.employee_id
GROUP BY p.project_id, p.project_code, p.labour_budget
ORDER BY labour_cost DESC, p.project_code;

-- name: employees_over_40_hours_per_week
-- date_trunc('week') returns the Monday (ISO week). Hours across ALL projects count.
-- Expected: Amara Okafor 44, Daniel Kowalski 44 (only because Sunday 2026-03-15 belongs to the week of 03-09).
SELECT e.employee_id,
       e.full_name,
       date_trunc('week', t.work_date)::date AS week_start,
       SUM(t.hours)                          AS total_hours
FROM timesheet_entries t
JOIN employees e ON e.employee_id = t.employee_id
GROUP BY e.employee_id, e.full_name, date_trunc('week', t.work_date)
HAVING SUM(t.hours) > 40
ORDER BY total_hours DESC, e.full_name;

-- name: project_hours_by_trade
-- FIX 1: the filter on e.active moved from WHERE into the JOIN condition. In WHERE it rejects the
--        NULL-extended rows produced by the LEFT JOIN, turning it into an inner join.
-- FIX 2: COUNT(t.entry_id) instead of COUNT(*), so a project with no entries reports 0, not 1.
-- Also note: with the join-condition version, entries by inactive employees appear with trade NULL;
-- whether inactive employees' historical hours should be excluded at all is a business question.
SELECT p.project_code, e.trade, COUNT(t.entry_id) AS entry_count, COALESCE(SUM(t.hours), 0) AS total_hours
FROM projects p
LEFT JOIN timesheet_entries t ON t.project_id = p.project_id
LEFT JOIN employees e ON e.employee_id = t.employee_id AND e.active = TRUE
GROUP BY p.project_code, e.trade
ORDER BY p.project_code, e.trade;
-- Cleaner alternative: join employees with an INNER JOIN inside a subquery/CTE of active entries,
-- then LEFT JOIN projects to that result.
