const $=s=>document.querySelector(s)
const themes=$('details'),nav=$('nav'),menu=$('#menu'),modal=$('dialog'),content=$('#content')
function applyTheme(name){
 document.documentElement.dataset.theme=name
 document.querySelectorAll('.themes button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===name))
}
applyTheme(document.documentElement.dataset.theme||'Noche')
$('.themes').onclick=e=>{
 if(e.target.matches('button')){
 const theme=e.target.textContent
 applyTheme(theme);themes.open=false
 try{localStorage.orbita=theme}catch{}
 }
}
function toggleMenu(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',open)}
document.addEventListener('click',e=>{
 if(!themes.contains(e.target))themes.open=false
 toggleMenu(menu.contains(e.target)&&!nav.classList.contains('open'))
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){themes.open=false;toggleMenu(false)}})
function highlight(){
 let current='inicio'
 for(const section of document.querySelectorAll('section[id]'))if(section.getBoundingClientRect().top<innerHeight*.4)current=section.id
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)current='contacto'
 for(const a of nav.children)a.classList.toggle('active',a.hash==='#'+current)
}
addEventListener('scroll',highlight);highlight()
const startups=[
 ['Flua','Finanzas para pymes','Bogotá · 2021','Flua conecta las cuentas bancarias de pequeñas empresas y proyecta el saldo disponible después de pagar nómina, impuestos y proveedores.'],
 ['Nuvia','Inteligencia artificial','Medellín · 2023','Nuvia analiza llamadas de soporte en español para identificar problemas recurrentes y proponer mejoras al equipo de producto.'],
 ['Arko','Construcción modular','Ciudad de México · 2022','Arko convierte los planos de una vivienda en una lista de módulos prefabricados y calcula el costo de entrega y montaje.'],
 ['Senda','Logística','Lima · 2024','Senda agrupa pedidos de comercios vecinos para compartir rutas de reparto y reducir viajes vacíos.'],
 ['Cauce','Energía','Santiago · 2023','Cauce compara el consumo eléctrico por turno y avisa a las plantas industriales cuando una máquina empieza a gastar más de lo habitual.'],
 ['Orbe','Educación','Buenos Aires · 2025','Orbe permite a los docentes de formación técnica crear prácticas interactivas y revisar el avance de cada grupo.']
]
function cover(i){
 const paths=['M2 12Q8 2 16 9T30 6M2 20Q8 10 16 17T30 14M2 28Q8 18 16 25T30 22','M4 26V6L27 26V6M12 4L20 12M12 20L20 28','M2 28L16 4L30 28M12 28L20 15','M4 10H28L4 22H28','M28 6H6V26H28M14 16H26','M16 3A13 13 0 1 0 29 16H16Z']
 return `<span class="cover"><img alt="" src="${[1,2,3,2,3,1][i]}.webp" style="filter:brightness(.68) hue-rotate(${i>2?90:0}deg)"><span><svg viewBox="0 0 32 32"><path d="${paths[i]}"/></svg>${startups[i][0]}</span></span>`
}
function cards(all){
 $('.grid').innerHTML=startups.slice(0,all?6:3).map((s,i)=>`<button class="card" data-id="${i}">${cover(i)}<span>${s[1]}<svg><use href="#out"/></svg></span></button>`).join('')
 $('#more').setAttribute('aria-expanded',all)
 $('#more').firstChild.textContent=all?'Ver menos ':'Ver todas '
}
cards(false)
$('#more').onclick=()=>cards($('#more').getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 const {id,film}=btn.dataset
 if(id!==undefined){
 const s=startups[id]
 content.innerHTML=cover(+id)+`<div class="info"><div class="label">${s[2]}</div><h3>${s[1]}</h3><p>${s[3]}</p>${id==='0'?'<button class="primary" data-film="flua">Ver anuncio ▷</button>':''}</div>`
 modal.showModal()
 }
 if(film){
 content.innerHTML=`<video autoplay controls playsinline aria-label="Anuncio de ${film}" src="${film}.mp4"></video>`
 if(!modal.open)modal.showModal()
 const video=content.querySelector('video')
 video.play().catch(()=>{video.controls=true})
 }
})
$('.close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
modal.onclose=()=>content.replaceChildren()
