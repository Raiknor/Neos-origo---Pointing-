// Experimental diagnostics only; not an official MICE scoring formula.
export function calibrate(observations,{minSamples=10,minRaters=3}={}){
 if(!Array.isArray(observations))throw new TypeError('observations');
 const groups=new Map(),seen=new Set();
 for(const o of observations){
  if(!o||!['version','variable','performance','rater','evidence'].every(k=>typeof o[k]==='string'&&o[k].trim())||!Number.isFinite(o.score)||o.score<0||o.score>1)throw new TypeError('Invalid observation');
  const key=JSON.stringify([o.version,o.variable,o.performance,o.rater]);
  if(seen.has(key))throw new Error('Duplicate observation');seen.add(key);
  const g=JSON.stringify([o.version,o.variable]);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(o);
 }
 return [...groups].map(([key,rows])=>{
  const [version,variable]=JSON.parse(key), performances=new Map();
  for(const o of rows){if(!performances.has(o.performance))performances.set(o.performance,[]);performances.get(o.performance).push(o.score)}
  const paired=[...performances.values()].filter(a=>a.length>=2);
  const disagreement=paired.length?paired.reduce((s,a)=>s+Math.max(...a)-Math.min(...a),0)/paired.length:null;
  const raters=new Set(rows.map(o=>o.rater)).size;
  return {version,variable,observations:rows.length,raters,performances:performances.size,pairedPerformances:paired.length,disagreement,readyForReview:paired.length>=minSamples&&raters>=minRaters};
 });
}
