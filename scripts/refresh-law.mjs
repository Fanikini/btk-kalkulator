import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import {SOURCE,BASE,parseLaw,blockRequest,ruleSignature} from '../docs/parser.mjs';

const directory=new URL('../docs/law.json',import.meta.url);
const before=JSON.parse(await fs.readFile(directory,'utf8'));
const baseline=JSON.parse(await fs.readFile(new URL('../docs/baseline-rules.json',import.meta.url),'utf8'));
const hash=d=>createHash('sha256').update(JSON.stringify(Object.entries(d.nodes).sort(([a],[b])=>a.localeCompare(b)))).digest('hex');
const now=()=>new Date().toISOString();
async function save(d){await fs.writeFile(directory,JSON.stringify(d));}
async function run(){
 const mainResp=await fetch(SOURCE,{headers:{Accept:'text/html','User-Agent':'Btk-Kalkulator/1.0 (daily official statute check)'},signal:AbortSignal.timeout(35000)});
 if(!mainResp.ok)throw Error('Nemzeti Jogszabálytár HTTP '+mainResp.status);
 const main=await mainResp.text(),req=blockRequest(main);
 let extra='';
 if(req.data.length){
  const res=await fetch(BASE+'/ajax/njtGetBlock.json',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8','X-Requested-With':'XMLHttpRequest','Referer':SOURCE},body:JSON.stringify(req),signal:AbortSignal.timeout(45000)});
  if(!res.ok)throw Error('NJT jogszabályblokkok HTTP '+res.status);
  extra=await res.text();
 }
 const fresh=parseLaw(main,extra);
 fresh.online=true;fresh.lastAttempt=now();
 fresh.changed=before.version!==fresh.version||hash(before)!==hash(fresh);
 if(fresh.changed){
  const archive=new URL('../archive/',import.meta.url);await fs.mkdir(archive,{recursive:true});
  const name=before.version.replaceAll('.','-')+'-'+hash(before).slice(0,12)+'.json';
  await fs.writeFile(new URL(name,archive),JSON.stringify(before));
  console.log('::notice::A Btk. szövegállapota változott: '+before.version+' → '+fresh.version+'. Korábbi változat archiválva.');
 }
 if(ruleSignature(fresh)!==baseline)console.log('::warning::Számítási szabály változott, a kalkulátor szakmai felülvizsgálatig letiltja a számításokat.');
 await save(fresh);
 console.log('NJT-ellenőrzés sikeres: '+fresh.version+'; '+Object.keys(fresh.nodes).length+' szövegelem.');
}
try{await run()}catch(e){
 const attempt={...before,online:false,error:'A napi NJT-ellenőrzés sikertelen, az utolsó letöltött törvényszöveg látható. ('+e.message+')',lastAttempt:now()};
 await save(attempt);
 console.warn('::warning::'+attempt.error);
 // Publish the warning with the last known data rather than silently serving an old snapshot.
}
