import type { Metadata } from 'next'
import { porCodigo } from '@/lib/propiedades'
import { zona as buscarZonaSlug } from '@/lib/zonas'
import { SLUG_ZONA, OPERACIONES, type Pedido } from '@/lib/salidaWa'
import SalidaWhatsApp from '@/components/SalidaWhatsApp'

export const metadata: Metadata = { title: 'Hablar con CyM por WhatsApp', robots: { index: false, follow: false } }

type SP = Record<string, string | string[] | undefined>
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v || '').trim()

// /wa?r=ig|fb&c=<código>&z=<comuna>&t=casa|depto&o=comprar|arrendar|vender — lo abre el botón de las respuestas de IG y FB.
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const q = await searchParams
  const red = uno(q.r) === 'fb' ? 'facebook' : 'instagram'
  const p: Pedido = { red }
  const c = uno(q.c).replace(/\D/g, '').slice(0, 6)
  const ficha = c ? porCodigo(c) : undefined
  if (ficha) {
    p.codigo = c
    p.tipo = /depto|departamento/i.test(ficha.tipo) ? 'Departamento' : 'Casa'
    p.zona = buscarZonaSlug(ficha.zona)?.nombre || SLUG_ZONA[ficha.zona] || undefined
    p.operacion = /arriendo/i.test(ficha.operacion) ? 'arrendar' : 'comprar'
  } else if (c) p.codigo = c
  const z = SLUG_ZONA[uno(q.z).toLowerCase()]
  if (!p.zona && z) p.zona = z
  const t = uno(q.t).toLowerCase()
  if (!p.tipo && t) p.tipo = /dep/.test(t) ? 'Departamento' : /casa/.test(t) ? 'Casa' : undefined
  const o = OPERACIONES[uno(q.o).toLowerCase()]
  if (o) p.operacion = o
  return <SalidaWhatsApp pedido={p} via={uno(q.v).slice(0, 20) || 'respuesta'} />
}
