-- Explicit appointments only. Global administrators do not inherit this power.
CREATE TABLE organization_reviewers (
 user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id),
 mandate TEXT NOT NULL CHECK(mandate IN ('founder','manager'))
);
CREATE TABLE organization_requests (
 id TEXT PRIMARY KEY NOT NULL,
 applicant TEXT NOT NULL REFERENCES users(id),
 name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
 requested_at INTEGER NOT NULL,
 decision TEXT NOT NULL DEFAULT 'pending' CHECK(decision IN ('pending','approved','rejected')),
 reviewer TEXT REFERENCES users(id),
 decided_at INTEGER,
 contacted INTEGER NOT NULL DEFAULT 0 CHECK(contacted IN (0,1)),
 CHECK(reviewer IS NULL OR reviewer<>applicant),
 CHECK(decision<>'approved' OR contacted=1),
 CHECK((decision='pending' AND reviewer IS NULL AND decided_at IS NULL)
    OR (decision<>'pending' AND reviewer IS NOT NULL AND decided_at IS NOT NULL))
);
CREATE INDEX org_queue ON organization_requests(decision,requested_at);
CREATE INDEX org_applicant ON organization_requests(applicant,name,requested_at);
INSERT INTO organization_requests(id,applicant,name,requested_at)
 SELECT id,owner_user_id,name,unixepoch()*1000 FROM organizations;

CREATE TRIGGER organization_decision AFTER UPDATE OF decision ON organization_requests
BEGIN
 SELECT CASE WHEN OLD.decision<>'pending' OR NEW.decision='pending' OR NOT EXISTS
 (SELECT 1 FROM organization_reviewers WHERE user_id=NEW.reviewer)
 THEN RAISE(ABORT,'invalid review') END;
 INSERT INTO organizations(id,name,slug,owner_user_id)
 SELECT NEW.id,NEW.name,NEW.id,NEW.applicant WHERE NEW.decision='approved'
 AND NOT EXISTS (SELECT 1 FROM organizations WHERE id=NEW.id);
 INSERT INTO audit_log(id,actor_user_id,action,entity_type,entity_id,details_json)
 VALUES(lower(hex(randomblob(16))),NEW.reviewer,'organization.'||NEW.decision,
 'organization_request',NEW.id,json_object('applicant',NEW.applicant,'contacted',NEW.contacted));
END;
