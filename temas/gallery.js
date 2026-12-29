const select=document.querySelector('select'),buttons=[...document.querySelectorAll('nav button')]
const local=location.protocol==='file:'
if(local)home.href='../cravis-web-demos/index.html'
for(const [id,name] of new Map(themes.map(t=>[t.id,t.project])))select.add(new Option(name,id))
let mode=0,timer
const rgb=h=>h.slice(1,7).match(/../g).map(x=>parseInt(x,16))
const linear=h=>rgb(h).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
function luminance(h){
 const [r,g,b]=linear(h)
 return .2126*r+.7152*g+.0722*b
}
function contrast(a,b){
 const x=luminance(a)+.05,y=luminance(b)+.05
 return Math.max(x/y,y/x)
}
const dark=h=>contrast(h,'#FFFFFF')>contrast(h,'#000000')
// OKLCH: conserve hue and reduce chroma until the result fits sRGB.
function tone(hex,L,limit){
 const [r,g,b]=linear(hex)
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
 const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
 const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
 const x=1.9779984951*l-2.428592205*m+.4505937099*s
 const y=.0259040371*l+.7827717662*m-.808675766*s
 const hue=Math.atan2(y,x)
 let C=Math.min(limit,Math.hypot(x,y))
 while(true){
  const a=C*Math.cos(hue),b=C*Math.sin(hue)
  const u=(L+.3963377774*a+.2158037573*b)**3
  const v=(L-.1055613458*a-.0638541728*b)**3
  const w=(L-.0894841775*a-1.291485548*b)**3
  const channels=[4.0767416621*u-3.3077115913*v+.2309699292*w,-1.2684380046*u+2.6097574011*v-.3413193965*w,-.0041960863*u-.7034186147*v+1.707614701*w]
  if(channels.every(n=>n>=0&&n<=1))return '#'+channels.map(n=>Math.round(255*(n<=.0031308?12.92*n:1.055*n**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('').toUpperCase()
  C=Math.max(0,C-.002)
 }
}
function variant(t,mode){
 const [bg,ink,a]=t.main
 if(!mode||mode>=2&&dark(bg)===(mode===3))return t
 if(t.id==='venture'&&mode>=2)return themes[themes.indexOf(t)+(mode===3?1:-1)]
 const base=mode===1?a:mode===2?tone(a,.968,.023):tone(a,.205,.047)
 const night=dark(base)
 const surface=tone(a,mode===1?(night?.29:.92):(night?.285:.91),.042)
 function readable(start){
  for(let j=0;j<100;j++){
   const L=start+(night?1:-1)*j/100
   if(L>=1||L<=0)break
   const color=tone(a,L,.028)
   if(contrast(base,color)>=4.5&&contrast(surface,color)>=4.5)return color
  }
  return night?'#FFFFFF':'#000000'
 }
 const fg=readable(night?.97:.19)
 const preferred=mode===1?(dark(a)===dark(bg)?ink:bg):a
 const accent=contrast(base,preferred)>=3?preferred:tone(a,night?.85:.44,.18)
 const c={Fondo:base,Texto:fg,Acento:contrast(base,accent)>=3?accent:fg,Superficie:surface,Secundario:readable(night?.73:.49)}
 return {...t,main:Object.values(c),c,adapted:true}
}
function art(i,a,ink){
 let shapes=''
 for(let n=0;n<12;n++){
 const angle=n*30
 shapes+=[
 '<ellipse cx="100" cy="55" rx="19" ry="50" transform="rotate('+angle+' 100 100)"/>',
 '<circle cx="'+(100+n*3)+'" cy="100" r="'+(94-n*7)+'" fill="none" stroke="'+a+'" stroke-width="4"/>',
 '<rect x="94" y="6" width="23" height="70" rx="11" transform="rotate('+angle+' 100 100)"/>'
 ][i%3]
 }
 return '<svg aria-hidden="true" viewBox="0 0 200 200" fill="'+a+'">'+shapes+'<circle cx="100" cy="100" r="14" fill="'+ink+'"/></svg>'
}

const labels=buttons.map(b=>b.textContent)
const dialog=document.querySelector('dialog')
function card(source,i,m,compare=false,open=false){

 const t=variant(source,m),[bg,ink,a]=t.main
 const colors=[...new Set([...t.main,...Object.values(t.c)])]
 const rows=colors.map(h=>[h,Object.keys(t.c).filter(k=>t.c[k]===h).join(' · ')])
 const chip=([h,label],full)=>'<button data-copy="'+h+'" title="'+label+'"><em style="background:'+h+'"></em>'+(full?label+'<code>'+h+'</code>':h)+'</button>'
 const ratio=(Math.floor(contrast(bg,ink)*100)/100).toFixed(2)+":1"
 const origin=t.adapted?'Adaptado':t!==source?'Web · '+t.name:'Web · '+(dark(bg)?'Oscuro':'Claro')
 const controls='<div class="switch" role="group" aria-label="Variantes de '+source.name+'">'+labels.map((l,k)=>'<button data-mode="'+k+'" aria-pressed="'+(k===m)+'">'+l+'</button>').join('')+'</div>'
 const preview=`<div class="preview" style="background:${bg};color:${ink}"><aside>${compare?labels[m]:source.project}<span>${compare?origin:String(i+1).padStart(2,'0')}</span></aside><small style="display:block;margin-top:9px;font-size:11px">Texto · ${ratio}</small><h2>${source.name}</h2>${art(i,a,ink)}</div>
 <div class="palette">${rows.slice(0,5).map(r=>chip(r,false)).join('')}</div>
 `
 if(compare)return '<article>'+preview+'</article>'
 return `<article data-id="${i}">${controls}${preview}<footer>${origin}<button data-copy="${colors.join(', ')}">Copiar HEX ⧉</button></footer>
 <button class="compare">Comparar las 4 vistas ↗</button><details ${open?"open":""}><summary>Ver los ${rows.length} colores</summary>${rows.map(r=>chip(r,true)).join('')}</details></article>`

}
function render(){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',mode===i))
 document.querySelector('main').innerHTML=themes.map((t,i)=>!select.value||t.id===select.value?card(t,i,mode):'').join('')
}
document.querySelector('main').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const article=b.closest('article'),i=Number(article.dataset.id),t=themes[i]
 if(b.classList.contains('compare')){
  dialog.querySelector('strong').textContent=t.project+' · '+t.name
  dialog.querySelector('.grid').innerHTML=labels.map((_,m)=>card(t,i,m,true)).join('')
  dialog.showModal()
  dialog.scrollTop=0
 }else if(b.dataset.mode!==undefined){
  const m=Number(b.dataset.mode)
  article.outerHTML=card(t,i,m,false,article.querySelector('details').open)
  document.querySelector('[data-id="'+i+'"] .switch').children[m].focus({preventScroll:true})
  buttons.forEach(btn=>btn.setAttribute('aria-pressed','false'))
 }
}

buttons.forEach((b,i)=>b.onclick=()=>{mode=i;render()})
select.onchange=render
document.addEventListener('click',async e=>{
 const value=e.target.closest('[data-copy]')?.dataset.copy
 if(!value)return
 try{await navigator.clipboard.writeText(value)}catch{prompt('Copia los códigos HEX',value);return}
 const out=document.querySelector(dialog.open?'dialog output':'body>output')
 document.querySelectorAll("output").forEach(o=>o.value="")
 out.value=value.includes(',')?'Paleta copiada':value+' copiado'
 clearTimeout(timer);timer=setTimeout(()=>out.value='',1700)
})
render()
dialog.addEventListener('close',()=>dialog.querySelector('.grid').replaceChildren())
