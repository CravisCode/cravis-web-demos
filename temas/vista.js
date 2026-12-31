/* Vista previa: carga la página real de una propuesta y le aplica una paleta en memoria.
   La página publicada no se modifica: se descarga su HTML, se añade la hoja del adaptador y se escribe en este marco. */
(async () => {
  const q = new URLSearchParams(location.search), M = Motor, id = q.get('d')
  const A = Adaptadores.lista[id], aqui = new URL('.', location.href)
  const paleta = clave => M.temas.find(t => t.clave === clave) || M.disenos.find(d => d.id === id).temas[0]
  const modo = v => Math.max(0, M.VARIANTES.indexOf(v))
  if (!A) { document.body.textContent = 'No existe ese diseño.'; return }
  if (location.protocol === 'file:') { document.body.textContent = 'La vista previa necesita un servidor. Ejecuta: node temas/herramientas/servir.cjs'; return }

  // Abierta como página: el diseño va en un marco para que la dirección siga siendo compartible.
  if (top === self && !q.has('marco')) {
    const f = document.createElement('iframe')
    q.set('marco', 1); f.src = '?' + q; f.title = 'Vista completa'
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0'
    document.body.replaceChildren(f)
    document.title = `${M.disenos.find(d => d.id === id).nombre} · ${paleta(q.get('p')).name} · ${q.get('v') || 'original'}`
    return
  }

  /* Aislamiento: el tema guardado en las demos no se lee ni se escribe desde aquí. */
  const memoria = {}
  Object.defineProperties(memoria, {
    getItem: { value: k => k in memoria ? String(memoria[k]) : null }, setItem: { value: (k, v) => { memoria[k] = String(v) } },
    removeItem: { value: k => { delete memoria[k] } }, clear: { value: () => Object.keys(memoria).forEach(k => delete memoria[k]) }
  })
  Object.defineProperty(window, 'localStorage', { value: memoria, configurable: true })
  if (q.has('quieto')) {
    const mm = window.matchMedia.bind(window)
    window.matchMedia = s => /reduced-motion:\s*reduce/.test(s) ? { matches: true, media: s, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(s)
  }
  const ctx = HTMLCanvasElement.prototype.getContext // permite copiar la escena 3D al exportar
  HTMLCanvasElement.prototype.getContext = function (t, o) { return ctx.call(this, t, /webgl/.test(t) ? { ...o, preserveDrawingBuffer: true } : o) }

  let r = M.resolver(id, paleta(q.get('p')), modo(q.get('v')))
  const [clave, valores] = A.guardado
  memoria[clave] = valores[Adaptadores.base(id, r)]

  const raiz = new URL('../' + id + '/', aqui)
  const insistir = async (f, veces = 3) => { for (let i = 1; ; i++) try { return await f() } catch (e) { if (i === veces) throw e; await new Promise(ok => setTimeout(ok, 700 * i)) } }
  const texto = u => insistir(async () => { const x = await fetch(u); if (!x.ok) throw Error(u + ' ' + x.status); return x.text() })
  let html = await texto(new URL('index.html', raiz))
  if (A.parche) {
    const js = await texto(new URL(A.parche.src, raiz)), nuevo = js.replace(A.parche.busca, A.parche.pone)
    if (nuevo === js) console.error('Atlas: no se encontró la tabla de colores 3D en ' + A.parche.src)
    html = html.replace(`src="${A.parche.src}"`, `src="${URL.createObjectURL(new Blob([nuevo], { type: 'text/javascript' }))}"`)
  }
  html = html.replace(/<video /g, '<video preload="none" ')
  function hoja() {
    if (r.nativo >= 0) return ''
    const css = Adaptadores.css(id, r)
    if (!r.tema.barra) return css
    const k = r.tokens
    const campos = k.background === '#1E2024' ? `
      html body form :is(input:not([type=radio],[type=checkbox],[type=hidden],[type=submit]),textarea,select):not([aria-invalid=true]) {
        background-color:#2F3238!important;color:#E6E6E6!important;
        border:1px solid ${k['border-strong']}!important;
      }` : ''
    return css + campos + `
      html body :focus-visible {
        outline:2px solid white!important;outline-offset:2px!important;
        box-shadow:0 0 0 2px black,0 0 0 6px ${k.focus}!important;
      }`
  }
  const quieto = q.has('quieto') ? '<style>*,*::before,*::after{transition:none!important;animation-duration:.001s!important;animation-delay:0s!important}html{scroll-behavior:auto!important}</style>' : ''
  const estilos = `<style id="atlas-css">${hoja()}</style><style id="atlas-arte"></style>${quieto}`
  html = html.replace(html.includes('</head>') ? '</head>' : '<body', m => estilos + m)

  /* ---------- Ilustración de marca ---------- */
  const imagen = u => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = u })
  let recorte
  async function pintarArte(k, noche) {
    recorte ||= insistir(() => imagen(new URL(`arte/${A.arte.archivo}.webp`, aqui)))
    const im = await recorte, c = document.createElement('canvas')
    c.width = im.width; c.height = im.height
    const x = c.getContext('2d', { willReadFrequently: true })
    x.drawImage(im, 0, 0)
    const data = x.getImageData(0, 0, c.width, c.height), p = data.data
    // Tabla luminosidad × croma por cada tono de destino: conserva el volumen y cambia solo la familia.
    const tabla = (color, tope) => {
      const [, a, b] = M.lab(color), H = Math.atan2(b, a), Cm = Math.min(tope, Math.hypot(a, b) * 1.25), t = []
      for (let l = 0; l < 64; l++) for (let s = 0; s < 16; s++) t.push(M.rgb(M.lch(l / 63, Math.min(Cm, s / 15 * .26), H)))
      return t
    }
    const acento = tabla(k.accent, .22), frio = A.arte.archivo === 'lab' ? tabla(k['logo-primary'] === k.accent ? k['text-secondary'] : M.lab(k['text-secondary'])[0] ? k['text-secondary'] : k['text-primary'], .13) : null
    const lin = Float32Array.from({ length: 256 }, (_, v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    const ajuste = (M.lab(k.accent)[0] - .74) * .5 // acerca el cristal a la claridad real del acento
    const lineas = A.arte.archivo === 'orbita'
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue
      const R = p[i], G = p[i + 1], B = p[i + 2], max = Math.max(R, G, B), min = Math.min(R, G, B)
      if (!lineas && max - min < (A.arte.archivo === 'prisma' ? 5 : 26)) continue
      const r = lin[R], g = lin[G], b = lin[B]
      const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b)
      let L = .2104542553 * l + .793617785 * m - .0040720468 * s
      const C = Math.hypot(1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s)
      let t = acento
      const brilla = B <= R || !frio
      if (lineas) { if (!noche) L = .78 - .4 * L; }
      else if (frio) { if (B > R) t = frio }
      if (!lineas && brilla) L += ajuste * Math.min(1, C / .12)
      const v = t[Math.min(63, Math.round(Math.min(1, Math.max(0, L)) * 63)) * 16 + Math.min(15, Math.round((lineas ? .16 : C) / .26 * 15))]
      if (!lineas && !frio) { // el acero refleja el color del cristal: se neutraliza en vez de teñirlo a manchas
        const cubos = A.arte.archivo === 'prisma', tope = cubos ? Math.max(R, B) : R + 14, tinte = cubos ? G - tope : G - R - 30
        const w = Math.min(1, Math.max(0, (tinte - 4) / (cubos ? 16 : 44)))
        p[i] = R * (1 - w) + v[0] * w; p[i + 1] = Math.min(G, tope) * (1 - w) + v[1] * w; p[i + 2] = (cubos ? B : Math.min(B, R + 26)) * (1 - w) + v[2] * w
        continue
      }
      p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]
      if (lineas && !noche) p[i + 3] = 255 * Math.min(1, (p[i + 3] / 255) ** .75)
    }
    x.putImageData(data, 0, 0)
    return new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b))))
  }

  /* ---------- Aplicación ---------- */
  let turno = 0, propio = false, urlArte, looks
  async function aplicar(p, v) {
    const n = ++turno
    r = M.resolver(id, paleta(p), modo(v))
    const i = Adaptadores.base(id, r), k = r.tokens
    let arte = ''
    if (A.arte && r.nativo < 0) {
      // Si la ilustración no llega, la página se muestra con la suya y se vuelve a pedir en el próximo cambio.
      const u = await pintarArte(k, M.dark(A.fondoHero ? k['hero-background'] : k.background)).catch(() => { recorte = null; console.warn('Atlas: no se pudo cargar la ilustración') })
      if (n !== turno) return u && URL.revokeObjectURL(u)
      if (u) {
        if (urlArte) setTimeout(URL.revokeObjectURL, 4000, urlArte)
        urlArte = u; arte = A.arte.css(u)
        await imagen(u)
      }
    }
    document.getElementById('atlas-css').textContent = hoja()
    document.getElementById('atlas-arte').textContent = arte
    if (A.escena && window.__looks) {
      looks ||= structuredClone(window.__looks)
      Object.assign(window.__looks, structuredClone(looks))
      if (r.nativo < 0) A.escena(window.__looks, valores[i], k, M, looks)
    }
    const control = document.querySelectorAll(Adaptadores.CONTROLES)[i]
    propio = true
    if (control.type === 'radio') { control.checked = true; control.dispatchEvent(new Event('change', { bubbles: true })) } else control.click()
    propio = false
    window.Atlas.estado = { diseno: id, paleta: p, variante: v, nativo: r.nativo, base: i }
  }

  /* ---------- Auditoría de contraste sobre lo que se ve ---------- */
  const AJENO = '.ui,.laptop,.phone,.unit svg,.scene,.cover,.reel,.image,.themes,.pop,#choices,#theme-panel,[aria-hidden=true],script,style,option'
  function auditar() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1
    const x = cv.getContext('2d', { willReadFrequently: true }), memo = {}
    const leer = s => memo[s] ||= (x.clearRect(0, 0, 1, 1), x.fillStyle = s, x.fillRect(0, 0, 1, 1), (d => [d[0], d[1], d[2], d[3] / 255])(x.getImageData(0, 0, 1, 1).data))
    const lum = c => { const f = c.slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2] }
    const sobre = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1)
    const razon = (a, b) => { a = lum(a) + .05; b = lum(b) + .05; return Math.max(a / b, b / a) }
    const fondo = e => { const capas = []; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n), g = n.matches('.hero') && /^linear/.test(s.backgroundImage) && s.backgroundImage.match(/rgb\([^)]*\)/g); const c = leer(g ? g[Math.min(1, g.length - 1)] : s.backgroundColor); capas.push(c); if (c[3] > .99) break } return capas.reverse().reduce((b, c) => sobre(c, b), [255, 255, 255, 1]) }
    const avisos = {}, visto = e => e.checkVisibility?.({ visibilityProperty: true }) !== false && e.getClientRects().length
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest(AJENO) || !visto(e)) continue
      const s = getComputedStyle(e)
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) {
        const bg = fondo(e), svg = e instanceof SVGElement, f = sobre(leer(svg ? s.fill : s.color), bg), px = parseFloat(s.fontSize), grande = px >= 24 || px >= 18.66 && +s.fontWeight >= 700
        const v = razon(f, bg)
        if (v < (grande ? 3 : 4.5)) avisos['texto|' + e.tagName + '.' + (e.className?.baseVal ?? e.className) + '|' + s.color + '|' + bg.map(Math.round).slice(0, 3)] = +v.toFixed(2)
      }
      if (e.matches('.btn:not(.ghost):not(.btn-line),.primary,.cta')) {
        const v = razon(leer(s.backgroundColor), fondo(e.parentElement))
        if (v < 2.9) avisos['botón|' + e.className + '|' + s.backgroundColor] = +v.toFixed(2)
      }
    }
    const logo = document.querySelector('.logo svg path,.brand svg path,.mark i,.mark rect,.mark path')
    if (logo) {
      const s = getComputedStyle(logo), c = leer(logo.tagName === 'I' ? s.backgroundColor : s.fill === 'none' ? s.stroke : s.fill), v = razon(c, fondo(logo.closest('a,div')))
      if (v < 1.9) avisos['logo|' + v] = +v.toFixed(2)
    }
    const propiedades = [...document.getElementById('atlas-css').textContent.matchAll(/:\s*(undefined|null|NaN|)\s*!important/g)]
    if (propiedades.length) avisos['variables sin resolver'] = propiedades.length
    return avisos
  }

  const secciones = () => [...document.querySelectorAll('section[id],main [id].sec,#contacto,#contact')].filter((e, i, l) => l.indexOf(e) === i && e.offsetHeight > 80).map(e => ({ id: e.id, nombre: e.querySelector('h1,h2')?.innerText.replace(/\s+/g, ' ').slice(0, 48) || e.id }))

  /* ---------- Escritura ---------- */
  window.Atlas = { aplicar, auditar, secciones, get tokens() { return r } }
  const avisar = (tipo, extra) => { if (parent !== self) parent.postMessage({ atlas: tipo, ...extra }, location.origin) }
  history.replaceState(null, '', raiz.href)
  document.open(); document.write(html); document.close()
  await new Promise(ok => { const mira = () => document.readyState === 'complete' ? ok() : setTimeout(mira, 30); mira() })
  document.addEventListener('click', e => {
    if (propio || !e.target.closest(Adaptadores.CONTROLES + ',.themes label,#theme-panel label')) return
    e.preventDefault(); e.stopImmediatePropagation(); avisar('selector')
  }, true)
  const usuario = new URLSearchParams(q)
  await aplicar(usuario.get('p') || '', usuario.get('v') || 'original')
  await document.fonts.ready
  window.Atlas.lista = true
  avisar('lista')
})().catch(e => {
  console.error(e)
  window.Atlas = { error: String(e) }
  if (parent !== self) parent.postMessage({ atlas: 'error', texto: String(e) }, location.origin)
})
