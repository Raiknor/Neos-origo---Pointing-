import {nodeActions} from '../node-actions.js';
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
  sqlite.exec(readFileSync(new URL('../migrations/0011_node_versions.sql',import.meta.url),'utf8'));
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
  return {call,create,sqlite,db};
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

test('versioned node edits isolate spaces, prevent cycles and restore ancestors first',async t=>{
  const {call,create,db}=fixture(t);
  const route='ecosystems/'+(await create(alice,'A','public')).id;
  const other='ecosystems/'+(await create(alice,'B')).id;
  const add=async (path,parent_id=null)=>(await call(path+'/nodes',alice,{title:'Jam',parent_id})).json();
  const root=await add(route),child=await add(route,root.id),leaf=await add(route,child.id);
  const foreign=await add(other);
  const act=(node,action,data,user=alice)=>nodeActions({
    db,route:route+(node?'/nodes/'+node.id:'')+'/'+action,user,
    req:new Request('https://test.invalid',{method:data?'POST':'GET',body:JSON.stringify(data)}),
    json:(body,status=200)=>({body,status})
  });
  const edit={title:'New',revision:1,parent_id:null,position:3};
  for (const parent_id of [root.id,child.id,leaf.id,foreign.id]) {
    assert.equal((await act(root,'edit',{...edit,parent_id})).status,409);
  }
  assert.equal((await act(root,'edit',edit,bob)).status,409);
  assert.equal((await act(root,'archive',{revision:1})).status,409);
  assert.equal((await act(leaf,'edit',edit)).status,200);
  assert.equal((await act(leaf,'edit',edit)).status,409);
  assert.equal((await act(child,'archive',{revision:1})).status,200);
  assert.equal((await act(root,'archive',{revision:1})).status,200);
  assert.equal((await act(child,'restore',{revision:2})).status,409);
  assert.equal((await call(route+'/nodes',alice,{title:'X',parent_id:root.id})).status,400);
  assert.deepEqual((await act(null,'archive',undefined,bob)).body.nodes,[]);
  assert.equal((await act(null,'archive')).body.nodes.length,2);
  assert.equal((await (await call(route,bob)).json()).nodes.length,1);
  for (const n of [root,child]) assert.equal((await act(n,'restore',{revision:2})).status,200);
  assert.deepEqual((await act(leaf,'history',undefined,bob)).body.versions,[]);
  assert.equal((await act(leaf,'history')).body.versions[0].state.parent_id,child.id);
});

import fc from 'fast-check';
test('generated ancestor chains reject moves beneath any descendant without adding versions',async t=>{
  const {create,call,db,sqlite}=fixture(t);
  const space=await create(alice,'Taller');
  const path='ecosystems/'+space.id+'/nodes';
  const ids=[];
  for(let i=0;i<20;i++){
    const res=await call(path,alice,{title:'Página '+i,parent_id:ids.at(-1)??null});
    ids.push((await res.json()).id);
  }
  await fc.assert(fc.asyncProperty(fc.integer({min:0,max:19}),fc.integer({min:0,max:19}),async(a,b)=>{
    const index=Math.min(a,b),target=Math.max(a,b);
    const req=new Request('https://test.invalid',{method:'POST',body:JSON.stringify({
      revision:1,position:1,title:'Intento',parent_id:ids[target]
    })});
    const status=await nodeActions({db,req,user:alice,route:path+'/'+ids[index]+'/edit',json:(_,s=200)=>s});
    assert.equal(status,409);
  }),{seed:3004,numRuns:80});
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM node_versions').get().n,0);
});
