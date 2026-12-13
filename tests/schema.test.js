import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';

test('clean schema supports auth, private scouting and scoped timers', t => {
  const db = new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(readFileSync('schema.sql','utf8'));
  for (const file of readdirSync('migrations').filter(f=>f.endsWith('.sql')).sort()) {
    db.exec(readFileSync('migrations/'+file,'utf8'));
  }
  db.exec("INSERT INTO users(id,email,password_hash,display_name) VALUES('a','a@example.invalid','dummy','A')");
  db.exec("INSERT INTO sessions VALUES('digest','a',42)");
  db.exec("DELETE FROM users WHERE id='a'");
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sessions').get().n,0);
  db.exec("INSERT INTO scouting_watchlist(stage_name) VALUES('Test')");
  assert.throws(()=>db.exec("INSERT INTO battle_timers VALUES('missing',1,NULL)"),/FOREIGN KEY/);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
});
