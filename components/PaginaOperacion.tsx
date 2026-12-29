import SitioOficial from '@/components/SitioOficial'
// Página por comuna × operación (corredoras, vender casa/departamento, tasación, comprar casa) y madre de corredoras.
import Link from 'next/link'
import FondoHero, { FONDOS } from '@/components/FondoHero'
import BotonWhatsApp from '@/components/BotonWhatsApp'
import FormularioContacto from '@/components/FormularioContacto'
import WhatsAppFlotante from '@/components/WhatsAppFlotante'
import Alianzas from '@/components/Alianzas'
import Faq from '@/components/Faq'
import JsonLd from '@/components/JsonLd'
import CarteraCyM from '@/components/CarteraCyM'
import MercadoComuna from '@/components/MercadoComuna'
import { CARTERA } from '@/lib/cartera'
import { COMUNAS } from '@/lib/comunas'
import { PAGINAS, TIPOS, RANKING, ANCLA_RANKING, type Pagina } from '@/lib/paginas'
import { SITIO, mensajeWeb, WHATSAPP_ZONA, PERFILES } from '@/lib/sitio'
import { PROPIEDADES, ACTUALIZADO, uf, formatoUF } from '@/lib/propiedades'
import { segmento } from '@/lib/mercado'

const SEGMENTO_ALTO = 'vender-casa-mas-de-20000-uf-sector-oriente'
const PLAZO_VENTA = 'cuanto-demora-vender-casa-sector-oriente'
const ETIQUETAS: Record<string, string> = { [SEGMENTO_ALTO]: 'Vender casa de más de 20.000 UF', [PLAZO_VENTA]: 'Cuánto demora vender una casa' }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const fechaLarga = (iso: string) => {
  const [a, m, d] = iso.split('-').map(Number)
  return `${d} de ${MESES[m - 1]} de ${a}`
}

const OSSANDON = /OSSAND[OÓ]N/i
const REINA_ALTA = /REINA ALTA/i

// 16-12-2026 (GEO, 2.º enfoque «corredora para vender departamento en Las Condes»): los textos admiten {departamentos}
// (departamentos en venta de CyM en la comuna, del catálogo diario de cympropiedades.cl) y {fecha} (fecha de ese catálogo).
function rellenarPagina(p: Pagina, comuna?: string): Pagina {
  // 25-12-2026 (San Carlos de Apoquindo): {casas} y {casa_*} salen del mismo segmento que muestra MercadoComuna en la página.
  const seg = p.comuna ? segmento(p.comuna, 'Casa') : null
  const preciosCasa = (seg?.avisos ?? []).map((x) => uf(x.precio))
  const deptos = comuna ? PROPIEDADES.filter((x) => x.comuna === comuna && x.tipo === 'Departamento' && x.operacion === 'Venta') : []
  const precios = deptos.map((x) => uf(x.precio)).filter(Number.isFinite)
  const dorm = deptos.map((x) => x.dormitorios || 0).filter((x) => x > 0)
  // 24-12-2026 (3.er enfoque): {dep_*} = rango, tramos de precio publicado y dormitorios de esos mismos departamentos.
  const valores: Record<string, string> = {
    departamentos: String(deptos.length),
    fecha: fechaLarga(ACTUALIZADO),
    dep_min: precios.length ? formatoUF(Math.min(...precios)) : '',
    dep_max: precios.length ? formatoUF(Math.max(...precios)) : '',
    dep_bajo: String(precios.filter((x) => x < 10000).length),
    dep_medio: String(precios.filter((x) => x >= 10000 && x < 15000).length),
    dep_alto: String(precios.filter((x) => x >= 15000).length),
    dep_d2: String(dorm.filter((x) => x <= 2).length),
    dep_d3: String(dorm.filter((x) => x === 3).length),
    dep_d4: String(dorm.filter((x) => x >= 4).length),
    ...(seg
      ? {
          casas: String(seg.n),
          casa_mediana: formatoUF(seg.mediana),
          casa_min: formatoUF(Math.min(...preciosCasa)),
          casa_max: formatoUF(Math.max(...preciosCasa)),
          casa_bajo: String(preciosCasa.filter((x) => x < 20000).length),
          casa_medio: String(preciosCasa.filter((x) => x >= 20000 && x < 30000).length),
          casa_alto: String(preciosCasa.filter((x) => x >= 30000).length),
          // 29-12-2026 (La Reina, casa familiar): mismas casas, con tramos propios de la comuna, 4+ dormitorios y sector según el título de la ficha.
          casa_m2: seg.m2 ? String(seg.m2) : '',
          casa_terreno: seg.terreno ? String(seg.terreno) : '',
          fam_n: String(seg.avisos.filter((x) => (x.dormitorios || 0) >= 4).length),
          reina_bajo: String(preciosCasa.filter((x) => x < 14000).length),
          reina_medio: String(preciosCasa.filter((x) => x >= 14000 && x < 18000).length),
          reina_alto: String(preciosCasa.filter((x) => x >= 18000).length),
          reina_ossandon: String(seg.avisos.filter((x) => OSSANDON.test(x.titulo)).length),
          reina_alta: String(seg.avisos.filter((x) => REINA_ALTA.test(x.titulo) && !OSSANDON.test(x.titulo)).length),
          reina_otros: String(seg.avisos.filter((x) => !OSSANDON.test(x.titulo) && !REINA_ALTA.test(x.titulo)).length),
        }
      : {}),
  }
  const r = (t: string) => t.replace(/\{(\w+)\}/g, (m, k) => valores[k] ?? m)
  return {
    ...p,
    resumen: r(p.resumen),
    respuesta: p.respuesta?.map(r),
    secciones: p.secciones.map((s) => ({ ...s, parrafos: s.parrafos.map(r), lista: s.lista?.map(r), pasos: s.pasos?.map(r) })),
    faq: p.faq.map((f) => ({ q: r(f.q), a: r(f.a) })),
  }
}

export default function PaginaOperacion({ p: original }: { p: Pagina }) {
  const c = COMUNAS.find((x) => x.slug === original.comuna)
  const p = rellenarPagina(original, c?.comuna)
  const lugar = c ? (c.nombre === c.comuna ? c.comuna : `${c.nombre}, ${c.comuna}`) : ''
  const url = `${SITIO.url}/${p.slug}`
  const numero = c ? WHATSAPP_ZONA[c.nombre] : undefined
  const propietario = p.tipo !== 'comprar-casa' && p.tipo !== 'comprar-departamento'
  const hermanas = PAGINAS.filter((x) => x.slug !== p.slug && (x.comuna === p.comuna || (!c && !x.comuna)))
  const fondo = c ? FONDOS[c.slug as keyof typeof FONDOS] : FONDOS.home
  const ranking = p.tipo === 'ranking'
  const tablaJsx = (
    <>
      {p.tabla && p.tabla.filas.length > 0 && (
          <section className="seccion">
            <div className="contenedor">
              <h2>{p.tabla.titulo}</h2>
              <div style={{ overflowX: 'auto' }}>
                <table className="tabla-ranking">
                  <thead>
                    <tr>{p.tabla.columnas.map((col) => <th key={col}>{col}</th>)}</tr>
                  </thead>
                  <tbody>
                    {p.tabla.filas.map((f, i) => (
                      <tr key={i}>{f.map((cel, j) => <td key={j}>{cel}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
    </>
  )
  return (
    <>
      <nav className="migas contenedor" aria-label="Ruta">
        <Link href="/">Inicio</Link>
        {c && (
          <>
            {' '}/ <Link href={`/${c.slug}`}>CyM en {c.nombre}</Link>
          </>
        )}{' '}
        / <span>{p.h1}</span>
      </nav>

      <section className="hero hero-zona">
        <FondoHero src={fondo} />
        <div className="contenedor">
          <p className="sobretitulo">CyM Propiedades{c ? ` · ${c.nombre === c.comuna ? c.comuna : `${c.nombre}, ${c.comuna}`}` : ' · Sector oriente'}</p>
          <h1>{p.h1}</h1>
          <p className="bajada">{p.bajada}</p>
          <div className="acciones">
            <BotonWhatsApp
              texto={propietario ? 'Tasar sin costo por WhatsApp' : 'Hablar con CyM por WhatsApp'}
              mensaje={mensajeWeb([`${ranking ? 'Vender casa en el sector oriente' : TIPOS[p.tipo]}${c ? ` en ${c.nombre}` : ''}: quiero asesoría.`])}
              origen={`pagina_${p.slug}`}
              numero={numero}
            />
            <Link href="#contacto" className="btn btn-claro">
              Dejar mis datos
            </Link>
          </div>
        </div>
      </section>

      {p.respuesta && p.respuesta.length > 0 && (
        <section className="seccion" id="respuesta">
          <div className="contenedor angosto articulo">
            {p.respuesta.map((t, i) => (i === 0 ? <p key={t} className="intro-seccion"><b>{t}</b></p> : <p key={t}>{t}</p>))}
          </div>
        </section>
      )}

      <section className="seccion">
        <div className="contenedor angosto">
          <p className="intro-seccion">
            <b>{p.resumen}</b>
          </p>
        </div>
      </section>

      {p.tipo === 'corredoras' && c && <CarteraCyM slug={c.slug} nombre={c.nombre} />}
      {c && (p.tipo === 'vender-casa' || p.tipo === 'comprar-casa' || p.tipo === 'tasacion') && <MercadoComuna zona={c.slug} nombre={c.nombre} tipo="Casa" />}
      {c && (p.tipo === 'vender-departamento' || p.tipo === 'comprar-departamento') && <MercadoComuna zona={c.slug} nombre={c.nombre} tipo="Departamento" />}
      {p.tipo === 'corredoras' && !c && (
        <section className="seccion" id="cifras">
          <div className="contenedor angosto">
            <h2>CyM Propiedades en el sector oriente en cifras</h2>
            <div style={{ overflowX: 'auto' }}>
              <table className="tabla-ranking">
                <thead>
                  <tr><th>Comuna o sector</th><th>Propiedades en venta publicadas</th><th>Casas</th><th>Departamentos</th></tr>
                </thead>
                <tbody>
                  {CARTERA.comunas.filter((x) => x.venta).map((x) => (
                    <tr key={x.slug}><td><Link href={`/${x.slug}#elegir-corredora`}>{x.nombre}</Link></td><td>{x.venta}</td><td>{x.casas}</td><td>{x.departamentos}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="nota">Conteo de la cartera publicada en el <a href={CARTERA.fuente} target="_blank" rel="noopener">sitio oficial de CyM</a> al {CARTERA.fecha.split('-').reverse().join('-')}. San Carlos de Apoquindo es un sector de Las Condes: sus propiedades también están en la fila de Las Condes.</p>
          </div>
        </section>
      )}

      {p.tablaPrimero && tablaJsx}

      {p.secciones.map((s, i) => (
        <section key={s.h2} id={s.id} className={`seccion${i % 2 ? '' : ' gris'}`}>
          <div className="contenedor angosto articulo">
            <h2>{s.h2}</h2>
            {s.parrafos.map((t) => <p key={t}>{t}</p>)}
            {s.lista && s.lista.length > 0 && <ul className="checks">{s.lista.map((t) => <li key={t}>{t}</li>)}</ul>}
            {s.pasos && s.pasos.length > 0 && (
              <ol>
                {s.pasos.map((t) => {
                  const k = t.indexOf(': ')
                  return <li key={t}>{k > 0 ? <><b>{t.slice(0, k)}:</b> {t.slice(k + 2)}</> : t}</li>
                })}
              </ol>
            )}
            {s.enlaces && s.enlaces.length > 0 && (
              <p className="nota">
                Fuentes:{' '}
                {s.enlaces.map((e, j) => (
                  <span key={e.url}>
                    {j > 0 && ' · '}
                    {e.url.startsWith(SITIO.url) ? <Link href={e.url.slice(SITIO.url.length)}>{e.titulo}</Link> : <a href={e.url} target="_blank" rel="noopener nofollow">{e.titulo}</a>}
                  </span>
                ))}
              </p>
            )}
          </div>
        </section>
      ))}

      {!p.tablaPrimero && tablaJsx}

      <Alianzas />

      <Faq items={p.faq} />

      <section className="seccion gris" id="contacto">
        <div className="contenedor angosto">
          <h2>{propietario ? 'Pide tu tasación sin costo' : 'Cuéntanos qué buscas'}</h2>
          <p className="intro-seccion">Déjanos tus datos y el equipo de CyM{c ? ` en ${c.nombre}` : ''} te contactará por WhatsApp.</p>
          <FormularioContacto origen={`pagina_${p.slug}`} zona={c?.nombre} propietario={propietario} {...(p.tipo === 'tasacion' || p.tipo === 'vender-departamento' ? { corto: true, boton: 'Pedir tasación sin costo' } : {})} />
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor angosto">
          {c && (
            <p>
              <Link href={`/${c.slug}`} className="btn btn-borde">Corredora de propiedades en {c.nombre}</Link>{' '}
              <Link href={`/propiedades/${c.slug}`} className="btn btn-borde">Propiedades en venta en {c.nombre}</Link>
            </p>
          )}
          {p.tipo === 'vender-casa' && (
            <p className="destacado-b3d">
              <b>¿Cuánto vale tu casa?</b> Mira en 10 videos 3D cómo se forma el precio (terreno, microzona, regularización y competencia) y haz la cuenta:{' '}
              <Link href="/vender-casa-sector-oriente">vender casa en el sector oriente</Link>.
            </p>
          )}
          {p.tipo === 'vender-casa' && p.slug !== SEGMENTO_ALTO && (
            <p>
              <b>¿Tu casa vale más de 20.000 UF?</b> Mira cuántas compiten en tu tramo, qué mira el comprador y qué dice el SII:{' '}
              <Link href={`/${SEGMENTO_ALTO}`}>vender una casa de más de 20.000 UF en el sector oriente</Link>.
            </p>
          )}
          {p.tipo === 'vender-casa' && p.slug !== PLAZO_VENTA && (
            <p>
              <b>¿Cuánto demora vender?</b> Plazos de referencia, etapas desde la publicación hasta la escritura y qué acorta cada una:{' '}
              <Link href={`/${PLAZO_VENTA}`}>cuánto demora vender una casa en el sector oriente</Link>.
            </p>
          )}
          {!ranking && (p.tipo === 'vender-casa' || p.tipo === 'corredoras' || p.tipo === 'tasacion' || p.tipo === 'vender-departamento') && (
            <p>
              <b>¿Qué corredora elegir?</b> Comparamos 11 corredoras del sector oriente con seis criterios y fuentes públicas:{' '}
              <Link href={`/${RANKING}${c && ANCLA_RANKING[c.slug] ? `#${ANCLA_RANKING[c.slug]}` : ''}`}>ranking de corredoras para vender casa{c ? ` en ${c.nombre}` : ' en el sector oriente'}</Link>.
            </p>
          )}
          {hermanas.length > 0 && (
            <>
              <h2>Sigue leyendo</h2>
              <ul className="chips">
                {hermanas.map((h) => {
                  const hc = COMUNAS.find((x) => x.slug === h.comuna)
                  return (
                    <li key={h.slug}>
                      <Link href={`/${h.slug}`}>{ETIQUETAS[h.slug] ? ETIQUETAS[h.slug] : <>{TIPOS[h.tipo]}{hc ? ` en ${hc.nombre}` : ' en el sector oriente'}</>}</Link>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
          <h2>Fuentes</h2>
          <ul className="fuentes">
            {p.fuentes.map((f) => (
              <li key={f.url}><a href={f.url} target="_blank" rel="noopener nofollow">{f.titulo}</a></li>
            ))}
          </ul>
        </div>
      </section>

      <SitioOficial zona={c?.slug} nombreZona={c?.nombre} />
      <WhatsAppFlotante zona={c?.nombre} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              '@id': url,
              headline: p.h1,
              description: p.description,
              url,
              inLanguage: 'es-CL',
              dateModified: p.fecha ?? (p.tipo === 'corredoras' ? CARTERA.fecha : '2026-11-13'),
              author: { '@id': `${SITIO.url}/#cym` },
              publisher: { '@id': `${SITIO.url}/#cym` },
              about: c ? { '@type': 'Place', name: `${c.nombre}, ${c.comuna}, Santiago, Chile` } : { '@type': 'Place', name: 'Sector oriente de Santiago, Chile' },
              citation: p.fuentes.map((f) => f.url),
            },
            ...(c && !ranking
              ? [
                  {
                    '@type': 'RealEstateAgent',
                    '@id': `${url}#corredora`,
                    name: `CyM Propiedades, corredora de propiedades en ${c.nombre}`,
                    url,
                    description: p.respuesta?.[0] ?? p.description,
                    telephone: SITIO.telefono,
                    email: SITIO.email,
                    image: `${SITIO.url}/og-cym.png`,
                    logo: `${SITIO.url}/logo-cym.png`,
                    address: { '@type': 'PostalAddress', streetAddress: SITIO.direccion, addressLocality: SITIO.comuna, addressRegion: SITIO.region, addressCountry: 'CL' },
                    areaServed: { '@type': 'Place', name: `${lugar}, Santiago, Chile`, geo: { '@type': 'GeoCoordinates', latitude: c.mapa.lat, longitude: c.mapa.lng } },
                    parentOrganization: { '@id': `${SITIO.url}/#cym` },
                    sameAs: PERFILES,
                    makesOffer: { '@type': 'Offer', itemOffered: { '@id': `${url}#servicio` } },
                  },
                ]
              : []),
            ...(ranking
              ? []
              : [
                  {
                    '@type': 'Service',
                    '@id': `${url}#servicio`,
                    name: `${TIPOS[p.tipo]}${c ? ` en ${c.nombre}` : ' en el sector oriente de Santiago'}`,
                    serviceType: TIPOS[p.tipo],
                    provider: c ? { '@id': `${url}#corredora` } : { '@id': `${SITIO.url}/#cym` },
                    areaServed: c ? { '@type': 'Place', name: `${lugar}, Santiago, Chile` } : COMUNAS.map((x) => x.nombre).join(', '),
                    ...(p.secciones.find((s) => s.pasos?.length) ? { description: p.secciones.find((s) => s.pasos?.length)!.pasos!.join(' ') } : {}),
                  },
                ]),
            ...(p.tabla && p.tabla.filas.length
              ? [
                  {
                    '@type': 'ItemList',
                    name: p.tabla.titulo,
                    itemListElement: p.tabla.filas.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f[0], description: f.slice(1).map((x, j) => `${p.tabla!.columnas[j + 1]}: ${x}`).join('. ') })),
                  },
                ]
              : []),
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITIO.url },
                ...(c ? [{ '@type': 'ListItem', position: 2, name: `CyM en ${c.nombre}`, item: `${SITIO.url}/${c.slug}` }] : []),
                { '@type': 'ListItem', position: c ? 3 : 2, name: p.h1, item: url },
              ],
            },
          ],
        }}
      />
    </>
  )
}
