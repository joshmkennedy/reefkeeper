CREATE TABLE playtest_batches (
  seq INTEGER PRIMARY KEY,
  delivery TEXT NOT NULL UNIQUE,
  received INTEGER NOT NULL DEFAULT (unixepoch()),
  run TEXT NOT NULL,
  build TEXT NOT NULL,
  combat INTEGER NOT NULL,
  seed INTEGER NOT NULL,
  events TEXT NOT NULL
);
CREATE INDEX playtest_recent ON playtest_batches(received);
CREATE INDEX playtest_run ON playtest_batches(run);
CREATE INDEX playtest_version ON playtest_batches(build, combat);
