import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {ecosystems} from '../ecosystems.js';
import worker from '../worker.js';
const alice={id:'alice'}, bob={id:'bob'}, carol={id:'carol'};
function fixture(t) {
  const sqlite=new DatabaseSync(':memory:');
  t.after(()=>sqlite.close());
  sqlite.exec('PRAGMA foreign_keys=ON;'+readFileSync(new URL('../migrations/0001_ecosystems.sql',import.meta.url),'utf8'));
  const db={
    prepare(sql) {
      const stmt=sqlite.prepare(sql);
      const bind=(...args)=>({first:async()=>stmt.get(...args)??null,all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})});
      return {...bind(),bind};
    },
    async batch(stmts) {
      sqlite.exec('BEGIN');
      try {const result=[]; for(const s of stmts) result.push(await s.run()); sqlite.exec('COMMIT'); return result;}
      catch(e){sqlite.exec('ROLLBACK');throw e;}
    }
  };
  const call=(route,user,data,method=data===undefined?'GET':'POST')=>ecosystems({db,route,user,req:new Request('https://test.invalid/api/'+route,{method,...(data===undefined?{}:{body:JSON.stringify(data)})}),json:(body,status=200,headers={})=>Response.json(body,{status,headers})});
  const create=async(user,name,visibility='private')=>{const r=await call('ecosystems',user,{name,visibility}); assert.equal(r.status,201);return r.json();};
  return {call,create,sqlite};
}
test('requires session to create or list own ecosystems; worker route is wired',async t=>{
  const {call}=fixture(t);
  assert.equal((await call('ecosystems',null,{name:'Crew'})).status,401);
  assert.equal((await call('ecosystems',null)).status,401);
  assert.equal((await worker.fetch(new Request('https://test.invalid/api/ecosystems'),{DB:{}})).status,401);
});
test('creation defaults to private and creates owner membership atomically',async t=>{
  const {call,sqlite}=fixture(t);
  const r=await call('ecosystems',alice,{name:'  CAOS NOVA  '});
  assert.equal(r.status,201); const e=await r.json();
  assert.equal(e.visibility,'private');assert.equal(e.name,'CAOS NOVA');
  assert.equal(sqlite.prepare('SELECT role FROM ecosystem_members WHERE ecosystem_id=? AND user_id=?').get(e.id,alice.id).role,'owner');
  assert.equal((await call('ecosystems/'+e.id,bob)).status,404);
  assert.equal((await call('ecosystems/'+e.id,null)).status,404);
});
test('public discovery excludes private and invite-only ecosystems',async t=>{
  const {call,create}=fixture(t);
  const pub=await create(alice,'Visible','public');await create(alice,'Hidden');await create(bob,'Invite','invite');
  const data=await (await call('ecosystems/discover',null)).json();
  assert.deepEqual(data.ecosystems.map(e=>e.id),[pub.id]);
  assert.equal((await call('ecosystems/'+pub.id,null)).status,200);
  assert.equal((await call('ecosystems/'+pub.id+'/nodes',bob,{title:'Intrusion'})).status,403);
  const mine=await (await call('ecosystems',bob)).json();assert.equal(mine.ecosystems.length,1);
});
test('hierarchy cannot cross ecosystem boundaries; member cannot edit, editor can',async t=>{
  const {call,create,sqlite}=fixture(t);
  const a=await create(alice,'A'), b=await create(bob,'B');
  const node=await (await call('ecosystems/'+a.id+'/nodes',alice,{title:'Root'})).json();
  assert.equal((await call('ecosystems/'+b.id+'/nodes',bob,{title:'Cross',parent_id:node.id})).status,400);
  assert.equal((await call('ecosystems/'+a.id+'/nodes',bob,{title:'Cross'})).status,404);
  sqlite.prepare('INSERT INTO ecosystem_members VALUES(?,?,?)').run(a.id,carol.id,'member');
  assert.equal((await call('ecosystems/'+a.id,carol)).status,200);
  assert.equal((await call('ecosystems/'+a.id+'/nodes',carol,{title:'Forbidden'})).status,403);
  sqlite.prepare('UPDATE ecosystem_members SET role=? WHERE ecosystem_id=? AND user_id=?').run('editor',a.id,carol.id);
  const child=await call('ecosystems/'+a.id+'/nodes',carol,{title:'Child',parent_id:node.id,config:{text:'Independent art'}});
  assert.equal(child.status,201);
  assert.equal((await (await call('ecosystems/'+a.id,alice)).json()).nodes.length,2);
});
test('rejects invalid or oversized input',async t=>{
  const {call,create}=fixture(t);
  for(const data of [{name:''},{name:'X',visibility:'unknown'},{name:'x'.repeat(101)},{name:'X',description:'x'.repeat(17000)}]) assert.equal((await call('ecosystems',alice,data)).status,400);
  const e=await create(alice,'A');
  for(const data of [{title:'X',kind:'script'},{title:'X',position:-1},{title:'X',config:[]},{title:'X',config:{text:'x'.repeat(5000)}}]) assert.equal((await call('ecosystems/'+e.id+'/nodes',alice,data)).status,400);
});

test('only owner_id grants ownership, including when a global admin has a stale owner row', async t=>{
  const {call,create,sqlite}=fixture(t);
  const space=await create(alice,'Solo');
  const other={...bob,role:'admin'};
  sqlite.prepare("INSERT INTO ecosystem_members VALUES(?,?,'owner')").run(space.id,bob.id);
  const route='ecosystems/'+space.id;
  assert.equal((await call(route,other)).status,404);
  assert.equal((await call(route+'/nodes',other,{title:'X'})).status,404);
  assert.deepEqual((await (await call('ecosystems',other)).json()).ecosystems,[]);
  assert.equal((await (await call(route,alice)).json()).ecosystem.role,'owner');
});
