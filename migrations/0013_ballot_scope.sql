-- D1 batch rolls back every row when the assignment expires or is revoked.
CREATE TRIGGER ballot_scope BEFORE INSERT ON ballots
WHEN NOT EXISTS (
 SELECT 1 FROM battles b
 JOIN rounds r ON r.battle_id=b.id AND r.id=NEW.round_id
 JOIN battle_competitors c ON c.battle_id=b.id AND c.competitor_id=NEW.competitor_id
 JOIN judge_assignments j ON j.battle_id=b.id AND j.id=NEW.judge_assignment_id
 WHERE b.id=NEW.battle_id AND b.state='judging' AND j.revoked_at IS NULL
 AND julianday(j.expires_at)>julianday('now')
)
BEGIN
 SELECT RAISE(ABORT,'ballot not authorized');
END;
