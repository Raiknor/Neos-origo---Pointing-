// Delivered as part of the existing external app.js, with shared DOM helpers.
export const organizationUI = `
async function loadOrganizations() {
  const out = el('orgRequests');
  const {mine,queue} = await api('organizations');
  out.replaceChildren();
  const labels = {pending:'Pendiente',approved:'Aprobada',rejected:'Rechazada'};
  for (const r of mine) {
    const row = node('p',r.name+' · '+labels[r.decision],out);
    if (r.decision==='approved') btn('Usar '+r.name,()=>{
      el('org').value=r.name;
      el('event').focus();
    },row);
  }
  if (queue.length) node('h3','Solicitudes por revisar',out);
  for (const r of queue) {
    const group = node('fieldset','',out);
    node('legend',r.name+' · solicitante '+r.applicant,group);
    const label = node('label','Confirmo el contacto directo con esta cuenta',group);
    const box = node('input','',label);
    box.type='checkbox';
    async function decide(decision) {
      await api('organizations/review',{id:r.id,decision,contacted:box.checked});
      await loadOrganizations();
      el('orgRequests').focus();
    }
    btn('Aprobar',()=>decide('approved'),group);
    btn('Rechazar',()=>decide('rejected'),group);
  }
}
el('requestOrg').onclick=run(async()=>{
  await api('organizations',{name:el('org').value});
  await loadOrganizations();
});
`;
