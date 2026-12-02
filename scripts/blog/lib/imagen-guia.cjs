// Imagen destacada OBLIGATORIA de cada guía de CyM (2-12-2026): foto CC0 (StockSnap/Nappy vía Openverse, sin repetir en el sitio)
// guardada en public/guias/<slug>.jpg; la guía guarda imagen, imagenAlt e imagenCredito. Sin imagen, la guía no se publica.
const path = require('path')
const F = require('./foto-cc0-archivo.cjs')
const RAIZ = path.join(__dirname, '..', '..', '..')
// Solo casas y barrios residenciales: nada de universidades extranjeras, rascacielos ni túneles (pueden confundirse con el lugar real)
const TEMAS = [
  [/colegio|familia|niño/, ['family home garden', 'backyard house']], [/remodel|recicl/, ['house renovation', 'home renovation interior']],
  [/plan regulador|norma|altura|densidad/, ['suburban houses', 'house roof']], [/departamento/, ['modern apartment interior', 'living room']],
  [/precio|valor|m2|m²|uf|cuanto/, ['modern house', 'house exterior']], [/vender|venta|documentos|plazos/, ['house keys', 'modern house exterior']],
  [/barrio/, ['house garden', 'residential house']],
]
const BASE = ['modern house', 'house exterior', 'luxury home', 'house garden', 'living room', 'home interior']
const EVITAR = /university|college|campus|harvard|trinity|skyscraper|tunnel|downtown|skyline|church|cathedral|ruin|abandoned/i
function consultas(titulo) { const t = titulo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); let out = []; TEMAS.forEach(([re, q]) => { if (re.test(t)) out = out.concat(q) }); return out.concat(BASE) }
async function imagenGuia(g, o = {}) {
  const r = await F.fotoArchivo({ consultas: consultas(g.titulo), destino: path.join(RAIZ, 'public', 'guias', g.slug + '.jpg'), registro: path.join(RAIZ, 'data', 'fotos-cc0-usadas.json'), alt: g.titulo, clave: 'guias/' + g.slug, prueba: o.prueba, evitar: EVITAR })
  if (!r) return null
  if (o.prueba) return r
  g.imagen = '/guias/' + g.slug + '.jpg'
  g.imagenAlt = 'Foto ilustrativa: ' + g.titulo
  g.imagenCredito = 'Foto: ' + (r.fuente === 'nappy' ? 'Nappy' : 'StockSnap') + ' (CC0)'
  return g
}
module.exports = { imagenGuia }
