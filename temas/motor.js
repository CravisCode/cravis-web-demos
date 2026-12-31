/* Motor de color del Atlas. Funciona igual en el navegador y en Node (validación).
   1. variante(): las cuatro lecturas de cada tema, con los mismos HEX que ya tenía la galería.
   2. tokens():   traduce un tema a tokens semánticos y completa los que faltan en OKLCH.
   3. resolver(): decide si un diseño usa su tema nativo o los tokens. */
(function (root) {
  const temas = root.themes
  const barras = [
    ['Segumedik','3C8DBC','2A6E96','8CCDF0',55,'285AAA',45,'0B9872'],
    ['Azul cobalto','084A9B','05326B','5096EB',55,'04264F',45,'3C8DBC'],
    ['Azul marino','04264F','021836','2678D6',55,'0B9872',30,'084A9B'],
    ['Violeta real','672FD0','4C1FA3','A078F0',55,'301660',45,'301660'],
    ['Púrpura medianoche','301660','1C0C3B','672FD0',50,'0F0523',45,'672FD0'],
    ['Rojo carmesí','DC3545','A71D2A','FF8C96',55,'77162C',45,'77162C'],
    ['Vino tinto','77162C','4A0D1B','DC3545',45,'28050F',45,'DC3545'],
    ['Ámbar dorado','E6AC00','B88A00','FFDC6E',60,'B8860B',35,'B8860B'],
    ['Oro viejo','B8860B','8A6408','FFC107',45,'3C2800',40,'E6AC00'],
    ['Verde jade','0B9872','066B50','5EEAB4',55,'0E7490',45,'3C8DBC'],
    ['Verde bosque','064E3B','03291F','10B981',45,'14828C',40,'0B9872']
  ]
  function incluirBarras() {
    for (const [name,b,d,l,light,a,alpha,s] of barras) {
      const barra = {base:'#'+b, oscuro:'#'+d, claro:'#'+l, light, acento:'#'+a, alpha, secundario:'#'+s}
      const c = {Fondo:tone(barra.base,.968,.023),Texto:tone(barra.oscuro,.21),Acento:barra.base,Superficie:'#FFFFFF',Secundario:tone(barra.oscuro,.45,.06)}
      temas.push({id:'barra', project:'Barras', name, barra, adapted:true, c, main:Object.values(c)})
    }
  }
  const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')

  const VARIANTES = ['original', 'color', 'claro', 'oscuro']
  const disenos = [...new Map(temas.filter(t => !t.barra).map(t => [t.id, t.project]))].map(([id, nombre]) => ({ id, nombre, temas: temas.filter(t => t.id === id) }))

  /* ---------- Color ---------- */
  const rgb = h => h.slice(1, 7).match(/../g).map(x => parseInt(x, 16))
  const linear = h => rgb(h).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  const aHex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase()
  function luminance(h) { const [r, g, b] = linear(h); return .2126 * r + .7152 * g + .0722 * b }
  function contrast(a, b) { const x = luminance(a) + .05, y = luminance(b) + .05; return Math.max(x / y, y / x) }
  const dark = h => contrast(h, '#FFFFFF') > contrast(h, '#000000')
  function lab(hex) {
    const [r, g, b] = linear(hex)
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b)
    const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b)
    const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b)
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]
  }
  // OKLCH: conserva el tono y reduce el croma hasta que el color cabe en sRGB.
  function lch(L, C, hue) {
    while (true) {
      const a = C * Math.cos(hue), b = C * Math.sin(hue)
      const u = (L + .3963377774 * a + .2158037573 * b) ** 3
      const v = (L - .1055613458 * a - .0638541728 * b) ** 3
      const w = (L - .0894841775 * a - 1.291485548 * b) ** 3
      const channels = [4.0767416621 * u - 3.3077115913 * v + .2309699292 * w, -1.2684380046 * u + 2.6097574011 * v - .3413193965 * w, -.0041960863 * u - .7034186147 * v + 1.707614701 * w]
      if (C === 0 || channels.every(n => n >= 0 && n <= 1)) return aHex(channels.map(n => { n = Math.min(1, Math.max(0, n)); return 255 * (n <= .0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - .055) }))
      C = Math.max(0, C - .002)
    }
  }
  function tone(hex, L, limit = 1) { const [, a, b] = lab(hex); return lch(L, Math.min(limit, Math.hypot(a, b)), Math.atan2(b, a)) }
  function mezclar(a, b, p) { const x = lab(a), y = lab(b), [L, A, B] = x.map((v, i) => v + (y[i] - v) * p); return lch(L, Math.hypot(A, B), Math.atan2(B, A)) }
  const plano = (h, fondo) => { if (!h || h.length < 9) return h; const p = parseInt(h.slice(7), 16) / 255, f = rgb(fondo); return aHex(rgb(h).map((v, i) => v * p + f[i] * (1 - p))) }
  const minimo = (c, fondos) => Math.min(...fondos.map(f => contrast(c, f)))
  // Devuelve el mismo color si ya cumple; si no, mueve solo su luminosidad.
  function legible(color, fondos, min) {
    if (minimo(color, fondos) >= min) return color
    const L0 = lab(color)[0], s = dark(fondos[0]) ? 1 : -1
    for (let j = 1; j <= 100; j++) {
      const L = L0 + s * j / 100
      if (L >= 1 || L <= 0) break
      const c = tone(color, L)
      if (minimo(c, fondos) >= min) return c
    }
    return s > 0 ? '#FFFFFF' : '#000000'
  }

  /* ---------- Variantes (mismo cálculo y mismos HEX que la primera versión) ---------- */
  function variante(t, mode) {
    const [bg, ink, a] = t.main
    if (t.barra && mode === 3) {
      const c = {Fondo:'#1E2024',Texto:'#E6E6E6',Acento:a,Superficie:'#272A2F',Secundario:'#C5C9CF'}
      return {...t,c,main:Object.values(c)}
    }
    if (!mode || mode >= 2 && dark(bg) === (mode === 3)) return t
    if (t.id === 'venture' && mode >= 2) return temas[temas.indexOf(t) + (mode === 3 ? 1 : -1)]
    const base = mode === 1 ? a : mode === 2 ? tone(a, .968, .023) : tone(a, .205, .047)
    const night = dark(base)
    const surface = tone(a, mode === 1 ? (night ? .29 : .92) : (night ? .285 : .91), .042)
    function readable(start) {
      for (let j = 0; j < 100; j++) {
        const L = start + (night ? 1 : -1) * j / 100
        if (L >= 1 || L <= 0) break
        const color = tone(a, L, .028)
        if (contrast(base, color) >= 4.5 && contrast(surface, color) >= 4.5) return color
      }
      return night ? '#FFFFFF' : '#000000'
    }
    const fg = readable(night ? .97 : .19)
    const preferred = mode === 1 ? (dark(a) === dark(bg) ? ink : bg) : a
    const accent = contrast(base, preferred) >= 3 ? preferred : tone(a, night ? .85 : .44, .18)
    const c = { Fondo: base, Texto: fg, Acento: contrast(base, accent) >= 3 ? accent : fg, Superficie: surface, Secundario: readable(night ? .73 : .49) }
    return { ...t, main: Object.values(c), c, adapted: true }
  }

  /* ---------- De las variables de cada propuesta a tokens ---------- */
  const deEstudio = c => ({ bg: c.bg, bg2: c.band, surface: c.card, text: c.ink, text2: c.soft, accent: c.accent, accent2: c.mid, btnText: c['on-accent'], border: c.hair, logo1: c.mark, logo2: c['mark-link'], deco: c.iso })
  const ORIGEN = {
    craviscode: deEstudio,
    studio: deEstudio,
    lab: c => ({ bg: c.bg, bg2: c.soft, surface: c.pale, text: c.ink, text2: c.mid, accent: c.gold, btn: c.ink, btnText: c.bg, logo1: c.ink, logo2: c.mid, deco: c.gold }),
    orbita: c => ({ bg: c.bg, bg2: c.panel, surface: c.panel, text: c.ink, text2: c.soft, accent: c.gold, btnText: c.btn, border: c.line, logo2: c.gold }),
    forja: c => ({ bg: c.bg, bg2: c.bg2, surface: c.bg2, elev: c.bg3, text: c.ink, text2: c.mut, accent: c.accent, btnText: c.on, border: c.line, logo2: c.accent }),
    obra: c => ({ bg: c.bg, bg2: c.deep, surface: c.surface, text: c.ink, text2: c.soft, accent: c.accent, accent2: c.mid, btnText: c.on, border: c.line, logo1: c.accent }),
    opus: c => ({ bg: c.bg, bg2: c.tile, surface: c.tile, text: c.ink, text2: c.muted, accent: c.accent, accent2: c['hero-accent'], border: c.line, logo1: c['mark-2'], logo2: c['mark-1'], heroBg: c['hero-bg'], heroText: c['hero-ink'], heroAccent: c['hero-accent'], heroBtn: c['main-bg'], heroBtnText: c['main-ink'], band: c.band, bandText: c['band-ink'], bandAccent: c['band-on'], bandCell: c['band-off'] }),
    prisma: c => ({ bg: c.bg, text: c.ink, accent: c.accent, border: c.line, logo2: c.accent, heroBg: c.top, heroText: c['top-ink'], heroAccent: c.accent }),
    venture: c => ({ bg: c.bg, bg2: c.alt, surface: c.alt, text: c.ink, text2: c.mid, accent: c.acc, accentText: c['acc-ink'], accent2: c.b, btn: c.btn, btnText: c.on, border: c.line, logo1: c.a, logo2: c.b, band: c.band, bandText: c['band-ink'], bandSoft: c['band-soft'], bandAccent: c['band-acc'], bandCell: c['band-cell'] }),
    'estudio-codex': c => ({ bg: c.bg, bg2: c.panel, surface: c.panel, text: c.ink, accent: c.a, border: c.line, logo2: c.a })
  }

  const cache = new Map()
  function tokens(t, mode) {
    const id = t.clave + mode
    if (cache.has(id)) return cache.get(id)
    const v = variante(t, mode), c = v.c
    const o = v.adapted ? { bg: c.Fondo, text: c.Texto, accent: c.Acento, surface: c.Superficie, text2: c.Secundario } : ORIGEN[t.id](c)
    if (t.barra) o.accent2 = t.barra.secundario
    if (t.barra && mode === 3) Object.assign(o,{bg2:'#191B1F',elev:'#2F3238',border:'#3B3F46'})
    const k = {}, noche = dark(o.bg), sube = (h, d) => { const L = lab(h)[0]; return tone(h, Math.min(1, Math.max(0, L + (noche ? d : -d)))) }
    k.background = o.bg
    k.surface = o.surface || sube(o.bg, .045)
    k['background-secondary'] = o.bg2 || mezclar(o.bg, k.surface, .5)
    const fondos = [k.background, k['background-secondary'], k.surface]
    k['text-primary'] = legible(o.text, fondos, 4.5)
    k['text-secondary'] = legible(o.text2 || mezclar(o.text, o.bg, .3), fondos, 4.5)
    const elev = o.elev || (noche ? sube(k.surface, .04) : mezclar(k.surface, '#FFFFFF', .6))
    k['surface-elevated'] = contrast(elev, k['text-primary']) >= 4.5 && contrast(elev, k['text-secondary']) >= 4.5 ? elev : k.surface
    const todos = [...fondos, k['surface-elevated']]
    k.accent = o.accent
    k['accent-text'] = legible(o.accentText || o.accent, todos, 4.5)
    k['accent-secondary'] = o.accent2 || sube(o.accent, .12)
    let btn = o.btn || o.accent, btnText = o.btnText
    if (contrast(btn, o.bg) < 3) {
      if (o.heroBg && contrast(o.heroBg, o.bg) >= 3) { btn = o.heroBg; btnText = o.heroAccent } // pareja original del hero
      else btn = legible(btn, [o.bg], 3)
    }
    btn = legible(btn, fondos, 3) // también aparece sobre superficies y bandas
    const elegir = (fondo, ...lista) => lista.find(x => x && contrast(x, fondo) >= 4.5) || (dark(fondo) ? '#FFFFFF' : '#000000')
    k['button-primary'] = btn
    k['button-primary-text'] = elegir(btn, btnText, k.background, k['text-primary'])
    k['button-secondary'] = k['surface-elevated']
    k.border = plano(o.border, o.bg) || mezclar(o.bg, k['text-primary'], .2)
    const controles = t.barra && mode === 3 ? [...todos, '#353940'] : [k.background, k.surface]
    k['border-strong'] = legible(k.border, controles, 3)
    const hover = [mezclar(btn, k['text-primary'], .16), mezclar(btn, dark(btn) ? '#000000' : '#FFFFFF', .16)]
    k.hover = hover.find(h => contrast(h, k['button-primary-text']) >= 4.5) || btn
    k.focus = legible(o.accent, controles, 3)
    const marca = (c, texto, fondo) => c && contrast(c, fondo) >= 3 ? c : texto
    k['logo-primary'] = marca(o.logo1, k['text-primary'], o.bg)
    k['logo-secondary'] = legible(o.logo2 || o.accent, [o.bg], 2)
    k.decorative = legible(o.deco || o.accent, [o.bg], 2)
    // Hero y banda: algunas propuestas les dan colores propios.
    k['hero-background'] = o.heroBg || o.bg
    const h = k['hero-background']
    k['hero-text'] = legible(o.heroText || k['text-primary'], [h], 4.5)
    k['hero-accent'] = legible(o.heroAccent || o.accent, [h], 4.5)
    k['hero-logo-primary'] = marca(o.logo1, k['hero-text'], h)
    k['hero-logo-secondary'] = legible(o.logo2 || o.accent, [h], 2)
    k['hero-button'] = o.heroBtn && contrast(o.heroBtn, h) >= 3 ? o.heroBtn : contrast(btn, h) >= 3 ? btn : k['hero-text']
    k['hero-button-text'] = elegir(k['hero-button'], k['hero-button'] === btn ? k['button-primary-text'] : o.heroBtnText, h, k['hero-text'])
    k.band = o.band || (noche ? sube(o.bg, -.05) : k['text-primary'])
    k['band-cell'] = o.bandCell || mezclar(k.band, dark(k.band) ? '#FFFFFF' : '#000000', .16)
    const bandas = dark(k['band-cell']) === dark(k.band) ? [k.band, k['band-cell']] : [k.band]
    k['band-text'] = legible(o.bandText || (noche ? k['text-primary'] : o.bg), bandas, 4.5)
    // Si la celda derivada resta contraste a su texto, se acerca al color de la banda.
    for (let p = .14; !o.bandCell && p > 0 && contrast(k['band-text'], k['band-cell']) < 4.5; p -= .02) k['band-cell'] = mezclar(k.band, dark(k.band) ? '#FFFFFF' : '#000000', p)
    k['band-soft'] = legible(o.bandSoft || mezclar(k['band-text'], k.band, .25), [k.band], 4.5)
    k['band-accent'] = legible(o.bandAccent || o.accent, bandas, 4.5)
    const propios = new Set(Object.values(t.c).concat(temas.filter(x => x.id === t.id).flatMap(x => v.adapted || x.c !== c ? [] : Object.values(x.c))))
    const galeria = new Set(v.main), origen = {}
    for (const n in k) origen[n] = v.adapted ? (galeria.has(k[n]) ? 'galería' : propios.has(k[n]) ? 'original' : 'derivado') : new Set(Object.values(c)).has(k[n]) ? 'original' : 'derivado'
    const r = { tokens: k, origen, noche, tema: v, ratio: contrast(k.background, k['text-primary']) }
    cache.set(id, r)
    return r
  }

  const huella = c => JSON.stringify(c)
  function resolver(disenoId, t, mode) {
    const d = disenos.find(x => x.id === disenoId), r = tokens(t, mode)
    const propio = d.temas.findIndex(x => huella(x.c) === huella(t.c))
    const nativo = r.tema.adapted ? -1 : d.temas.findIndex(x => huella(x.c) === huella(r.tema.c))
    return { ...r, nativo, propio, diseno: d }
  }

  incluirBarras()
  temas.forEach(t => { t.clave = t.id + '.' + slug(t.name) })
  root.Motor = { temas, disenos, VARIANTES, variante, tokens, resolver, contrast, dark, tone, mezclar, legible, lab, lch, rgb, luminance }
})(typeof window === 'undefined' ? globalThis : window)
