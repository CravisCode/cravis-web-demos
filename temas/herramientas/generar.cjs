/* Genera las miniaturas reales del Atlas y audita cada combinación en la página que la dibuja.
   Uso:  node temas/herramientas/generar.cjs [--solo=obra,lab] [--sin-imagenes] [--movil]
   Necesita playwright-core (con Microsoft Edge) y sharp. Se buscan en las propuestas de este espacio de trabajo;
   para usar otra ubicación: ATLAS_MODULOS=<carpeta node_modules>.
   Escribe miniaturas/<diseño>/<paleta>-<variante>.webp (escritorio), -m.webp (móvil) y herramientas/informe.json. */
const fs = require('fs'), path = require('path'), servir = require('./servir.cjs')
const temas = path.resolve(__dirname, '..'), espacio = path.resolve(temas, '..')
const pedir = n => { for (const d of [process.env.ATLAS_MODULOS, ...[espacio, path.dirname(espacio)].flatMap(d => [path.join(d, 'CravisCode/node_modules'), path.join(d, 'craviscode-obra/node_modules')])].filter(Boolean)) if (fs.existsSync(path.join(d, n))) return require(path.join(d, n)); return require(n) }
const { chromium } = pedir('playwright-core'), sharp = pedir('sharp')
require('../data.js'); require('../motor.js')
const arg = n => process.argv.find(a => a.startsWith('--' + n))
const solo = arg('solo')?.split('=')[1].split(','), imagenes = !arg('sin-imagenes')
const VISTAS = [{ id: 'escritorio', w: 1280, h: 800, ancho: 600, q: 60, fin: '' }, { id: 'movil', w: 390, h: 780, ancho: 260, q: 56, fin: '-m' }].filter(v => !arg('movil') || v.id === 'movil')

;(async () => {
  const servidor = await servir(0), base = `http://localhost:${servidor.address().port}/temas/`
  const navegador = await chromium.launch({ channel: 'msedge', args: process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  const informe = { combinaciones: 0, avisos: {}, errores: [] }, cola = []
  for (const d of Motor.disenos) if (!solo || solo.includes(d.id)) for (const v of VISTAS) cola.push([d, v])
  const pesados = ['obra', 'opus', 'forja'] // 3D: se reparten entre los hilos
  cola.sort((a, b) => pesados.includes(b[0].id) - pesados.includes(a[0].id))
  const inicio = Date.now()
  async function hilo() {
    for (let t; (t = cola.shift());) {
      const [d, v] = t, pagina = await navegador.newPage({ viewport: { width: v.w, height: v.h }, isMobile: v.id === 'movil', hasTouch: v.id === 'movil' })
      const donde = d.id + ' ' + v.id, error = m => informe.errores.includes(donde + ': ' + m) || informe.errores.push(donde + ': ' + m)
      pagina.on('pageerror', e => error(e.message)); pagina.on('console', m => m.type() === 'error' && error(m.text().slice(0, 200)))
      pagina.on('response', r => r.status() >= 400 && error(r.status() + ' ' + r.url().replace(base, '')))
      await pagina.goto(`${base}vista.html?marco=1&quieto=1&d=${d.id}&p=${d.temas[0].clave}&v=original`)
      await pagina.waitForFunction(() => window.Atlas?.lista || window.Atlas?.error, null, { timeout: 60000 })
      // Cada tema nativo puede traer su propia imagen: se cargan todas antes de la primera captura.
      for (const t of d.temas) { await pagina.evaluate(p => Atlas.aplicar(p, 'original'), t.clave); await pagina.waitForTimeout(150); await pagina.waitForLoadState('networkidle') }
      const dir = path.join(temas, 'miniaturas', d.id); fs.mkdirSync(dir, { recursive: true })
      for (const p of Motor.temas.filter(t => !arg("barras") || t.barra)) for (const [m, variante] of Motor.VARIANTES.entries()) {
        await pagina.evaluate(([a, b]) => Atlas.aplicar(a, b), [p.clave, variante])
        await pagina.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))))
        if (pesados.includes(d.id)) await pagina.waitForTimeout(d.id === 'obra' ? 420 : 260) // las escenas 3D funden el color
        const r = await pagina.evaluate(() => Atlas.auditar())
        const clave = `${d.id} · ${p.clave} · ${variante} · ${v.id}`
        if (Object.keys(r).length) informe.avisos[clave] = r
        if (v.id === 'escritorio') informe.combinaciones++
        if (imagenes) await sharp(await pagina.screenshot({ type: 'jpeg', quality: 95 })).resize(v.ancho).webp({ quality: v.q, effort: 5 }).toFile(path.join(dir, `${p.clave}-${variante}${v.fin}.webp`))
      }
      await pagina.close()
      console.log(`${donde} listo (${Math.round((Date.now() - inicio) / 1000)} s)`)
    }
  }
  try { await Promise.all([0, 1, 2, 3, 4].map(hilo)) } finally { await navegador.close(); servidor.close() }
  if (arg("barras")) fs.writeFileSync("revision-barras.json",JSON.stringify(informe))
  else if (solo) console.log(JSON.stringify(informe, null, 1)) // el informe guardado siempre cubre los 10 diseños
  else fs.writeFileSync(path.join(__dirname, 'informe.json'), JSON.stringify(informe, null, 1))
  console.log(`${informe.combinaciones} combinaciones, ${Object.keys(informe.avisos).length} con avisos, ${informe.errores.length} errores`)
})().catch(e => { console.error(e); process.exit(1) })
