/* Compara, píxel a píxel, los 30 temas originales en el Atlas con la página publicada de cada propuesta. */
const fs = require('fs'), path = require('path'), servir = require('./servir.cjs')
const espacio = path.resolve(__dirname, '../..')
const pedir = n => { for (const d of [process.env.ATLAS_MODULOS, ...[espacio, path.dirname(espacio)].flatMap(d => [path.join(d, 'CravisCode/node_modules'), path.join(d, 'craviscode-obra/node_modules')])].filter(Boolean)) if (fs.existsSync(path.join(d, n))) return require(path.join(d, n)); return require(n) }
const { chromium } = pedir('playwright-core'), sharp = pedir('sharp')
require('../data.js'); require('../motor.js'); require('../adaptadores.js')
;(async () => {
  const s = await servir(0), base = `http://localhost:${s.address().port}/`, nav = await chromium.launch({ channel: 'msedge' })
  const cola = [...Motor.temas]; let peor = 0, malos = 0
  const px = async p => sharp(await p.screenshot()).removeAlpha().raw().toBuffer()
  await Promise.all([0, 1, 2, 3].map(async () => { for (let t; (t = cola.shift());) {
    const [clave, valores] = Adaptadores.lista[t.id].guardado, i = Motor.disenos.find(d => d.id === t.id).temas.indexOf(t)
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
    const a = await ctx.newPage(), b = await ctx.newPage()
    await a.addInitScript(([k, v]) => localStorage.setItem(k, v), [clave, String(valores[i])])
    await a.goto(base + t.id + '/'); await b.goto(`${base}temas/vista.html?marco=1&d=${t.id}&p=${t.clave}&v=original`); await b.waitForFunction(() => window.Atlas?.lista)
    let dif = 0
    for (const parte of [0, .45, 1]) {
      const [x, y] = await Promise.all([a, b].map(async p => { await p.bringToFront(); await p.evaluate(q => scrollTo({ top: q * document.documentElement.scrollHeight, behavior: 'instant' }), parte); await p.waitForLoadState('networkidle'); await p.waitForTimeout(1300); return px(p) }))
      let n = 0; for (let k = 0; k < x.length; k += 3) if (Math.abs(x[k] - y[k]) + Math.abs(x[k + 1] - y[k + 1]) + Math.abs(x[k + 2] - y[k + 2]) > 30) n++
      dif = Math.max(dif, n / (x.length / 3) * 100)
    }
    peor = Math.max(peor, dif); if (dif > .5) { malos++; console.log(t.clave, dif.toFixed(2) + ' % de píxeles distintos') }
    await ctx.close()
  } }))
  console.log(`30 temas originales; ${malos} con más de 0,5 % de diferencia; peor caso ${peor.toFixed(2)} %`)
  await nav.close(); s.close()
})().catch(e => { console.error(e); process.exit(1) })
