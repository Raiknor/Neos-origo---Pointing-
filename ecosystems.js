import {body} from './input.js';
// CAOS NOVA: independent cultural spaces. No competition or ranking mutations.
const roles = new Set(['owner','admin','editor']);
const visibility = new Set(['private','invite','public']);
const kinds = new Set(['page','section','event','gallery','profile','link']);
const columns = 'e.id,e.slug,e.name,e.description,e.visibility,e.created_at';
const text = (v,max) => typeof v==='string' && v.trim().length<=max ? v.trim() : null;
const idPattern = /^[a-f0-9-]{36}$/i;
async function access(db,id,user) {
  return db.prepare('SELECT '+columns+',CASE WHEN e.owner_id=? THEN \'owner\' ELSE m.role END AS role FROM ecosystems e LEFT JOIN ecosystem_members m ON m.ecosystem_id=e.id AND m.user_id=? AND m.role<>\'owner\' WHERE e.id=?').bind(user?.id??null,user?.id??null,id).first();
}
export async function ecosystems({db,route,req,user,json}) {
  if(route!=='ecosystems' && !route.startsWith('ecosystems/')) return;
  const method=req.method;
  if(route==='ecosystems/discover' && method==='GET') {
    const {results}=await db.prepare("SELECT "+columns+" FROM ecosystems e WHERE e.visibility='public' ORDER BY e.created_at DESC,e.id LIMIT 100").all();
    return json({ecosystems:results});
  }
  if(route==='ecosystems') {
    if(!user) return json({error:'Inicia sesión'},401);
    if(method==='GET') {
      const {results}=await db.prepare("SELECT "+columns+",CASE WHEN e.owner_id=? THEN 'owner' ELSE m.role END AS role FROM ecosystems e LEFT JOIN ecosystem_members m ON m.ecosystem_id=e.id AND m.user_id=? AND (m.role!='owner' OR e.owner_id=m.user_id) WHERE e.owner_id=? OR m.user_id IS NOT NULL ORDER BY e.created_at DESC,e.id LIMIT 100").bind(user.id,user.id,user.id).all();
      return json({ecosystems:results});
    }
    if(method==='POST') {
      const b=await body(req), name=text(b?.name,100), description=text(b?.description??'',1000), mode=b?.visibility??'private';
      if(!name || description===null || !visibility.has(mode)) return json({error:'Datos de ecosistema inválidos'},400);
      const id=crypto.randomUUID();
      const stem=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48)||'ecosistema';
      const slug=stem+'-'+id;
      await db.batch([
        db.prepare('INSERT INTO ecosystems(id,owner_id,slug,name,description,visibility) VALUES(?,?,?,?,?,?)').bind(id,user.id,slug,name,description,mode),
        db.prepare("INSERT INTO ecosystem_members(ecosystem_id,user_id,role) VALUES(?,?,'owner')").bind(id,user.id)
      ]);
      return json({id,slug,name,description,visibility:mode,role:'owner'},201);
    }
    return json({error:'Método no permitido'},405,{Allow:'GET, POST'});
  }
  const match=/^ecosystems\/([^/]+)(\/nodes)?$/.exec(route);
  if(!match || !idPattern.test(match[1])) return json({error:'No encontrado'},404);
  const id=match[1], nodes=Boolean(match[2]);
  if(!nodes && method==='GET') {
    return detail(db,id,user,json);
  }
  if(nodes && method==='POST') {
    if(!user) return json({error:'Inicia sesión'},401);
    const e=await access(db,id,user);
    if(!e || (!e.role && e.visibility!=='public')) return json({error:'No encontrado'},404);
    if(!roles.has(e.role)) return json({error:'Acceso restringido'},403);
    const b=await body(req), title=text(b?.title,100), kind=b?.kind??'page', position=b?.position??0, parent=b?.parent_id??null, config=b?.config??{};
    if(!title || !kinds.has(kind) || !Number.isSafeInteger(position) || position<0 || position>100000 || (parent!==null&&(typeof parent!=='string'||!idPattern.test(parent))) || !config || typeof config!=='object' || Array.isArray(config)) return json({error:'Datos de módulo inválidos'},400);
    const encoded=JSON.stringify(config);
    if(new TextEncoder().encode(encoded).length>4096) return json({error:'Configuración demasiado extensa'},400);
    if(parent!==null && !await db.prepare('SELECT id FROM ecosystem_nodes WHERE ecosystem_id=? AND id=? AND archived=0').bind(id,parent).first()) return json({error:'Módulo padre no válido'},400);
    const nodeId=crypto.randomUUID();
    const result=await db.prepare("INSERT INTO ecosystem_nodes(id,ecosystem_id,parent_id,title,kind,position,config_json) SELECT ?,?,?,?,?,?,? WHERE (? IS NULL OR EXISTS(SELECT 1 FROM ecosystem_nodes WHERE ecosystem_id=? AND id=? AND archived=0)) AND (SELECT COUNT(*) FROM ecosystem_nodes WHERE ecosystem_id=?)<500 AND EXISTS(SELECT 1 FROM ecosystems e LEFT JOIN ecosystem_members m ON m.ecosystem_id=e.id AND m.user_id=? AND m.role!='owner' WHERE e.id=? AND (e.owner_id=? OR m.role IN ('admin','editor')))").bind(nodeId,id,parent,title,kind,position,encoded,parent,id,parent,id,user.id,id,user.id).run();
    if(result.meta.changes!==1) return json({error:'Límite de módulos o permiso modificado'},409);
    return json({id:nodeId,revision:1,parent_id:parent,title,kind,position,config},201);
  }
  return json({error:'Método no permitido'},405,{Allow:nodes?'POST':'GET'});
}

// Resolve permission and contents in one SQLite snapshot, including empty spaces.
async function detail(db,id,user,json) {
  const actor = user?.id ?? null;
  const {results} = await db.prepare(`
    SELECT ${columns},json_extract(e.theme_json,'$.theme') AS theme, CASE WHEN e.owner_id=? THEN 'owner' ELSE m.role END AS role,
           n.id AS node_id,n.revision,n.parent_id,n.title,n.kind,n.position,n.config_json
    FROM ecosystems e
    LEFT JOIN ecosystem_members m ON m.ecosystem_id=e.id AND m.user_id=? AND m.role!='owner'
    LEFT JOIN ecosystem_nodes n ON n.ecosystem_id=e.id AND n.archived=0
    WHERE e.id=? AND (e.visibility='public' OR e.owner_id=? OR m.user_id IS NOT NULL)
    ORDER BY n.parent_id,n.position,n.id LIMIT 500
  `).bind(actor,actor,id,actor).all();
  if (!results.length) return json({error:'No encontrado'},404);
  const {slug,name,description,visibility,created_at,role,theme} = results[0];
  const nodes = results.filter(row=>row.node_id!==null).map(
    ({node_id,revision,parent_id,title,kind,position,config_json}) =>
      ({id:node_id,revision,parent_id,title,kind,position,config:JSON.parse(config_json)})
  );
  return json({ecosystem:{id,slug,name,description,visibility,created_at,role,theme},nodes});
}
