// Página /ig: la que se abre desde el enlace del perfil de Instagram de CyM (@cym_propiedades). 1-12-2026.
// Todo sale del catálogo publicado hoy en cympropiedades.cl (data/catalogo.json). El workflow catalogo-cym.yml
// lo baja cada día y, si cambió, publica de nuevo el sitio: las destacadas se renuevan solas.
import catalogo from '@/data/catalogo.json'
import campana from '@/data/propiedades.json'
import { listadoOficial } from '@/lib/igListado'
export { listadoOficial }

type Ficha = {
  codigo: string
  url_ficha: string
  precio: string
  tipo: string
  m2_construidos?: string
  m2_terreno?: string
  comuna: string
  dormitorios: number | null
  banos: number | null
  titulo: string
  fotos: string[]
}

export type Destacada = Ficha & { sector: string }

const FICHAS = (catalogo.propiedades as Ficha[]).filter((p) => p.fotos.length && /^UF\s*[\d.]+$/.test(p.precio.trim()))
export const ACTUALIZADO_IG = catalogo.actualizado
export const TOTAL_EN_VENTA = FICHAS.length

const esSCA = (p: Ficha) => p.comuna === 'Las Condes' && /SAN CARLOS/i.test(p.titulo)
const sector = (p: Ficha) => (esSCA(p) ? 'San Carlos de Apoquindo' : p.comuna === 'Lo Barnechea' ? 'Lo Barnechea' : p.comuna)

type Segmento = { texto: string; href: string; total: number; filtro: (p: Ficha) => boolean }
const SEG: Omit<Segmento, 'total'>[] = [
  { texto: 'Casas Vitacura', href: listadoOficial({ tipo: 'CA', ubicacion: 338 }), filtro: (p) => p.tipo === 'Casa' && p.comuna === 'Vitacura' },
  { texto: 'Casas Lo Barnechea', href: listadoOficial({ tipo: 'CA', ubicacion: 141 }), filtro: (p) => p.tipo === 'Casa' && p.comuna === 'Lo Barnechea' },
  { texto: 'Casas Las Condes', href: listadoOficial({ tipo: 'CA', ubicacion: 132 }), filtro: (p) => p.tipo === 'Casa' && p.comuna === 'Las Condes' },
  // San Carlos de Apoquindo no es comuna en el buscador oficial: va a nuestra página filtrada.
  { texto: 'San Carlos de Apoquindo', href: '/propiedades/san-carlos-de-apoquindo', filtro: (p) => esSCA(p) },
  { texto: 'Deptos Vitacura', href: listadoOficial({ tipo: 'DE', ubicacion: 338 }), filtro: (p) => p.tipo === 'Departamento' && p.comuna === 'Vitacura' },
]
export const SEGMENTOS: Segmento[] = SEG.map((s) => ({ ...s, total: FICHAS.filter(s.filtro).length }))

// Destacadas: primero las que CyM tiene en campaña y siguen publicadas hoy; luego la más reciente de cada segmento (código más alto).
export function destacadas(n = 8): Destacada[] {
  const publicadas = new Map(FICHAS.map((p) => [p.codigo, p]))
  const elegidas: Ficha[] = []
  const sumar = (p?: Ficha) => p && !elegidas.some((x) => x.codigo === p.codigo) && elegidas.push(p)
  for (const c of (campana.propiedades as { codigo: string }[]).map((p) => p.codigo)) sumar(publicadas.get(c))
  const recientes = [...FICHAS].sort((a, b) => Number(b.codigo) - Number(a.codigo))
  for (let ronda = 0; elegidas.length < n * 2 && ronda < 10; ronda++)
    for (const s of SEG) sumar(recientes.filter(s.filtro)[ronda])
  // Mezcla por sector para que el carrusel no parta con cuatro casas de la misma comuna.
  const porSector = new Map<string, Ficha[]>()
  for (const p of elegidas) porSector.set(sector(p), [...(porSector.get(sector(p)) || []), p])
  const orden: Ficha[] = []
  while (orden.length < Math.min(n, elegidas.length))
    for (const lista of porSector.values()) if (lista.length && orden.length < n) orden.push(lista.shift()!)
  return orden.map((p) => ({ ...p, sector: sector(p) }))
}

// Palabras extra para el buscador (la gente escribe «dehesa», no «Lo Barnechea»).
const ALIAS: Record<string, string> = {
  'Casas Lo Barnechea': 'la dehesa los trapenses el arrayan',
  'San Carlos de Apoquindo': 'sca las condes',
  'Casas Vitacura': 'santa maria de manquehue lo curro',
  'Deptos Vitacura': 'departamentos',
  'Deptos Las Condes': 'departamentos',
  'Deptos Lo Barnechea': 'departamentos la dehesa',
  'Sitios Lo Barnechea': 'terrenos la dehesa',
}
export const SUGERENCIAS = [
  ...SEGMENTOS.map((s) => ({ texto: s.texto, detalle: `${s.total} en venta`, href: s.href })),
  { texto: 'Casas La Reina', detalle: `${FICHAS.filter((p) => p.tipo === 'Casa' && p.comuna === 'La Reina').length} en venta`, href: listadoOficial({ tipo: 'CA', ubicacion: 57 }) },
  { texto: 'Deptos Las Condes', detalle: `${FICHAS.filter((p) => p.tipo === 'Departamento' && p.comuna === 'Las Condes').length} en venta`, href: listadoOficial({ tipo: 'DE', ubicacion: 132 }) },
  { texto: 'Deptos Lo Barnechea', detalle: `${FICHAS.filter((p) => p.tipo === 'Departamento' && p.comuna === 'Lo Barnechea').length} en venta`, href: listadoOficial({ tipo: 'DE', ubicacion: 141 }) },
  { texto: 'Sitios Lo Barnechea', detalle: `${FICHAS.filter((p) => p.tipo === 'Sitio' && p.comuna === 'Lo Barnechea').length} en venta`, href: listadoOficial({ tipo: 'SI', ubicacion: 141 }) },
].map((s) => ({ ...s, clave: ALIAS[s.texto] || '' }))
