import assert from 'node:assert/strict';
const origin = 'http://127.0.0.1:'+Number(process.argv[2]);
async function call(route, status, data, cookie = '') {
  const res = await fetch(origin+'/api/'+route, {
    method: data ? 'POST' : 'GET',
    headers: {origin, cookie, 'Content-Type':'application/json'},
    body: JSON.stringify(data), redirect:'error'
  });
  assert.equal(res.status, status, route+' '+res.status);
  return res;
}
const account = {name:'Crew',email:'crew@example.invalid',password:crypto.randomUUID()};
const registration = await call('register',200,account);
const header = registration.headers.get('set-cookie');
assert.match(header,/HttpOnly; Secure; SameSite=Strict/);
const cookie = header.split(';')[0];
const space = await (await call('ecosystems',201,{name:'Taller'},cookie)).json();
assert.equal(space.visibility,'private');
const route = 'ecosystems/'+space.id;
await call(route,404);
await call(route+'/nodes',201,{title:'Historia'},cookie);
await call('logout',200,{},cookie);
await call(route,404,undefined,cookie);
const login = await call('login',200,account);
const next = login.headers.get('set-cookie').split(';')[0];
const detail = await (await call(route,200,undefined,next)).json();
assert.equal(detail.nodes[0].title,'Historia');
console.log('D1 local: registro, privacidad, módulo, cierre, revocación y reingreso correctos');
