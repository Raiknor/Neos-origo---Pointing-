import test from 'node:test';
import assert from 'node:assert/strict';
import {pbkdf2Sync,randomUUID} from 'node:crypto';
import {encodePassword,verifyPassword} from '../credentials.js';
test('legacy PBKDF2 checks before upgrading, without accepting unknown formats',async()=>{
  const password=randomUUID(),salt=randomUUID();
  const legacy=salt+':'+pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex');
  const {ok,upgrade}=await verifyPassword(password,legacy);
  assert(ok);
  assert.equal(upgrade,'pbkdf2-sha256:100000:'+legacy);
  assert.deepEqual(await verifyPassword(password,upgrade),{ok:true,upgrade:undefined});
  assert.equal((await verifyPassword(password+'x',legacy)).ok,false);
  assert.equal((await verifyPassword(password,'unknown:'+legacy)).ok,false);
  assert.notEqual(await encodePassword(password),await encodePassword(password));
});
