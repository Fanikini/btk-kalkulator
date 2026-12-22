export function compute(mode, rows){
 if(rows.length<(mode==='single'?1:2))throw Error('Legalább két tétel szükséges.');
 if(mode==='total'){
  // Whole-day mathematics using a 30-day month, not a calendar release-date calculation.
  // Keep the legacy whole-month payload supported for already-open tabs.
  const terms=rows.map(r=>{
    if(r.years===undefined&&r.months===undefined&&r.days===undefined){
      if(!Number.isInteger(r.max))throw Error('Érvénytelen hónapérték.');
      return r.max*30;
    }
    const y=r.years,m=r.months,d=r.days;
    if(![y,m,d].every(Number.isInteger)||y<0||y>25||m<0||m>11||d<0||d>9000)
      throw Error('A tartamot egész számokkal add meg: év (0–25), hónap (0–11), nap (0 vagy több).');
    return y*360+m*30+d;
  });
  if(terms.some(x=>x<90||x>9000))throw Error('Minden teljes kiszabott tartam 3 hónap és 25 év közé essen. A kitöltetlen rész nem alapbüntetés.');
  const topDays=Math.max(...terms),sumDays=terms.reduce((a,b)=>a+b,0);
  const lowExactDays=topDays+(sumDays-topDays)/3;
  const lowDays=Math.ceil(lowExactDays),highDays=Math.min(9000,sumDays);
  if(lowDays>highDays)throw Error('A keret meghaladja a törvényi maximumot; egyedi jogi vizsgálat szükséges.');
  // The day-level calculation is explicitly informational, rather than a judgment.
  return {low:lowDays/30,high:highDays/30,mid:null,top:topDays/30,sum:sumDays/30,exclusive:false,lowDays,highDays,topDays,sumDays,lowExactDays,rounding:lowDays!==lowExactDays,dayInput:rows.some(r=>r.days>0),dayConvention:30};
 }
 for(const r of rows)if(!Number.isInteger(r.min)||!Number.isInteger(r.max)||r.min<3||r.max<r.min||r.max>300)throw Error('A tételhatárokat egész hónapban, 3 és 300 között add meg.');
 const bounds=rows.map(r=>{let mult=r.mod==='recidivist'?1.5:r.mod==='organized'?2:1;
 return {low:r.min,high:Math.min(r.mod==='none'?240:300,r.max*mult)}});
 if(bounds.some(x=>x.low>x.high))throw Error('A tételhatárok nem érvényesek.');
 const low=Math.max(...bounds.map(r=>r.low)),top=Math.max(...bounds.map(r=>r.high)),sum=bounds.reduce((a,r)=>a+r.high,0);
 const statutory=mode==='single'?top:Math.min(top*1.5,300);
 const exclusive=mode==='group'&&sum<=statutory, high=exclusive?sum:statutory;
 return {low,high,mid:exclusive?null:(low+high)/2,top,sum,exclusive};
}
