// Organizer configuration. Edit these values only before the tournament begins.
const SHEET_TABS = {
  Teams: ['id','seed','name','player1','committee1','player2','committee2'],
  Matches: ['id','court','start','status','scoreA','scoreB'],
  Users: ['id','nickname','salt','pinHash'],
  Predictions: ['userId','matchId','teamId','teamA','teamB','stake','multiplier','createdAt'],
  Votes: ['userId','teamId','updatedAt']
};
const PROP = PropertiesService.getScriptProperties();
function onOpen(){SpreadsheetApp.getUi().createMenu('PADELETO').addItem('Set up tournament','setupTournament').addItem('Sync match rows','syncMatches').addItem('Set up crowd voting','setupVoting').addToUi();}
function sheet_(){const id=PROP.getProperty('SHEET_ID');if(!id)throw Error('Run setupTournament in the bound spreadsheet first.');return SpreadsheetApp.openById(id);}
function tab_(name){const s=sheet_().getSheetByName(name);if(!s)throw Error('Missing tab: '+name);return s;}
function rows_(name){const s=tab_(name),end=s.getLastRow();if(end<2)return [];const headers=SHEET_TABS[name];const actual=s.getRange(1,1,1,headers.length).getValues()[0];if(headers.some((x,i)=>actual[i]!==x))throw Error('Unexpected columns in '+name);return s.getRange(2,1,end-1,headers.length).getValues().filter(r=>r[0]!==''&&r[0]!=null).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i] instanceof Date?r[i].toISOString():r[i]])));}
function append_(name,obj){const s=tab_(name);s.appendRow(SHEET_TABS[name].map(k=>obj[k]??''));}
function data_(){return {votes:rows_('Votes').map(v=>({...v,userId:String(v.userId),teamId:String(v.teamId)})),teams:rows_('Teams').map(t=>({...t,id:String(t.id)})),matches:rows_('Matches'),users:rows_('Users').map(u=>({...u,id:String(u.id),nickname:String(u.nickname)})),predictions:rows_('Predictions').map(p=>({...p,userId:String(p.userId),teamId:String(p.teamId),teamA:String(p.teamA),teamB:String(p.teamB)}))};}
function setupTournament(){
 const s=SpreadsheetApp.getActiveSpreadsheet();if(!s)throw Error('Open Apps Script from the target Google Sheet.');
 PROP.setProperty('SHEET_ID',s.getId());if(!PROP.getProperty('SECRET'))PROP.setProperty('SECRET',Utilities.getUuid()+Utilities.getUuid());
 s.setSpreadsheetTimeZone('Africa/Cairo');
 for(const [name,headers] of Object.entries(SHEET_TABS)){
  let t=s.getSheetByName(name);if(!t)t=s.insertSheet(name);if(t.getLastRow()===0){t.getRange(1,1,1,headers.length).setValues([headers]).setBackground('#1f4fbf').setFontColor('#ede8dc').setFontWeight('bold');t.setFrozenRows(1);t.autoResizeColumns(1,headers.length);}
 }
 // Preserve existing rows; only seed a completely empty tournament.
 const t=s.getSheetByName('Teams');if(t.getLastRow()<2){const seed=TEAMS.map(x=>SHEET_TABS.Teams.map(k=>x[k]));t.getRange(2,1,seed.length,seed[0].length).setValues(seed);}
 s.getSheetByName('Users').getRange('A2:D').setNumberFormat('@');s.getSheetByName('Predictions').getRange('A2:E').setNumberFormat('@');
 const m=s.getSheetByName('Matches');m.getRange('C2:C').setNumberFormat('@');m.getRange('D2:D').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['upcoming','live','completed'],true).setAllowInvalid(false).build());
 // No sample scores in production: Q1's completed result is a local fixture only.
 if(m.getLastRow()<2){const values=MATCHES.map(x=>[x.id,x.court,x.start,'upcoming','','']);m.getRange(2,1,values.length,6).setValues(values);}
 setupVoting();
 syncMatches();
}
// Safe migration: creates only the Votes tab, never resets existing tournament data.
function setupVoting(){
 const lock=LockService.getScriptLock();lock.waitLock(15000);try{
 const sheet=sheet_();let t=sheet.getSheetByName('Votes');if(!t)t=sheet.insertSheet('Votes');
 const headers=SHEET_TABS.Votes;
 if(t.getLastRow()===0){t.getRange(1,1,1,headers.length).setValues([headers]).setBackground('#1f4fbf').setFontColor('#ede8dc').setFontWeight('bold');t.setFrozenRows(1);}
 if(headers.some((h,i)=>t.getRange(1,1,1,headers.length).getValues()[0][i]!==h))throw Error('Unexpected columns in Votes.');
 t.getRange('A2:C').setNumberFormat('@');t.autoResizeColumns(1,headers.length);SpreadsheetApp.flush();
 }finally{lock.releaseLock();}
}
function writeVote_(vote){
 const t=tab_('Votes'),end=t.getLastRow();
 const ids=end>1?t.getRange(2,1,end-1,1).getValues():[];
 const matches=[];ids.forEach((r,i)=>{if(String(r[0])===vote.userId)matches.push(i+2);});
 if(vote.teamId===''){for(const n of matches.reverse())t.deleteRow(n);return;}
 const row=SHEET_TABS.Votes.map(k=>vote[k]);
 if(!matches.length)t.appendRow(row);else{
  t.getRange(matches[0],1,1,row.length).setValues([row]);
  for(const n of matches.slice(1).reverse())t.deleteRow(n);
 }
}
function syncMatches(){const lock=LockService.getScriptLock();lock.waitLock(15000);try{const teams=rows_('Teams').map(t=>({...t,id:String(t.id)})),existing=rows_('Matches'),ids=new Set(existing.map(m=>String(m.id)));const all=matchesOf(buildBracket(teams,existing));for(const m of all){if(!ids.has(m.id))append_('Matches',{id:m.id,court:m.court,start:'',status:'upcoming',scoreA:'',scoreB:''});}SpreadsheetApp.flush();}finally{lock.releaseLock();}}
function secret_(){const s=PROP.getProperty('SECRET');if(!s)throw Error('Server not configured.');return s;}
function hmac_(s){return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(s),secret_())).replace(/=+$/,'');}
function token_(id){const body=Utilities.base64EncodeWebSafe(JSON.stringify({id,exp:Date.now()+86400000})).replace(/=+$/,'');return body+'.'+hmac_(body);}
function userId_(token){try{const [body,sig]=String(token||'').split('.');if(!body||sig!==hmac_(body))return '';const p=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(body+'='.repeat((4-body.length%4)%4))).getDataAsString());return p.exp>Date.now()?String(p.id):'';}catch(e){return '';}}
function login_(data,p){const nickname=String(p.nickname||'').trim(),pin=String(p.pin||'');if(!/^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,23}$/u.test(nickname)||!/^\d{4}$/.test(pin))throw Error('Use a 2–24 character nickname and a four-digit PIN.');
 const id=nickname.toLowerCase(),key='login:'+hmac_(id),cache=CacheService.getScriptCache(),attempts=Number(cache.get(key)||0);if(attempts>=5)throw Error('Too many attempts. Try again in 10 minutes.');
 let u=data.users.find(x=>x.id===id);if(u&&u.pinHash!==hmac_(id+':'+u.salt+':'+pin)){cache.put(key,String(attempts+1),600);throw Error('Incorrect PIN.');}
 if(!u){const salt=Utilities.getUuid();u={id,nickname,salt,pinHash:hmac_(id+':'+salt+':'+pin)};append_('Users',u);data.users.push(u);}cache.remove(key);return {token:token_(id),state:makeState(data,id)};
}
function reply_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function doGet(){try{return reply_({ok:true,state:makeState(data_())});}catch(e){return reply_({ok:false,error:'Tournament data unavailable.'});}}
function doPost(e){let lock;try{const raw=e?.postData?.contents||'';if(raw.length>10000)throw Error('Request too large.');const p=JSON.parse(raw||'{}');if(p.action==='state')return reply_({ok:true,state:makeState(data_(),userId_(p.token))});
 if(!['login','predict','vote'].includes(p.action))throw Error('Unknown action.');lock=LockService.getScriptLock();lock.waitLock(15000);const data=data_();let result;
 if(p.action==='login')result=login_(data,p);else if(p.action==='vote'){const id=userId_(p.token),vote=prepareVote(data,id,p);writeVote_(vote);data.votes=data.votes.filter(v=>v.userId!==id);if(vote.teamId)data.votes.push(vote);result={state:makeState(data,id)};}else{const id=userId_(p.token);const pick=preparePrediction(data,id,p);append_('Predictions',pick);data.predictions.push(pick);result={state:makeState(data,id)};}
 SpreadsheetApp.flush();return reply_({ok:true,...result});
 }catch(e){console.error(e);return reply_({ok:false,error:String(e.message||'Request failed.').slice(0,200)});}finally{if(lock&&lock.hasLock())lock.releaseLock();}}
