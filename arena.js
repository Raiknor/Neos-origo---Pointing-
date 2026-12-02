export async function arena({db,route,req,user,hash,token,json}){
const id=()=>crypto.randomUUID(), rows=async(s,...p)=>(await db.prepare(s).bind(...p).all()).results, one=async(s,...p)=>db.prepare(s).bind(...p).first();
const fail=(error,status=400)=>json({error},status);
if(route==='judge'&&req.method==='POST'){
const b=await req.json();if(typeof b.code!=='string')return fail('Código requerido');
const j=await one("SELECT j.id,j.battle_id,b.state,b.rules_json FROM judge_assignments j JOIN battles b ON b.id=j.battle_id WHERE j.access_token_hash=? AND j.revoked_at IS NULL AND j.expires_at>?",await hash(b.code),new Date().toISOString());if(!j)return fail('Invitación inválida',403);
const participants=await rows('SELECT c.id,c.stage_name,bc.side FROM battle_competitors bc JOIN competitors c ON c.id=bc.competitor_id WHERE bc.battle_id=? ORDER BY bc.side,bc.position',j.battle_id);
const rounds=await rows('SELECT id,number,kind,duration_seconds FROM rounds WHERE battle_id=? ORDER BY number',j.battle_id);
if(!b.votes)return json({participants,rounds,state:j.state,rules:JSON.parse(j.rules_json),submitted:await rows('SELECT round_id,competitor_id FROM ballots WHERE judge_assignment_id=?',j.id)});
if(j.state!=='judging')return fail('Votación cerrada',409);
const r=rounds.find(x=>x.id===b.round);if(!r||!Array.isArray(b.votes)||b.votes.length!==participants.length||new Set(b.votes.map(v=>v.id)).size!==participants.length)return fail('Votación incompleta');
const rules=JSON.parse(j.rules_json);
for(const v of b.votes){if(!participants.some(p=>p.id===v.id)||!Number.isFinite(v.score)||v.score<0||v.score>rules.max||!Number.isFinite(v.penalty)||v.penalty<0||v.penalty>v.score)return fail('Puntuación inválida')}
const statements=b.votes.map(v=>db.prepare("INSERT INTO ballots(id,battle_id,round_id,judge_assignment_id,competitor_id,scores_json,penalty) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM battles WHERE id=? AND state='judging')").bind(id(),j.battle_id,r.id,j.id,v.id,JSON.stringify({total:v.score}),v.penalty,j.battle_id));
try{const result=await db.batch(statements);if(result.some(x=>!x.meta.changes))return fail('Votación cerrada',409)}catch{return fail('Ronda ya enviada o no disponible',409)}return json({ok:true});
}
if(!route.startsWith('arena/'))return null;if(!user)return fail('Inicia sesión',401);
const parts=route.split('/'),event=parts[1],battle=parts[2],action=parts[3];
const owned=await one('SELECT e.id FROM events e JOIN organizations o ON o.id=e.organization_id WHERE e.id=? AND o.owner_user_id=?',event,user.id);if(!owned)return fail('Evento no encontrado',404);
if(!battle&&req.method==='GET')return json({battles:await rows('SELECT id,format,scoring_mode,state FROM battles WHERE event_id=? ORDER BY created_at DESC',event)});
if(!battle&&req.method==='POST'){
const b=await req.json(), formats={'1v1':2,'2v2':4,'3v3':6,'todos':0},modes=['FMS','Red Bull','Técnica','Mixta','Personalizada'];
if(!Object.hasOwn(formats,b.format)||!modes.includes(b.mode)||!Array.isArray(b.names)||b.names.length<2||b.names.length>12||(formats[b.format]&&b.names.length!==formats[b.format])||b.names.some(n=>typeof n!=='string'||!n.trim()||n.length>80)||!Number.isInteger(b.judges)||b.judges<3||b.judges>5||!Number.isInteger(b.rounds)||b.rounds<1||b.rounds>12||!Number.isInteger(b.max)||b.max<1||b.max>100||!Number.isInteger(b.duration)||b.duration<10||b.duration>600)return fail('Configuración inválida');
const bid=id(),rules={max:b.max,judges:b.judges,method:'total experimental'},st=[db.prepare('INSERT INTO battles(id,event_id,format,scoring_mode,rules_json) VALUES(?,?,?,?,?)').bind(bid,event,b.format,b.mode,JSON.stringify(rules))],codes=[];
for(let i=0;i<b.names.length;i++){const cid=id(),side=b.format==='todos'?i+1:Math.floor(i/(b.names.length/2))+1;st.push(db.prepare('INSERT INTO competitors(id,stage_name) VALUES(?,?)').bind(cid,b.names[i].trim()),db.prepare('INSERT INTO battle_competitors(battle_id,competitor_id,side,position) VALUES(?,?,?,?)').bind(bid,cid,side,i+1))}
for(let i=1;i<=b.rounds;i++)st.push(db.prepare('INSERT INTO rounds(id,battle_id,number,kind,duration_seconds) VALUES(?,?,?,?,?)').bind(id(),bid,i,String(b.kind||'Minuto libre').slice(0,80),b.duration));
for(let i=0;i<b.judges;i++){const code=token();codes.push(code);st.push(db.prepare('INSERT INTO judge_assignments(id,battle_id,access_token_hash,expires_at) VALUES(?,?,?,?)').bind(id(),bid,await hash(code),new Date(Date.now()+86400000).toISOString()))}await db.batch(st);return json({id:bid,codes},201);
}
const match=await one('SELECT * FROM battles WHERE id=? AND event_id=?',battle,event);if(!match)return fail('Batalla no encontrada',404);
if(req.method==='GET'){const progress=await one('SELECT COUNT(*) count FROM ballots WHERE battle_id=?',battle),expected=await one('SELECT (SELECT COUNT(*) FROM rounds WHERE battle_id=?)*(SELECT COUNT(*) FROM battle_competitors WHERE battle_id=?)*(SELECT COUNT(*) FROM judge_assignments WHERE battle_id=?) count',battle,battle,battle);let results=null;if(match.state==='published')results=await rows("SELECT bc.side,SUM(CAST(json_extract(v.scores_json,'$.total') AS REAL)-v.penalty) score FROM ballots v JOIN battle_competitors bc ON bc.battle_id=v.battle_id AND bc.competitor_id=v.competitor_id WHERE v.battle_id=? GROUP BY bc.side ORDER BY score DESC",battle);return json({state:match.state,progress:progress.count,expected:expected.count,results})}
if(action==='open'&&req.method==='POST'){const r=await db.prepare("UPDATE battles SET state='judging' WHERE id=? AND state='pending'").bind(battle).run();return r.meta.changes?json({ok:true}):fail('Estado inválido',409)}
if(action==='publish'&&req.method==='POST'){const r=await db.prepare("UPDATE battles SET state='published',result_published_at=CURRENT_TIMESTAMP WHERE id=? AND state='judging' AND (SELECT COUNT(*) FROM ballots WHERE battle_id=?)=(SELECT COUNT(*) FROM rounds WHERE battle_id=?)*(SELECT COUNT(*) FROM battle_competitors WHERE battle_id=?)*(SELECT COUNT(*) FROM judge_assignments WHERE battle_id=?)").bind(battle,battle,battle,battle,battle).run();return r.meta.changes?json({ok:true}):fail('Faltan votos o la batalla está cerrada',409)}
return fail('No encontrado',404);
}