-- Workforce management schema (PostgreSQL)
-- Applied by `npm run db` against an in-memory PostgreSQL instance (PGlite).

CREATE TABLE employees (
  employee_id      VARCHAR(10) PRIMARY KEY,
  full_name        TEXT        NOT NULL,
  email            TEXT        NOT NULL,
  trade            TEXT        NOT NULL,
  employment_type  TEXT        NOT NULL,
  hourly_rate      REAL        NOT NULL,
  active           BOOLEAN     NOT NULL DEFAULT TRUE
);

CREATE TABLE projects (
  project_id            VARCHAR(10)    PRIMARY KEY,
  project_code          TEXT           NOT NULL,
  name                  TEXT           NOT NULL,
  site_id               TEXT           NOT NULL,
  status                TEXT           NOT NULL,
  labour_budget         NUMERIC(12, 2) NOT NULL,
  start_date            DATE           NOT NULL,
  end_date              DATE,
  client_name           TEXT,
  client_contact_name   TEXT,
  client_contact_email  TEXT
);

CREATE TABLE timesheet_entries (
  entry_id     TEXT          PRIMARY KEY,
  employee_id  VARCHAR(10)   NOT NULL REFERENCES employees (employee_id),
  project_id   VARCHAR(10)   NOT NULL,
  work_date    DATE          NOT NULL,
  hours        NUMERIC(5, 2) NOT NULL,
  source       TEXT          NOT NULL,
  updated_at   TIMESTAMPTZ   NOT NULL
);

-- TODO: employee assignments to projects

-- TODO: equipment and its allocation to projects
