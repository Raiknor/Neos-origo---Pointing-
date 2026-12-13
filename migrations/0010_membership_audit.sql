CREATE TRIGGER log_invite AFTER INSERT ON ecosystem_invites
BEGIN
 INSERT INTO audit_log(id,actor_user_id,action,entity_type,entity_id,details_json)
 VALUES(lower(hex(randomblob(16))),NEW.issuer,'membership.invite','ecosystem',NEW.ecosystem_id,
 json_object('invitation',NEW.id,'recipient',NEW.recipient,'role',NEW.role));
END;

ALTER TABLE ecosystem_invites ADD COLUMN cancelled_by TEXT REFERENCES users(id);
CREATE TRIGGER log_cancellation AFTER UPDATE OF cancelled_at ON ecosystem_invites
WHEN NEW.cancelled_at IS NOT NULL AND OLD.cancelled_at IS NULL AND NEW.cancelled_by IS NOT NULL
BEGIN
 INSERT INTO audit_log(id,actor_user_id,action,entity_type,entity_id,details_json)
 VALUES(lower(hex(randomblob(16))),NEW.cancelled_by,'membership.cancel','ecosystem',NEW.ecosystem_id,
 json_object('invitation',NEW.id,'recipient',NEW.recipient));
END;

-- The removal command carries the actual actor, not an inferred administrator.
CREATE TABLE membership_removals (
 id TEXT PRIMARY KEY NOT NULL,
 actor TEXT NOT NULL REFERENCES users(id),
 space TEXT NOT NULL,
 recipient TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('member','editor')),
 removed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
DROP TRIGGER record_member_removal;
CREATE TRIGGER apply_member_removal AFTER INSERT ON membership_removals
BEGIN
 DELETE FROM ecosystem_members WHERE ecosystem_id=NEW.space AND user_id=NEW.recipient
   AND role=NEW.role AND user_id<>NEW.actor
   AND EXISTS(SELECT 1 FROM ecosystems WHERE id=NEW.space AND owner_id=NEW.actor);
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'invalid membership removal') END;
 UPDATE ecosystem_invites SET cancelled_at=unixepoch()*1000,cancelled_by=NEW.actor
 WHERE ecosystem_id=NEW.space AND recipient=NEW.recipient
 AND accepted_at IS NULL AND cancelled_at IS NULL;
 INSERT INTO audit_log(id,actor_user_id,action,entity_type,entity_id,details_json)
 VALUES(NEW.id,NEW.actor,'membership.remove','ecosystem',NEW.space,
 json_object('recipient',NEW.recipient,'role',NEW.role));
END;
