'use client'
// Cabecera de /ig (perfil de Instagram de CyM): logo, buscador y menú en una línea, según la maqueta cym-maqueta-ig.vercel.app.
// Las capas de buscador y menú solo se abren al tocarlas (nada emergente por sí solo).
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { track } from './track'
import { IconoWA } from './BotonWhatsApp'
import { listadoOficial, UBICACION } from '@/lib/igListado'
import { SITIO, waLink, WHATSAPP_AGENTE } from '@/lib/sitio'

export type Sugerencia = { texto: string; detalle: string; href: string; clave?: string }

export const MENSAJE_IG = 'Hola CyM, te escribo desde Instagram. Busco casa en el sector oriente.'
const sinTilde = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function BotonWA({ texto, origen, mensaje = MENSAJE_IG, className = 'ig-btn ig-btn-wa', etiqueta }: { texto: string; origen: string; mensaje?: string; className?: string; etiqueta?: string }) {
  return (
    <a className={className} aria-label={etiqueta} href={waLink(mensaje, WHATSAPP_AGENTE)} target="_blank" rel="noopener" onClick={() => track('whatsapp', { origen })}>
      <IconoWA /> {texto}
    </a>
  )
}

export function BotonLlamar({ texto = 'Llamar', origen, className = 'ig-btn ig-btn-grafito' }: { texto?: string; origen: string; className?: string }) {
  return (
    <a className={className} href={SITIO.telefonoHref} onClick={() => track('llamada', { origen })}>
      <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z" />
      </svg>
      {texto}
    </a>
  )
}

export default function IgCabecera({ sugerencias }: { sugerencias: Sugerencia[] }) {
  const [capa, setCapa] = useState<'' | 'buscar' | 'menu'>('')
  const [q, setQ] = useState('')
  const [tipo, setTipo] = useState('CA')
  const [comuna, setComuna] = useState('-1')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.documentElement.style.overflow = capa ? 'hidden' : ''
    if (capa === 'buscar') setTimeout(() => campo.current?.focus({ preventScroll: true }), 60)
  }, [capa])

  const codigo = q.trim().match(/^\d{3,5}$/)?.[0]
  const lista = sugerencias.filter((s) => !q.trim() || sinTilde(`${s.texto} ${s.clave || ''}`).includes(sinTilde(q.trim())))
  const resultado = listadoOficial({ tipo, ubicacion: Number(comuna), ufDesde: desde, ufHasta: hasta })

  function buscar(e: React.FormEvent) {
    e.preventDefault()
    const w = window as Window & { dataLayer?: unknown[] }
    w.dataLayer?.push({ event: 'cym_busqueda', search_term: q || 'filtros', origen: 'ig' }) // GTM-KWFRHBX6 → GA4 search
    if (codigo) window.location.href = `${SITIO.sitioOficial}/property.asp?Origen=CODIGO&idpro=${codigo}`
    else if (lista.length && q.trim()) window.location.href = lista[0].href
    else window.location.href = resultado
  }

  return (
    <>
      <header className="ig-cab">
        <a href="#inicio" className="ig-logo" aria-label="CyM Propiedades">
          <Image src="/logo-cym.png" alt="CyM Propiedades" width={94} height={24} priority />
        </a>
        <button type="button" className="ig-busca" onClick={() => setCapa('buscar')}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <span>Buscar propiedades</span>
        </button>
        <button type="button" className="ig-menu" aria-label="Abrir menú" onClick={() => setCapa('menu')}>
          <i />
        </button>
      </header>

      {capa === 'buscar' && (
        <div className="ig-capa" role="dialog" aria-label="Buscar propiedades">
          <form className="ig-capa-cab" onSubmit={buscar}>
            <input ref={campo} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Comuna, sector o código (ej. 6112)" aria-label="Buscar" enterKeyHint="search" />
            <button type="button" className="ig-cerrar" onClick={() => setCapa('')}>
              Cerrar
            </button>
          </form>
          <div className="ig-capa-cuerpo">
            {codigo && (
              <>
                <h4>Código de propiedad</h4>
                <a className="ig-sug" href={`${SITIO.sitioOficial}/property.asp?Origen=CODIGO&idpro=${codigo}`}>
                  Ver ficha {codigo} <small>cympropiedades.cl</small>
                </a>
              </>
            )}
            {!(codigo && !lista.length) && <h4>{q.trim() ? 'Comunas y sectores' : 'Más buscados'}</h4>}
            {lista.length ? (
              lista.map((s) => (
                <a key={s.texto} className="ig-sug" href={s.href}>
                  {s.texto} <small>{s.detalle}</small>
                </a>
              ))
            ) : codigo ? null : (
              <p className="ig-nada">Sin coincidencias. Prueba con los filtros.</p>
            )}
            <h4>Filtros</h4>
            <div className="ig-filtros">
              <label>
                Tipo
                <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                  <option value="CA">Casa</option>
                  <option value="DE">Departamento</option>
                  <option value="SI">Sitio</option>
                  <option value="-1">Todas</option>
                </select>
              </label>
              <label>
                Comuna
                <select value={comuna} onChange={(e) => setComuna(e.target.value)}>
                  <option value="-1">Todas</option>
                  {Object.entries(UBICACION).map(([n, id]) => (
                    <option key={id} value={id}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                UF desde
                <input value={desde} onChange={(e) => setDesde(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="8000" />
              </label>
              <label>
                UF hasta
                <input value={hasta} onChange={(e) => setHasta(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="30000" />
              </label>
            </div>
            <a className="ig-btn ig-btn-rojo ig-ancho" href={resultado}>
              Ver resultados
            </a>
          </div>
        </div>
      )}

      {capa === 'menu' && (
        <div className="ig-capa" role="dialog" aria-label="Menú">
          <div className="ig-capa-cab ig-entre">
            <Image src="/logo-cym.png" alt="CyM Propiedades" width={94} height={24} />
            <button type="button" className="ig-cerrar" onClick={() => setCapa('')}>
              Cerrar ✕
            </button>
          </div>
          <nav className="ig-capa-cuerpo ig-nav">
            <a href={listadoOficial()}>
              Comprar <small>casas y departamentos en venta</small>
            </a>
            <a href="#tasar" className="ig-rojo" onClick={() => setCapa('')}>
              Vender mi casa <small>tasación sin costo</small>
            </a>
            <a href="/propiedades">
              Comunas <small>Vitacura, Lo Barnechea, Las Condes, La Reina</small>
            </a>
            <a href="/quienes-somos">
              Nosotros <small>12 años en el mercado</small>
            </a>
            <a href={SITIO.sitioOficial}>
              Sitio oficial <small>cympropiedades.cl</small>
            </a>
            <div className="ig-botones">
              <BotonWA texto="WhatsApp" origen="ig_menu" />
              <BotonLlamar origen="ig_menu" />
            </div>
          </nav>
        </div>
      )}
    </>
  )
}
