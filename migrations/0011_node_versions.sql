ALTER TABLE ecosystem_nodes ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
ALTER TABLE ecosystem_nodes ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));
ALTER TABLE ecosystem_nodes ADD COLUMN changed_by TEXT;

CREATE TABLE node_versions (
 ecosystem_id TEXT NOT NULL,
 node_id TEXT NOT NULL,
 revision INTEGER NOT NULL,
 changed_by TEXT NOT NULL,
 changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 state TEXT NOT NULL,
 PRIMARY KEY(ecosystem_id,node_id,revision)
);

CREATE TRIGGER preserve_node BEFORE UPDATE ON ecosystem_nodes
BEGIN
 SELECT CASE WHEN NEW.revision<>OLD.revision+1 OR NEW.changed_by IS NULL
 THEN RAISE(ABORT,'revision required') END;
 INSERT INTO node_versions(ecosystem_id,node_id,revision,changed_by,state)
 VALUES(OLD.ecosystem_id,OLD.id,OLD.revision,NEW.changed_by,
 json_object('title',OLD.title,'parent_id',OLD.parent_id,'position',OLD.position,
 'archived',OLD.archived,'kind',OLD.kind,'config',json(OLD.config_json)));
END;
