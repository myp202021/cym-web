'use client'
// Medición propia del sitio (15-12-2026, pedido de Christopher): visitas por página y por fuente (Google, Meta, directo,
// asistentes de IA), clics en WhatsApp con el director de destino, llamadas y formularios. Va a Supabase de M&P
// (tabla cym_sitio_eventos) por /api/m y se ve en el panel cym-dashboard-liart.vercel.app/seguimiento#sitio.
// Sin datos personales: no se guarda IP, navegador, nombre ni teléfono del visitante; la sesión es un id aleatorio
// que vive solo en la pestaña (sessionStorage). Prueba: ?cym_prueba=1 marca la sesión como prueba (no suma en el panel).
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { WHATSAPP_ZONA, WHATSAPP_AGENTE } from '@/lib/sitio'

type Sesion = { id: string; fuente: string; detalle: string; us?: string; um?: string; uc?: string; prueba?: boolean }
type W = Window & { __cymOrigen?: { origen: string; t: number } }

// Asistentes de IA: por dominio de referencia o por utm_source (ChatGPT agrega utm_source=chatgpt.com a sus enlaces).
const IA: [RegExp, string][] = [
  [/chatgpt|openai/, 'chatgpt'],
  [/perplexity/, 'perplexity'],
  [/gemini\.google|bard\.google|^gemini$/, 'gemini'],
  [/copilot/, 'copilot'],
  [/claude/, 'claude'],
  [/meta\.ai/, 'meta ai'],
  [/deepseek/, 'deepseek'],
  [/grok|x\.ai/, 'grok'],
  [/you\.com|phind/, 'otros asistentes'],
]
const BUSCADORES = /(^|\.)(bing|duckduckgo|yahoo|ecosia|yandex|brave|search\.brave)\./

export function clasificar(url: URL, referrer: string): Omit<Sesion, 'id'> {
  const p = url.searchParams
  const us = (p.get('utm_source') || '').toLowerCase().trim()
  const um = (p.get('utm_medium') || '').toLowerCase().trim()
  const uc = (p.get('utm_campaign') || '').toLowerCase().trim()
  let ref = ''
  try {
    const r = new URL(referrer)
    if (!r.hostname.endsWith('cympropiedadeschile.cl')) ref = r.hostname.replace(/^www\./, '')
  } catch {}
  const base = { us: us || undefined, um: um || undefined, uc: uc || undefined }
  for (const [re, nombre] of IA) if ((us && re.test(us)) || (ref && re.test(ref))) return { fuente: 'ia', detalle: nombre, ...base }
  const pagado = /cpc|ppc|paid|pagad|ads?$/.test(um)
  if (p.get('gclid') || p.get('gbraid') || p.get('wbraid') || (/google|adwords/.test(us) && pagado)) return { fuente: 'google', detalle: 'google ads', ...base }
  if (um === 'gbp' || /business|maps|gbp/.test(us)) return { fuente: 'google', detalle: 'google ficha', ...base }
  if (/^google/.test(us)) return { fuente: 'google', detalle: 'google ' + (um || 'utm'), ...base }
  if (/(^|\.)google\./.test(ref)) return { fuente: 'google', detalle: 'google orgánico', ...base }
  const red = /instagram|^ig$/.test(us) || /instagram/.test(ref) ? 'instagram' : /facebook|^fb$|^meta$/.test(us) || /facebook|fb\.com|fb\.me/.test(ref) ? 'facebook' : p.get('fbclid') ? 'meta' : ''
  if (red) return { fuente: 'meta', detalle: red + (pagado ? ' pagado' : ''), ...base }
  if (BUSCADORES.test(ref + '.') || BUSCADORES.test(ref)) return { fuente: 'buscadores', detalle: ref.split('.').slice(-2)[0], ...base }
  if (us) return { fuente: 'otros', detalle: us, ...base }
  if (ref) return { fuente: 'otros', detalle: ref, ...base }
  return { fuente: 'directo', detalle: 'directo', ...base }
}

function sesion(): Sesion | null {
  try {
    const guardada = sessionStorage.getItem('cym_s')
    const url = new URL(location.href)
    if (guardada) {
      const s = JSON.parse(guardada) as Sesion
      if (url.searchParams.get('cym_prueba') === '1' && !s.prueba) { s.prueba = true; sessionStorage.setItem('cym_s', JSON.stringify(s)) }
      return s
    }
    const s: Sesion = { id: Math.random().toString(36).slice(2) + Date.now().toString(36), ...clasificar(url, document.referrer) }
    if (url.searchParams.get('cym_prueba') === '1') s.prueba = true
    sessionStorage.setItem('cym_s', JSON.stringify(s))
    return s
  } catch {
    return null
  }
}

const ZONA_RUTA: Record<string, string> = {
  vitacura: 'Vitacura', 'la-dehesa': 'La Dehesa', 'san-carlos-de-apoquindo': 'San Carlos de Apoquindo',
  'las-condes': 'Las Condes', 'la-reina': 'La Reina', departamentos: 'Departamentos',
}
function zonaDeRuta(ruta: string) {
  const m = ruta.match(/^\/(?:propiedades\/)?([a-z-]+)/) || ruta.match(/-(vitacura|la-dehesa|san-carlos-de-apoquindo|las-condes|la-reina)$/)
  if (!m) return ''
  for (const k of Object.keys(ZONA_RUTA)) if (m[1] === k || m[1].endsWith('-' + k)) return ZONA_RUTA[k]
  return ''
}

// Destino del WhatsApp: el director de la zona según el número (lib/sitio.ts WHATSAPP_ZONA).
const NOMBRES: Record<string, string> = {
  '56956994725': 'Alejandro · Vitacura',
  '56966616220': 'Ejecutiva La Dehesa',
  '56975474362': 'Benjamín · San Carlos de Apoquindo',
  '56923884109': 'Anita · Las Condes y La Reina',
  '56993327318': 'Caro · Departamentos',
  [WHATSAPP_AGENTE]: 'Central',
}
function destinoDe(numero: string) {
  if (NOMBRES[numero]) return NOMBRES[numero]
  const z = Object.entries(WHATSAPP_ZONA).filter(([, n]) => n === numero).map(([z]) => z)
  return z.length ? z.join(' y ') : 'Otro número'
}

function enviar(datos: Record<string, unknown>, fuente?: { fuente: string; detalle: string }) {
  const s0 = sesion()
  if (!s0) return
  const s = fuente ? { ...s0, ...fuente } : s0
  if ((navigator as Navigator & { webdriver?: boolean }).webdriver && !s.prueba) return // robots
  const cuerpo = JSON.stringify({
    ...datos,
    sesion: s.id, fuente: s.fuente, fuente_detalle: s.detalle, utm_source: s.us, utm_medium: s.um, utm_campaign: s.uc,
    movil: matchMedia('(max-width: 760px)').matches, prueba: !!s.prueba,
  })
  try {
    if (navigator.sendBeacon?.('/api/m', new Blob([cuerpo], { type: 'application/json' }))) return
  } catch {}
  fetch('/api/m', { method: 'POST', body: cuerpo, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {})
}

// Botón de WhatsApp de las respuestas automáticas de Instagram y Facebook (página /wa): el clic cuenta como lead del orgánico.
export function medirSalidaOrganico(red: 'instagram' | 'facebook', datos: Record<string, unknown>) {
  enviar({ tipo: 'whatsapp', ruta: '/wa', canal: red === 'instagram' ? 'organico_ig' : 'organico_fb', ...datos }, { fuente: 'meta', detalle: red + ' orgánico' })
}
// Lo llama track('formulario') (components/track.ts).
export function medirFormulario(origen: string, zona: string) {
  const ruta = location.pathname
  enviar({ tipo: 'formulario', ruta, origen, zona: zona || zonaDeRuta(ruta) || null })
}
// track() deja aquí el origen del botón; el clic en el enlace lo lee justo después.
export function marcarOrigen(origen: string) {
  ;(window as W).__cymOrigen = { origen, t: Date.now() }
}

export default function Medicion() {
  const ruta = usePathname()

  useEffect(() => {
    if (/^\/wa\/?$/.test(ruta || '')) return // /wa es un paso de salida a WhatsApp, no una visita
    enviar({ tipo: 'vista', ruta: ruta || location.pathname })
  }, [ruta])

  useEffect(() => {
    // Fase de burbuja en document: corre después del onClick de React, que ya marcó el origen con track().
    function clic(e: MouseEvent) {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      const href = a.href
      const w = window as W
      const origen = w.__cymOrigen && Date.now() - w.__cymOrigen.t < 2000 ? w.__cymOrigen.origen : null
      const ruta = location.pathname
      if (/^\/wa\/?$/.test(ruta)) return // /wa mide su propio clic (medirSalidaOrganico)
      if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) {
        const u = new URL(href)
        const numero = (u.pathname.match(/\d{8,15}/) || [u.searchParams.get('phone') || ''])[0]
        const texto = u.searchParams.get('text') || ''
        const zona = (texto.match(/Zona:\s*([^.]+)\./) || [])[1] || (Object.entries(WHATSAPP_ZONA).filter(([, n]) => n === numero).length === 1 ? Object.entries(WHATSAPP_ZONA).find(([, n]) => n === numero)![0] : '') || zonaDeRuta(ruta)
        const codigo = (texto.match(/c[oó]digo\s*(\d{3,6})/i) || ruta.match(/^\/propiedades\/[^/]+\/(\d{3,6})/) || [])[1] || null
        enviar({ tipo: 'whatsapp', ruta, origen, zona: zona || null, destino: destinoDe(numero), codigo })
      } else if (href.startsWith('tel:')) {
        enviar({ tipo: 'llamada', ruta, origen, zona: zonaDeRuta(ruta) || null })
      }
    }
    document.addEventListener('click', clic)
    return () => document.removeEventListener('click', clic)
  }, [])

  return null
}
