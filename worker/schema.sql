-- Daily boards: each browser keeps its best score per game per UTC day.
CREATE TABLE IF NOT EXISTS scores (
  game   TEXT    NOT NULL,              -- 'squish' or 'loop'
  day    TEXT    NOT NULL,              -- UTC date, YYYY-MM-DD
  player TEXT    NOT NULL,              -- random id kept in the player's browser
  name   TEXT    NOT NULL,
  score  INTEGER NOT NULL,
  at     INTEGER NOT NULL,              -- ms; on a tie, whoever got there first ranks higher
  PRIMARY KEY (game, day, player)
);
CREATE INDEX IF NOT EXISTS scores_rank ON scores (game, day, score DESC, at);

-- Run tokens already spent, so each run posts once. Rows older than a few days are cleared out.
CREATE TABLE IF NOT EXISTS used (nonce TEXT PRIMARY KEY, at INTEGER NOT NULL);

-- Browsers that may no longer post.
CREATE TABLE IF NOT EXISTS banned (player TEXT PRIMARY KEY, at INTEGER NOT NULL);
