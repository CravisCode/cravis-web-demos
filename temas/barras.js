function degradado(b, noche=false) {
  const rgba = (hex,p) => 'rgba('+Motor.rgb(hex).join(',')+','+p/100+')'
  const fondo = noche ? 'linear-gradient(110deg,#02070D,#06101A)' : 'linear-gradient(110deg,'+b.base+','+b.oscuro+','+b.secundario+')'
  return 'radial-gradient(ellipse at 20% 0%,'+rgba(b.claro,b.light)+',transparent 70%),radial-gradient(ellipse at 80% 100%,'+rgba(b.acento,b.alpha)+',transparent 65%),'+fondo
}
;(() => {
  const $ = id => document.getElementById(id)
  const temas = Motor.temas.filter(t=>t.barra)
  const modelo=$('modelo'), color=$('color-barra'), hex=$('hex-barra'), brillo=$('brillo')
  temas.forEach(t=>modelo.add(new Option(t.name,t.clave)))
  modelo.add(new Option('Personalizado','custom'))
  function pintar(){
    const t=temas[modelo.selectedIndex], base=color.value.toUpperCase()
    const tono=L=>Motor.tone(base,L)
    const b=t?.barra || {base,oscuro:tono(.32),claro:tono(.84),light:55,acento:tono(.23),alpha:45,secundario:tono(.55)}
    $('ejemplo').style.background=degradado(b,brillo.checked)
    $('ejemplo').firstElementChild.textContent=(t?.name || 'Personalizado')+' · '+base
  }
  modelo.onchange=()=>{color.value=hex.value=temas[modelo.selectedIndex]?.barra.base || '#3C8DBC';pintar()}
  color.oninput=()=>{modelo.value='custom';hex.value=color.value.toUpperCase();pintar()}
  hex.oninput=()=>{
    let h=hex.value.replace(/^#/,'')
    if(!h || !hex.validity.valid)return
    color.value='#'+(h.length===3?h.replace(/./g,x=>x+x):h)
    modelo.value='custom';pintar()
  }
  brillo.onchange=pintar
  if(new URLSearchParams(location.search).get('d')==='barra')$('barras').open=true
  pintar()
})()
