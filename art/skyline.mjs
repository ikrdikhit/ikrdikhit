// Run with Node 20+ from the repository root. No packages required.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { spaceWeather } from './space.mjs';
import { companion } from './companion.mjs';
import { collect } from './activity.mjs';
import { moonAt, approximate, describe } from './moon.mjs';
import { gallery } from './gallery.mjs';
const file = new URL('./skyline.svg', import.meta.url);
const sprite = readFileSync(new URL('./pepper.svg', import.meta.url), 'utf8');
export function validate({stars,buildings,recent,through,moon,space}){
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const ym=m=>typeof m==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m);
  const day=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().startsWith(s);
  if(space!=null&&(!Number.isFinite(space.kp)||space.kp<0||space.kp>9||typeof space.time!=='string'||
    new Date(space.time).toISOString()!==space.time))throw Error('Invalid space weather');
  if(!day(through)||!Array.isArray(recent)||recent.length!==28||!recent.every(nat)||
     !day(moon?.date)||!nat(moon.degrees)||moon.degrees>=360||typeof moon.estimated!=='boolean')throw Error('Invalid train or moon data');
  if(!nat(stars)||!Array.isArray(buildings)||buildings.length!==18||
    buildings.some(b=>!nat(b.commits)||!ym(b.from)||!ym(b.to)))throw Error('Invalid skyline data');
}

export const heightFor=n=>18+Math.round(45*Math.log1p(n)/Math.log(90+n));
export function phaseAt(date = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23'
  }).format(date));
  return hour < 6 || hour >= 21 ? 'midnight' : hour < 17 ? 'sunrise' : 'sunset';
}

export function render(data, phase=phaseAt()) {
  if (!['sunrise','sunset','midnight'].includes(phase)) throw Error('Unknown scene');
  const morning=phase==='sunrise',night=phase==='midnight';
  const tone=(dawn,dusk,late)=>morning?dawn:night?late:dusk;

  validate(data);
  const {stars,buildings,moon,recent}=data;
  let seed=87253;
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
  const pick=a=>a[rand(a.length)];
  const palette=tone(
    ["#568baa","#649bb3","#76adbd","#8cc6ca","#a7d6cb","#c1dfc8","#e4e8c7","#ffebc5","#ffdbab","#ffc89a","#ffb482","#fb9b7e"],
    ['#423769','#52407a','#67477f','#854f86','#9e5688','#b76088','#d96c88','#ef7e85','#fc9881','#ffae80','#ffca8c','#ffdc98'],
    ['#0d1032','#11163d','#161e4c','#1b2558','#222e65','#273675','#304280','#3d5191','#525fa0','#7066a1','#996fa7','#c585a0']);
  const distant=tone(['#d49386','#ad8081','#896b7c'],['#c06983','#94547d','#764674'],['#464889','#32376d','#242a59']);
  const cloudColors=tone(['#b9d9cf','#ededd0','#ffe3bc','#fff0d7','#fff4cc'],['#9b5887','#e17a90','#ffae81','#c27095','#ffcb91'],['#232858','#343a76','#495190','#323e79','#5b65a8']);

  let layer={};
  let svg='';
  function pixel(x,y,w,h,color){
    if(w<=0 || h<=0) return;
    layer[color]=(layer[color]||'')+'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'z';
  }
  function emit(){
    for(const [fill,d] of Object.entries(layer))svg+='<path fill="'+fill+'" d="'+d+'"/>\n';
    layer={};
  }
  function open(tag){emit();svg+=tag+'\n'}
  const end=()=>open('</g>');
  function disk(x,y,r,color){
    for(let j=-r;j<=r;j++){let w=Math.floor(Math.sqrt(r*r-j*j));pixel(x-w,y+j,w*2+1,1,color)}
  }
  // Horizontal bands, cloud edges and stepped mountain ridges.
  const cuts=[0,6,10,14,18,22,26,30,35,40,46,53,80];
  palette.forEach((c,i)=>pixel(0,cuts[i],360,cuts[i+1]-cuts[i],c));
  emit();
  
  if(night){
    // A little fiction for a real geomagnetic storm. No location lookup.
    if(data.space?.kp>=5){
      const strength=Math.min(1,(data.space.kp-4)/3);
      for(let ribbon=0;ribbon<2;ribbon++){
        open('<g class="lights wave'+ribbon+'">');
        for(let j=0;j<6;j++){
          open('<g opacity="'+[.08,.10,.14,.20,.35,.5][j]+'">');
          for(let x=0;x<360;x+=2){
            const wave=(x+ribbon*60)*.047;
            const y=10+6*ribbon+Math.round(5*Math.sin(wave)+3*Math.cos(wave*2.3)+Math.sin(wave*4.3));
            const thick=1+Math.round(strength*(1+Math.sin(x*.91)*.6));
            const start=y-(5-j)*thick;
            const color=ribbon?(j>3?'#65ddb8':'#68bdec'):(j>3?'#78f6d5':'#ba7ef3');
            pixel(x,start,2,thick,color)
          }
          end()
        }
        end()
      }
    }
    // The curved boundary follows the phase. Leave a faint earthlit disc on dark nights.
    const cosine=Math.cos(moon.degrees*Math.PI/180);
    open('<g><title>'+describe(moon)+' · '+moon.date+'</title>');
    open('<g opacity=".09">'); disk(151,19,17,'#88cafa');end();
    open('<g opacity=".14">'); disk(151,19,14,'#8ee4ff');end();
    for(let y=-10;y<=10;y++){
      const half=Math.floor(Math.sqrt(110-y*y)), width=half*2+1;
      const lit=Math.round((1-cosine)*width/2);
      const left=151-half, waxing=moon.degrees<=180;
      pixel(left+(waxing?0:lit),19+y,width-lit,1,y>7?'#2d427d':'#344b86');
      pixel(left+(waxing?width-lit:0),19+y,lit,1,y>7?'#98c9e9':y>5?'#b5e6ef':'#e0f8f9');
    }
    open('<g opacity=".16">');
    disk(146,18,2,'#4e81ac');disk(149,23,1,'#4e81ac');disk(155,14,1,'#4e81ac');
    end();end();
    open('<g class="meteor" opacity="0">');
    for(let i=0;i<12;i++)pixel(252+i*2,6-i,2,1,i<3?'#dcfbff':i<6?'#8cd9fa':'#6e91e2');
    end();
  }else if(morning){
    disk(126,43,22,'#ffdf9f');emit();disk(126,43,19,'#ffeeaf');emit();disk(126,43,16,'#fffddf');emit();
  }else{
    disk(145,40,19,'#ffdc83');emit();disk(145,40,17,'#fff3b7');emit();
  }
  for(const [x,y,w] of [[15,19,61],[71,9,24],[173,17,32],[235,24,55],[289,12,45],[111,33,26],[148,39,41],[49,31,23]]){
    open('<g class="cloud" style="animation-delay:-'+rand(60)+'s">');
    let shade=cloudColors[y<16?0:y<28?1:2];
    pixel(x,y,w,1,cloudColors[y<20?3:4]);
    for(let j=0;j<w-3;j+=3){
      const d=Math.floor(Math.sin(j*3.14/w)*(1+rand(3)+Math.sin(j*.32)*2));
      pixel(x+j,y-1-d,4,d+1,shade);
    }
    pixel(x-5,y+2,rand(8)+4,1,shade);pixel(x+w+4,y,5,1,shade);
    end();
  }
  // The two brightest points are placed deliberately. Extra stars fill the sky.
  const places=[[107,9],[209,8]];
  for(let y=3;y<21;y+=3)for(let x=6;x<355;x+=5){
    const px=x+rand(3),py=y+rand(2);
    if(px<132||px>170)places.push([px,py]);
  }
  for(let i=places.length-1;i>2;i--){let j=2+rand(i-1);[places[i],places[j]]=[places[j],places[i]]}
  for(let i=0;i<Math.min(stars,places.length);i++){
    const [x,y]=places[i];
    open('<g class="star" style="animation-delay:-'+(i%13)*.4+'s">');
    pixel(x,y,1,1,'#fffde2');
    if(i<6){pixel(x,y-2,1,2,'#ffedbb');pixel(x,y+1,1,2,'#ffedbb');pixel(x-1,y,1,1,'#ffedbb');pixel(x+1,y,1,1,'#ffedbb')}
    end();
  }
  // Draw the landscape independently of changes to the sky.
  seed=92;
  for(let i=0;i<2;i++){
    let noise=0;
    for(let x=0;x<360;x+=2){
      noise=Math.min(3,Math.max(-3,noise+rand(3)-1));
      const y=Math.round(40+9*i+6*Math.sin(x*.04+1+i)+3*Math.sin(x*.11)+noise);
      pixel(x,y,2,80-y,distant[i])
    }
    emit()
  }
  for(let x=-4;x<360;){
    const w=3+rand(9),y=43+rand(16);
    pixel(x,y,w,79-y,distant[2]);
    pixel(x+1,y-2,2,3,distant[2]);
    if(rand(3)===1)pixel(x+1,y-6,1,6,distant[2]);
    x+=w+rand(2)
  }
  emit();
  
  if(morning){
    // A paper kite with a pixel-stepped tail.
    open('<g class="kite">');
    for(let i=0;i<=10;i++) {
      let k=5-Math.abs(i-5);
      pixel(188-k,10+i,k+1,1,i>5?'#cc4061':'#ff6244');
      pixel(189,10+i,k,1,i>5?'#ff8053':'#ffcf63')
    }
    for(let i=0;i<12;i++)pixel(188+Math.round(2*Math.sin(i*.46)),21+i,1,1,'#875161')
    emit();pixel(189,24,3,1,'#ec3e45');pixel(185,29,3,1,'#e55437');end()
  }
  if(!night)for(const [x,y] of (morning?[[85,24],[93,20],[100,23],[157,29]]:[[166,27],[172,24],[178,28],[119,23]])){
    open('<g class="bird" style="animation-delay:-'+x%6+'s">');
    pixel(x,y,2,1,'#492e5c');pixel(x+2,y+1,1,1,'#492e5c');pixel(x+3,y,2,1,'#492e5c');end()
  }
  emit();
  // The 18 towers cover the full time span, oldest at left.
  
  const warm=tone(['#ffd593','#fff0c4','#ffb684'],['#ffb479','#ffe29d','#ff8c72'],['#ffbc84','#9ff0ff','#ff89b8','#ffe4a7']);
  const cool=tone(['#826275','#70607a','#605871'],['#53446f','#413663','#322d57'],['#242850','#1c2141','#2e3261']);
  const facades=tone(['#434057','#524361','#58435b','#52415a'],['#342953','#282248','#272543','#392951'],['#101733','#191a3a','#0f152d','#151e3a']);
  buildings.forEach(({from,to,commits},i)=>{
    seed=Number(from.replace("-",""))*521;
    const x=i*16+3, roof=80-heightFor(commits);
    const base=pick(facades);
    const edge=pick(tone(['#bc7272','#a16769','#885e6e'],['#60406a','#543861','#533258'],['#333a65','#332755','#34346c']));
    open('<g><title>'+from+' to '+to+' · '+commits+' commits</title>');
    pixel(x,roof,15,80-roof,base);
    pixel(x+(x<145?12:0),roof,3,80-roof,edge);
    pixel(x+3,roof-2,5+rand(6),2,base);
    if(rand(3)===0||roof<28){
      pixel(x+6,roof-6,1,5,base);pixel(x+6,roof-7,1,1,'#ffb37c');
    }
    emit();
    pixel(x,roof,15,1,tone('#f09a74','#945077','#494d90'));
    const wide=rand(2),offset=x<145?1:4;
    for(let y=roof+3;y<75;y+=4){
      for(let j=0;j<(wide?3:4);j++){
        let lit=rand(10)<tone(2,3,4);
        pixel(x+offset+(wide?4:3)*j,y,wide?3:2,2,lit?pick(warm):pick(cool))
      }
    }
    end()
  });
  // Sign posts, wires and rooftop parapet.
  const ink=tone('#2c283d','#17182f','#090e21'),rim=tone('#493b50','#312948','#172044');
  function cable(x,y,X,Y,sag){
    let prev=y;
    for(let i=x;i<=X;i++){
      let u=(i-x)/(X-x),v=Math.round(y+(Y-y)*u+4*sag*u*(1-u));
      pixel(i,Math.min(v,prev),1,1+Math.abs(v-prev),ink);prev=v;
    }
  }
  for(const [x,y] of [[20,14],[60,41],[286,15],[354,6]]){
    pixel(x,y,2,78-y,ink);pixel(x-4,y+3,10,1,ink);pixel(x-3,y+1,1,3,ink);pixel(x+4,y+1,1,3,ink);
    pixel(x-3,y+6,8,1,ink)
  }
  for(let i of [0,4]){
    cable(-8,10+i,20,17+i,4);cable(20,17+i,60,44+i,6+i/2);
    cable(60,44+i,104,62+i,5);cable(247,54+i,286,18+i,8);cable(286,18+i,354,9+i,4);cable(354,9+i,375,5+i,2)
  }
  emit();
  
  // Four carriages, seven windows each. The window nearest the cab is today.
  // The base transform parks the train in view when motion is disabled.
  open('<g clip-path="url(#tracks)"><g transform="translate(55 0)"><g class="train">');
  for(let car=0;car<4;car++){
    const x=car*42;
    const carColor=tone('#e4b999','#d1978c','#738aca');
    open('<g><title>Week '+(car+1)+' · '+recent.slice(7*car,7*car+7).reduce((n,v)=>n+v,0)+' commits</title>');
    pixel(x,62,40,10,ink);pixel(x+1,61,38,1,ink);
    pixel(x+4,60,9,1,ink);pixel(x+24,60,7,1,ink);
    pixel(x+5,71,5,2,ink);pixel(x+30,71,5,2,ink);
    pixel(x+39,68,4,2,ink);emit();
    pixel(x+1,62,38,9,carColor);emit();
    pixel(x+2,62,36,1,tone('#ffecce','#ffe6b5','#aac6ee'));
    pixel(x+1,68,38,2,tone('#974254','#a13655','#b14172'));
    for(let i=0;i<7;i++){
      const count=recent[7*car+i],wx=x+3+i*5;
      pixel(wx,64,4,3,count?tone('#fff3ad','#ffeb9b','#ffdc8b'):tone('#47445f','#393457','#141d42'));
      pixel(wx,64,4,1,count?'#fffed8':tone('#64536b','#5e4a76','#293968'));
    }
    end()
  }
  pixel(164,64,4,7,ink);pixel(165,66,3,4,tone('#e4b999','#d1978c','#738aca'));
  pixel(167,68,2,1,'#fff7ba');pixel(0,68,2,1,'#ff6265');
  end();end();end();
  for(let x=0;x<360;x+=20){pixel(x,69,1,6,ink);pixel(x+1,70,1,4,rim)}
  pixel(0,69,360,1,ink);pixel(0,72,360,1,ink);
  pixel(0,74,360,6,ink);pixel(0,73,360,1,'#76516e');
  pixel(274,61,86,16,ink);emit();
  pixel(272,60,88,1,'#372841');pixel(272,59,88,1,tone('#ffa170','#f98b77','#7a9fda'));
  pixel(274,62,86,1,tone('#775561','#54334d','#30345f'));
  for(let x=288;x<360;x+=19){pixel(x,66,1,14,rim);pixel(x-1,66,2,1,'#62405b')}
  emit();

  // Chai at sunrise, a sleeping chilli at night.
  if(morning){
    open('<g transform="translate(-19 0)">');
    pixel(299,53,7,6,ink);pixel(297,54,2,4,ink);pixel(296,55,1,2,ink);emit();
    pixel(300,54,5,4,'#ec915c');pixel(301,54,1,4,'#ffdd98');pixel(299,53,7,1,'#ffeec7');
    for(let i=0;i<2;i++){
      open('<g class="steam" style="animation-delay:-'+i*1.8+'s">');
      pixel(301+i*2,50-i,1,2,'#fff1df');pixel(300+i*2,48-i,1,2,'#fff1df');end()
    }
    end();
  }
  open('<g id="tabby" transform="translate('+(night?285:289)+' 40)">'+companion(night)+'</g>');
  if(night){
    open('<g class="snooze">');
    for(const [x,y,w] of [[302,37,4],[296,30,5]]){
      pixel(x,y,w,1,'#b7eeff');pixel(x,y+w-1,w,1,'#b7eeff');
      for(let i=1;i<w-1;i++)pixel(x+w-i-1,y+i,1,1,'#b7eeff')
    }end()
  }
  const character=sprite.slice(sprite.indexOf('<g transform='),sprite.lastIndexOf('</svg>')).replace('translate(2 21)','translate(-5 9)');
  open('<g id="chilli" transform="translate(309 21)">'+(night?character.slice(character.indexOf('<g class="chili">')):character)+'</g>');
  const css=night?'.closed{opacity:1}.open{opacity:0}':sprite.split('<style>')[1].split('</style>')[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80" width="1440" height="320" shape-rendering="crispEdges" role="img" aria-labelledby="title">
<title id="title">Dikhit's commit skyline · ${phase} in India · ${buildings.reduce((sum,b)=>sum+b.commits,0)} public commits · ${stars} stars</title>
<desc>Four rail cars carry 28 days of activity through ${data.through}. Gold windows mark days with commits.${night?' The moon is a '+describe(moon)+'.':''}</desc>
<metadata>${JSON.stringify(data).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')}</metadata>
<defs><clipPath id="tracks"><rect x="0" y="59" width="272" height="15"/></clipPath></defs>
<style>
${css}
@media (prefers-reduced-motion:no-preference){
 .tail{transform-origin:6px 15px;transform-box:view-box;animation:wag 6s steps(3) infinite}
 .wave0{animation:north 10s steps(8) infinite alternate}
 .wave1{animation:north 14s steps(8) infinite alternate-reverse}
 .steam{animation:steam 3.6s steps(6) infinite}
 .kite{animation:sway 4s steps(6) infinite alternate}
 .bird{animation:lift 5s steps(5) infinite alternate}
 .snooze{animation:sleep 4s steps(6) infinite}
 .meteor{animation:shoot 17s linear infinite}
 .train{animation:ride 26s infinite}
}
@keyframes wag{0%,15%,50%,100%{transform:translate(0,0)}28%,34%{transform:translate(-1px,-1px)}}
@keyframes north{from{transform:translateY(-1px);opacity:.58}to{transform:translateY(2px);opacity:1}}
@keyframes ride{
 0%,18%{transform:translateX(0);animation-timing-function:ease-in}
 45%,52%{transform:translateX(232px);opacity:1}
 52.01%{transform:translateX(232px);opacity:0}
 52.02%{transform:translateX(-231px);opacity:0}
 53%,70%{transform:translateX(-231px);opacity:1;animation-timing-function:ease-out}
 97%,100%{transform:translateX(0)}
}
@keyframes sleep{0%{transform:translate(0,1px);opacity:0}25%,65%{opacity:1}100%{transform:translate(-3px,-6px);opacity:0}}
@keyframes shoot{0%,22%,31%,100%{opacity:0}22%{transform:translate(0,0)}23%{opacity:1}31%,100%{transform:translate(-58px,29px)}}
@keyframes steam{0%{opacity:0}20%,55%{opacity:.95}100%{transform:translate(-1px,-6px);opacity:0}}
@keyframes sway{from{transform:translate(-2px,-2px)}to{transform:translate(1px,2px)}}
@keyframes lift{from{transform:translate(2px,0)}to{transform:translate(-3px,-2px)}}
@media (prefers-reduced-motion:no-preference){
 .star{animation:shine 4s steps(5) infinite alternate}
 .cloud{animation:float 48s steps(16) infinite alternate}
}
@keyframes shine{from{opacity:.4}to{opacity:1}}
@keyframes float{from{transform:translateX(-8px)}to{transform:translateX(8px)}}
</style>
${svg}</svg>\n`
}
export function writeScenes(data,phase=phaseAt()){
  validate(data);
  const root=new URL('./',import.meta.url);
  for(const scene of ['sunrise','sunset','midnight']){
    const body=render(data,scene);
    writeFileSync(new URL(scene+'.svg',root),body);
    if(phase===scene)writeFileSync(file,body);
  }
  writeFileSync(new URL('README.md',root),gallery(data));
}
function cached(source) {
  if(!existsSync(source))return;
  try{
    const match=readFileSync(source,'utf8').match(/<metadata>(.*?)<\/metadata>/);
    const data=JSON.parse(match[1]);
    validate(data);
    return data;
  } catch { return; }
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const now=new Date();
  const old=(process.env.SKYLINE_CACHE && cached(process.env.SKYLINE_CACHE))||cached(file);
  const conditions=spaceWeather(now).catch(e=>{
    console.warn('::warning::Skipping aurora. '+e.message);
    return null;
  });
  const lunar=moonAt(now).catch(e=>{
    console.warn('::warning::Using a cached or estimated lunar phase. '+e.message);
    const guess=approximate(now);
    return old?.moon?.date===guess.date?old.moon:guess;
  });
  let data;
  try {
    const previousTotal=old?.buildings.reduce((sum,b)=>sum+b.commits,0)??0;
    data=await collect(undefined,now,previousTotal);
    validate({...data,moon:await lunar});
  } catch(e) {
    if(!old)throw e;
    console.warn('::warning::Using activity through '+old.through+'. '+e.message);
    data=old;
  }
  writeScenes({...data,moon:await lunar,space:await conditions},phaseAt(now));
}
