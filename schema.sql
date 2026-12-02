PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL,
 display_name TEXT NOT NULL,
 role TEXT NOT NULL DEFAULT 'organizer' CHECK(role IN ('organizer','admin')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS organizations (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
 owner_user_id TEXT NOT NULL REFERENCES users(id),
 verified INTEGER NOT NULL DEFAULT 0 CHECK(verified IN (0,1)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS organization_members (
 organization_id TEXT NOT NULL REFERENCES organizations(id),
 user_id TEXT NOT NULL REFERENCES users(id),
 role TEXT NOT NULL CHECK(role IN ('owner','host','judge')),
 PRIMARY KEY(organization_id,user_id)
);
CREATE TABLE IF NOT EXISTS competitors (
 id TEXT PRIMARY KEY, stage_name TEXT NOT NULL, country TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS events (
 id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id),
 title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','live','completed','cancelled')),
 ranking_eligible INTEGER NOT NULL DEFAULT 0 CHECK(ranking_eligible IN (0,1)),
 starts_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS battles (
 id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id),
 format TEXT NOT NULL, scoring_mode TEXT NOT NULL, rules_json TEXT NOT NULL,
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','live','judging','published','cancelled')),
 winner_competitor_id TEXT REFERENCES competitors(id),
 result_published_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS battle_competitors (
 battle_id TEXT NOT NULL REFERENCES battles(id), competitor_id TEXT NOT NULL REFERENCES competitors(id),
 side INTEGER NOT NULL CHECK(side >= 1), position INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(battle_id,competitor_id)
);
CREATE TABLE IF NOT EXISTS rounds (
 id TEXT PRIMARY KEY, battle_id TEXT NOT NULL REFERENCES battles(id),
 number INTEGER NOT NULL CHECK(number > 0), kind TEXT NOT NULL,
 duration_seconds INTEGER NOT NULL CHECK(duration_seconds > 0),
 config_json TEXT NOT NULL DEFAULT '{}', UNIQUE(battle_id,number)
);
CREATE TABLE IF NOT EXISTS judge_assignments (
 id TEXT PRIMARY KEY, battle_id TEXT NOT NULL REFERENCES battles(id),
 judge_user_id TEXT REFERENCES users(id), access_token_hash TEXT NOT NULL UNIQUE,
 expires_at TEXT NOT NULL, revoked_at TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS ballots (
 id TEXT PRIMARY KEY, battle_id TEXT NOT NULL REFERENCES battles(id),
 round_id TEXT NOT NULL REFERENCES rounds(id),
 judge_assignment_id TEXT NOT NULL REFERENCES judge_assignments(id),
 competitor_id TEXT NOT NULL REFERENCES competitors(id),
 scores_json TEXT NOT NULL, penalty REAL NOT NULL DEFAULT 0,
 submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(round_id,judge_assignment_id,competitor_id)
);
CREATE TABLE IF NOT EXISTS audit_log (
 id TEXT PRIMARY KEY, actor_user_id TEXT REFERENCES users(id),
 action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL,
 details_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_events_org ON events(organization_id,created_at);
CREATE INDEX IF NOT EXISTS idx_battles_event ON battles(event_id);
CREATE INDEX IF NOT EXISTS idx_ballots_battle ON ballots(battle_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity_type,entity_id,created_at);
