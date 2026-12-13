import {membership} from './membership.js';
import {readObject,InvalidInput,checkOrigin} from './input.js';
import {auth} from './auth.js';
import {ecosystems} from './ecosystems.js';
import {admin} from './admin.js';
import {arena} from './arena.js';
import {html,css,client} from './ui.js';
const enc=new TextEncoder();const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
async function derive(p,s){const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(s),iterations:100000,hash:'SHA-256'},k,256))}
const token=()=>crypto.randomUUID()+crypto.randomUUID();
const json=(x,status=200,headers={})=>Response.json(x,{status,headers:{'Cache-Control':'no-store',...headers}});
const clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
export default {async fetch(req,env){const url=new URL(req.url),path=url.pathname; if(req.method==='GET'&&['/app.css','/app.js'].includes(path))return new Response(path==='/app.css'?css:client,{headers:{'Content-Type':path==='/app.css'?'text/css; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}}); if(['/','/login','/register','/dashboard','/judge'].includes(path))return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Cache-Control':'no-store'}});if(!path.startsWith('/api/'))return json({error:'No encontrado'},404);if(!env.DB)return json({error:'Base de datos no vinculada'},503);
const db=env.DB;try{
if(!checkOrigin(req,url.origin))return json({error:'Origen no permitido'},403);
const route=path.slice(5);if(route==='health'){await db.prepare('SELECT 1').first();return json({ok:true})}
if(route==='public'&&req.method==='GET')return json({events:(await db.prepare("SELECT e.title,e.status,o.name organization FROM events e JOIN organizations o ON o.id=e.organization_id WHERE e.status IN ('live','completed') ORDER BY e.created_at DESC LIMIT 100").all()).results});
const {user,digest}=await session(req,db);
const authResult=await auth({db,route,req,user,digest,hash,token,derive,json,clean});if(authResult)return authResult;
const membershipResult=await membership({db,route,req,user,json});if(membershipResult)return membershipResult;
const ecosystemResult=await ecosystems({db,route,req,user,json});if(ecosystemResult)return ecosystemResult;
const adminResult=await admin({db,route,req,user,json,clean});if(adminResult)return adminResult;
const arenaResult=await arena({db,route,req,user,hash,token,json});if(arenaResult)return arenaResult;
if(!user)return json({error:'Inicia sesión'},401);
if(route==='events'&&req.method==='GET')return json({events:(await db.prepare('SELECT e.id,e.title,e.status,o.name organization FROM events e JOIN organizations o ON o.id=e.organization_id WHERE o.owner_user_id=? ORDER BY e.created_at DESC').bind(user.id).all()).results});
if(route==='events'&&req.method==='POST'){const b=await readObject(req),name=clean(b.organization,100),title=clean(b.title,100);if(!name||!title)return json({error:'Completa ambos nombres'},400);let o=await db.prepare('SELECT id FROM organizations WHERE owner_user_id=? AND name=?').bind(user.id,name).first();if(!o){o={id:crypto.randomUUID()};await db.prepare('INSERT INTO organizations(id,name,slug,owner_user_id) VALUES(?,?,?,?)').bind(o.id,name,o.id,user.id).run()}await db.prepare('INSERT INTO events(id,organization_id,title) VALUES(?,?,?)').bind(crypto.randomUUID(),o.id,title).run();return json({ok:true},201)}
return json({error:'No encontrado'},404);
}catch(e){if(e instanceof InvalidInput)return json({error:'Solicitud inválida'},400);console.error('Error interno del Worker');return json({error:'Error interno del servicio'},500)}}};
async function session(req,db) {
  const cookie=req.headers.get('Cookie')?.match(/(?:^|; )neos_session=([^;]+)/)?.[1];
  const digest=cookie?await hash(cookie):null;
  const user=digest?await db.prepare('SELECT u.id,u.display_name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').bind(digest,Date.now()).first():null;
  return {user,digest};
}
