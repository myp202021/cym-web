// Salida a WhatsApp desde las respuestas automáticas de Instagram y Facebook (15-12-2026, pedido de Christopher):
// el botón de la respuesta abre cympropiedadeschile.cl/wa?… → se cuenta el clic → WhatsApp del director de la zona
// con el mensaje armado (código, comuna, tipo y operación). Así la persona nos deja su teléfono al escribir.
import { WHATSAPP_ZONA, WHATSAPP_AGENTE, waLink } from '@/lib/sitio'

export const ZONAS_WA = ['Vitacura', 'La Dehesa', 'San Carlos de Apoquindo', 'Las Condes', 'La Reina'] as const
export const SLUG_ZONA: Record<string, string> = {
  vitacura: 'Vitacura', 'la-dehesa': 'La Dehesa', 'lo-barnechea': 'La Dehesa', 'san-carlos-de-apoquindo': 'San Carlos de Apoquindo',
  sca: 'San Carlos de Apoquindo', 'las-condes': 'Las Condes', 'la-reina': 'La Reina',
}
export const OPERACIONES: Record<string, string> = { comprar: 'comprar', arrendar: 'arrendar', vender: 'vender' }
export const DIRECTOR: Record<string, string> = {
  '56956994725': 'Alejandro · Vitacura', '56966616220': 'Ejecutiva La Dehesa', '56975474362': 'Benjamín · San Carlos de Apoquindo',
  '56923884109': 'Anita · Las Condes y La Reina', '56993327318': 'Caro · Departamentos', [WHATSAPP_AGENTE]: 'Central',
}

export type Pedido = { red: 'instagram' | 'facebook'; codigo?: string; zona?: string; tipo?: 'Casa' | 'Departamento'; operacion?: string }

// Departamentos → Caro en cualquier comuna; casas → director de la comuna; sin comuna → central (misma regla que derive_zona).
export function numeroDe(p: Pedido) {
  if (p.tipo === 'Departamento') return WHATSAPP_ZONA['Departamentos']
  return (p.zona && WHATSAPP_ZONA[p.zona]) || WHATSAPP_AGENTE
}
export function mensajeDe(p: Pedido) {
  const red = p.red === 'instagram' ? 'Instagram' : 'Facebook'
  const que = p.tipo ? (p.tipo === 'Casa' ? 'una casa' : 'un departamento') : 'una propiedad'
  const quiero = p.operacion === 'vender' ? `Quiero vender ${p.tipo ? (p.tipo === 'Casa' ? 'mi casa' : 'mi departamento') : 'mi propiedad'}`
    : p.operacion === 'arrendar' ? `Quiero arrendar ${que}`
    : p.codigo ? `Me interesa comprar la ${p.tipo ? p.tipo.toLowerCase() : 'propiedad'} código ${p.codigo}` : `Quiero comprar ${que}`
  return `Hola CyM, vengo de ${red}. ${quiero}${p.zona ? ` en ${p.zona}` : ''}.${p.codigo && p.operacion !== 'vender' && !quiero.includes(p.codigo) ? ` Código ${p.codigo}.` : ''}`
}
export const enlaceDe = (p: Pedido) => waLink(mensajeDe(p), numeroDe(p))
export const completo = (p: Pedido) => !!(p.codigo && p.zona && p.tipo) || !!(p.zona && p.tipo && p.operacion)
