INSERT INTO projects (project_id, project_code, name) VALUES
  ('P-100', 'HWY7-BRIDGE',   'Highway 7 Overpass Rehabilitation'),
  ('P-200', 'RIV-TOWER',     'Riverside Mixed-Use Tower'),
  ('P-300', 'HBR-WAREHOUSE', 'Harbour Logistics Warehouse');

INSERT INTO equipment (equipment_id, asset_tag, category, model, status, engine_hours, service_interval_hours) VALUES
  ('EQ-101', 'CAV-EX-201', 'EXCAVATOR',   'CAT 320',             'IN_SERVICE',      4890.0, 500),
  ('EQ-102', 'CAV-EX-202', 'EXCAVATOR',   'Komatsu PC210',       'IN_SERVICE',      6120.0, 500),
  ('EQ-103', 'CAV-CR-310', 'CRANE',       'Liebherr LTM 1090',   'IN_SERVICE',      2210.0, 250),
  ('EQ-104', 'CAV-LD-415', 'LOADER',      'Volvo L90H',          'OUT_OF_SERVICE',  8300.0, 500),
  ('EQ-105', 'CAV-TH-520', 'TELEHANDLER', 'JLG 1055',            'IN_SERVICE',      1475.0, 250),
  ('EQ-106', 'CAV-GN-610', 'GENERATOR',   'Atlas Copco QAS 150', 'RETIRED',        21950.0, 500),
  ('EQ-107', 'CAV-EX-203', 'EXCAVATOR',   'CAT 320',             'IN_SERVICE',       512.0, 500);

INSERT INTO equipment_bookings (booking_id, equipment_id, project_id, start_date, end_date, status, requested_by) VALUES
  ('B-4990', 'EQ-103', 'P-100', '2026-03-20', '2026-03-24', 'CONFIRMED', 'legacy-import'),
  ('B-5001', 'EQ-101', 'P-100', '2026-03-02', '2026-03-13', 'CONFIRMED', 'helen.ward'),
  ('B-5002', 'EQ-101', 'P-200', '2026-03-23', '2026-04-03', 'CONFIRMED', 'omar.haddad'),
  ('B-5003', 'EQ-101', 'P-300', '2026-03-16', '2026-03-20', 'CANCELLED', 'priya.nair'),
  ('B-5004', 'EQ-103', 'P-200', '2026-03-09', '2026-03-27', 'CONFIRMED', 'omar.haddad'),
  ('B-5005', 'EQ-105', 'P-100', '2026-03-16', '2026-03-18', 'TENTATIVE', 'helen.ward'),
  ('B-5006', 'EQ-102', 'P-300', '2026-03-17', '2026-03-17', 'CONFIRMED', 'priya.nair'),
  ('B-5007', 'EQ-105', 'P-200', '2026-03-25', '2026-04-08', 'CONFIRMED', 'omar.haddad'),
  ('B-5008', 'EQ-101', 'P-300', '2026-03-13', '2026-03-16', 'TENTATIVE', 'priya.nair');

INSERT INTO maintenance_records (maintenance_id, equipment_id, maintenance_type, status, start_date, end_date, engine_hours_at_service) VALUES
  ('M-6800', 'EQ-101', 'SCHEDULED_SERVICE', 'COMPLETED',   '2025-09-15', '2025-09-15', 4000.0),
  ('M-6901', 'EQ-101', 'SCHEDULED_SERVICE', 'COMPLETED',   '2026-01-20', '2026-01-20', 4500.0),
  ('M-6902', 'EQ-102', 'SCHEDULED_SERVICE', 'COMPLETED',   '2025-12-08', '2025-12-09', 5500.0),
  ('M-6903', 'EQ-103', 'SCHEDULED_SERVICE', 'COMPLETED',   '2026-02-02', '2026-02-02', 2000.0),
  ('M-6904', 'EQ-104', 'SCHEDULED_SERVICE', 'COMPLETED',   '2025-11-17', '2025-11-18', 7800.0),
  ('M-6905', 'EQ-105', 'SCHEDULED_SERVICE', 'COMPLETED',   '2026-02-16', '2026-02-16', 1250.0),
  ('M-7001', 'EQ-101', 'SCHEDULED_SERVICE', 'PLANNED',     '2026-03-19', '2026-03-20', NULL),
  ('M-7002', 'EQ-102', 'REPAIR',            'COMPLETED',   '2026-03-10', '2026-03-12', 6050.0),
  ('M-7003', 'EQ-104', 'REPAIR',            'IN_PROGRESS', '2026-03-12', '2026-03-31', NULL);
