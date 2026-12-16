CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS battle_timers (
 battle_id TEXT PRIMARY KEY NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
 round_number INTEGER NOT NULL,
 ends_at INTEGER,
 FOREIGN KEY(battle_id,round_number) REFERENCES rounds(battle_id,number)
);
CREATE TABLE IF NOT EXISTS scouting_watchlist (
 stage_name TEXT PRIMARY KEY NOT NULL,
 note TEXT NOT NULL DEFAULT '',
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
