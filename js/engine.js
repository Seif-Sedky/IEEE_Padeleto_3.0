// Shared pure tournament rules. This module is also embedded in backend/Code.gs.
export const INITIAL_RP = 1000;
export function roundName(size) { return ({2:'Final',4:'Semifinals',8:'Quarterfinals'})[size] || `Round of ${size}`; }
export function matchPrefix(size) { return ({2:'F',4:'S',8:'Q'})[size] || `R${size}-`; }
// Match IDs and team IDs are stable. P3 uses the losers of S1 and S2.
function makeMatch({id,round,roundName,a,b,sources,raw={},autoBye=false,defaultCourt=1,sourceResult='winner'}) {
  let status=['live','completed'].includes(String(raw.status).toLowerCase())?String(raw.status).toLowerCase():'upcoming';
  const validScore=x=>x!==''&&x!==null&&x!==undefined&&Number.isInteger(Number(x))&&Number(x)>=0;
  const sa=validScore(raw.scoreA)?Number(raw.scoreA):null, sb=validScore(raw.scoreB)?Number(raw.scoreB):null;
  if(!a||!b||status==='completed'&&(sa===null||sb===null||sa===sb))status='upcoming';
  if(autoBye)status='bye';
  const winner=autoBye?(a||b):status==='completed'?(sa>sb?a:b):null;
  const start=String(raw.start||'').trim().replace(/^'/,'');
  return {id,round,roundName,a:a||null,b:b||null,sources,sourceResult,winner,status,scoreA:a&&b?sa:null,scoreB:a&&b?sb:null,court:Number(raw.court)||defaultCourt,start};
}
export function completedLoser(m){return m?.status==='completed'&&m.a&&m.b&&(m.winner===m.a||m.winner===m.b)?(m.winner===m.a?m.b:m.a):null;}
export function buildBracket(teams, rows=[]) {
  const ordered = [...teams].filter(t=>t.id && t.name).sort((a,b)=>Number(a.seed)-Number(b.seed)||String(a.id).localeCompare(String(b.id)));
  if(ordered.length<2) return [];
  const size=2**Math.ceil(Math.log2(ordered.length));
  const byes=size-ordered.length, slots=[]; let k=0;
  // Consecutive seeds face each other, with one bye per first-round match until exhausted.
  // Seed order is the draw order, not competitive ranking. Spread bye matches across halves.
  const byePositions=new Set(Array.from({length:byes},(_,i)=>Math.floor(i*(size/2)/byes)));
  for(let i=0;i<size/2;i++){slots.push(ordered[k++]?.id||null);slots.push(byePositions.has(i)?null:(ordered[k++]?.id||null));}
  const rounds=[], input=new Map(rows.map(r=>[String(r.id),r]));
  for(let n=size,ri=0;n>=2;n/=2,ri++){
    const matches=[];
    for(let i=0;i<n/2;i++){
      const id=matchPrefix(n)+(i+1), raw=input.get(id)||{}, previous=rounds[ri-1]?.matches;
      const sources=ri?[previous[2*i].id,previous[2*i+1].id]:[];
      const a=ri?previous[2*i].winner:slots[2*i], b=ri?previous[2*i+1].winner:slots[2*i+1];
      matches.push(makeMatch({id,round:ri,roundName:roundName(n),a,b,sources,raw,autoBye:ri===0&&Boolean(a)!==Boolean(b),defaultCourt:i%3+1}));
    }
    rounds.push({name:roundName(n),matches});
  }
  // Keep the playoff outside the elimination rounds so its winner never feeds F1.
  if(ordered.length>=4){
    const semifinals=rounds[rounds.length-2].matches;
    rounds[rounds.length-1].placement=makeMatch({id:'P3',round:rounds.length-1,roundName:'Third-place playoff',a:completedLoser(semifinals[0]),b:completedLoser(semifinals[1]),sources:semifinals.map(m=>m.id),sourceResult:'loser',raw:input.get('P3')||{},defaultCourt:1});
  }
  return rounds;
}
export function matchesOf(rounds){return rounds.flatMap(r=>r.placement?[...r.matches,r.placement]:r.matches);}
export function podiumFor(matches=[]){
  const final=matches.find(m=>m.id==='F1'),bronze=matches.find(m=>m.id==='P3');
  const silver=completedLoser(final),fourth=completedLoser(bronze);
  return {first:silver?final.winner:null,second:silver,third:fourth?bronze.winner:null,fourth};
}
export function isOpen(match, now=Date.now()) {return !!(match&&match.a&&match.b&&match.status==='upcoming'&&Number.isFinite(Date.parse(match.start))&&now<Date.parse(match.start));}
export function validPick(p,m){return !!m&&((p.teamA===m.a&&p.teamB===m.b)||(p.teamA===m.b&&p.teamB===m.a))&&(p.teamId===m.a||p.teamId===m.b);}
export function oddsFor(match, predictions){
  if(!match?.a||!match?.b)return {};
  const picks=predictions.filter(p=>p.matchId===match.id&&validPick(p,match));
  const total=picks.length+4; // two prior picks per side, avoids infinite odds
  return Object.fromEntries([match.a,match.b].map(id=>[id,Math.round(Math.min(5,Math.max(1.15,total/(picks.filter(p=>p.teamId===id).length+2)))*100)/100]));
}
export function outcome(p,match){
  if(!validPick(p,match))return 'void';
  if(match.status!=='completed')return 'pending';
  return match.winner===p.teamId?'won':'lost';
}
export function balanceFor(userId,predictions,matches){
  return predictions.filter(p=>p.userId===userId).reduce((rp,p)=>{
    const status=outcome(p,matches.find(m=>m.id===p.matchId));
    return rp+(status==='void'?0:-Number(p.stake)+(status==='won'?Math.floor(Number(p.stake)*Number(p.multiplier)):0));
  },INITIAL_RP);
}
// One active vote per valid audience account, independent of match picks.
export function activeVotes(data){
  const users=new Set((data.users||[]).map(u=>u.id));
  const teams=new Set((data.teams||[]).filter(t=>t.id&&t.name).map(t=>t.id));
  const votes=new Map();
  for(const v of data.votes||[]){
    if(users.has(v.userId)&&teams.has(v.teamId))votes.set(v.userId,v.teamId);
  }
  return votes;
}
export function prepareVote(data,userId,request,now=Date.now()){
  if(!userId||!(data.users||[]).some(u=>u.id===userId))throw Error('Sign in or create a free audience account first.');
  // An explicit empty teamId removes the user's vote. Missing/invalid IDs are rejected.
  const teamId=request.teamId;
  if(typeof teamId!=='string'||(teamId!==''&&!data.teams.some(t=>t.id===teamId&&t.name)))throw Error('Choose a valid team.');
  return {userId,teamId,updatedAt:new Date(now).toISOString()};
}
export function teamStats(teams,matches,votes=new Map()){
  const totals=new Map();for(const id of votes.values())totals.set(id,(totals.get(id)||0)+1);
  return teams.map(t=>{
    const played=matches.filter(m=>m.status==='completed'&&(m.a===t.id||m.b===t.id));
    const wins=played.filter(m=>m.winner===t.id).length;
    const scored=played.reduce((s,m)=>s+(m.a===t.id?m.scoreA:m.scoreB),0), conceded=played.reduce((s,m)=>s+(m.a===t.id?m.scoreB:m.scoreA),0);
    const popularity=totals.get(t.id)||0;
    return {...t,wins,losses:played.length-wins,scored,conceded,diff:scored-conceded,popularity,next:matches.find(m=>['upcoming','live'].includes(m.status)&&(m.a===t.id||m.b===t.id))||null};
  });
}
export function makeState(data,userId='',now=Date.now()){
  const rounds=buildBracket(data.teams,data.matches),matches=matchesOf(rounds),predictions=data.predictions||[],users=data.users||[],votes=activeVotes(data);
  return {rounds,matches:matches.map(m=>({...m,odds:oddsFor(m,predictions),open:isOpen(m,now)})),teams:teamStats(data.teams,matches,votes),voteCount:votes.size,rankings:users.map(u=>({nickname:u.nickname,rp:balanceFor(u.id,predictions,matches)})).sort((a,b)=>b.rp-a.rp||a.nickname.localeCompare(b.nickname)),me:users.some(u=>u.id===userId)?{nickname:users.find(u=>u.id===userId).nickname,favoriteTeamId:votes.get(userId)||'',rp:balanceFor(userId,predictions,matches),picks:predictions.filter(p=>p.userId===userId).map(p=>({...p,outcome:outcome(p,matches.find(m=>m.id===p.matchId))}))}:null,now};
}
export function preparePrediction(data,userId,request,now=Date.now()){
  const matches=matchesOf(buildBracket(data.teams,data.matches)),m=matches.find(x=>x.id===request.matchId),predictions=data.predictions||[];
  if(!data.users.some(u=>u.id===userId))throw Error('Sign in first.');
  if(!isOpen(m,now))throw Error('Predictions for this match are closed.');
  if(![m.a,m.b].includes(request.teamId))throw Error('Choose a team in this match.');
  if(predictions.some(p=>p.userId===userId&&p.matchId===m.id&&validPick(p,m)))throw Error('You already have a pick for this match.');
  const balance=balanceFor(userId,predictions,matches),stake=request.stake==='all'?balance:Number(request.stake);
  if(!Number.isInteger(stake)||stake<=0||stake>balance||(![50,100,250].includes(stake)&&request.stake!=='all'))throw Error('Choose a valid stake within your available RP.');
  const multiplier=oddsFor(m,predictions)[request.teamId];
  if(Number(request.multiplier)!==multiplier)throw Error('The multiplier changed. Review the updated offer and try again.');
  return {userId,matchId:m.id,teamId:request.teamId,teamA:m.a,teamB:m.b,stake,multiplier,createdAt:new Date(now).toISOString()};
}
