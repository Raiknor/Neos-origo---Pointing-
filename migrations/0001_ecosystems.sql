-- Independent cultural spaces; existing competition tables remain unchanged.
CREATE TABLE IF NOT EXISTS ecosystems (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL,
 slug TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public','private','invite')),
 theme_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS ecosystem_members (
 ecosystem_id TEXT NOT NULL REFERENCES ecosystems(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL,
 role TEXT NOT NULL CHECK (role IN ('owner','admin','editor','member')),
 PRIMARY KEY (ecosystem_id,user_id)
);
CREATE TABLE IF NOT EXISTS ecosystem_nodes (
 id TEXT PRIMARY KEY,
 ecosystem_id TEXT NOT NULL REFERENCES ecosystems(id) ON DELETE CASCADE,
 parent_id TEXT,
 title TEXT NOT NULL,
 kind TEXT NOT NULL DEFAULT 'page',
 position INTEGER NOT NULL DEFAULT 0,
 config_json TEXT NOT NULL DEFAULT '{}',
 UNIQUE (ecosystem_id,id),
 FOREIGN KEY (ecosystem_id,parent_id) REFERENCES ecosystem_nodes(ecosystem_id,id)
);
CREATE INDEX IF NOT EXISTS ecosystem_nodes_order ON ecosystem_nodes(ecosystem_id,parent_id,position);
CREATE INDEX IF NOT EXISTS ecosystem_members_user ON ecosystem_members(user_id);
