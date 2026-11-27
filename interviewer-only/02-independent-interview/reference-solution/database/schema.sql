-- REFERENCE SCHEMA (interviewer only)
-- Changes from the starter schema are marked "CHANGED" / "NEW". Still loads the starter seed.sql.

CREATE TABLE projects (
  project_id    VARCHAR(10) PRIMARY KEY,
  project_code  TEXT        NOT NULL UNIQUE,
  name          TEXT        NOT NULL
);

CREATE TABLE equipment (
  equipment_id            VARCHAR(10)    PRIMARY KEY,
  asset_tag               TEXT           NOT NULL UNIQUE,
  category                TEXT           NOT NULL
                          CHECK (category IN ('EXCAVATOR','CRANE','LOADER','TELEHANDLER','GENERATOR')),
  model                   TEXT           NOT NULL,
  status                  TEXT           NOT NULL CHECK (status IN ('IN_SERVICE','OUT_OF_SERVICE','RETIRED')),
  -- Current value kept as a denormalised cache of the latest accepted reading (fast reads for scheduling);
  -- the source of truth is engine_hour_readings.
  engine_hours            NUMERIC(10, 1) NOT NULL CHECK (engine_hours >= 0),
  service_interval_hours  INTEGER        NOT NULL CHECK (service_interval_hours > 0)
);

CREATE TABLE equipment_bookings (
  booking_id    VARCHAR(10) PRIMARY KEY,
  equipment_id  VARCHAR(10) NOT NULL REFERENCES equipment (equipment_id),
  project_id    VARCHAR(10) NOT NULL REFERENCES projects (project_id),
  start_date    DATE        NOT NULL,
  end_date      DATE        NOT NULL,
  status        TEXT        NOT NULL CHECK (status IN ('TENTATIVE','CONFIRMED','CANCELLED')),   -- CHANGED
  requested_by  TEXT        NOT NULL,
  CHECK (end_date >= start_date)                                                                -- CHANGED
);
CREATE INDEX equipment_bookings_equipment_dates_idx ON equipment_bookings (equipment_id, start_date, end_date);

-- Double-booking prevention at the database level (the only protection that survives concurrent requests):
--   CREATE EXTENSION btree_gist;
--   ALTER TABLE equipment_bookings ADD CONSTRAINT equipment_bookings_no_overlap
--     EXCLUDE USING gist (equipment_id WITH =, daterange(start_date, end_date, '[]') WITH &&)
--     WHERE (status <> 'CANCELLED');
-- Not enabled here because seed.sql intentionally contains legacy overlapping rows (B-4990 / B-5004,
-- B-5001 / B-5008). A real migration would first report and resolve them (see overlapping_bookings).
-- Without an exclusion constraint: SELECT ... FROM equipment WHERE equipment_id = $1 FOR UPDATE inside the
-- booking transaction serialises requests for the same unit.

CREATE TABLE maintenance_records (
  maintenance_id           VARCHAR(10)    PRIMARY KEY,
  equipment_id             VARCHAR(10)    NOT NULL REFERENCES equipment (equipment_id),
  maintenance_type         TEXT           NOT NULL CHECK (maintenance_type IN ('SCHEDULED_SERVICE','REPAIR','INSPECTION')),
  status                   TEXT           NOT NULL CHECK (status IN ('PLANNED','IN_PROGRESS','COMPLETED','CANCELLED')),
  start_date               DATE           NOT NULL,
  end_date                 DATE           NOT NULL,
  engine_hours_at_service  NUMERIC(10, 1),
  CHECK (end_date >= start_date),
  -- A completed service must record the meter reading it was done at (drives the next due date).
  CHECK (status <> 'COMPLETED' OR maintenance_type <> 'SCHEDULED_SERVICE' OR engine_hours_at_service IS NOT NULL)
);
CREATE INDEX maintenance_records_equipment_idx ON maintenance_records (equipment_id, start_date);

-- NEW: append-only log of readings from the telematics provider.
CREATE TABLE engine_hour_readings (
  reading_id    BIGSERIAL      PRIMARY KEY,
  equipment_id  VARCHAR(10)    NOT NULL REFERENCES equipment (equipment_id),
  engine_hours  NUMERIC(10, 1) NOT NULL CHECK (engine_hours >= 0),
  recorded_at   TIMESTAMPTZ    NOT NULL,              -- when the machine recorded it
  received_at   TIMESTAMPTZ    NOT NULL DEFAULT now(), -- when we ingested it
  source        TEXT           NOT NULL,
  accepted      BOOLEAN        NOT NULL,              -- false for stale / regression readings kept for audit
  reject_reason TEXT,
  UNIQUE (equipment_id, recorded_at, source)          -- makes re-ingesting the same reading idempotent
);
CREATE INDEX engine_hour_readings_latest_idx ON engine_hour_readings (equipment_id, recorded_at DESC);
