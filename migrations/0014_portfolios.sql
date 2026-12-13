CREATE TABLE portfolio_versions (
 space TEXT NOT NULL REFERENCES ecosystems(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL CHECK(revision>0),
 author TEXT NOT NULL REFERENCES users(id),
 document TEXT NOT NULL CHECK(json_valid(document)),
 saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(space,revision)
);
CREATE TABLE portfolio_publications (
 space TEXT PRIMARY KEY NOT NULL,
 revision INTEGER NOT NULL,
 publisher TEXT NOT NULL REFERENCES users(id),
 published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(space,revision) REFERENCES portfolio_versions(space,revision) ON DELETE CASCADE
);
CREATE TABLE portfolio_roles (
 space TEXT NOT NULL, member TEXT NOT NULL,
 label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 48),
 permission TEXT NOT NULL CHECK(permission IN ('review','edit')),
 PRIMARY KEY(space,member),
 FOREIGN KEY(space,member) REFERENCES ecosystem_members(ecosystem_id,user_id) ON DELETE CASCADE
);
