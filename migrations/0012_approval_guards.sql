-- Keep existing records readable. Only future writes are guarded.
CREATE TRIGGER require_pending_request BEFORE INSERT ON organization_requests
WHEN NEW.decision<>'pending'
BEGIN
 SELECT RAISE(ABORT,'request must start pending');
END;
CREATE TRIGGER immutable_application BEFORE UPDATE ON organization_requests
WHEN OLD.decision<>'pending' OR NEW.applicant<>OLD.applicant OR NEW.name<>OLD.name
 OR NEW.id<>OLD.id OR NEW.requested_at<>OLD.requested_at
BEGIN
 SELECT RAISE(ABORT,'immutable application');
END;
CREATE TRIGGER require_organization_review BEFORE INSERT ON organizations
WHEN NOT EXISTS (
 SELECT 1 FROM organization_requests r WHERE r.id=NEW.id AND r.name=NEW.name
 AND r.applicant=NEW.owner_user_id AND r.decision='approved' AND r.contacted=1
 AND r.reviewer<>NEW.owner_user_id)
BEGIN
 SELECT RAISE(ABORT,'organization requires approval');
END;
CREATE TRIGGER require_event_approval BEFORE INSERT ON events
WHEN NOT EXISTS (
 SELECT 1 FROM organizations o JOIN organization_requests r ON r.id=o.id
 WHERE o.id=NEW.organization_id AND o.owner_user_id=r.applicant
 AND r.decision='approved' AND r.contacted=1 AND r.name=o.name)
BEGIN
 SELECT RAISE(ABORT,'event requires approval');
END;
