CREATE TABLE app_user (username VARCHAR(50) PRIMARY KEY, active BOOLEAN NOT NULL);
CREATE TABLE ticket (id BIGINT PRIMARY KEY, number VARCHAR(20) NOT NULL, title VARCHAR(200), state VARCHAR(20), owner VARCHAR(50), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE workflow_task (id BIGINT PRIMARY KEY, ticket_id BIGINT, step VARCHAR(50), assignee VARCHAR(50), created_at TIMESTAMP, completed_at TIMESTAMP NULL);
INSERT INTO app_user VALUES ('ravi', TRUE), ('meera', TRUE), ('lee', FALSE);
INSERT INTO ticket (id, number, title, state, owner, created_at) VALUES (1, 'TCK-101', 'Add a search box', 'RESOLVED', 'ravi', '2026-01-05'), (2, 'TCK-102', 'Update checkout page layout', 'UNDER_REVIEW', 'ravi', '2026-02-01'), (3, 'TCK-103', 'Correct tax rounding on invoices', 'OPEN', 'meera', '2026-02-10');
INSERT INTO workflow_task VALUES (1, 1, 'Technical Review', 'lee', '2026-01-06', '2026-01-07'), (2, 2, 'Technical Review', 'lee', '2026-02-20 10:00:00', NULL), (3, 2, 'Final Check', 'meera', '2026-02-20 11:00:00', NULL);
