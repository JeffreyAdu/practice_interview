-- Equipment scheduling and maintenance schema (PostgreSQL)
-- Applied by `npm run db` against an in-memory PostgreSQL instance (PGlite).

CREATE TABLE projects (
  project_id    VARCHAR(10) PRIMARY KEY,
  project_code  TEXT        NOT NULL UNIQUE,
  name          TEXT        NOT NULL
);

CREATE TABLE equipment (
  equipment_id            VARCHAR(10)    PRIMARY KEY,
  asset_tag               TEXT           NOT NULL UNIQUE,
  category                TEXT           NOT NULL,
  model                   TEXT           NOT NULL,
  status                  TEXT           NOT NULL,
  engine_hours            NUMERIC(10, 1) NOT NULL,
  service_interval_hours  INTEGER        NOT NULL
);

CREATE TABLE equipment_bookings (
  booking_id    VARCHAR(10) PRIMARY KEY,
  equipment_id  VARCHAR(10) NOT NULL REFERENCES equipment (equipment_id),
  project_id    VARCHAR(10) NOT NULL REFERENCES projects (project_id),
  start_date    DATE        NOT NULL,
  end_date      DATE        NOT NULL,
  status        TEXT        NOT NULL,
  requested_by  TEXT        NOT NULL
);

CREATE TABLE maintenance_records (
  maintenance_id           VARCHAR(10)    PRIMARY KEY,
  equipment_id             VARCHAR(10)    NOT NULL REFERENCES equipment (equipment_id),
  maintenance_type         TEXT           NOT NULL,
  status                   TEXT           NOT NULL,
  start_date               DATE           NOT NULL,
  end_date                 DATE           NOT NULL,
  engine_hours_at_service  NUMERIC(10, 1)
);

-- TODO: engine-hour readings received from the telematics provider
