CREATE TABLE IF NOT EXISTS mice_versions (
 id TEXT PRIMARY KEY,
 label TEXT NOT NULL UNIQUE,
 state TEXT NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','published','retired')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS mice_variables (
 version_id TEXT NOT NULL REFERENCES mice_versions(id),
 code TEXT NOT NULL,
 name TEXT NOT NULL,
 definition TEXT NOT NULL,
 indicators_json TEXT NOT NULL CHECK(json_valid(indicators_json)),
 PRIMARY KEY(version_id,code)
);
CREATE TABLE IF NOT EXISTS mice_variable_relations (
 version_id TEXT NOT NULL,
 source_code TEXT NOT NULL,
 target_code TEXT NOT NULL,
 relation TEXT NOT NULL,
 PRIMARY KEY(version_id,source_code,target_code,relation),
 FOREIGN KEY(version_id,source_code) REFERENCES mice_variables(version_id,code),
 FOREIGN KEY(version_id,target_code) REFERENCES mice_variables(version_id,code)
);
-- No official variables or scoring scales seeded before manual review.
