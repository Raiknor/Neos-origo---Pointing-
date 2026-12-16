CREATE TABLE IF NOT EXISTS ecosystem_invites (
 id TEXT PRIMARY KEY NOT NULL,
 ecosystem_id TEXT NOT NULL REFERENCES ecosystems(id) ON DELETE CASCADE,
 issuer TEXT NOT NULL REFERENCES users(id),
 recipient TEXT NOT NULL REFERENCES users(id),
 role TEXT NOT NULL CHECK(role IN ('member','editor')),
 expires_at INTEGER NOT NULL,
 accepted_at INTEGER,
 cancelled_at INTEGER,
 CHECK(issuer <> recipient)
);
CREATE INDEX IF NOT EXISTS invites_target ON ecosystem_invites(recipient,ecosystem_id,expires_at);
CREATE INDEX IF NOT EXISTS invites_space ON ecosystem_invites(ecosystem_id,expires_at);

-- One statement commits consumption, membership and audit or rolls them all back.
CREATE TRIGGER IF NOT EXISTS accept_ecosystem_invite AFTER UPDATE OF accepted_at ON ecosystem_invites
WHEN OLD.accepted_at IS NULL AND NEW.accepted_at IS NOT NULL
BEGIN
 INSERT INTO ecosystem_members(ecosystem_id,user_id,role)
 VALUES(NEW.ecosystem_id,NEW.recipient,NEW.role);
 INSERT INTO audit_log(id,actor_user_id,action,entity_type,entity_id,details_json)
 VALUES(lower(hex(randomblob(16))),NEW.recipient,'membership.accept','ecosystem',NEW.ecosystem_id,
 json_object('invitation',NEW.id,'role',NEW.role));
END;

CREATE TRIGGER IF NOT EXISTS record_member_removal AFTER DELETE ON ecosystem_members
WHEN OLD.role IN ('member','editor')
BEGIN
 UPDATE ecosystem_invites SET cancelled_at=unixepoch()*1000
 WHERE ecosystem_id=OLD.ecosystem_id AND recipient=OLD.user_id AND accepted_at IS NULL AND cancelled_at IS NULL;
 INSERT INTO audit_log(id,action,entity_type,entity_id,details_json)
 VALUES(lower(hex(randomblob(16))),'membership.remove','ecosystem',OLD.ecosystem_id,
 json_object('recipient',OLD.user_id,'role',OLD.role));
END;
