const $ = s => document.querySelector(s)
const dialog = $('dialog')
const projects = [
  ['nexo','Nexo · Finanzas','Nexo reúne cuentas, cobros y pagos para profesionales independientes. En Lima, 8.200 personas ya usan su calendario para anticipar los gastos del mes.'],
  ['ruta','Ruta · Logística','Ruta conecta a distribuidores con transportistas locales. En Bogotá, 64 flotas coordinan entregas y avisan a sus clientes cuando cambia la hora de llegada.'],
  ['pulso','Pulso · Salud','Pulso integra la agenda, los recordatorios y el historial de visitas en una sola pantalla. Lo usan 120 consultorios en Perú y Colombia.']
]
$('.mark').innerHTML = Array.from({length:8},(_,i)=>`<i style="--angle:${45*i}deg"></i>`).join('')
function theme(mode){
  document.documentElement.dataset.theme = mode
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
  try {localStorage.setItem('cravis-prisma',mode)} catch {}
}
let saved
try{saved=localStorage.getItem('cravis-prisma')}catch{}
theme(saved==='menta'?saved:'noche')
function closeMenus(){
  $('#choices').hidden=true
  $('#nav').classList.remove('open')
  $('#theme').setAttribute('aria-expanded',false)
  $('#menu').setAttribute('aria-expanded',false)
}
document.addEventListener('click',e=>{
  const trigger=e.target.closest('#theme,#menu')
  const open=trigger?.getAttribute('aria-expanded')==='false'
  closeMenus()
  if(open){
    trigger.setAttribute('aria-expanded',true)
    if(trigger.id==='theme') $('#choices').hidden=false
    else $('#nav').classList.add('open')
  }
  const mode=e.target.closest('[data-mode]')
  if(mode)theme(mode.dataset.mode)
  const film=e.target.closest('[data-film]')
  if(film){
    const key=film.dataset.film
    show(key==='estudio'?'Craviscode · El estudio':'Craviscode · Portafolio',`<video controls autoplay playsinline src="assets/${key}.mp4"></video><a href="assets/${key}.mp4" download>Descargar MP4 ↓</a>`)
  }
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus()})
function show(title,html){
  $('#title').textContent=title
  $('#content').innerHTML=html
  if(!dialog.open)dialog.showModal()
}
$('dialog button').onclick=()=>dialog.close()
dialog.onclose=()=>$('#content').replaceChildren()
dialog.onclick=e=>{if(e.target===dialog&& !dialog.matches(':hover')) dialog.close()}
function draw(){
  $('.cards').replaceChildren(...projects.map(([id,title,description])=>{
    const b=document.createElement('button')
    b.className='card'
    const img=`<img src="assets/${id}.png" alt="">`
    b.innerHTML=`<div>${img}</div>${title}<svg class="up"><use href="#arrow"/></svg>`
    b.onclick=()=>show(title,`${img}<p>${description}</p><button data-film="proyectos"><span class="circle"><svg><use href="#play"/></svg></span>Ver vídeo del portafolio</button>`)
    return b
  }))
}
$('.controls button').onclick=()=>{projects.unshift(projects.pop());draw()}
$('.controls button:last-child').onclick=()=>{projects.push(projects.shift());draw()}
draw()
