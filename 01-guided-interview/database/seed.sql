INSERT INTO employees (employee_id, full_name, email, trade, employment_type, hourly_rate, active) VALUES
  ('EMP-1001', 'Amara Okafor',    'amara.okafor@northbuild.example',      'CARPENTER',    'FULL_TIME',  42.50, TRUE),
  ('EMP-1002', 'Liam Chen',       'liam.chen@northbuild.example',         'ELECTRICIAN',  'FULL_TIME',  48.00, TRUE),
  ('EMP-1003', 'Sofia Martins',   'sofia.martins@northbuild.example',     'LABOURER',     'APPRENTICE', 26.00, TRUE),
  ('EMP-1004', 'Daniel Kowalski', 'dkowalski@kowalski-operating.example', 'OPERATOR',     'CONTRACTOR', 65.00, TRUE),
  ('EMP-1005', 'Priya Nair',      'priya.nair@northbuild.example',        'SITE_MANAGER', 'FULL_TIME',  55.00, TRUE),
  ('EMP-1006', 'Marcus Bell',     'marcus.bell@northbuild.example',       'PLUMBER',      'FULL_TIME',  46.00, FALSE);

INSERT INTO projects (project_id, project_code, name, site_id, status, labour_budget, start_date, end_date, client_name, client_contact_name, client_contact_email) VALUES
  ('P-100', 'HWY7-BRIDGE',   'Highway 7 Overpass Rehabilitation', 'SITE-NORTH',   'ACTIVE',   250000, '2026-01-12', '2026-09-30', 'Ministry of Transportation', 'Helen Ward',  'h.ward@mto.example'),
  ('P-200', 'RIV-TOWER',     'Riverside Mixed-Use Tower',         'SITE-RIVER',   'ACTIVE',   480000, '2026-02-02', NULL,         'Riverside Developments',     'Omar Haddad', 'omar@riverside.example'),
  ('P-300', 'HBR-WAREHOUSE', 'Harbour Logistics Warehouse',       'SITE-HARBOUR', 'PLANNED',  150000, '2026-06-01', NULL,         'Riverside Developments',     'Omar Haddad', 'omar@riverside.example'),
  ('P-400', 'ELM-SCHOOL',    'Elm Street School Renovation',      'SITE-ELM',     'COMPLETE',  90000, '2025-05-05', '2025-12-19', 'City School Board',          'Grace Liu',   'gliu@schools.example');

INSERT INTO timesheet_entries (entry_id, employee_id, project_id, work_date, hours, source, updated_at) VALUES
  ('TT-N-0101', 'EMP-1001', 'P-100', '2026-03-09',  9.0, 'SITE_KIOSK', '2026-03-09T23:00:00Z'),
  ('TT-N-0102', 'EMP-1001', 'P-100', '2026-03-10',  9.0, 'SITE_KIOSK', '2026-03-10T23:00:00Z'),
  ('TT-N-0103', 'EMP-1001', 'P-100', '2026-03-11',  9.0, 'SITE_KIOSK', '2026-03-11T23:00:00Z'),
  ('TT-N-0104', 'EMP-1001', 'P-100', '2026-03-12',  9.0, 'SITE_KIOSK', '2026-03-12T23:00:00Z'),
  ('TT-N-0105', 'EMP-1001', 'P-100', '2026-03-13',  8.0, 'SITE_KIOSK', '2026-03-13T23:00:00Z'),
  ('TT-N-0106', 'EMP-1002', 'P-100', '2026-03-09',  9.0, 'SITE_KIOSK', '2026-03-09T23:05:00Z'),
  ('TT-N-0107', 'EMP-1002', 'P-100', '2026-03-10',  8.0, 'SITE_KIOSK', '2026-03-10T23:05:00Z'),
  ('TT-R-0101', 'EMP-1002', 'P-200', '2026-03-11',  8.0, 'MOBILE_APP', '2026-03-11T22:30:00Z'),
  ('TT-R-0102', 'EMP-1002', 'P-200', '2026-03-12',  8.0, 'MOBILE_APP', '2026-03-12T22:30:00Z'),
  ('TT-N-0108', 'EMP-1003', 'P-100', '2026-03-09',  7.0, 'MOBILE_APP', '2026-03-10T01:14:00Z'),
  ('TT-R-0103', 'EMP-1003', 'P-200', '2026-03-11',  7.5, 'SITE_KIOSK', '2026-03-11T23:01:00Z'),
  ('TT-R-0104', 'EMP-1003', 'P-200', '2026-03-15',  6.0, 'SITE_KIOSK', '2026-03-15T20:00:00Z'),
  ('TT-N-0109', 'EMP-1004', 'P-100', '2026-03-10', 10.0, 'SITE_KIOSK', '2026-03-10T22:48:00Z'),
  ('TT-N-0110', 'EMP-1004', 'P-100', '2026-03-11', 10.0, 'SITE_KIOSK', '2026-03-11T22:48:00Z'),
  ('TT-N-0111', 'EMP-1004', 'P-100', '2026-03-12', 10.0, 'SITE_KIOSK', '2026-03-12T22:48:00Z'),
  ('TT-N-0112', 'EMP-1004', 'P-100', '2026-03-13', 10.0, 'SITE_KIOSK', '2026-03-13T22:48:00Z'),
  ('TT-N-0113', 'EMP-1004', 'P-100', '2026-03-15',  4.0, 'SITE_KIOSK', '2026-03-15T15:00:00Z'),
  ('TT-R-0105', 'EMP-1005', 'P-200', '2026-03-12',  5.0, 'MOBILE_APP', '2026-03-12T19:20:00Z'),
  ('TT-N-0114', 'EMP-1005', 'P-100', '2026-03-13',  8.0, 'MOBILE_APP', '2026-03-13T21:00:00Z'),
  ('TT-N-0050', 'EMP-1006', 'P-100', '2026-02-20',  6.0, 'SITE_KIOSK', '2026-02-20T22:00:00Z');
