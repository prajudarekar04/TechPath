CREATE TABLE ticket (
  number TEXT PRIMARY KEY,
  title  TEXT NOT NULL,
  state  TEXT NOT NULL DEFAULT 'OPEN',
  hours  REAL NOT NULL DEFAULT 0
);

CREATE TABLE work_entry (
  id            INTEGER PRIMARY KEY,
  ticket_number TEXT NOT NULL REFERENCES ticket (number),
  worked_on     TEXT NOT NULL,
  hours         REAL NOT NULL
);

-- 2011: invoices use full hours
CREATE TRIGGER trg_ticket_hours
AFTER UPDATE OF state ON ticket
WHEN NEW.state = 'CLOSED'
BEGIN
  UPDATE ticket
  SET hours = (SELECT ROUND(SUM(hours)) FROM work_entry WHERE ticket_number = NEW.number)
  WHERE number = NEW.number;
END;

INSERT INTO ticket (number, title) VALUES
  ('TCK-201', 'Replace the label printer'),
  ('TCK-202', 'Login is slow in the morning'),
  ('TCK-203', 'New address on the invoice');

INSERT INTO work_entry (ticket_number, worked_on, hours) VALUES
  ('TCK-201', '2026-03-02', 2.0), ('TCK-201', '2026-03-03', 1.0),
  ('TCK-202', '2026-03-02', 1.25), ('TCK-202', '2026-03-04', 0.5),
  ('TCK-203', '2026-03-05', 0.25);
