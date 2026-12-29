// NOAA timestamps denote the start of a UTC interval. Use a recent, completed
// three-hour interval. Missing observations leave the ordinary sky untouched.
const HOUR=3600000
export function reading(rows,now=new Date()){
 if(!Array.isArray(rows))return null
 const valid=[]
 for(const row of rows){
   const raw=Array.isArray(row)?row[0]:row?.time_tag
   const val=Array.isArray(row)?row[1]:row?.Kp
   const stations=Array.isArray(row)?row[3]:row?.station_count
   if(typeof raw!=='string'||!/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d+)?Z?$/.test(raw))continue
   if(!['string','number'].includes(typeof val)||String(val).trim()===''||Number(stations)===0)continue
   const kp=Number(val),time=Date.parse(raw.replace(' ','T').replace(/Z?$/,'Z'))
   const age=now.getTime()-time
   if(Number.isFinite(kp)&&kp>=0&&kp<=9&&age>=3*HOUR&&age<10*HOUR){
     valid.push({kp,time:new Date(time).toISOString()})
   }
 }
 return valid.sort((a,b)=>b.time.localeCompare(a.time))[0]||null
}
export async function spaceWeather(now=new Date()){
 const res=await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json',{
  headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)
 })
 if(!res.ok)throw Error('NOAA returned '+res.status)
 return reading(await res.json(),now)
}
