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

import {membership} from '../membership.js';

test('membership binds issuer, space, recipient and expiry and rolls back failed audits',async t=>{
  const sql = new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  for (const file of ['schema.sql','migrations/0001_ecosystems.sql','migrations/0007_membership.sql']) {
    sql.exec(readFileSync(file,'utf8'));
  }
  const [owner,guest,other,space] = Array.from({length:4},()=>crypto.randomUUID());
  for (const id of [owner,guest,other]) {
    sql.prepare("INSERT INTO users(id,email,password_hash,display_name) VALUES(?,?,'dummy','test')").run(id,id+'@example.invalid');
  }
  sql.prepare("INSERT INTO ecosystems(id,owner_id,name,slug) VALUES(?,?,'Crew','crew')").run(space,owner);
  const db={prepare:q=>({bind:(...args)=>({run:()=>({meta:sql.prepare(q).run(...args)})})})};
  const call=(id,path='',target=space)=>membership({db,user:{id},json:(data,status=200,headers)=>Response.json(data,{status,headers}),
    route:'ecosystems/'+target+'/invites'+path,
    req:new Request('https://test.invalid',{method:'POST',body:JSON.stringify({recipient:guest})})});
  const issue=async()=> (await (await call(owner)).json()).id;
  const path='/'+await issue()+'/accept';
  assert.equal((await call(other,path)).status,404);
  assert.equal((await call(guest,path,other)).status,404);
  sql.exec('UPDATE ecosystem_invites SET expires_at=0');
  assert.equal((await call(guest,path)).status,404);
  const active='/'+await issue()+'/accept';
  sql.exec("CREATE TRIGGER reject_audit BEFORE INSERT ON audit_log BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;");
  await assert.rejects(call(guest,active),/audit unavailable/);
  assert.equal(sql.prepare('SELECT count(*) n FROM ecosystem_members').get().n,0);
  sql.exec('DROP TRIGGER reject_audit');
  const results=await Promise.all([call(guest,active),call(guest,active)]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,404]);
  assert.equal(sql.prepare('SELECT count(*) n FROM audit_log').get().n,1);
});
