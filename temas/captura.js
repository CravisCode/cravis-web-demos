/* Captura de la vista activa, sin servicios externos: copia el DOM real con sus recursos dentro de un SVG
   y lo dibuja en un canvas. Las reglas :root se reescriben porque dentro del SVG la raíz es otra. */
window.capturar = async function (marco, ancho, alto, escala = 2) {
  const doc = marco.contentDocument, win = marco.contentWindow, base = doc.baseURI
  const datos = new Map()
  // Edge y Chrome descartan variables CSS de más de 2 MB: las imágenes grandes se recomprimen al mismo tamaño.
  const aligerar = async b => {
    if (!/^image\/(png|jpe?g|webp)/.test(b.type) || b.size < 4e5) return b
    const m = await createImageBitmap(b), c = document.createElement('canvas'); c.width = m.width; c.height = m.height
    c.getContext('2d').drawImage(m, 0, 0)
    return new Promise(ok => c.toBlob(n => ok(n && n.size < b.size ? n : b), 'image/webp', .92))
  }
  const incrustar = u => {
    if (u.startsWith('data:')) return u
    if (!datos.has(u)) datos.set(u, fetch(u).then(r => r.ok ? r.blob() : Promise.reject(u)).then(aligerar).then(b => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b) })).catch(() => 'data:,'))
    return datos.get(u)
  }
  const urls = async (css, raiz) => {
    const usos = [...css.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/g)].filter(m => !/^(data:|#)/.test(m[2]))
    const valores = await Promise.all(usos.map(m => incrustar(new URL(m[2], raiz).href)))
    let i = 0
    return css.replace(/url\(\s*(["']?)(.*?)\1\s*\)/g, (t, _, u) => /^(data:|#)/.test(u) ? t : `url("${valores[i++]}")`)
  }
  let css = ''
  for (const h of doc.styleSheets) {
    let reglas; try { reglas = [...h.cssRules].map(r => r.cssText).join('\n') } catch { continue }
    css += await urls(reglas, h.href || base) + '\n'
  }
  css = css.replace(/html:root/g, 'html.atlas-raiz').replace(/:root/g, ':where(html).atlas-raiz')

  const copia = doc.documentElement.cloneNode(true)
  copia.classList.add('atlas-raiz')
  const reales = [...doc.documentElement.querySelectorAll('*')], copias = [...copia.querySelectorAll('*')], pendientes = []
  const Y = win.scrollY
  reales.forEach((e, i) => {
    const c = copias[i]
    if (e.localName === 'img') {
      const r = e.getBoundingClientRect()
      if (r.bottom < -200 || r.top > alto + 200) { c.removeAttribute('src'); c.removeAttribute('srcset'); return }
      c.removeAttribute('srcset'); c.removeAttribute('loading')
      pendientes.push(Promise.resolve(incrustar(e.currentSrc || e.src)).then(u => c.setAttribute('src', u)))
    } else if (e.localName === 'canvas') {
      const im = doc.createElement('img'); try { im.src = e.toDataURL() } catch { return }
      for (const a of e.attributes) if (!/^(width|height)$/.test(a.name)) im.setAttribute(a.name, a.value)
      const s = win.getComputedStyle(e)
      im.style.cssText += `;width:${s.width};height:${s.height};display:${s.display};position:${s.position};top:${s.top};left:${s.left};opacity:${s.opacity}`
      c.replaceWith(im)
    } else if (e.localName === 'video') {
      const im = doc.createElement('img'); for (const a of ['class', 'style', 'id']) if (e.hasAttribute(a)) im.setAttribute(a, e.getAttribute(a))
      const s = win.getComputedStyle(e); im.style.cssText += `;width:${s.width};height:${s.height};object-fit:cover`
      if (e.poster) pendientes.push(Promise.resolve(incrustar(e.poster)).then(u => { im.src = u }))
      c.replaceWith(im)
    } else if (/^(script|link|style|iframe|noscript)$/.test(e.localName)) c.remove()
    else if (e.localName === 'input') { if (e.checked) c.setAttribute('checked', ''); else c.removeAttribute('checked') }
    if (c.getAttribute('style')?.includes('url(')) pendientes.push(urls(c.getAttribute('style'), base).then(v => c.setAttribute('style', v)))
  })
  await Promise.all(pendientes)
  const estilo = doc.createElement('style')
  const raiz = win.getComputedStyle(doc.documentElement), cuerpo = win.getComputedStyle(doc.body)
  estilo.textContent = css + `\nhtml.atlas-raiz{display:block;width:${ancho}px;height:${alto}px;overflow:hidden!important;position:relative}
*,*::before,*::after{animation:none!important;transition:none!important}
html.atlas-raiz>body{position:relative;top:${-Y}px;min-height:${doc.body.offsetHeight}px}`
  copia.querySelector('head').append(estilo)
  if (Y) { // la cabecera fija debe seguir arriba aunque la página esté desplazada
    const fijas = reales.map((e, i) => [e, copias[i]]).filter(([e]) => /^(fixed|sticky)$/.test(win.getComputedStyle(e).position) && Math.abs(e.getBoundingClientRect().top) < 40)
    for (const [e, c] of fijas) { if (win.getComputedStyle(e).position === 'fixed') c.style.setProperty('top', Y + e.getBoundingClientRect().top + 'px', 'important'); else c.style.setProperty('transform', `translateY(${Y + e.getBoundingClientRect().top - e.offsetTop}px)`) }
  }
  const xml = new XMLSerializer().serializeToString(copia).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  const fondo = cuerpo.backgroundColor === 'rgba(0, 0, 0, 0)' ? raiz.backgroundColor : cuerpo.backgroundColor
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" style="font-size:${raiz.fontSize}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`
  const im = new Image()
  await new Promise((ok, mal) => { im.onload = ok; im.onerror = () => mal(Error('no se pudo dibujar la captura')); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) })
  await im.decode(); await new Promise(ok => setTimeout(ok, 1200)) // las imágenes internas se decodifican aparte
  const c = document.createElement('canvas'); c.width = ancho * escala; c.height = alto * escala
  const x = c.getContext('2d'); x.fillStyle = fondo; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height)
  return new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(Error('captura vacía')), 'image/png'))
}
