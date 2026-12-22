import {lookup,ruleSignature} from './parser.mjs';
import {compute} from './calc.mjs';

let cached=null, baseline=null;
const result=(v,status=200)=>({ok:status<400,status,json:async()=>v});
let loadPromise;
async function load(force=false){
 if(force){cached=null;loadPromise=null;}
 if(cached)return cached;
 if(loadPromise)return loadPromise;
 loadPromise=(async()=>{
   const r=await fetch('./law.json',{cache:'no-store'});
   if(!r.ok)throw Error('A közzétett jogszabályadatbázis nem tölthető be.');
   const d=await r.json();
   if(!d.version||!d.checked||!d.nodes?.['SZ94@BE0'])throw Error('Az adatbázis sérült vagy hiányos.');
   if(baseline===null){const b=await fetch('./baseline-rules.json');if(!b.ok)throw Error('Az ellenőrzött számítási szabályok nem olvashatók.');baseline=await b.json();}
   cached={...d,rulesChanged:ruleSignature(d)!==baseline};return cached;
 })();
 try{return await loadPromise}finally{loadPromise=null}
}
function status(d){
 const outdated=Date.now()-new Date(d.checked).getTime()>36*60*60*1000;
 return {version:d.version,checked:d.checked,online:!!d.online,error:d.error||(outdated?'36 óránál régebbi jogszabályadatok. Ellenőrizd az NJT-t és az automatikus frissítés beállításait.':null),lastAttempt:d.lastAttempt||null,changed:!!d.changed,rulesChanged:!!d.rulesChanged};
}
export function localCalculate(d,{mode,rows}){
 if(d.rulesChanged)throw Error('A számítási szabályok megváltoztak; felülvizsgálatig a számítás szünetel.');
 if(!['single','group','total'].includes(mode))throw Error('Válassz számítási módot.');
 if(!Array.isArray(rows)||rows.some(r=>!r||typeof r!=='object'))throw Error('Nem olvasható a tétellista. Töltsd újra az oldalt.');
 if(rows.length>100)throw Error('Legfeljebb 100 tétel adható meg.');
 if(mode==='single'&&rows.length!==1)throw Error('Egyedi középmértékhez pontosan egy tétel szükséges. Több bűncselekményhez válaszd a Halmazati büntetés fület.');
 if(mode!=='single'&&rows.length<2)throw Error('Legalább két tétel szükséges.');
 if(mode==='total'){if(rows.some(r=>!r.eligible||!/^\d{4}-\d{2}-\d{2}$/.test(r.offence)||!/^\d{4}-\d{2}-\d{2}$/.test(r.judgment)))throw Error('Az összbüntetés feltételei nem ellenőrizhetők.');const earliest=rows.map(r=>r.judgment).sort()[0];if(rows.some(r=>r.offence>=earliest))throw Error('A dátumfeltétel nem teljesül.');}
 if(rows.some(r=>!['none','recidivist','organized'].includes(r.mod)))throw Error('Nem támogatott emelési szabály.');
 return compute(mode,rows);
}
export async function apiFetch(path,params={}){
 try{
   const u=new URL(path,'https://local.invalid/');
   const d=await load(u.searchParams.get('refresh')==='1');
   if(u.pathname==='/api/status')return result(status(d));
   if(u.pathname==='/api/lookup')return result(lookup(d,(u.searchParams.get('q')||'').slice(0,200)));
   if(u.pathname==='/api/calculate'&&params.method==='POST')return result(localCalculate(d,JSON.parse(params.body)));
   return result({error:'Ismeretlen művelet.'},404);
 }catch(e){if(path.startsWith('/api/status'))return result({error:e.message,online:false},400);return result({error:e.message},400)}
}
