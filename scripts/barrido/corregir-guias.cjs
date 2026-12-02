// Barrido anti-invención 2-12-2026: corrige las guías publicadas (data/guias.json) con revisarYCorregir + llm-claude (local).
// Uso: node scripts/barrido/corregir-guias.cjs <slug...>   (respaldo en respaldos/2026-12-02-inventos/<slug>.json)
const fs = require('fs'), path = require('path')
const C = require('../blog/lib/chequeo-contenido')
const llm = require(path.join(process.env.HOME, 'myp-gerente/barrido-contenido/lib/llm-claude.js'))('sonnet')
const RAIZ = path.join(__dirname, '..', '..'), F = path.join(RAIZ, 'data', 'guias.json')
const H = require('../../data/hechos-cliente.json')
const PROHIBIDO = /\barriend|\barrend|comisi[oó]n(?! para el mercado financiero)/i
const unir = (g) => g.html + '\n<section id="faq-guia">\n' + (g.faq || []).map((f) => `<h3>${f.q}</h3>\n<p>${f.a}</p>`).join('\n') + '\n</section>'
function separar(html) {
  const i = html.indexOf('<section id="faq-guia">'); if (i < 0) return null
  const faq = [...html.slice(i).matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => ({ q: m[1].trim(), a: m[2].trim() }))
  return { html: html.slice(0, i).trim(), faq }
}
;(async () => {
  const slugs = process.argv.slice(2)
  const res = await Promise.all(slugs.map(async (slug) => {
    const g = JSON.parse(fs.readFileSync(F, 'utf8')).find((x) => x.slug === slug)
    fs.writeFileSync(path.join(RAIZ, 'respaldos/2026-12-02-inventos', slug + '.json'), JSON.stringify(g, null, 1))
    const r = await C.revisarYCorregir({ titulo: g.titulo, html: unir(g), cliente: H.cliente, hechos: H.hechos, llm, intentos: 3 })
    const s = separar(r.html)
    if (!s) return { slug, ok: false, motivo: 'perdió la sección FAQ' }
    if (PROHIBIDO.test(s.html)) return { slug, ok: false, motivo: 'rompe regla CyM' }
    const antes = C.texto(g.html).length, despues = C.texto(s.html).length
    return { slug, ok: r.ok, problemas: r.problemas, antes, despues, faqAntes: (g.faq || []).length, faqDespues: s.faq.length, nuevo: s }
  }))
  const guias = JSON.parse(fs.readFileSync(F, 'utf8'))
  for (const x of res) {
    console.log(x.slug, x.ok ? 'OK' : 'NO', x.antes, '→', x.despues, 'faq', x.faqAntes, '→', x.faqDespues, x.motivo || '', (x.problemas || []).map((p) => p.tipo + ': ' + p.frase.slice(0, 100)).join(' | '))
    if (!x.nuevo || x.despues < x.antes * 0.6) continue
    const g = guias.find((y) => y.slug === x.slug); g.html = x.nuevo.html; if (x.nuevo.faq.length) g.faq = x.nuevo.faq
    g.revisado = '2026-12-02'
  }
  fs.writeFileSync(F, JSON.stringify(guias, null, 2) + '\n')
})()
