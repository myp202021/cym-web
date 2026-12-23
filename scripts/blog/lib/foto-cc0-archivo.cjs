// foto-cc0 adaptado a sitios Next.js que guardan la imagen como archivo del repo (M&P estáticos, CyM guías). 2-12-2026.
// Mismo método que ~/myp-gerente/barrido-contenido/lib/foto-cc0.js (Openverse, CC0 de StockSnap/Nappy, sin repetir foto en el sitio),
// pero en vez de subir a WordPress guarda <destino>.jpg (1200x630, ffmpeg o sips) y anota la foto en <registro>.json.
// Uso: var r = await fotoArchivo({ consultas, destino: 'public/blog-img/slug.jpg', registro: 'data/fotos-cc0-usadas.json', alt, clave: slug })
var fs = require('fs'), cp = require('child_process'), path = require('path')
var UA = 'myp-agente/1.0 (+https://www.mulleryperez.cl)'
// prueba: true → elige y descarga a un temporal, pero no escribe el registro ni el destino
var EVITAR = /handshake|shaking hands|apple|iphone|macbook|logo|hospital|nude|bikini|gun|weapon|beer|wine|cigarette|smoking|halloween|christmas|dog|cat\b|selfie|tattoo|party|drunk/i
// Respaldo directo a StockSnap (CC0), 23-12-2026: Openverse responde 429 a las IP compartidas de GitHub Actions y el artículo se quedaba sin foto.
var openverseCaido = false
async function buscarStockSnap(fetchFn, q, pagina) {
  try {
    var r
    for (var i = 0; i < 3; i++) { // el primer pedido a veces da 403: se reintenta
      r = await fetchFn('https://stocksnap.io/api/search-photos/' + encodeURIComponent(q) + '/relevance/desc/' + (pagina || 1), { headers: { 'User-Agent': UA } })
      if (r.ok) break
      await new Promise(function (ok) { setTimeout(ok, 3000) })
    }
    if (!r.ok) { console.log('  ⚠️ foto-cc0: StockSnap ' + r.status); return [] }
    return ((await r.json()).results || []).filter(function (x) { return /^[A-Z0-9]{10}$/.test(x.img_id) && x.img_width >= 1200 && x.img_width >= x.img_height * 1.2 && !EVITAR.test(String(x.tags || '')) }).map(function (x) {
      return { id: x.img_id.toLowerCase(), stocksnap: x.img_id, source: 'stocksnap', title: '', tags: String(x.tags || '').split(',').map(function (t) { return { name: t.trim() } }), url: 'https://cdn.stocksnap.io/img-thumbs/960w/' + x.img_id + '.jpg', foreign_landing_url: 'https://stocksnap.io/photo/' + x.img_id }
    })
  } catch (e) { console.log('  ⚠️ foto-cc0: StockSnap ' + e.message); return [] }
}
async function buscar(q, pag) {
  if (openverseCaido) return buscarStockSnap(fetch, q, pag)
  var u = 'https://api.openverse.org/v1/images/?q=' + encodeURIComponent(q) + '&license=cc0&source=stocksnap,nappy&page_size=20&page=' + (pag || 1)
  try { var r = await fetch(u, { headers: { 'User-Agent': UA } }); if (!r.ok) { openverseCaido = true; console.log('  ⚠️ foto-cc0: Openverse ' + r.status + ', sigo con StockSnap'); return buscarStockSnap(fetch, q, pag) } var j = await r.json(); return (j.results || []).filter(function (x) { return (x.width || 0) >= 1200 && (x.width || 0) >= (x.height || 0) * 1.2 && !EVITAR.test((x.title || '') + ' ' + (x.tags || []).map(function (t) { return t.name }).join(' ')) }) } catch (e) { return [] }
}
function recortar(origen, destino) {
  try { cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', origen, '-vf', 'scale=1200:630:force_original_aspect_ratio=increase,crop=1200:630', '-q:v', '4', destino]); return true } catch (e) {}
  try { cp.execFileSync('convert', [origen, '-resize', '1200x630^', '-gravity', 'center', '-extent', '1200x630', '-quality', '82', destino]); return true } catch (e) {}
  try { fs.copyFileSync(origen, destino); return true } catch (e) {} // sin ffmpeg: la foto original (el CSS la recorta con object-fit)
  return false
}
async function fotoArchivo(o) {
  var reg = fs.existsSync(o.registro) ? JSON.parse(fs.readFileSync(o.registro, 'utf8')) : {}
  var usadas = new Set(Object.values(reg).map(function (x) { return x.id }))
  for (var qi = 0; qi < o.consultas.length; qi++) {
    for (var pag = 1; pag <= 3; pag++) {
      var res = await buscar(o.consultas[qi], pag)
      for (var k = 0; k < res.length; k++) {
        var f = res[k]; if (usadas.has(f.id) || (f.stocksnap && Object.values(reg).some(function (x) { return String(x.url).indexOf(f.stocksnap) >= 0 }))) continue
        if (o.evitar && o.evitar.test((f.title || '') + ' ' + (f.foreign_landing_url || '') + ' ' + (f.tags || []).map(function (t) { return t.name }).join(' '))) continue
        try {
          var img = await fetch(f.url, { headers: { 'User-Agent': UA } }); if (!img.ok) continue
          var buf = Buffer.from(await img.arrayBuffer()); if (buf.length < 30000) continue
          var tmp = path.join(require('os').tmpdir(), 'cc0-' + f.id + '.img'); fs.writeFileSync(tmp, buf)
          if (o.prueba) { console.log('  🖼️ [PRUEBA] foto elegida: ' + (f.foreign_landing_url || f.url)); return { id: f.id, url: f.foreign_landing_url || f.url, prueba: true } }
          fs.mkdirSync(path.dirname(o.destino), { recursive: true })
          if (!recortar(tmp, o.destino)) { console.log('  ⚠️ no pude recortar la foto'); continue }
          reg[o.clave] = { id: f.id, consulta: o.consultas[qi], fuente: f.source, url: f.foreign_landing_url || f.url, licencia: 'CC0', alt: String(o.alt || '').slice(0, 120), archivo: o.destino }
          fs.writeFileSync(o.registro, JSON.stringify(reg, null, 1) + '\n')
          console.log('  🖼️ foto-cc0: ' + o.destino + ' (' + o.consultas[qi] + ' · ' + reg[o.clave].url + ')')
          return reg[o.clave]
        } catch (e) { console.log('  ⚠️ foto-cc0: ' + e.message) }
      }
    }
  }
  if (!openverseCaido) { openverseCaido = true; console.log('  ⚠️ foto-cc0: sin fotos nuevas en Openverse, sigo con StockSnap'); return fotoArchivo(o) }
  return null
}
module.exports = { fotoArchivo: fotoArchivo }
