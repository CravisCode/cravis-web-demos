function degradado(b) {
  const rgba = (hex,p) => 'rgba('+Motor.rgb(hex).join(',')+','+p/100+')'
  const fondo = 'linear-gradient(110deg,'+b.base+','+b.oscuro+','+b.secundario+')'
  return 'radial-gradient(ellipse at 20% 0%,'+rgba(b.claro,b.light)+',transparent 70%),radial-gradient(ellipse at 80% 100%,'+rgba(b.acento,b.alpha)+',transparent 65%),'+fondo
}
