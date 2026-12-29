import { describe } from './moon.mjs';

const fmt=(date,opts)=>new Date(date).toLocaleDateString('en-GB',{...opts,timeZone:'UTC'});
const day=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'});
const month=m=>fmt(m+'-01',{month:'short',year:'numeric'});
const total=a=>a.reduce((n,v)=>n+v,0);
const quantity=(n,s)=>n+' '+s+(n===1?'':'s');

export function gallery({stars,buildings,recent,through,moon,space}){
  const rows=buildings.map(({commits,from,to},i)=>{
    const period=from===to?month(from):month(from)+' – '+month(to);
    return '| '+(i+1)+' | '+period+' | '+commits+' |';
  });
  const active=recent.flatMap((n,i)=>n?[day(Date.parse(through)-(27-i)*86400000)+' · '+quantity(n,'commit')]:[]);
  const source='https://github.com/ikrdikhit/ikrdikhit/blob/main/art/';
  const phase=describe(moon);
  const moonName=phase.includes('moon')?phase:phase.replace(' quarter','-quarter')+' moon';
  const weather=space?'The latest reading here was Kp '+space.kp+' for the interval starting '+day(space.time)+' at '+space.time.slice(11,16)+' UTC.':'There was no recent reading at the last update.';
  return `# A day on the roof

[Back to my profile](https://github.com/ikrdikhit) · [How to read the city](#how-to-read-the-city)

### 06:00 IST · First light

![A rooftop cat guards the chai as a kite rises over the city](sunrise.svg)

### 17:00 IST · Golden hour

![The train pulls in under a peach sky. The chilli has its headphones on.](sunset.svg)

### 21:00 IST · Last train

![A cat and a chilli drift off under a ${moonName}${space?.kp>=5?' and a pixel aurora':''}](midnight.svg)

## How to read the city

**The skyline** holds ${quantity(total(buildings.map(b=>b.commits)),'public commit')}. The oldest months are on the left. The busier the period, the taller the building. The points of light above the rooftops come from the ${quantity(stars,'star')} on my original public repositories.

**The train** carries four weeks. Each carriage has seven windows. A gold window means I committed code that day. The newest day is next to the headlight on the right.

**The moon** changes every night. On ${day(moon.date)} at 21:00 in India, the scene shows a ${moonName}. ${moon.estimated?'The observatory was unavailable, so this is an estimate based on the average lunar month.':'I use [US Naval Observatory](https://aa.usno.navy.mil/data/api) phase times to draw it.'}

**The northern lights** visit this fictional rooftop when [NOAA’s global Kp index](https://www.spaceweather.gov/products/planetary-k-index) reaches 5. ${weather}

<details>
<summary>${quantity(total(recent),'commit')} on ${quantity(active.length,'day')} in the 28 days through ${day(through)}</summary>

${active.length?active.map(s=>'- '+s).join('\n'):'The train had a quiet month.'}

</details>

<details>
<summary>All 18 buildings, from left to right</summary>

| Building | Months (UTC) | Commits |
| ---: | --- | ---: |
${rows.join('\n')}

</details>

The [collector](${source}activity.mjs) checks GitHub for public commits attributed to me and counts each commit ID once. The [renderer](${source}skyline.mjs) scales the towers logarithmically and draws each scene as an SVG. The train uses calendar days in India. All three scenes respect reduced motion.
`;
}
