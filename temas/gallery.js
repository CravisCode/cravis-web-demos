const select=document.querySelector('select'),buttons=[...document.querySelectorAll('nav button')]
const local=location.protocol==='file:'
if(local)home.href='../cravis-web-demos/index.html'
for(const [id,name] of new Map(themes.map(t=>[t.id,t.project])))select.add(new Option(name,id))
let mode=0,timer
const rgb=h=>h.slice(1,7).match(/../g).map(x=>parseInt(x,16))
function mix(a,b,t){
 const other=rgb(b)
 return '#'+rgb(a).map((v,i)=>Math.round(v*(1-t)+other[i]*t).toString(16).padStart(2,'0')).join('').toUpperCase()
}
function dark(h){
 const [r,g,b]=rgb(h).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return .2126*r+.7152*g+.0722*b<.179
}
function variant(t,mode){
 const [bg,ink,a]=t.main
 if(!mode||mode>=2&&dark(bg)===(mode===3))return t
 if(t.id==='venture'&&mode>=2)return themes[themes.indexOf(t)+(mode===3?1:-1)]
 const base=mode===1?a:mix(a,mode===2?'#FFFFFF':'#000000',mode===2?.91:.82)
 const fg=mix(base,dark(base)?'#FFFFFF':'#000000',.96)
 const accent=mode===1?(dark(a)?(dark(bg)?ink:bg):(dark(bg)?bg:ink)):a
 const c={Fondo:base,Texto:fg,Acento:accent,Superficie:mix(base,fg,.09),Secundario:mix(base,fg,.74)}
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
 const origin=t.adapted?'Adaptado':t!==source?'Web · '+t.name:'Web · '+(dark(bg)?'Oscuro':'Claro')
 const controls='<div class="switch" role="group" aria-label="Variantes de '+source.name+'">'+labels.map((l,k)=>'<button data-mode="'+k+'" aria-pressed="'+(k===m)+'">'+l+'</button>').join('')+'</div>'
 const preview=`<div class="preview" style="background:${bg};color:${ink}"><aside>${compare?labels[m]:source.project}<span>${compare?origin:String(i+1).padStart(2,'0')}</span></aside><h2>${source.name}</h2>${art(i,a,ink)}</div>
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
