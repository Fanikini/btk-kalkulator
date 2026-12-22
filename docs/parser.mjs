export const SOURCE='https://njt.jog.gov.hu/jogszabaly/2012-100-00-00';
export const BASE='https://njt.jog.gov.hu';
export function clean(s){return s.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi,'').replace(/<!--.*?-->/gs,'').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/\s+/gu,' ').trim()}
export function parseLaw(main,extra=''){
 const version=main.match(/class="hataly"[^>]*>\s*([\d.]+)/)?.[1]; if(!version)throw Error('Az időállapot nem olvasható.');
 const raw=main+'\n'+extra; const nodes={};const titles={};let title='';
 for(const m of raw.matchAll(/<span class="jhId" id="([^"]+)"><\/span>([\s\S]*?)(?=<span class="jhId"|$)/g)){
   const id=m[1]; const chunk=m[2]; 
   if(/^TA\d+$/.test(id)){const t=chunk.match(/class="tagoloCim"[^>]*>([\s\S]*?)<\/div>/);if(t)title=clean(t[1]);continue}
   if(!/^SZ\d+[A-Z]*(?:@(?:BE|PO|AP)[A-Z0-9]+)*$/.test(id))continue;
   const body=chunk.split(/<div[^>]+(?:class="pH|class="footnote|id="footnote)/)[0];
   const p=[...body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(x=>clean(x[1])).filter(Boolean);
   if(p.length)nodes[id]=p.join(' ');
   if(!id.includes('@')&&title)titles[id]=title;
 }
 if(!nodes['SZ36@BE0']||!nodes['SZ81@BE3']||!nodes['SZ94@BE0']||!nodes['SZ370@BE2']||!nodes['SZ373@BE3']||Object.keys(nodes).length<2800)throw Error('A teljes Btk. letöltése nem ellenőrizhető.');
 return {version,checked:new Date().toISOString(),nodes,titles};
}
export function blockRequest(main){return {documentId:'2012-100-00-00',data:[...main.matchAll(/class="pH borderStart" data-show-order="(\d+)"(?: data-last-show-order="(\d+)")?/g)].map(m=>({start:+m[1],...(m[2]?{last:+m[2]}:{})}))}}
export function refKey(value){
 const t=value.trim().toUpperCase().replace(/BTK\.?\s*/,'').replace(/\s+/g,' ');
 const m=t.match(/^(\d+)\s*(?:\/\s*([A-Z]))?\.?\s*§?\s*(?:\(\s*(\d+[A-Z]?)\s*\)\s*(?:BEKEZDÉS)?\s*)?(?:([A-Z])\s*\)\s*(?:PONT)?\s*)?(?:([A-Z]{2})\s*\)\s*(?:ALPONT)?\s*)?$/u);
 if(!m)return null;return 'SZ'+m[1]+(m[2]||'')+(m[3]?'@BE'+m[3]:'')+(m[4]?'@PO'+m[4]:'')+(m[5]?'@AP'+m[5]:'')
}
export function label(k){const m=k.match(/^SZ(\d+)([A-Z]*)(?:@BE([A-Z0-9]+))?(?:@PO([A-Z0-9]+))?(?:@AP([A-Z0-9]+))?$/);return m?m[1]+(m[2]?'/'+m[2]:'')+'. §'+(m[3]&&m[3]!=='0'?' ('+m[3].toLowerCase()+')':'')+(m[4]?' '+m[4].toLowerCase()+')':'')+(m[5]?' '+m[5].toLowerCase()+')':''):k}
const nmap={egy:1,két:2,kettő:2,három:3,négy:4,öt:5,hat:6,hét:7,nyolc:8,kilenc:9,tíz:10,tizenegy:11,tizenkét:12,tizenkettő:12,tizenöt:15,húsz:20,huszonöt:25};
const num='('+Object.keys(nmap).sort((a,b)=>b.length-a.length).join('|')+'|\\d+)';
const unit='(év|hónap)';
function months(n,u){return (nmap[n]??+n)*(u==='év'?12:1)}
export function ranges(t){
 const s=t.toLowerCase(); const result=[];
 const pattern=new RegExp(num+' '+unit+'(?:től|tól) '+num+' '+unit+'ig terjedő szabadságvesztés(?:sel)?','gu');
 let remainder=s.replace(pattern,(_,a,u,b,v)=>{result.push([months(a,u),months(b,v)]);return ' '});
 const upper=new RegExp(num+' '+unit+'ig terjedő szabadságvesztés(?:sel)?','gu');
 remainder=remainder.replace(upper,(_,a,u)=>{result.push([3,months(a,u)]);return ' '});
 // Fixed-term alternatives or life need review, not a guessed finite maximum.
 if(/életfogytig|(?:év|hónap)ig\s*(?:,|vagy|illetve)/u.test(s))return [];
 return [...new Map(result.map(r=>[r.join(','),r])).values()].filter(r=>r[0]>=3&&r[1]>=r[0]&&r[1]<=300);
}
export function lookup(data,input){
 let key=refKey(input);if(!key)return {error:'Pontos jogszabályhelyet adj meg, pl. 370. § (2) a).'};
 const section=key.split('@')[0];if(+section.match(/\d+/)[0]<160)return {error:'A Különös Rész bűncselekményének helyét add meg.'};
 if(!key.includes('@')){const k=key+'@BE0';if(data.nodes[k])key=k;else return {error:'A bekezdést is add meg.',options:Object.keys(data.nodes).filter(x=>x.startsWith(section+'@BE')&&!x.includes('@PO')).map(label)}}
 if(!data.nodes[key])return {error:'A megadott jogszabályhely nem található ebben az időállapotban.'};
 const par=key.split('@').slice(0,2).join('@');
 const entries=Object.entries(data.nodes).filter(([k])=>k===par||k.startsWith(par+'@'));
 const paragraph=entries.map(([,v])=>v).join('\n');
 const branch=entries.filter(([k])=>k===key||k.startsWith(key+'@')).map(([,v])=>v).join('\n');
 let rs=ranges(branch);
 if(rs.length!==1)rs=ranges(paragraph);
 // If the paragraph provides multiple rates, use only a rate explicitly stated in the chosen branch.
 if(rs.length!==1||/életfogytig/u.test(paragraph.toLowerCase()))return {error:'Nem azonosítható egyetlen egyértelmű határozott tétel: ellenőrizd a törvényszöveget, vagy add meg kézzel.',text:paragraph,key,label:label(key),title:data.titles[section]};
 return {key,label:label(key),title:data.titles[section]||'',min:rs[0][0],max:rs[0][1],text:paragraph,version:data.version,source:SOURCE+'#'+key}
}
export function ruleSignature(d){return Object.entries(d.nodes).filter(([k])=>/^SZ(?:2|36|38|80|81|82|89|90|91|93|94|95|96)@/.test(k)).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+':'+v).join('\n')}
