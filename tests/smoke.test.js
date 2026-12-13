import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';
const origin='https://test.invalid';
const request=(path,body,env={},headers={})=>worker.fetch(new Request(origin+path,body===undefined?{headers}:{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)}),env);
for(const path of ['/','/login','/register','/dashboard','/judge','/app.js','/app.css'])test('GET '+path,async()=>assert.equal((await request(path)).status,200));
test('unknown route',async()=>assert.equal((await request('/missing')).status,404));
test('missing database',async()=>assert.equal((await request('/api/health')).status,503));
test('invalid email',async()=>assert.equal((await request('/api/register',{email:'bad',password:'abcdefgh'},{DB:{}})).status,400));
test('short password',async()=>assert.equal((await request('/api/register',{email:'a@example.invalid',password:'short'},{DB:{}})).status,400));
test('admin restricted',async()=>assert.equal((await request('/api/admin/scouting',undefined,{DB:{}})).status,403));
test('logout requires session',async()=>assert.equal((await request('/api/logout',{},{DB:{}})).status,401));
test('cross origin blocked',async()=>assert.equal((await request('/api/register',{},{DB:{}},{Origin:'https://other.invalid'})).status,403));
test('valid eight character password reaches database',async()=>{let reached=false;const DB={prepare(sql){assert.match(sql,/SELECT .*users WHERE email/);reached=true;return {bind(){return {first:async()=>({id:'existing'})}}}}};const response=await request('/api/register',{email:'a@example.invalid',password:'abcdefgh',name:'Test'},{DB});assert.equal(response.status,400);assert.equal(reached,true);assert.match((await response.json()).error,/iniciar sesión/);});

test('invalid or oversized JSON is rejected before account lookup',async()=>{
  for (const body of ['{','null','[]',JSON.stringify({name:'x'.repeat(17000)}),new Uint8Array([255])]) {
    const req=new Request(origin+'/api/register',{method:'POST',headers:{Origin:origin},body});
    assert.equal((await worker.fetch(req,{DB:{}})).status,400);
  }
});
test('origin policy also covers future mutation methods',async()=>{
  for (const method of ['PUT','PATCH','DELETE']) {
    const req=new Request(origin+'/api/ecosystems',{method});
    assert.equal((await worker.fetch(req,{DB:{}})).status,403);
  }
});
