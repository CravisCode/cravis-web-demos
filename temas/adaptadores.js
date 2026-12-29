/* Un adaptador por propuesta: traduce los tokens universales a sus variables, estilos y componentes.
   - css(k):      reglas de color. Nunca toca tipografía, tamaños, formas ni animaciones.
   - fijar:       zonas que dibujan productos ficticios; conservan los colores del tema base.
   - base(noche): tema del diseño que se usa como estructura cuando la paleta es ajena.
   - guardado:    valor de localStorage con el que la página arranca en cada tema.
   - parche:      expone la tabla de colores de la escena 3D en la copia que se carga en memoria. */
(function (root) {
  const vars = o => 'html:root,html:root body{' + Object.entries(o).map(([n, v]) => `--${n}:${v}!important`).join(';') + '}\n'
  const regla = (sel, o) => sel + '{' + Object.entries(o).map(([p, v]) => `${p}:${v}!important`).join(';') + '}\n'
  const alfa = (h, p) => h.slice(0, 7) + Math.round(p * 255).toString(16).padStart(2, '0')

  const boton = (sel, k) => regla(sel, { background: k['button-primary'], color: k['button-primary-text'] })
  function estudio(k) {
    return vars({
      bg: k.background, band: k['background-secondary'], card: k.surface, ink: k['text-primary'], soft: k['text-secondary'], line: k.border, hair: k.border,
      accent: k['accent-text'], 'on-accent': k['button-primary-text'], mid: k['border-strong'], mark: k['logo-primary'], 'mark-link': k['logo-secondary'], iso: k.decorative
    }) + boton('.btn,.skip,.choices [aria-pressed=true]', k) + regla('.btn:hover', { background: k.hover }) +
      regla('.themes', { '--ring': k['text-primary'] }) + regla(':focus-visible', { 'outline-color': k.focus })
  }

  const A = {
    craviscode: { css: estudio, fijar: '.ui', guardado: ['cravis-tema', ['salvia', 'onix', 'petroleo']] },
    studio: { css: estudio, fijar: '.ui', guardado: ['cravis-tema', ['salvia', 'onix', 'petroleo']] },

    lab: {
      guardado: ['cravisTheme', [0, 1]],
      arte: { archivo: 'lab', css: u => `.art{content:url(${u});mix-blend-mode:normal!important;filter:none!important;mask-image:none!important}` },
      css: k => vars({ ink: k['text-primary'], gold: k['accent-text'], 'gold-text': k['accent-text'], 'gold-title': k['accent-text'], pale: k.surface, mid: k['text-secondary'], soft: k['background-secondary'] }) +
        regla('body,header,nav.open', { background: k.background }) +
        regla('header', { 'border-color': k.border }) +
        regla('.hero', { background: `linear-gradient(105deg,${k.background} 0%,${k['background-secondary']} 37%,${k.surface} 83%)` }) +
        regla('.brand path:nth-of-type(1)', { fill: k['logo-primary'] }) + regla('.brand path:nth-of-type(2)', { fill: k['logo-secondary'] }) + regla('.brand path:nth-of-type(3)', { fill: k.decorative }) +
        boton('.btn', k) + regla('.btn:hover', { background: k.hover }) +
        regla('summary', { 'border-color': k['border-strong'] }) +
        regla('.pop', { background: k['surface-elevated'] }) + regla('.pop button', { color: k['text-primary'] }) +
        regla('article', { 'border-color': k.border, background: k.background }) +
        regla('.tag', { background: k['surface-elevated'], color: k['text-primary'] }) +
        regla('#videos .cover:after', { background: k['button-primary'], color: k['button-primary-text'] }) +
        regla('footer', { background: k.band, color: k['band-text'] }) + regla('footer .btn', { background: k['band-text'], color: k.band }) + regla('footer .eyebrow:before', { background: k['band-accent'] }) +
        regla('dialog', { background: k.background, color: k['text-primary'] })
    },

    orbita: {
      guardado: ['orbita', ['Noche', 'Petróleo', 'Marfil']],
      arte: { archivo: 'orbita', css: u => `.sky{filter:none!important;mix-blend-mode:normal!important}.sky img{content:url(${u})}` },
      css: k => vars({ bg: k.background, panel: k.surface, ink: k['text-primary'], soft: k['text-secondary'], gold: k['accent-text'], line: k.border, btn: k['button-primary-text'] }) +
        regla('.brand,.brand:hover', { color: k['text-primary'] }) + regla('.brand svg', { fill: k['logo-primary'] }) + regla('.brand .bridge', { fill: k['logo-secondary'] }) +
        boton('.primary,.talk:hover', k) + regla('.primary:hover', { background: k.hover, color: k['button-primary-text'], 'box-shadow': '0 6px 25px ' + alfa(k.accent, .15) })
    },

    forja: {
      base: noche => noche ? 0 : 3, // no hay diferencias de forma entre temas; el claro ajusta la luz 3D
      baseSegunFondo: true,
      guardado: ['cravis-tema', ['marino', 'esmeralda', 'vino', 'claro']],
      css: (k, M) => vars({ bg: k.background, bg2: k.surface, bg3: k['surface-elevated'], ink: k['text-primary'], mut: k['text-secondary'], line: k.border, accent: k['accent-text'], on: k['button-primary-text'], floor: M.mezclar(k.background, k.accent, M.dark(k.background) ? .16 : .1) }) +
        boton('.btn,.skip', k) + regla('.btn:hover', { background: k.hover }) +
        regla('.logo .arm', { fill: k['logo-primary'] }) + regla('.logo .core', { fill: k['logo-secondary'] }) +
        regla('.ring .arm:not(.on):not(:hover)', { fill: M.mezclar(k.background, k['text-primary'], .22) }) +
        regla('.weeks li:not(:last-child)', { 'border-top-color': M.mezclar(k.background, k['text-primary'], .22) })
    },

    obra: {
      guardado: ['cc-tema', ['carbon', 'concreto', 'petroleo']],
      fijar: '.unit svg',
      parche: { src: 'app.js', busca: /([\w$]+)=\{carbon:\{slab:/, pone: '$1=window.__looks={carbon:{slab:' },
      escena(looks, nombre, k, M, originales) {
        // La luz y los materiales salen del tema claro u oscuro; el color, de la paleta.
        const noche = M.dark(k.background), L = structuredClone(originales[noche ? (nombre === 'concreto' ? 'carbon' : nombre) : 'concreto'])
        const lum = h => M.lab(h)[0], pinta = (h, de, max) => M.tone(de, lum(h), max)
        for (const m of ['slab', 'body', 'core']) L[m][0] = pinta(L[m][0], k.surface, .05)
        L.dark[0] = pinta(L.dark[0], k.surface, .04)
        L.fin[0] = noche ? pinta(L.fin[0], k.accent, .16) : pinta(L.fin[0], k.surface, .03)
        L.crane = [noche ? k['accent-text'] : pinta('#2F5A49', k.accent, .16), .6, 0]
        L.lit = noche ? L.lit.map(h => pinta(h, k.accent, .16)) : L.lit.map((h, i) => i ? pinta(h, k.accent, .1) : pinta(h, k.accent, .07))
        L.key[0] = M.mezclar('#FFFFFF', k.accent, .12); L.fill[0] = M.mezclar('#C9D3DE', k.accent, .15)
        L.ground = k['accent-text']
        looks[nombre] = L
      },
      css: k => vars({ bg: k.background, surface: k.surface, deep: k['background-secondary'], line: k.border, ink: k['text-primary'], soft: k['text-secondary'], accent: k['accent-text'], on: k['button-primary-text'], mid: k['border-strong'] }) +
        boton('.btn:not(.ghost),.skip,.record,.plan .bar', k) + regla('.btn:not(.ghost)', { 'border-color': k['button-primary'] }) + regla('.btn:not(.ghost):hover', { background: k.hover }) +
        regla('.floors button:not([aria-expanded=true]) .n', { color: k['text-secondary'] }) + regla('.mark', { color: k['logo-primary'] })
    },

    opus: {
      base: noche => noche ? 0 : 3,
      fondoHero: true,
      guardado: ['craviscode-tema', ['marino', 'petroleo', 'esmeralda', 'claro']],
      parche: { src: 'assets/scene.js', busca: /([\w$]+)=\{marino:\{bg:/, pone: '$1=window.__looks={marino:{bg:' },
      escena(looks, nombre, k, M, originales) {
        const brillo = M.legible(k.accent, [k['hero-background']], 1.6)
        looks[nombre] = { ...originales[nombre], bg: k['hero-background'], glass: brillo, glow: brillo }
      },
      css: k => vars({
        'hero-bg': k['hero-background'], 'hero-ink': k['hero-text'], 'hero-accent': k['hero-accent'], 'main-bg': k['hero-button'], 'main-ink': k['hero-button-text'],
        bg: k.background, ink: k['text-primary'], muted: k['text-secondary'], accent: k['accent-text'], line: k.border, tile: k.surface, 'mark-1': k['hero-logo-secondary'], 'mark-2': k['hero-logo-primary'],
        band: k.band, 'band-ink': k['band-text'], 'band-on': k['band-accent'], 'band-off': k['band-cell']
      }) + regla('.phases label:has(:checked)', { color: k.band }) + boton('form .btn-main', k) + regla('form .btn-main:hover', { background: k.hover })
    },

    prisma: {
      guardado: ['cravis-prisma', ['noche', 'menta']],
      fondoHero: true,
      arte: { archivo: 'prisma', css: u => `.art{background:url(${u}) center/contain no-repeat!important}` },
      css: (k, M) => vars({ bg: k.background, ink: k['text-primary'], accent: k['hero-accent'], top: k['hero-background'], line: k.border }) +
        regla('.top', { color: k['hero-text'] }) +
        regla('.mark i', { background: k['hero-logo-secondary'] }) + regla('.mark i:nth-child(even)', { background: k['hero-logo-primary'] }) +
        regla('.talk,#theme,.actions .circle', { 'border-color': alfa(k['hero-text'], .45) }) + regla('.talk', { background: M.contrast(k['hero-text'], k['hero-background']) > 5.6 ? alfa(k['hero-text'], .06) : 'transparent' }) + regla('.talk:hover', { background: alfa(k['hero-text'], .15) }) +
        regla('#choices,nav.open', { background: M.mezclar(k['hero-background'], k['hero-text'], .07), 'border-color': alfa(k['hero-text'], .25) }) +
        regla('.cta', { background: k['hero-button'], color: k['hero-button-text'] }) + regla('.cta:hover', { background: M.mezclar(k['hero-button'], k['hero-background'], .1) }) +
        regla('.circle:hover,[data-film]:hover .circle', { background: alfa(k.accent, .2) }) +
        regla('summary svg', { color: k['accent-text'], background: alfa(k['accent-text'], .14) }) +
        regla('footer a:hover', { color: k['accent-text'] })
    },

    venture: {
      base: noche => noche ? 1 : 0,
      baseSegunFondo: true, // ámbar y cobre comparten estructura; solo cambia el color
      fijar: '.scene',
      guardado: ['craviscode-tema', ['ambar', 'ambar-noche', 'cobre', 'cobre-noche']],
      css: (k, M) => vars({
        bg: k.background, alt: k['background-secondary'], ink: k['text-primary'], mid: k['text-secondary'], line: k.border, a: k['logo-primary'], b: k['logo-secondary'],
        acc: M.legible(k.accent, [k.background, k['background-secondary']], 3), btn: k['button-primary'], on: k['button-primary-text'], 'acc-ink': k['accent-text'],
        band: k.band, 'band-ink': k['band-text'], 'band-soft': k['band-soft'], 'band-cell': k['band-cell'], 'band-acc': k['band-accent']
      }) + regla('.btn:not(.ghost):hover', { background: k.hover, filter: 'none' }) +
        regla('.people span', { background: k['text-secondary'], color: k.background }) +
        regla('.people li:nth-child(4n+1) span,.people li:nth-child(4n) span', { background: k['text-primary'] })
    },

    'estudio-codex': {
      guardado: ['cravis-theme', ['blue', 'mint']],
      arte: { archivo: 'estudio-codex', css: u => `.art{background-image:url(${u})!important}` },
      css: k => vars({ a: k['accent-text'], bg: k.background, panel: k.surface, line: k.border }) +
        regla('body,dialog', { color: k['text-primary'] }) + regla('p', { color: k['text-secondary'] }) +
        regla('#piece', { fill: k['logo-primary'] }) + regla('.brand path[fill^=var]', { fill: k['logo-secondary'] }) +
        regla('.themes', { 'border-color': k['border-strong'] }) + regla('.themes [aria-pressed=true]', { 'outline-color': k['text-primary'] }) +
        boton('.btn', k) + regla('.btn:hover', { background: k.hover }) + regla('.films .play', { color: '#FFFFFF' })
    }
  }

  function css(id, r) {
    const a = A[id], i = base(id, r), t = r.diseno.temas[i].c
    let s = `html:root{color-scheme:${r.noche ? 'dark' : 'light'}!important}\n` + a.css(r.tokens, root.Motor)
    if (a.fijar) s += regla(a.fijar, Object.fromEntries(Object.entries(t).map(([n, v]) => ['--' + n, v])))
    return s
  }
  // Tema que aporta la estructura: el propio si la paleta nació en este diseño; si no, el predeterminado.
  function base(id, r) {
    const a = A[id], noche = a.fondoHero ? root.Motor.dark(r.tokens['hero-background']) : r.noche
    if (r.nativo >= 0) return r.nativo
    if (r.propio >= 0 && (!a.baseSegunFondo || root.Motor.dark(r.diseno.temas[r.propio].main[0]) === noche)) return r.propio
    return a.base ? a.base(noche) : 0
  }
  const CONTROLES = 'input[name=tema],.pop button,.themes button,[data-mode]'
  root.Adaptadores = { lista: A, css, base, CONTROLES }
})(typeof window === 'undefined' ? globalThis : window)
