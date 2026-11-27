-- Reporting queries. Each query starts with a "-- name:" line.
-- Run all:   npm run db
-- Run one:   npm run db -- labour_cost_by_project

-- name: employees_on_project
-- Employees who have logged time on the Highway 7 project.
SELECT DISTINCT e.employee_id, e.full_name, e.trade
FROM employees e
JOIN timesheet_entries t ON t.employee_id = e.employee_id
JOIN projects p ON p.project_id = t.project_id
WHERE p.project_code = 'HWY7-BRIDGE'
ORDER BY e.full_name;

-- name: labour_cost_by_project
-- TODO: total hours and labour cost (hours x hourly rate) for every project.


-- name: employees_over_40_hours_per_week
-- TODO: employees who logged more than 40 hours in a single week, with the week and total hours.


-- name: project_hours_by_trade
-- Hours by trade for every project, used by the planning dashboard.
-- Reported issue: projects with no hours logged yet do not appear in the output.
SELECT p.project_code, e.trade, COUNT(*) AS entry_count, SUM(t.hours) AS total_hours
FROM projects p
LEFT JOIN timesheet_entries t ON t.project_id = p.project_id
LEFT JOIN employees e ON e.employee_id = t.employee_id
WHERE e.active = TRUE
GROUP BY p.project_code, e.trade
ORDER BY p.project_code, e.trade;
