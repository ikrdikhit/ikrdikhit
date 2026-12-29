// Only aggregate dates and counts are published. No messages, emails or repo list.
const user='ikrdikhit';
const excluded=new Set([1190581379,1173607001]); // Projects omitted from the profile.
const apiBase='https://api.github.com';
const DAY=86400000;
const iso=ms=>new Date(ms).toISOString().slice(0,10);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let lastSearch=0;
async function github(path) {
  const headers={'Accept':'application/vnd.github+json','User-Agent':'ikrdikhit-skyline'};
  if(process.env.GH_TOKEN) headers.Authorization='Bearer '+process.env.GH_TOKEN;
  if(path.startsWith('/search/')){
    await delay(Math.max(0,lastSearch+(process.env.GH_TOKEN?2300:6300)-Date.now()));
    lastSearch=Date.now();
  }
  const response=await fetch(apiBase+path,{headers,signal:AbortSignal.timeout(30000)});
  if(!response.ok) throw Error('GitHub returned '+response.status+' at '+path.split('?')[0]);
  return response.json();
}

export function bucket(dates,stars,now=new Date()){
  if(!dates.length) throw Error('No matching public commits');
  const month=d=>{const t=new Date(d);return t.getUTCFullYear()*12+t.getUTCMonth()};
  const ym=m=>Math.floor(m/12)+'-'+String(m%12+1).padStart(2,'0');
  const months=dates.map(month).sort((a,b)=>a-b);
  // Use complete UTC calendar months, even when history is not divisible by 18.
  const end=Math.max(month(now),months.at(-1))+1;
  const start=Math.min(months[0],end-18);
  const mark=i=>start+Math.floor((end-start)*i/18);
  const buildings=Array.from({length:18},(_,i)=>({
    from:ym(mark(i)),to:ym(mark(i+1)-1),
    commits:months.filter(m=>m>=mark(i)&&m<mark(i+1)).length
  }));
  // Four carriages, one week per car. Use local dates for the lights.
  const istDay=d=>Math.floor((new Date(d).getTime()+330*60000)/DAY);
  const last=istDay(now);
  const recent=Array(28).fill(0);
  for(const date of dates){
    const pos=istDay(date)-last+27;
    if(pos>=0 && pos<28) recent[pos]++;
  }
  return {stars,buildings,recent,through:iso(last*DAY)};
}
export async function collect(api=github, now=new Date(), previousTotal=0){
  const unique=new Map(), heads=new Set();
  let stars=0;
  function add(item){
    if(item.author?.login?.toLowerCase()!==user || item.repository?.private ||
       excluded.has(Number(item.repository?.id))) return;
    const date=item.commit.author.date;
    if(!/^[a-f0-9]{40}$/.test(item.sha)||!Number.isFinite(Date.parse(date)))throw Error('Bad commit');
    unique.set(item.sha,date);
  }
  async function* pages(path){
    for(let page=1;;page++){
      const items=await api(path+(path.includes('?')?'&':'?')+'per_page=100&page='+page);
      if(!Array.isArray(items))throw Error('Expected a GitHub list');
      yield* items;
      if(items.length<100) return;
    }
  }
  // Include non-default branches in all personal public repos.
  for await(const repo of pages('/users/'+user+'/repos?type=owner')){
    if(repo.private!==false || repo.owner.login.toLowerCase()!==user || excluded.has(Number(repo.id))) continue;
    if(!repo.fork) stars+=repo.stargazers_count;
    if(!repo.size) continue;
    const base='/repos/'+user+'/'+encodeURIComponent(repo.name);
    for await (const branch of pages(base+'/branches')){
      const head=branch.commit.sha;
      if(heads.has(head)||branch.name==='profile-skyline'&&repo.name===user)continue;
      heads.add(head);
      for await(const c of pages(base+'/commits?author='+user+'&sha='+encodeURIComponent(head)))add(c);
    }
  }
  // Check the primary collaboration repos directly as well. The search index
  // can lag, and the same commit may also appear on personal branches.
  for(const owner of ['SpicyDevs','is-a-dev']){
    const repos=owner==='SpicyDevs'?pages('/orgs/SpicyDevs/repos?type=public'):[await api('/repos/is-a-dev/register')];
    for await(const repo of repos){
      if(repo.private!==false || !repo.size || repo.fork || excluded.has(Number(repo.id)))continue;
      const path='/repos/'+owner+'/'+encodeURIComponent(repo.name)+'/commits?author='+user;
      for await(const c of pages(path))add(c);
    }
  }
  // Cross-owner search includes organizations and repositories owned by others.
  // Split long ranges before reaching the 1,000-result limit. A SHA shared by
  // multiple forks or branches contributes once.
  const query='author:'+user+' is:public';
  async function search(lo,hi,whole=false) {
    const range=whole?'':' author-date:'+iso(lo*DAY)+'..'+iso(hi*DAY);
    const prefix='/search/commits?q='+encodeURIComponent(query+range)+'&sort=author-date&order=asc&per_page=100&page=';
    const first=await api(prefix+'1');
    if(!Number.isSafeInteger(first.total_count)||first.total_count<0)throw Error('Missing search count');
    if((first.incomplete_results||first.total_count>1000)&&lo<hi){
      const mid=Math.floor((lo+hi)/2);
      await search(lo,mid);
      await search(mid+1,hi);
      return;
    }
    if(first.incomplete_results || first.total_count>1000)throw Error('Daily search is incomplete');
    for(let p=1;p<=Math.ceil(first.total_count/100);p++){
      const batch=p===1?first:await api(prefix+p);
      if(batch.incomplete_results||batch.total_count!==first.total_count)throw Error('Unstable search');
      for(const item of batch.items)if(item.repository?.private===false)add(item);
    }
  }
  // Don't replace a good snapshot with fewer commits during an index outage.
  try{
    await search(0,Math.floor(now.getTime()/DAY)+1,true);
  }catch(error){
    if(unique.size<previousTotal) throw error;
    console.warn('::warning::Public search incomplete. '+error.message);
  }
  return bucket([...unique.values()],stars,now);
}
