-- REFERENCE SCHEMA (interviewer only)
-- One defensible design. Changes from the starter schema are marked "CHANGED" / "NEW".
-- Still loads the starter seed.sql unchanged (clients are seeded separately below).

CREATE TABLE employees (
  employee_id      VARCHAR(10)   PRIMARY KEY,
  full_name        TEXT          NOT NULL,
  email            TEXT          NOT NULL UNIQUE,                                  -- CHANGED: unique
  trade            TEXT          NOT NULL
                   CHECK (trade IN ('CARPENTER','ELECTRICIAN','PLUMBER','LABOURER','OPERATOR','SITE_MANAGER')),
  employment_type  TEXT          NOT NULL
                   CHECK (employment_type IN ('FULL_TIME','APPRENTICE','CONTRACTOR')),
  hourly_rate      NUMERIC(8, 2) NOT NULL CHECK (hourly_rate > 0),                -- CHANGED: REAL -> NUMERIC (money)
  active           BOOLEAN       NOT NULL DEFAULT TRUE
);

-- NEW: client details moved out of projects (they repeated for every project of the same client).
CREATE TABLE clients (
  client_id      SERIAL PRIMARY KEY,
  name           TEXT NOT NULL UNIQUE,
  contact_name   TEXT,
  contact_email  TEXT
);

CREATE TABLE projects (
  project_id     VARCHAR(10)    PRIMARY KEY,
  project_code   TEXT           NOT NULL UNIQUE,                                  -- CHANGED: natural key used by integrations
  name           TEXT           NOT NULL,
  site_id        TEXT           NOT NULL,
  status         TEXT           NOT NULL CHECK (status IN ('PLANNED','ACTIVE','ON_HOLD','COMPLETE')),
  labour_budget  NUMERIC(12, 2) NOT NULL CHECK (labour_budget >= 0),
  start_date     DATE           NOT NULL,
  end_date       DATE,
  client_id      INTEGER        REFERENCES clients (client_id),
  -- Kept only so the starter seed.sql still loads; a real migration would backfill client_id and drop these.
  client_name           TEXT,
  client_contact_name   TEXT,
  client_contact_email  TEXT,
  CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE timesheet_entries (
  entry_id     TEXT          PRIMARY KEY,                                         -- id from the source system
  employee_id  VARCHAR(10)   NOT NULL REFERENCES employees (employee_id),
  project_id   VARCHAR(10)   NOT NULL REFERENCES projects (project_id),           -- CHANGED: missing FK
  work_date    DATE          NOT NULL,
  hours        NUMERIC(5, 2) NOT NULL CHECK (hours > 0 AND hours <= 16),
  source       TEXT          NOT NULL CHECK (source IN ('SITE_KIOSK','MOBILE_APP')),
  updated_at   TIMESTAMPTZ   NOT NULL
);
CREATE INDEX timesheet_entries_project_date_idx  ON timesheet_entries (project_id, work_date);
CREATE INDEX timesheet_entries_employee_date_idx ON timesheet_entries (employee_id, work_date);

-- NEW: many-to-many between employees and projects, with attributes of the relationship.
CREATE TABLE project_assignments (
  employee_id         VARCHAR(10) NOT NULL REFERENCES employees (employee_id),
  project_id          VARCHAR(10) NOT NULL REFERENCES projects (project_id),
  role                TEXT        NOT NULL,
  allocation_percent  SMALLINT    NOT NULL CHECK (allocation_percent BETWEEN 1 AND 100),
  start_date          DATE        NOT NULL,
  end_date            DATE,
  PRIMARY KEY (employee_id, project_id),                                         -- composite key
  CHECK (end_date IS NULL OR end_date >= start_date)
);
-- Discussion: if an employee can leave and rejoin a project, (employee_id, project_id) is no longer
-- unique; use a surrogate key or (employee_id, project_id, start_date).
-- The 100% allocation rule spans rows, so CHECK cannot enforce it: use a transaction + row lock,
-- SERIALIZABLE isolation, or a trigger.

-- NEW: equipment, and allocation history rather than a single "current project" column.
CREATE TABLE equipment (
  equipment_id  VARCHAR(10)   PRIMARY KEY,
  asset_tag     TEXT          NOT NULL UNIQUE,
  category      TEXT          NOT NULL CHECK (category IN ('EXCAVATOR','LOADER','CRANE','GENERATOR','TELEHANDLER')),
  hourly_cost   NUMERIC(8, 2) NOT NULL CHECK (hourly_cost >= 0)
);

CREATE TABLE equipment_allocations (
  allocation_id  SERIAL      PRIMARY KEY,
  equipment_id   VARCHAR(10) NOT NULL REFERENCES equipment (equipment_id),
  project_id     VARCHAR(10) NOT NULL REFERENCES projects (project_id),
  start_date     DATE        NOT NULL,
  end_date       DATE,
  CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE INDEX equipment_allocations_equipment_idx ON equipment_allocations (equipment_id, start_date);
-- Preventing overlapping allocations of the same unit at the database level:
--   CREATE EXTENSION btree_gist;
--   ALTER TABLE equipment_allocations ADD CONSTRAINT no_double_allocation
--     EXCLUDE USING gist (equipment_id WITH =, daterange(start_date, end_date, '[]') WITH &&);
