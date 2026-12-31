/* Prueba la interfaz del Atlas en Edge: modos, controles, comparador, enlaces, favoritos y captura.
   Uso: node temas/herramientas/probar.cjs [url] [carpeta para capturas] */
const fs = require('fs'), path = require('path'), assert = require('assert'), servir = require('./servir.cjs')
const espacio = path.resolve(__dirname, '../..')
const mod = [process.env.ATLAS_MODULOS, ...[espacio, path.dirname(espacio)].flatMap(d => [path.join(d, 'CravisCode/node_modules'), path.join(d, 'craviscode-obra/node_modules')])].filter(Boolean).map(d => path.join(d, 'playwright-core')).find(fs.existsSync) || 'playwright-core'
const { chromium } = require(mod)
;(async () => {
  const remoto = /^https?:/.test(process.argv[2] || '') && process.argv[2], servidor = remoto ? null : await servir(0)
  const base = remoto || `http://localhost:${servidor.address().port}/temas/`, salida = process.argv[3]
  const nav = await chromium.launch({ channel: 'msedge', args: process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  const fallos = [], errores = new Set()
  async function caso(nombre, f, vista = { width: 1440, height: 900 }) {
    const ctx = await nav.newContext({ viewport: vista, permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true }), p = await ctx.newPage()
    p.setDefaultTimeout(40000)
    p.on('pageerror', e => errores.add(nombre + ': ' + e.message)); p.on('console', m => m.type() === 'error' && errores.add(nombre + ': ' + m.text().slice(0, 200)))
    p.on('response', r => r.status() >= 400 && errores.add(r.status() + ' ' + r.url()))
    const foto = n => salida && p.screenshot({ path: path.join(salida, n + '.jpg'), type: 'jpeg', quality: 72 })
    try { await f(p, foto); console.log('✓ ' + nombre) } catch (e) { fallos.push(nombre); console.log('✗ ' + nombre + '\n  ' + String(e.message).slice(0, 500)); await foto('fallo-' + nombre.replace(/\W+/g, '-')) }
    await ctx.close()
  }
  const listo = (p, n = 1) => p.waitForFunction(n => document.querySelectorAll('.marco.cargada').length === n, n)
  const estado = (p, i = 0) => p.evaluate(i => ({ ...document.querySelectorAll('.marco iframe')[i].contentWindow.Atlas.estado }), i)
  const hasta = (p, paleta, variante) => p.waitForFunction(([a, b]) => { const e = document.querySelector('.marco iframe')?.contentWindow.Atlas?.estado; return e && e.paleta === a && e.variante === b }, [paleta, variante])
  const pegado = p => p.evaluate(() => navigator.clipboard.readText())
  const casos = [
    () => caso('galería: 41 temas, variantes y scroll', async (p, foto) => {
      await p.goto(base); await p.waitForSelector('.tarjeta')
      assert.equal(await p.locator('.tarjeta').count(), 41); await p.waitForTimeout(500); await foto('galeria')
      const t = p.locator('.tarjeta').nth(12); await t.scrollIntoViewIfNeeded(); const y = await p.evaluate(() => scrollY)
      await t.locator('[data-v=claro]').click(); await p.waitForSelector('[data-combo$="obra.carbon~claro"]')
      assert.ok(Math.abs(await p.evaluate(() => scrollY) - y) < 3, 'el scroll cambió')
      await t.locator('.muestras button').first().click(); assert.match(await pegado(p), /^#[0-9A-F]{6}$/)
      await p.selectOption('#g-diseno', 'orbita'); assert.equal(await p.locator('.tarjeta').count(), 3)
      await p.click('#g-variante [data-v=oscuro]'); assert.equal(await p.locator('[data-combo$="~oscuro"]').count(), 3)
      await p.click('#barra [data-disp=movil]'); assert.match(await p.locator('.tarjeta img').first().getAttribute('src'), /-m\.webp$/)
      const h = await p.locator('.tarjeta .ver').first().boundingBox(); assert.ok(h.height > h.width)
    }),
    () => caso('por diseño y por paleta', async (p, foto) => {
      await p.goto(base + '?modo=diseno&d=forja&v=color'); assert.equal(await p.locator('.tarjeta').count(), 41); await p.waitForTimeout(500); await foto('por-diseno')
      await p.click('[data-modo=paleta]'); assert.equal(await p.locator('.tarjeta').count(), 10); await p.selectOption('#g-paleta', 'prisma.menta'); await p.waitForTimeout(500); await foto('por-paleta')
      await p.evaluate(() => scrollTo(0, 600)); const y = await p.evaluate(() => scrollY)
      await p.locator('.tarjeta .ver').nth(4).click(); await listo(p); assert.deepEqual((await estado(p)).paleta, 'prisma.menta')
      await p.goBack(); assert.equal(await p.locator('.tarjeta').count(), 10); assert.ok(Math.abs(await p.evaluate(() => scrollY) - y) < 3)
    }),
    () => caso('configurador: controles', async (p, foto) => {
      await p.goto(base + '?modo=configurador&d=craviscode&p=forja.vino&v=original'); await listo(p); await p.waitForTimeout(400); await foto('configurador')
      const marca = () => p.evaluate(() => document.querySelector('.marco iframe').contentWindow.marca)
      await p.evaluate(() => { const w = document.querySelector('.marco iframe').contentWindow; w.marca = 1; w.scrollTo({ top: 500, behavior: 'instant' }) })
      await p.click('#c-variante [data-v=claro]'); await hasta(p, 'forja.vino', 'claro')
      assert.equal(await marca(), 1, 'la página se recargó'); assert.equal(await p.evaluate(() => document.querySelector('.marco iframe').contentWindow.scrollY), 500)
      await p.locator('h1').click(); await p.keyboard.press('ArrowRight'); await hasta(p, 'forja.claro', 'claro'); await p.keyboard.press('ArrowLeft'); await hasta(p, 'forja.vino', 'claro')
      await p.click('#original'); await hasta(p, 'craviscode.salvia', 'original'); await p.click('#original'); await hasta(p, 'forja.vino', 'claro')
      await p.check('#fijar-p'); assert.ok(await p.isDisabled('[data-paso="p+"]'))
      for (let i = 0; i < 3; i++) await p.click('#azar'); assert.match(p.url(), /p=forja\.vino/); await listo(p)
      await p.uncheck('#fijar-p'); await p.check('#fijar-d'); const d = new URL(p.url()).searchParams.get('d'); await p.click('#azar'); assert.equal(new URL(p.url()).searchParams.get('d'), d); await p.uncheck('#fijar-d')
      await p.selectOption('#c-diseno', 'lab'); await p.click('#abrir-paletas'); await p.click('#paletas [data-p="venture.cobre"]'); await listo(p); await hasta(p, 'venture.cobre', new URL(p.url()).searchParams.get('v'))
      await p.click('[data-formato=css]'); assert.match(await pegado(p), /--button-primary-text: #/)
      await p.click('[data-formato=json]'); assert.equal(Object.keys(JSON.parse(await pegado(p)).tokens).length >= 17, true)
      await p.click('[data-formato=hex]'); assert.match(await pegado(p), /^#[0-9A-F]{6}, #/)
      await p.click('#compartir'); const enlace = await pegado(p); assert.match(enlace, /d=lab&p=venture\.cobre/)
      await p.click('#favorito'); await p.reload(); await listo(p); assert.equal(await p.textContent('#nfav'), '1')
      await p.click('#restaurar'); await hasta(p, 'lab.marino-y-ambar', 'original')
      await p.click('[data-modo=favoritos]'); assert.equal(await p.locator('.tarjeta').count(), 1)
      assert.deepEqual(await p.evaluate(() => Object.keys(localStorage)), ['atlas-favoritos'])
    }),
    () => caso('comparar: 4 variantes sincronizadas', async (p, foto) => {
      await p.goto(base + '?d=estudio-codex'); await p.locator('[data-hacer=comparar]').first().click(); await listo(p, 4); await p.waitForTimeout(500); await foto('comparar-4'); assert.ok(await p.evaluate(() => [...document.querySelectorAll('.celda')].every(c => c.clientWidth === c.querySelector('.marco').clientWidth)), 'el marco no llena la celda')
      const ys = () => p.evaluate(() => [...document.querySelectorAll('.marco iframe')].map(f => Math.round(f.contentWindow.scrollY)))
      await p.evaluate(() => document.querySelectorAll('.marco iframe')[1].contentWindow.scrollTo({ top: 640, behavior: 'instant' })); await p.waitForTimeout(400)
      assert.deepEqual(await ys(), [640, 640, 640, 640])
      await p.waitForTimeout(200); await p.uncheck('#sincronizar'); await p.evaluate(() => document.querySelectorAll('.marco iframe')[0].contentWindow.scrollTo({ top: 100, behavior: 'instant' })); await p.waitForTimeout(300)
      assert.deepEqual(await ys(), [100, 640, 640, 640])
      const op = await p.locator('#seccion option').count(); assert.ok(op > 2, 'sin secciones'); await p.selectOption('#seccion', { index: 2 }); await p.waitForTimeout(300)
      const s = await ys(); assert.ok(s[0] > 0 && s.every(v => v === s[0]), 'sección ' + s)
      await p.click('[data-n="2"]'); assert.equal(await p.locator('.celda').count(), 2); await p.locator('[data-c=v]').nth(1).selectOption('oscuro')
      await p.waitForFunction(() => document.querySelectorAll('.marco iframe')[1].contentWindow.Atlas.estado.variante === 'oscuro')
      await p.click('[data-completa=comparador]'); await p.waitForFunction(() => document.fullscreenElement?.id === 'comparador'); await p.waitForTimeout(300); await foto('comparar-completa')
    }),
    () => caso('comparar: combinaciones libres', async (p, foto) => {
      await p.goto(base + '?modo=comparar&c=lab~forja.vino~original,opus~studio.salvia~original,prisma~lab.verde-y-cobre~color'); await listo(p, 3); await p.waitForTimeout(600); await foto('comparar-libre')
      assert.equal((await estado(p, 1)).diseno, 'opus'); const anchos = await p.evaluate(() => [...document.querySelectorAll('.celda')].map(c => c.clientWidth - c.querySelector('.marco').clientWidth)); assert.deepEqual(anchos, [0, 0, 0]); assert.equal(await p.locator('.rotulo b').first().textContent().then(t => /\d,\d\d:1/.test(t)), true)
    }),
    () => caso('página completa con variante', async (p, foto) => {
      await p.goto(base + 'vista.html?d=venture&p=orbita.noche&v=claro'); await p.waitForFunction(() => document.querySelector('iframe')?.contentWindow.Atlas?.lista)
      assert.match(p.url(), /vista\.html\?d=venture/); assert.match(await p.title(), /Noche/); await foto('completa')
      await p.reload(); await p.waitForFunction(() => document.querySelector('iframe')?.contentWindow.Atlas?.lista)
      assert.deepEqual(await p.evaluate(() => Object.keys(localStorage)), [])
    }),
    () => caso('fallos de red: reintenta y no se bloquea', async p => {
      let n = 0; await p.route('**/arte/lab.webp', r => ++n < 2 ? r.abort() : r.continue()); await p.route('**/arte/prisma.webp', r => r.abort())
      await p.goto(base + '?modo=comparar&c=lab~forja.vino~original,prisma~forja.vino~original'); await listo(p, 2); assert.ok(n >= 2)
      assert.ok(await p.evaluate(() => document.querySelector('.marco iframe').contentDocument.getElementById('atlas-arte').textContent.includes('blob:')))
      for (const e of errores) if (e.startsWith('fallos de red')) errores.delete(e) // los provoca esta prueba
    }),
    () => caso('móvil 390 px', async (p, foto) => {
      await p.goto(base + '?modo=configurador&d=orbita&p=opus.claro&v=color&disp=movil'); await listo(p); await p.waitForTimeout(400); await foto('m-configurador')
      const ancho = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(await ancho() <= 0, 'desborda el configurador')
      await p.click('[data-modo=comparar]'); await listo(p, 4); assert.ok(await ancho() <= 0, 'desborda el comparador'); await foto('m-comparar')
      await p.click('[data-modo=galeria]'); assert.ok(await ancho() <= 0, 'desborda la galería'); await p.waitForTimeout(400); await foto('m-galeria')
    }, { width: 390, height: 844 }),
    ...['craviscode,lab,orbita,studio,venture', 'forja,obra,opus,prisma,estudio-codex'].map(g => () => caso('captura: ' + g, async p => {
      for (const d of g.split(',')) {
        await p.goto(base + `?modo=configurador&d=${d}&p=forja.vino&v=original`); await listo(p); await p.waitForTimeout(900)
        const [b] = await Promise.all([p.waitForEvent('download'), p.click('#capturar')])
        const f = path.join(salida || require('os').tmpdir(), 'captura-' + d + '.png'); await b.saveAs(f); assert.ok(fs.statSync(f).size > 60000, d + ' vacía')
      }
    }))
  ]
  try { await Promise.all([0, 1, 2].map(async () => { for (let f; (f = casos.shift());) await f() })) } finally { await nav.close(); servidor?.close() }
  console.log(errores.size ? 'Errores:\n' + [...errores].slice(0, 25).join('\n') : 'Sin errores de consola ni recursos ausentes')
  process.exit(fallos.length || errores.size ? 1 : 0)
})()
