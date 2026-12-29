const $=s=>document.querySelector(s)
const colors=document.querySelectorAll('.themes button')
function theme(mint){
 document.body.classList.toggle('mint',mint)
 colors.forEach((b,i)=>b.setAttribute('aria-pressed',Boolean(i)===mint))
 try{localStorage.setItem('cravis-theme',mint?'mint':'blue')}catch{}
}
try{theme(localStorage.getItem('cravis-theme')==='mint')}catch{}
colors.forEach((b,i)=>b.onclick=()=>theme(Boolean(i)))
const menu=$('nav'),toggle=$('.toggle')
function expand(open){
 menu.classList.toggle('open',open)
 toggle.setAttribute('aria-expanded',open)
 toggle.textContent=open?'×':'☰'
}
toggle.onclick=()=>expand(!menu.classList.contains('open'))
document.addEventListener('click',e=>{if(e.target!==toggle)expand(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')expand(false)})
const cases=[
 ['Nexo · Logística','Antes, cada conductor avisaba por chat dónde estaba. Con Nexo, el equipo de despacho ve las rutas en vivo y comparte la hora estimada de llegada con el cliente.','El piloto con 32 vehículos redujo las llamadas de seguimiento un 38 %.'],
 ['Pulso · Salud','Reunimos la agenda de tres clínicas en una sola aplicación. Cada paciente puede elegir un horario, cambiar su cita y consultar sus resultados desde el teléfono.','En los primeros dos meses, 6 de cada 10 citas se reservaron desde la app.'],
 ['Flux · Finanzas','Los comercios conciliaban ventas y gastos en varias hojas de cálculo. Flux agrupa los movimientos por categoría y muestra el saldo disponible de cada tienda.','Los 18 negocios del piloto ahorraron cuatro horas al mes en el cierre de caja.']
]
const modal=$('dialog'),box=$('#content')
document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{
 const [title,text,result]=cases[b.dataset.case]
 box.innerHTML='<h2 id="title">'+title+'</h2>'+b.firstElementChild.outerHTML+'<p>'+text+'</p><strong>'+result+'</strong><br><a href="#contacto">Hablemos de tu proyecto ↗</a>'
 box.querySelector('a').onclick=()=>modal.close()
 modal.showModal()
})
document.querySelectorAll('[data-video]').forEach(b=>b.onclick=()=>{
 const file=b.dataset.video+'.mp4'
 box.innerHTML='<h2 id="title">'+(file==='redes.mp4'?'Productos en vertical':'Craviscode · El estudio')+'</h2><video autoplay controls playsinline src="'+file+'"></video><a download href="'+file+'">Descargar MP4 ↓</a>'
 modal.showModal()
})
$('.close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
modal.onclose=()=>box.replaceChildren()
