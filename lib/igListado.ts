// Sin datos pesados: lo usa también el buscador del lado del navegador (/ig).
import { SITIO } from '@/lib/sitio'

// Listado oficial filtrado (mismos parámetros que el buscador de cympropiedades.cl). Ubicaciones: Vitacura 338, Lo Barnechea 141, Las Condes 132, La Reina 57.
export const UBICACION: Record<string, number> = { Vitacura: 338, 'Lo Barnechea': 141, 'Las Condes': 132, 'La Reina': 57 }
export function listadoOficial({ tipo = '-1', ubicacion = -1, ufDesde = '', ufHasta = '' }: { tipo?: string; ubicacion?: number; ufDesde?: string; ufHasta?: string } = {}) {
  const uf = ufDesde || ufHasta
  const q = new URLSearchParams({
    dormitorios: '0',
    'select-status': 'VE',
    'select-property-type': tipo,
    'select-region': ubicacion > 0 ? '-1' : '13',
    'select-location': String(ubicacion),
    rbEs: uf ? '1' : '0',
    'min-price': ufDesde || '0',
    'max-price': ufHasta || '0',
    condominio: '2',
    idPro: '0',
  })
  return `${SITIO.sitioOficial}/i_listing.asp?${q.toString()}`
}
