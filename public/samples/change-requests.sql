-- TechPath / IntelliPLM mock data. All names and records are fictional.
CREATE TABLE app_user (
  username   VARCHAR(50) PRIMARY KEY,
  role       VARCHAR(20) NOT NULL,
  enabled    BOOLEAN     NOT NULL DEFAULT TRUE
);

CREATE TABLE change_request (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  number       VARCHAR(20)  NOT NULL UNIQUE,
  title        VARCHAR(200) NOT NULL,
  state        VARCHAR(30)  NOT NULL,
  priority     VARCHAR(10)  NOT NULL,
  owner        VARCHAR(50)  NOT NULL,
  confidential BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at   DATETIME     NOT NULL,
  updated_at   DATETIME     NOT NULL,
  FOREIGN KEY (owner) REFERENCES app_user (username)
);

CREATE TABLE workflow_step (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  cr_number  VARCHAR(20)  NOT NULL,
  step_name  VARCHAR(100) NOT NULL,
  assignee   VARCHAR(50)  NOT NULL,
  status     VARCHAR(20)  NOT NULL,
  started_at DATETIME     NOT NULL,
  ended_at   DATETIME     NULL,
  FOREIGN KEY (cr_number) REFERENCES change_request (number),
  FOREIGN KEY (assignee)  REFERENCES app_user (username)
);

INSERT INTO app_user (username, role, enabled) VALUES
  ('asha',  'ENGINEER', TRUE),
  ('ravi',  'ENGINEER', TRUE),
  ('meera', 'ENGINEER', TRUE),
  ('neha',  'MANAGER',  TRUE),
  ('kiran', 'ENGINEER', FALSE);

INSERT INTO change_request (number, title, state, priority, owner, confidential, created_at, updated_at) VALUES
  ('CR-101', 'Replace bracket material',              'RESOLVED',     'MEDIUM', 'asha',  FALSE, '2026-02-02 09:10:00', '2026-02-20 16:00:00'),
  ('CR-102', 'Update pump housing drawing',           'UNDER_REVIEW', 'HIGH',   'ravi',  FALSE, '2026-03-01 10:00:00', '2026-03-03 11:30:00'),
  ('CR-103', 'Correct BOM quantity for fan assembly', 'OPEN',         'LOW',    'meera', FALSE, '2026-03-08 14:20:00', '2026-03-08 14:20:00'),
  ('CR-104', 'Confidential supplier change',          'OPEN',         'HIGH',   'neha',  TRUE,  '2026-03-09 08:45:00', '2026-03-09 08:45:00');

INSERT INTO workflow_step (cr_number, step_name, assignee, status, started_at, ended_at) VALUES
  ('CR-101', 'Technical Review', 'ravi',  'COMPLETED', '2026-02-03 09:00:00', '2026-02-05 12:00:00'),
  ('CR-101', 'Implementation',   'asha',  'COMPLETED', '2026-02-05 12:00:00', '2026-02-20 16:00:00'),
  ('CR-102', 'Technical Review', 'kiran', 'WAITING',   '2026-03-03 11:30:00', NULL);
