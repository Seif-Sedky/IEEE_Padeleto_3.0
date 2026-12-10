import {CONFIG} from './config.js';
import {TEAMS,MATCHES} from './seed.js?v=podium1';
import {makeState,preparePrediction,prepareVote} from './engine.js?v=podium1';
const KEY='padeleto-local-podium-v1', SESSION='padeleto-session-'+(CONFIG.mock?'local':'remote');
export const session={get:()=>sessionStorage.getItem(SESSION)||'',set:t=>t?sessionStorage.setItem(SESSION,t):sessionStorage.removeItem(SESSION)};
function localData(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d)return d;}catch{} return {teams:TEAMS,matches:MATCHES,users:[],predictions:[],votes:[]};}
function save(d){localStorage.setItem(KEY,JSON.stringify(d));}
async function local(action,p){const d=localData(),id=session.get();if(action==='state')return {state:makeState(d,id)};if(action==='login'){
 const nickname=String(p.nickname||'').trim(),pin=String(p.pin||'');if(!/^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,23}$/u.test(nickname)||!/^\d{4}$/.test(pin))throw Error('Use a 2–24 character nickname and a four-digit PIN.');
 const key=nickname.toLowerCase(),digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key+':'+pin)),hash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('');
 let user=d.users.find(u=>u.id===key);if(user&&user.hash!==hash)throw Error('Incorrect PIN.');if(!user){user={id:key,nickname,hash};d.users.push(user);save(d);}return {token:key,state:makeState(d,key)};
 }if(action==='vote'){const vote=prepareVote(d,id,p);d.votes=(d.votes||[]).filter(v=>v.userId!==id);if(vote.teamId)d.votes.push(vote);save(d);return {state:makeState(d,id)};}if(action==='predict'){d.predictions.push(preparePrediction(d,id,p));save(d);return {state:makeState(d,id)};}throw Error('Unknown action.');}
export async function api(action='state',payload={}){
 if(CONFIG.mock)return local(action,payload);
 if(!CONFIG.apiUrl)throw Error('The tournament server is not configured.');
 const response=await fetch(CONFIG.apiUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,token:session.get(),...payload}),redirect:'follow',credentials:'omit',cache:'no-store'});
 if(!response.ok)throw Error('Tournament server is unavailable.');const data=await response.json();if(!data.ok)throw Error(data.error||'Request failed.');return data;
}
