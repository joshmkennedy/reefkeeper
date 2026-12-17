-- One bucket per UTC day and error signature. Never store individual events.
CREATE TABLE software_errors (
  day TEXT NOT NULL DEFAULT (date('now')),
  build TEXT NOT NULL,
  source TEXT NOT NULL,
  code TEXT NOT NULL,
  bundle TEXT NOT NULL,
  line INTEGER NOT NULL,
  col INTEGER NOT NULL,
  reports INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, build, source, code, bundle, line, col)
) WITHOUT ROWID;
