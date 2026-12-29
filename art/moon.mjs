// US Naval Observatory phase times are in Universal Time. Interpolate only
// between consecutive quarter events. Local midnight belongs to the same night.
const DAY=86400000;
const quarters=['New Moon','First Quarter','Full Moon','Last Quarter'];
export function evening(now) {
  const day=Math.floor((now.getTime()-30*60000)/DAY); // 06:00 IST is 00:30 UTC
  return day*DAY+15.5*3600000; // 21:00 IST
}

async function loadYear(year) {
  const url='https://aa.usno.navy.mil/api/moon/phases/year?year='+year;
  const res=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{Accept:'application/json'}});
  if(!res.ok) throw Error('USNO returned '+res.status);
  return (await res.json()).phasedata;
}
function events(rows) {
  return rows.map(({year,month,day,time,phase})=>{
    const [h,m]=time.split(':').map(Number);
    const when=Date.UTC(year,month-1,day,h,m), index=quarters.indexOf(phase);
    if(!Number.isFinite(when)||index<0) throw Error('Invalid lunar event');
    return {when,index};
  }).sort((a,b)=>a.when-b.when);
}
export async function moonAt(now,load=loadYear) {
  const target=evening(now), year=new Date(target).getUTCFullYear();
  let list=events(await load(year));
  if(!list.length) throw Error('No lunar events');
  if(target<list[0].when) list=events(await load(year-1)).concat(list);
  if(target>=list.at(-1).when) list=list.concat(events(await load(year+1)));
  const a=list.findLast(e=>e.when<=target),b=list.find(e=>e.when>target);
  if(!a||!b||(a.index+1)%4!==b.index||b.when-a.when>10*DAY) throw Error('Incomplete lunar events');
  const angle=(a.index+(target-a.when)/(b.when-a.when))*90;
  return {date:new Date(target).toISOString().slice(0,10),degrees:Math.round(angle)%360,estimated:false};
}

export function approximate(now) {
  const target=evening(now);
  // Anchor a mean lunar month on the USNO new moon of 9 Dec 2026.
  const turns=(target-Date.UTC(2026,11,9,0,52))/(29.53059*DAY);
  return {date:new Date(target).toISOString().slice(0,10),degrees:Math.round((turns-Math.floor(turns))*360)%360,estimated:true};
}
export function describe({degrees}) {
  const octant=Math.floor(degrees/90)*2+(degrees%90<7?0:degrees%90>83?2:1);
  return ['new moon','waxing crescent','first quarter','waxing gibbous','full moon',
    'waning gibbous','last quarter','waning crescent'][octant%8];
}
