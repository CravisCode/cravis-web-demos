(() => {
  const M = Motor, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
  const VARS = ['Original', 'Color', 'Claro', 'Oscuro'], local = location.protocol === 'file:'
  if (local) $('#home').href = '../cravis-web-demos/index.html'
  const NOMBRES = {
    background: 'Fondo', 'background-secondary': 'Fondo secundario', surface: 'Superficie', 'surface-elevated': 'Superficie elevada', 'text-primary': 'Texto principal', 'text-secondary': 'Texto secundario',
    accent: 'Acento', 'accent-text': 'Acento en textos', 'accent-secondary': 'Acento secundario', 'button-primary': 'Botón principal', 'button-primary-text': 'Texto del botón', 'button-secondary': 'Botón secundario',
    border: 'Borde', 'border-strong': 'Borde marcado', hover: 'Al pasar el cursor', focus: 'Foco', 'logo-primary': 'Logo', 'logo-secondary': 'Logo secundario', decorative: 'Decoración',
    'hero-background': 'Fondo de portada', 'hero-text': 'Texto de portada', 'hero-accent': 'Acento de portada', 'hero-logo-primary': 'Logo en portada', 'hero-logo-secondary': 'Logo secundario en portada', 'hero-button': 'Botón de portada', 'hero-button-text': 'Texto del botón de portada',
    band: 'Banda', 'band-cell': 'Celda de la banda', 'band-text': 'Texto de la banda', 'band-soft': 'Texto secundario de la banda', 'band-accent': 'Acento de la banda'
  }
  const guion = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const razon = n => guion.format(Math.floor(n * 100) / 100) + ':1'
  const paleta = c => M.temas.find(t => t.clave === c), diseno = id => M.disenos.find(d => d.id === id)
  const iv = v => Math.max(0, M.VARIANTES.indexOf(v))
  const rotulo = c => `${diseno(c.d).nombre} · ${paleta(c.p).name} de ${paleta(c.p).project} · ${VARS[iv(c.v)]}`
  const clave = c => `${c.d}~${c.p}~${c.v}`
  const leer = s => { const [d, p, v] = String(s).split('~'); return diseno(d) && paleta(p) && M.VARIANTES.includes(v) ? { d, p, v } : null }
  const mini = (c, movil = disp === 'movil') => `miniaturas/${c.d}/${c.p}-${c.v}${movil ? '-m' : ''}.webp`
  const pagina = c => `vista.html?d=${c.d}&p=${encodeURIComponent(c.p)}&v=${c.v}`
  const cinta = t => `<span class="cinta">${t.main.map(h => `<i style="background:${h}"></i>`).join('')}</span>`
  let reloj
  const decir = t => { $('output').value = t; clearTimeout(reloj); reloj = setTimeout(() => $('output').value = '', 2200) }
  async function copiar(texto, aviso) { try { await navigator.clipboard.writeText(texto); decir(aviso) } catch { prompt('Copia el texto', texto) } }

  /* ---------- Estado y dirección ---------- */
  const q = new URLSearchParams(location.search)
  let modo = q.get('modo') || 'galeria', disp = q.get('disp') === 'movil' ? 'movil' : 'escritorio'
  const c = { d: diseno(q.get('d')) ? q.get('d') : 'craviscode', p: paleta(q.get('p')) ? q.get('p') : null, v: M.VARIANTES.includes(q.get('v')) ? q.get('v') : 'original' }
  c.p ||= diseno(c.d).temas[0].clave
  let filtro = modo === 'galeria' && (diseno(q.get('d')) || q.get('d')==='barra') ? q.get('d') : ''
  let vistas = (q.get('c') || '').split(',').map(leer).filter(Boolean).slice(0, 4)
  const propias = {} // variante elegida en cada tarjeta
  let favs = []
  try { favs = JSON.parse(localStorage.getItem('atlas-favoritos') || '[]').filter(leer) } catch {}
  const guardar = () => { try { localStorage.setItem('atlas-favoritos', JSON.stringify(favs)) } catch {} $('#nfav').textContent = favs.length || '' }
  function direccion() {
    const u = new URLSearchParams({ modo })
    if (modo === 'galeria') { if (filtro) u.set('d', filtro); u.set('v', c.v) }
    if (modo === 'diseno') { u.set('d', c.d); u.set('v', c.v) }
    if (modo === 'paleta') { u.set('p', c.p); u.set('v', c.v) }
    if (modo === 'configurador') { u.set('d', c.d); u.set('p', c.p); u.set('v', c.v) }
    if (modo === 'comparar') u.set('c', vistas.map(clave).join(','))
    if (disp === 'movil') u.set('disp', 'movil')
    return '?' + u
  }
  const sincronizarUrl = () => { try { history.replaceState(history.state, '', direccion()) } catch {} }

  /* ---------- Marco interactivo: una página real escalada ---------- */
  function crearMarco(caja, alListo) {
    let actual = null, f = null, pedido = 0
    const medir = () => {
      const movil = disp === 'movil', w = movil ? 390 : 1280, W = caja.clientWidth, H = caja.clientHeight
      if (!W || !H) return
      const s = movil ? Math.min(1, (W - 24) / w, (H - 24) / 700) : W / w, h = (movil ? H - 24 : H) / s
      caja.classList.toggle('es-movil', movil)
      const x = movil ? (W - w * s) / 2 : 0, y = movil ? 12 : 0
      for (const e of [f, caja.querySelector('img')]) if (e) { e.style.width = w + 'px'; e.style.height = e === f ? h + 'px' : 'auto'; e.style.transform = `translate(${x}px,${y}px) scale(${s})` }
    }
    const ro = new ResizeObserver(medir); ro.observe(caja)
    async function mostrar(combo, quieto) {
      const mio = ++pedido
      const w = f?.contentWindow
      if (actual === combo.d && w?.Atlas?.lista) { await w.Atlas.aplicar(combo.p, combo.v); if (mio === pedido) alListo?.(api); return }
      actual = combo.d
      caja.classList.remove('cargada'); caja.replaceChildren()
      const im = new Image(); im.alt = ''; im.src = mini(combo); im.onerror = () => im.remove()
      f = document.createElement('iframe'); f.title = 'Vista previa: ' + diseno(combo.d).nombre
      f.src = `${pagina(combo)}&marco=1${quieto ? '&quieto=1' : ''}`
      f.combo = combo
      caja.append(im, f); medir()
    }
    const recibir = e => {
      if (!f || e.source !== f.contentWindow || e.origin !== location.origin) return
      if (e.data.atlas === 'lista') {
        caja.classList.add('cargada')
        const pedida = api.combo, puesta = f.contentWindow.Atlas.estado
        if (pedida && pedida.d === actual && (puesta.paleta !== pedida.p || puesta.variante !== pedida.v)) f.contentWindow.Atlas.aplicar(pedida.p, pedida.v)
        alListo?.(api)
      }
      if (e.data.atlas === 'selector') decir('Cambia la paleta con los controles del Atlas')
      if (e.data.atlas === 'error') { const d = document.createElement('p'); d.className = 'error'; d.textContent = local ? 'La vista interactiva necesita un servidor: node temas/herramientas/servir.cjs' : 'No se pudo cargar esta página. Recarga para intentarlo de nuevo.'; caja.append(d) }
    }
    addEventListener('message', recibir)
    const api = {
      get ventana() { return f?.contentWindow }, get marco() { return f }, medir, combo: null,
      mostrar(combo, quieto) { api.combo = { ...combo }; return mostrar(api.combo, quieto) },
      cerrar() { ro.disconnect(); removeEventListener('message', recibir); caja.replaceChildren(); caja.classList.remove('cargada'); f = null; actual = null }
    }
    return api
  }

  /* ---------- Listas de miniaturas ---------- */
  function tarjeta(combo, titulo, sub, conVariantes) {
    const r = M.tokens(paleta(combo.p), iv(combo.v)), v = r.tema, colores = [...new Set([...v.main, ...Object.values(v.c)])], k = clave(combo)
    const muestra = v.barra ? `<div class="muestra-barra" style="background:${degradado(v.barra)}"><span>${v.name}</span></div>` : ""
    return `<article class="tarjeta" data-combo="${k}">
<button class="ver" style="--f:${r.tokens.background}" aria-label="Ampliar ${rotulo(combo)}"><img src="${mini(combo)}" alt="Página ${diseno(combo.d).nombre} con ${paleta(combo.p).name}, variante ${VARS[iv(combo.v)]}" loading="lazy" decoding="async"></button>
<div class="datos">${muestra}<div><h2>${titulo}</h2><div class="sub"><span>${sub}</span><span title="Contraste entre texto y fondo">Contraste ${razon(r.ratio)}</span></div></div>
${conVariantes ? `<div class="grupo" role="group" aria-label="Variantes de ${titulo}">${VARS.map((l, i) => `<button data-v="${M.VARIANTES[i]}" aria-pressed="${M.VARIANTES[i] === combo.v}">${l}</button>`).join('')}</div>` : ''}
<div class="muestras">${colores.slice(0, 5).map(h => `<button data-copia="${h}" aria-label="Copiar ${h}"><em style="background:${h}"></em>${h}</button>`).join('')}</div>
<div class="pies"><button data-hacer="comparar">Comparar 4</button><button data-copia="${colores.join(', ')}" data-aviso="Paleta copiada">Copiar HEX</button><a href="${pagina(combo)}" target="_blank" rel="noopener">Abrir ↗</a><button class="estrella" data-hacer="favorito" aria-pressed="${favs.includes(k)}" aria-label="Guardar en favoritos">${favs.includes(k) ? '★' : '☆'}</button></div></div></article>`
  }
  function lista() {
    let h = ''
    if (modo === 'galeria') h = M.temas.filter(t => !filtro || t.id === filtro).map(t => tarjeta({ d: t.barra ? "craviscode" : t.id, p: t.clave, v: propias[t.clave] || c.v }, t.name, t.project, true)).join('')
    if (modo === 'diseno') h = M.temas.map(t => tarjeta({ d: c.d, p: t.clave, v: c.v }, t.name, 'Paleta de ' + t.project)).join('')
    if (modo === 'paleta') h = M.disenos.map(d => tarjeta({ d: d.id, p: c.p, v: c.v }, d.nombre, paleta(c.p).name)).join('')
    if (modo === 'favoritos') h = favs.map(leer).map(x => tarjeta(x, diseno(x.d).nombre, `${paleta(x.p).name} · ${VARS[iv(x.v)]}`)).join('') || '<p class="vacio">Aún no hay favoritos. Pulsa ☆ en una tarjeta o «Guardar favorito» en el configurador.</p>'
    $('#lista').innerHTML = h
    $('#lista').classList.toggle('movil', disp === 'movil')
  }
  $('#lista').onclick = e => {
    const b = e.target.closest('button'), a = e.target.closest('.tarjeta')
    if (!b || !a) return
    const combo = leer(a.dataset.combo)
    if (b.dataset.v) {
      propias[combo.p] = b.dataset.v
      const nueva = document.createElement('div'); nueva.innerHTML = tarjeta({ ...combo, v: b.dataset.v }, paleta(combo.p).name, paleta(combo.p).project, true)
      const im = new Image(); im.src = nueva.querySelector('img').src
      const poner = () => { a.replaceWith(nueva.firstChild); document.querySelector(`[data-combo="${clave({ ...combo, v: b.dataset.v })}"] [data-v="${b.dataset.v}"]`)?.focus({ preventScroll: true }) }
      im.decode().then(poner, poner)
      $$('#g-variante button').forEach(x => x.setAttribute('aria-pressed', 'false'))
    } else if (b.classList.contains('ver')) { Object.assign(c, combo); ir('configurador') }
    else if (b.dataset.hacer === 'comparar') { vistas = M.VARIANTES.map(v => ({ ...combo, v })); ir('comparar') }
    else if (b.dataset.hacer === 'favorito') { alternarFav(combo); const si = favs.includes(clave(combo)); b.setAttribute('aria-pressed', si); b.textContent = si ? '★' : '☆'; if (modo === 'favoritos') lista() }
  }
  // Adelanta la carga de las otras variantes cuando el cursor llega a la tarjeta.
  $('#lista').addEventListener('pointerover', e => { const a = e.target.closest('.tarjeta'); if (!a || a.listo || modo !== 'galeria') return; a.listo = 1; const x = leer(a.dataset.combo); for (const v of M.VARIANTES) new Image().src = mini({ ...x, v }) })
  function alternarFav(x) { const k = clave(x), si = favs.includes(k); favs = si ? favs.filter(f => f !== k) : [...favs, k]; guardar(); decir(si ? 'Quitado de favoritos' : 'Guardado en favoritos') }
  document.addEventListener('click', e => { const b = e.target.closest('[data-copia]'); if (b) copiar(b.dataset.copia, b.dataset.aviso || b.dataset.copia + ' copiado') })

  /* ---------- Configurador ---------- */
  let principal, viendoOriginal = false
  const nativa = d => ({ d, p: diseno(d).temas[0].clave, v: 'original' })
  const opcionesPaleta = () => [...M.disenos,{nombre:"Barras",temas:M.temas.filter(t=>t.barra)}].map(d => `<optgroup label="${d.nombre}">${d.temas.map(t => `<option value="${t.clave}">${t.name} · ${d.nombre}</option>`).join('')}</optgroup>`).join('')
  const opcionesDiseno = M.disenos.map(d => `<option value="${d.id}">${d.nombre}</option>`).join('')
  const filaToken = (h, n, o) => `<li><button data-copia="${h}"><em style="background:${h}"></em><span>${n}${o ? `<small>${o}</small>` : ''}</span><code>${h}</code></button></li>`
  function configurar() {
    const t = paleta(c.p), r = M.resolver(c.d, t, iv(c.v)), k = r.tokens, vista = viendoOriginal ? nativa(c.d) : c
    $('#c-diseno').value = c.d
    $('#abrir-paletas').innerHTML = `${cinta(t)}<span>${t.name}<small>${t.project}</small></span>`
    $$('#paletas button').forEach(b => { b.setAttribute('aria-selected', b.dataset.p === c.p) })
    $$('#c-variante button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === c.v))
    $('#titulo').textContent = viendoOriginal ? 'Identidad original · ' + rotulo(vista) : rotulo(c)
    $('#original').setAttribute('aria-pressed', viendoOriginal)
    $('#abrir').href = pagina(vista)
    const f = favs.includes(clave(c)); $('#favorito').setAttribute('aria-pressed', f); $('#favorito').textContent = f ? 'Quitar favorito' : 'Guardar favorito'
    const pares = [['Texto', k['text-primary'], k.background, 4.5], ['Texto secundario', k['text-secondary'], k.background, 4.5], ['Botón', k['button-primary-text'], k['button-primary'], 4.5]]
    $('#medidas').innerHTML = 'Contraste: ' + pares.map(([n, a, b, min]) => { const v = M.contrast(a, b); return `${n.toLowerCase()} <span class="${v < min ? 'mal' : ''}">${razon(v)}</span>` }).join(' · ') + (r.nativo >= 0 ? '. Este tema ya existe en la propuesta: se muestra sin cambios.' : '')
    $('#tokens').innerHTML = Object.entries(k).map(([n, h]) => filaToken(h, NOMBRES[n], `${n} · ${r.origen[n]}`)).join('')
    $('#crudos').innerHTML = Object.entries(t.c).map(([n, h]) => filaToken(h, n)).join('')
    principal ||= crearMarco($('#marco'))
    principal.mostrar(vista)
    sincronizarUrl()
  }
  const cambiar = x => { viendoOriginal = false; Object.assign(c, x); configurar() }
  const paso = (lista, actual, n) => lista[(lista.indexOf(actual) + n + lista.length) % lista.length]
  function mover(que, n) {
    if (que === 'p') { if ($('#fijar-p').checked) return decir('La paleta está bloqueada'); cambiar({ p: paso(M.temas.map(t => t.clave), c.p, n) }) }
    else { if ($('#fijar-d').checked) return decir('El diseño está bloqueado'); cambiar({ d: paso(M.disenos.map(d => d.id), c.d, n) }) }
  }
  const bloqueos = () => { $('#c-diseno').disabled = $('#fijar-d').checked; $('#abrir-paletas').disabled = $('#fijar-p').checked; if ($('#fijar-p').checked) cerrarPaletas(); $$('[data-paso^=d]').forEach(b => b.disabled = $('#fijar-d').checked); $$('[data-paso^=p]').forEach(b => b.disabled = $('#fijar-p').checked) }
  const cerrarPaletas = () => { $('#paletas').hidden = true; $('#abrir-paletas').setAttribute('aria-expanded', 'false') }
  $('#c-diseno').innerHTML = opcionesDiseno
  $('#c-diseno').onchange = e => cambiar({ d: e.target.value })
  $('#paletas').innerHTML = M.temas.map(t => `<button role="option" data-p="${t.clave}" title="${t.main.join(' ')}">${cinta(t)}<span>${t.name}<small>${t.project} · ${t.main[0]}</small></span></button>`).join('')
  $('#paletas').onclick = e => { const b = e.target.closest('[data-p]'); if (b) cambiar({ p: b.dataset.p }) }
  $('#abrir-paletas').onclick = () => { const p = $('#paletas'); p.hidden = !p.hidden; $('#abrir-paletas').setAttribute('aria-expanded', !p.hidden); if (!p.hidden) { const s = p.querySelector('[aria-selected=true]'); p.scrollTop = s.offsetTop - p.offsetTop - 90; s.focus({ preventScroll: true }) } }
  $$('#fijar-d,#fijar-p').forEach(e => e.onchange = bloqueos)
  $$('[data-paso]').forEach(b => b.onclick = () => mover(b.dataset.paso[0], b.dataset.paso[1] === '+' ? 1 : -1))
  const azar = l => l[Math.floor(Math.random() * l.length)]
  $('#azar').onclick = () => cambiar({ d: $('#fijar-d').checked ? c.d : azar(M.disenos).id, p: $('#fijar-p').checked ? c.p : azar(M.temas).clave, v: azar(M.VARIANTES) })
  $('#restaurar').onclick = () => { if ($('#fijar-p').checked) return decir('La paleta está bloqueada'); cambiar(nativa(c.d)) }
  $('#original').onclick = () => { viendoOriginal = !viendoOriginal; configurar() }
  $('#favorito').onclick = () => { alternarFav(c); configurar() }
  $('#compartir').onclick = () => copiar(new URL(direccion(), location.href).href, 'Enlace copiado')
  $('#a-comparar').onclick = () => { if (vistas.length > 3) vistas.shift(); vistas.push({ ...c }); decir(`Añadida a Comparar (${vistas.length} de 4)`) }
  $('.copias').onclick = e => {
    const f = e.target.dataset.formato; if (!f) return
    const r = M.resolver(c.d, paleta(c.p), iv(c.v)), k = r.tokens
    const texto = f === 'hex' ? [...new Set(Object.values(k))].join(', ')
      : f === 'css' ? `/* ${rotulo(c)} */\n:root {\n${Object.entries(k).map(([n, h]) => `  --${n}: ${h};`).join('\n')}\n}`
        : JSON.stringify({ diseno: diseno(c.d).nombre, paleta: paleta(c.p).name, origen: paleta(c.p).project, variante: VARS[iv(c.v)], tokens: Object.fromEntries(Object.entries(k).map(([n, h]) => [n, { hex: h, origen: r.origen[n] }])) }, null, 2)
    copiar(texto, 'Paleta copiada en ' + f.toUpperCase())
  }
  $('#capturar').onclick = async e => {
    const b = e.currentTarget; if (!principal?.ventana?.Atlas?.lista) return decir('Espera a que cargue la vista')
    b.disabled = true; b.textContent = 'Preparando…'
    try {
      const [w, h] = disp === 'movil' ? [390, 780] : [1280, 800]
      const f = principal.marco, alto = f.style.height; f.style.height = h + 'px'; await new Promise(ok => setTimeout(ok, 350))
      const blob = await capturar(f, w, h).finally(() => { f.style.height = alto })
      const x = viendoOriginal ? nativa(c.d) : c, a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${x.d}-${x.p}-${x.v}.png`; a.click(); setTimeout(URL.revokeObjectURL, 9000, a.href)
      decir('Captura descargada')
    } catch (err) { console.error(err); decir('No se pudo crear la captura en este navegador') }
    b.disabled = false; b.textContent = 'Descargar captura'
  }
  addEventListener('keydown', e => {
    if (modo !== 'configurador' || e.altKey || e.ctrlKey || e.metaKey || /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); mover('p', e.key === 'ArrowRight' ? 1 : -1) }
    else if (e.key === 'Escape') cerrarPaletas()
  })

  /* ---------- Comparador ---------- */
  let celdas = [], moviendo = null, soltar
  const mismas = () => vistas.every(v => v.d === vistas[0].d)
  function desplazar(origen) {
    if (!$('#sincronizar').checked || moviendo && moviendo !== origen) return
    moviendo = origen; clearTimeout(soltar)
    // Al terminar el gesto se alinea otra vez: un marco lento pudo perder el último movimiento.
    soltar = setTimeout(() => { if ($('#sincronizar').checked) alinear(origen); setTimeout(() => { if (moviendo === origen) moviendo = null }, 60) }, 160)
    alinear(origen)
  }
  function alinear(origen) {
    const a = origen.ventana
    if (!a?.Atlas?.lista) return
    const igual = mismas(), y = a.scrollY, max = a.document.documentElement.scrollHeight - a.innerHeight
    for (const m of celdas) if (m !== origen && m.ventana?.Atlas?.lista) { const b = m.ventana, t = igual ? y : max > 0 ? y / max * (b.document.documentElement.scrollHeight - b.innerHeight) : 0; if (Math.abs(b.scrollY - t) > 1) b.scrollTo({ top: t, behavior: 'instant' }) }
  }
  function irASeccion(id) {
    const s = $('#sincronizar').checked; $('#sincronizar').checked = false
    for (const m of celdas) { const w = m.ventana; if (!w?.Atlas?.lista) continue; const e = id && w.document.getElementById(id); w.scrollTo({ top: e ? e.getBoundingClientRect().top + w.scrollY - (parseFloat(w.getComputedStyle(e).scrollMarginTop) || 70) : 0, behavior: 'instant' }) }
    setTimeout(() => $('#sincronizar').checked = s, 120)
  }
  function secciones() {
    const w = celdas[0]?.ventana, s = $('#seccion'), v = s.value
    s.disabled = !mismas()
    s.innerHTML = '<option value="">Inicio</option>' + (w?.Atlas?.lista && mismas() ? w.Atlas.secciones().map(x => `<option value="${x.id}">${x.nombre.replace(/</g, '&lt;')}</option>`).join('') : '')
    if ([...s.options].some(o => o.value === v)) s.value = v
  }
  function comparar() {
    if (vistas.length < 2) { const b = vistas[0] || c; vistas = [b, ...M.VARIANTES.filter(v => v !== b.v).map(v => ({ ...b, v }))].slice(0, vistas.length ? 2 : 4) }
    const n = vistas.length, caja = $('#celdas'); caja.dataset.n = n; caja.classList.toggle('movil', disp === 'movil')
    $$('#n-vistas button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n))
    while (celdas.length > n) { celdas.pop().cerrar(); caja.lastChild.remove() }
    while (celdas.length < n) {
      const i = celdas.length, e = document.createElement('div'); e.className = 'celda'
      e.innerHTML = `<div class="rotulo"><select aria-label="Diseño ${i + 1}" data-c="d">${opcionesDiseno}</select><select aria-label="Paleta ${i + 1}" data-c="p">${opcionesPaleta()}</select><select aria-label="Variante ${i + 1}" data-c="v">${VARS.map((l, j) => `<option value="${M.VARIANTES[j]}">${l}</option>`).join('')}</select><b title="Contraste entre texto y fondo"></b><button data-ampliar>Ampliar</button></div><div class="marco"></div>`
      caja.append(e)
      e.onchange = x => { if (x.target.dataset.c) { vistas[i][x.target.dataset.c] = x.target.value; vistas[i] = { ...vistas[i] }; comparar() } }
      e.querySelector('[data-ampliar]').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); Object.assign(c, vistas[i]); ir('configurador') }
      const m = crearMarco(e.querySelector('.marco'), api => { if (!api.ventana.atlasOye) { api.ventana.atlasOye = 1; api.ventana.addEventListener('scroll', () => desplazar(api), { passive: true }) } if (celdas[0] === api) secciones() })
      celdas.push(m)
    }
    vistas.forEach((v, i) => {
      const e = caja.children[i]; for (const s of e.querySelectorAll('[data-c]')) s.value = v[s.dataset.c]
      e.querySelector('b').textContent = razon(M.tokens(paleta(v.p), iv(v.v)).ratio)
      celdas[i].mostrar(v, true)
    })
    secciones(); sincronizarUrl()
  }
  $$('#n-vistas button').forEach(b => b.onclick = () => { const n = +b.dataset.n; while (vistas.length < n) { const u = vistas[0], libre = M.VARIANTES.find(v => !vistas.some(x => clave(x) === clave({ ...u, v }))) || 'original'; vistas.push({ ...u, v: libre }) } vistas = vistas.slice(0, n); comparar() })
  $('#cuatro').onclick = () => { vistas = M.VARIANTES.map(v => ({ ...vistas[0], v })); comparar() }
  $('#seccion').onchange = e => irASeccion(e.target.value)
  $('#enlace-comparar').onclick = () => copiar(new URL(direccion(), location.href).href, 'Enlace copiado')
  $$('[data-completa]').forEach(b => {
    if (!document.documentElement.requestFullscreen) return b.hidden = true
    b.onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('#' + b.dataset.completa).requestFullscreen()
  })
  document.addEventListener('fullscreenchange', () => $$('[data-completa]').forEach(b => b.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'))

  /* ---------- Modos ---------- */
  const alturas = {}
  function pintar() {
    const enLista = !/configurador|comparar/.test(modo)
    $$('.modos a').forEach(a => a.dataset.modo === modo ? (a.setAttribute('aria-current', 'page'), a.parentNode.scrollLeft = a.offsetLeft - a.parentNode.offsetLeft - 60) : a.removeAttribute('aria-current'))
    $('#lista').hidden = !enLista; $('#barra').hidden = !enLista
    $('#configurador').hidden = modo !== 'configurador'; $('#comparador').hidden = modo !== 'comparar'
    if (modo !== 'configurador' && principal) { principal.cerrar(); principal = null }
    if (modo !== 'comparar') { celdas.forEach(m => m.cerrar()); celdas = []; $('#celdas').replaceChildren() }
    $$('[data-disp]').forEach(b => b.setAttribute('aria-pressed', b.dataset.disp === disp))
    if (enLista) {
      $('#l-diseno').hidden = !/galeria|diseno/.test(modo); $('#l-paleta').hidden = modo !== 'paleta'; $('#g-variante').hidden = modo === 'favoritos'
      $('#g-diseno').innerHTML = (modo === 'galeria' ? '<option value="">Todas las propuestas</option><option value="barra">Barras</option>' : '') + opcionesDiseno
      $('#g-diseno').value = modo === 'galeria' ? filtro : c.d; $('#g-paleta').value = c.p
      $$('#g-variante button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === c.v))
      lista(); sincronizarUrl()
    } else if (modo === 'configurador') configurar(); else comparar()
  }
  function ir(m, historia = true) {
    alturas[modo] = scrollY
    modo = m; viendoOriginal = false
    if (historia) try { history.pushState({ modo: m }, '', direccion()) } catch {}
    pintar()
    scrollTo({ top: alturas[m] ?? 0, behavior: 'instant' })
    if (/configurador|comparar/.test(m)) $(m === 'comparar' ? '#comparador' : '#configurador').scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  addEventListener('popstate', () => { const u = new URLSearchParams(location.search); if (u.get('modo') === 'configurador') { if (diseno(u.get('d'))) c.d = u.get('d'); if (paleta(u.get('p'))) c.p = u.get('p'); if (M.VARIANTES.includes(u.get('v'))) c.v = u.get('v') } ir(u.get('modo') || 'galeria', false) })
  history.scrollRestoration = 'manual'
  $$('.modos a').forEach(a => a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (a.dataset.modo !== modo) ir(a.dataset.modo) })
  const botonesV = VARS.map((l, i) => `<button data-v="${M.VARIANTES[i]}">${l}</button>`).join('')
  $('#g-variante').innerHTML = $('#c-variante').innerHTML = botonesV
  $('#g-variante').onclick = e => { const v = e.target.dataset.v; if (v) { c.v = v; for (const k in propias) delete propias[k]; pintar() } }
  $('#c-variante').onclick = e => { if (e.target.dataset.v) cambiar({ v: e.target.dataset.v }) }
  $('#g-paleta').innerHTML = opcionesPaleta()
  $('#g-diseno').onchange = e => { if (modo === 'galeria') filtro = e.target.value; else c.d = e.target.value; pintar() }
  $('#g-paleta').onchange = e => { c.p = e.target.value; pintar() }
  $$('[data-disp]').forEach(b => b.onclick = () => {
    disp = b.dataset.disp
    $$('[data-disp]').forEach(x => x.setAttribute('aria-pressed', x.dataset.disp === disp))
    if (principal) { principal.medir(); sincronizarUrl() } else if (celdas.length) { $('#celdas').classList.toggle('movil', disp === 'movil'); celdas.forEach(m => m.medir()); sincronizarUrl() } else pintar()
  })
  if (!$(`.modos [data-modo="${modo}"]`)) modo = 'galeria'
  guardar(); pintar()
})()
