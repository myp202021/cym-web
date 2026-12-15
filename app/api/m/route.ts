// Recolector de la medición propia (components/Medicion.tsx) → Supabase M&P, tabla cym_sitio_eventos (15-12-2026).
// No guarda IP ni user agent: solo lo que manda la página (ruta, fuente, botón, zona, destino, código).
import { NextResponse } from 'next/server'

const TIPOS = new Set(['vista', 'whatsapp', 'formulario', 'llamada'])
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp\/|python|curl|wget|axios|node-fetch/i
const txt = (v: unknown, n = 120) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null)

export async function POST(req: Request) {
  const ua = req.headers.get('user-agent') || ''
  const origen = req.headers.get('origin') || req.headers.get('referer') || ''
  if (ROBOT.test(ua) || (origen && !/^https:\/\/(www\.)?cympropiedadeschile\.cl|^https:\/\/cym-web[\w-]*\.vercel\.app|^http:\/\/localhost/.test(origen)))
    return new NextResponse(null, { status: 204 })
  let d: Record<string, unknown>
  try {
    d = JSON.parse(await req.text())
  } catch {
    return new NextResponse(null, { status: 400 })
  }
  if (!TIPOS.has(String(d.tipo))) return new NextResponse(null, { status: 400 })
  const fila = {
    tipo: d.tipo,
    sesion: txt(d.sesion, 40),
    ruta: txt(d.ruta, 200),
    fuente: txt(d.fuente, 20),
    fuente_detalle: txt(d.fuente_detalle, 60),
    utm_source: txt(d.utm_source, 80),
    utm_medium: txt(d.utm_medium, 80),
    utm_campaign: txt(d.utm_campaign, 120),
    origen: txt(d.origen, 80),
    zona: txt(d.zona, 40),
    destino: txt(d.destino, 60),
    codigo: txt(d.codigo, 10),
    canal: txt(d.canal, 20) || 'web',
    tipo_propiedad: txt(d.tipo_propiedad, 20),
    operacion: txt(d.operacion, 20),
    movil: typeof d.movil === 'boolean' ? d.movil : null,
    prueba: d.prueba === true,
  }
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return new NextResponse(null, { status: 503 })
  const r = await fetch(url + '/rest/v1/cym_sitio_eventos', {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(fila),
  })
  return new NextResponse(null, { status: r.ok ? 204 : 502 })
}
