// Small enough to sit on the ledge. Each line is a single row of pixels.
export function companion(asleep=false) {
 const palette={
  k:'#201c32',d:'#473d41',g:'#837368',t:'#bca489',b:'#e9c499',
  w:'#fffaf1',c:'#efe7dc',s:'#cbbdbf',p:'#f7aaab',n:'#e97e89',
  a:'#a3b4bc',h:'#ffffff'
 }
 function draw(rows){
  const paths={}
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(palette[v])paths[v]=(paths[v]||'')+'M'+x+' '+y+'h1v1h-1z'
  }))
  return Object.entries(paths).map(([c,d])=>'<path fill="'+palette[c]+'" d="'+d+'"/>').join('')
 }
 if(asleep){
   // Keep an unbroken contour around the cheeks and both tucked paws.
   return draw([
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '.........kk.........kk....',
    '....kkkkkktk.......ktk....',
    '..kkwwwwwktpk.kkkkkptk....',
    '.kwwwwwwwktppkgdgdtppk....',
    '.kwtttwwwktgtdggwdgttk....',
    'kwtgggtwktggdgtwwwtgttk...',
    'kctggtwwkbtbtwwwwwwtbbk...',
    'kcwttwcwkcwwwwwwwwwwwck...',
    'kcwwwwwckwwkkkwwwkkkwwk...',
    'kcccwwwckwpwwwwnwwwwppk...',
    'kdksccwcckwwwwwwwwwwwk....',
    'kgddkkccwwkkccccccckk.....',
    '.kdggddkkkwwkkkkkkkwwk....',
    '..kkdddgkkccwwkckwwcsk....',
    '....kkkkkkkkkkkkkkkkk.....'
   ])
 }
  const tail=draw([
  '........','........','........','........','........','........',
  '........','........','........','..kk....','.kddk...','kdddk...',
  'kgdk....','kddk....','.kgdk...','.kddkk..','..kdggkk','...kkddk','.....kkk'
 ])
 const body=draw([
 '......k..........k...',
 '.....kgk........kgk..',
 '.....ktgk......kgtk..',
 '.....kptgkkkkkkgtpk..',
 '.....kppgdgdgdgtppk..',
 '.....ktggdggwdggttk..',
 '....ktggdgtwwwdgtbbk.',
 '....kbtbtwwwwwwtbtwk.',
 '....kwwhkkwwwwhkkwwk.',
 '....kcwkkkwwwwkkkwck.',
 '....kwwkakwwwwkakwwk.',
 '.....kpwwwwnnwwwwpk..',
 '......kswwwwwwwwsk...',
 '.....kwwsccccccsk....',
 '....kwgtcwwwwwwwk....',
 '....ktggcwwcwwcsk....',
 '....kctccwwcwwcsk....',
 '.....ksckwwkwwksk....',
 '......kkkkkkkkkkk....'])
 return '<g class="tail">'+tail+'</g>'+body
}
