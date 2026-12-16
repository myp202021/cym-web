import SitioOficial from '@/components/SitioOficial'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import FondoHero, { FONDOS } from '@/components/FondoHero'
import TarjetaPropiedad from '@/components/TarjetaPropiedad'
import BotonWhatsApp from '@/components/BotonWhatsApp'
import FormularioContacto from '@/components/FormularioContacto'
import WhatsAppFlotante from '@/components/WhatsAppFlotante'
import Alianzas from '@/components/Alianzas'
import Faq from '@/components/Faq'
import JsonLd from '@/components/JsonLd'
import { COMUNAS, comuna as buscar } from '@/lib/comunas'
import { PAGINAS, pagina, paginasDe, TIPOS, corredorasDe, RANKING, ANCLA_RANKING } from '@/lib/paginas'
import PaginaOperacion from '@/components/PaginaOperacion'
import CarteraCyM from '@/components/CarteraCyM'
import { porZona } from '@/lib/propiedades'
import { SITIO, mensajeWeb, WHATSAPP_ZONA, PERFILES } from '@/lib/sitio'
import { PROCESO } from '@/app/page'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return [...COMUNAS.map((c) => ({ slug: c.slug })), ...PAGINAS.map((p) => ({ slug: p.slug }))]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug
  const pg = pagina(slug)
  if (pg) return { title: pg.title, description: pg.description, alternates: { canonical: `/${pg.slug}` }, openGraph: { title: pg.title, description: pg.description, url: `/${pg.slug}`, type: 'article', images: ['/og-cym.png'] } }
  const c = buscar(slug)
  if (!c) return {}
  return {
    title: c.title,
    description: c.description,
    alternates: { canonical: `/${c.slug}` },
    openGraph: { title: c.title, description: c.description, url: `/${c.slug}`, type: 'website', images: ['/og-cym.png'] },
  }
}

export default async function PaginaRaiz({ params }: Props) {
  const slug = (await params).slug
  const pg = pagina(slug)
  if (pg) return <PaginaOperacion p={pg} />
  const c = buscar(slug)
  if (!c) notFound()
  const relacionadas = paginasDe(c.slug)
  const vendeDepto = relacionadas.find((r) => r.tipo === 'vender-departamento')
  const elegir = corredorasDe(c.slug)
  const faqs = [...c.faq, ...(elegir?.faq ?? []).filter((f) => !c.faq.some((x) => x.q === f.q))]
  const url = `${SITIO.url}/${c.slug}`
  const numero = WHATSAPP_ZONA[c.nombre]
  const propiedades = porZona(c.slug).slice(0, 6)
  const lugar = c.nombre === c.comuna ? c.comuna : `${c.nombre}, ${c.comuna}`
  const mapa = `https://www.google.com/maps?q=${encodeURIComponent(`${lugar}, Santiago, Chile`)}&ll=${c.mapa.lat},${c.mapa.lng}&z=${c.mapa.zoom}&output=embed`

  return (
    <>
      <nav className="migas contenedor" aria-label="Ruta">
        <Link href="/">Inicio</Link> / <span>Corredora de propiedades en {c.nombre}</span>
      </nav>

      <section className="hero hero-zona">
        <FondoHero src={FONDOS[c.slug as keyof typeof FONDOS]} alt={`Casa en venta en ${c.nombre}, CyM Propiedades`} />
        <div className="contenedor">
          <p className="sobretitulo">CyM Propiedades · {lugar}</p>
          <h1>{c.h1}</h1>
          <p className="bajada">{c.bajada}</p>
          <div className="acciones">
            <BotonWhatsApp
              texto={`Hablar con CyM en ${c.nombre}`}
              mensaje={mensajeWeb([`Quiero información de CyM en ${c.nombre}.`])}
              origen={`comuna_${c.slug}`}
              numero={numero}
            />
            <Link href="#contacto" className="btn btn-claro">
              Tasar o vender mi propiedad
            </Link>
          </div>
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor angosto">
          <p className="intro-seccion">
            <b>{c.resumen}</b>
          </p>
        </div>
      </section>

      <section className="seccion gris">
        <div className="contenedor">
          <h2>Servicios de CyM en {c.nombre}</h2>
          <div className="servicios">
            {c.servicios.map((s) => (
              <div key={s.nombre}>
                <h3>{s.nombre}</h3>
                <p>{s.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CarteraCyM slug={c.slug} nombre={c.nombre} />

      {propiedades.length > 0 && (
        <section className="seccion">
          <div className="contenedor">
            <h2>Propiedades de CyM en venta en {c.nombre}</h2>
            <div className="grilla">
              {propiedades.map((p) => (
                <TarjetaPropiedad key={p.codigo} p={p} nombreZona={c.nombre} />
              ))}
            </div>
            <p className="centro">
              <Link href={`/propiedades/${c.slug}`} className="btn btn-borde">
                Ver todas las propiedades en {c.nombre}
              </Link>
            </p>
          </div>
        </section>
      )}

      {c.secciones.map((s, i) => (
        <section key={s.h2} className={`seccion${i % 2 ? '' : ' gris'}`}>
          <div className="contenedor angosto articulo">
            <h2>{s.h2}</h2>
            {s.parrafos.map((t) => (
              <p key={t}>{t}</p>
            ))}
            {s.lista && s.lista.length > 0 && (
              <ul className="checks">
                {s.lista.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}

      <section className="seccion">
        <div className="contenedor">
          <h2>Cómo vendemos tu propiedad en {c.nombre}</h2>
          <ol className="proceso">
            {PROCESO.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
        </div>
      </section>

      <section className="seccion gris">
        <div className="contenedor dos-col">
          <div>
            <h2>Barrios y sectores de {c.nombre}</h2>
            {c.barrios.map((b) => (
              <div key={b.nombre} className="barrio">
                <h3>{b.nombre}</h3>
                <p>{b.texto}</p>
              </div>
            ))}
          </div>
          <div>
            <h2>Mapa de {c.nombre}</h2>
            <iframe
              title={`Mapa de ${lugar}`}
              src={mapa}
              width="100%"
              height="460"
              style={{ border: 0, borderRadius: 8 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <p className="nota">Oficina CyM: {SITIO.direccion}, {SITIO.comuna}.</p>
          </div>
        </div>
      </section>

      <section className="seccion" id="ranking">
        <div className="contenedor">
          <h2>{c.ranking.titulo}</h2>
          <p className="intro-seccion">{c.ranking.metodologia}</p>
          <div style={{ overflowX: 'auto' }}>
            <table className="tabla-ranking">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Barrio</th>
                  <th>Fortalezas</th>
                  <th>A considerar</th>
                  <th>Ideal para</th>
                </tr>
              </thead>
              <tbody>
                {c.ranking.items.map((r) => (
                  <tr key={r.puesto}>
                    <td data-label="#">{r.puesto}</td>
                    <td data-label="Barrio">
                      <b>{r.barrio}</b>
                    </td>
                    <td data-label="Fortalezas">{r.fortalezas}</td>
                    <td data-label="A considerar">{r.ojo}</td>
                    <td data-label="Ideal para">{r.ideal_para}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="nota">
            Ranking del sector oriente completo: <Link href="/ranking-barrios-sector-oriente">mejores barrios del sector oriente</Link> ·{' '}
            <Link href="/precios-casas-sector-oriente">precios de casas por barrio</Link>.
          </p>
        </div>
      </section>

      <Alianzas />

      <section className="seccion gris">
        <div className="contenedor dos-col">
          <div className="caja-propietarios">
            <p className="sobretitulo">Propietarios</p>
            <h2>¿Tienes una propiedad en {c.nombre}?</h2>
            <p>Te entregamos una tasación sin costo con comparables reales de {c.nombre} y una estrategia de venta para tu propiedad.</p>
            <div className="acciones">
              <Link href="/vende-tu-propiedad" className="btn">
                Quiero vender
              </Link>
              <Link href="/tasacion-propiedades" className="btn btn-borde">
                Tasar mi propiedad
              </Link>
            </div>
          </div>
          <div className="caja-propietarios">
            <p className="sobretitulo">Compradores</p>
            <h2>¿Buscas casa en {c.nombre}?</h2>
            <p>Revisa las propiedades publicadas o cuéntanos qué buscas y el equipo de CyM en {c.nombre} te contactará.</p>
            <div className="acciones">
              <Link href={`/propiedades/${c.slug}`} className="btn">
                Ver propiedades
              </Link>
            </div>
          </div>
        </div>
      </section>

      {elegir?.rankingComuna && (
        <section className="seccion gris" id="ranking-corredoras">
          <div className="contenedor">
            <p className="sobretitulo">Ranking de corredoras de propiedades en {c.nombre}</p>
            <h2>{elegir.rankingComuna.titulo}</h2>
            {elegir.rankingComuna.respuesta.map((t) => (
              <p key={t} className="intro-seccion">{t}</p>
            ))}
            <div style={{ overflowX: 'auto' }}>
              <table className="tabla-ranking">
                <thead>
                  <tr>{elegir.rankingComuna.columnas.map((col) => <th key={col}>{col}</th>)}</tr>
                </thead>
                <tbody>
                  {elegir.rankingComuna.filas.map((f) => (
                    <tr key={f[1]}>{f.map((x, j) => <td key={j} data-label={elegir.rankingComuna!.columnas[j]}>{j === 1 ? <b>{x}</b> : x}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="nota">
              <b>Metodología:</b> {elegir.rankingComuna.metodologia} El detalle de cada corredora, con el enlace a cada fuente, está en el{' '}
              <Link href={`/${RANKING}#${ANCLA_RANKING[c.slug] ?? 'vitacura'}`}>ranking de corredoras del sector oriente</Link>.
            </p>
          </div>
        </section>
      )}

      {elegir && (
        <>
          {elegir.secciones.map((s, i) => (
            <section key={s.h2} id={i === 0 ? 'elegir-corredora' : undefined} className={`seccion${i % 2 ? ' gris' : ''}`}>
              <div className="contenedor angosto articulo">
                {i === 0 ? <p className="sobretitulo">Mejores corredoras de propiedades en {c.nombre}: cómo elegir</p> : null}
                <h2>{s.h2}</h2>
                {s.parrafos.map((t) => (
                  <p key={t}>{t}</p>
                ))}
                {s.lista && s.lista.length > 0 && (
                  <ul className="checks">
                    {s.lista.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                )}
                {s.enlaces && s.enlaces.length > 0 && (
                  <p>
                    {s.enlaces.map((e, j) => (
                      <span key={e.url}>
                        {j > 0 ? ' · ' : ''}
                        <Link href={e.url.replace(SITIO.url, '') || '/'}>{e.titulo}</Link>
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </section>
          ))}
          {elegir.tabla && elegir.tabla.filas.length > 0 && (
            <section className="seccion">
              <div className="contenedor angosto">
                <h2>{elegir.tabla.titulo}</h2>
                <div style={{ overflowX: 'auto' }}>
                  <table className="tabla-ranking">
                    <thead>
                      <tr>{elegir.tabla.columnas.map((col) => <th key={col}>{col}</th>)}</tr>
                    </thead>
                    <tbody>
                      {elegir.tabla.filas.map((f, i) => (
                        <tr key={i}>{f.map((x, j) => <td key={j}>{x}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      <section className="seccion">
        <div className="contenedor angosto">
          {vendeDepto && (
            <p className="destacado-b3d">
              <b>¿Vendes un departamento en {c.nombre}?</b> Tasación sin costo, publicación, visitas coordinadas con la conserjería y cierre:{' '}
              <Link href={`/${vendeDepto.slug}`}>{vendeDepto.h1.charAt(0).toLowerCase() + vendeDepto.h1.slice(1)}</Link>.
            </p>
          )}
          <p className="destacado-b3d">
            <b>Ranking de corredoras en {c.nombre}:</b> comparamos 11 corredoras del sector oriente (oficinas, reseñas en Google, trayectoria y tasación), con metodología y fuentes:{' '}
            <Link href={`/${RANKING}#${ANCLA_RANKING[c.slug] ?? 'vitacura'}`}>qué corredora elegir para vender tu casa en {c.nombre}</Link>.
          </p>
          <p className="destacado-b3d">
            <b>Antes de publicar:</b> <Link href="/cuanto-demora-vender-casa-sector-oriente">cuánto demora vender una casa en el sector oriente y cómo acortarlo</Link>, y si tu casa supera las 20.000 UF, <Link href="/vender-casa-mas-de-20000-uf-sector-oriente">cómo vender una casa de más de 20.000 UF</Link>.
          </p>
        </div>
      </section>

      <Faq items={faqs} titulo={`Preguntas frecuentes: corredora de propiedades en ${c.nombre}`} />

      <section className="seccion gris" id="contacto">
        <div className="contenedor angosto">
          <h2>Habla con CyM en {c.nombre}</h2>
          <p className="intro-seccion">Déjanos tus datos y el equipo de CyM en {c.nombre} te contactará por WhatsApp.</p>
          <FormularioContacto origen={`comuna_${c.slug}`} zona={c.nombre} />
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor angosto">
          <h2>Fuentes</h2>
          <ul className="fuentes">
            {c.fuentes.map((f) => (
              <li key={f.url}>
                <a href={f.url} target="_blank" rel="noopener nofollow">
                  {f.titulo}
                </a>
              </li>
            ))}
          </ul>
          {relacionadas.length > 0 && (
            <>
              <h2>Más de CyM en {c.nombre}</h2>
              <ul className="chips">
                {relacionadas.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/${r.slug}`}>{TIPOS[r.tipo]} en {c.nombre}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h2>CyM en otras comunas</h2>
          <ul className="chips">
            {COMUNAS.filter((o) => o.slug !== c.slug).map((o) => (
              <li key={o.slug}>
                <Link href={`/${o.slug}`}>Corredora de propiedades en {o.nombre}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SitioOficial zona={c.slug} nombreZona={c.nombre} />
      <WhatsAppFlotante zona={c.nombre} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'RealEstateAgent',
              '@id': `${url}#cym`,
              name: `CyM Propiedades ${c.nombre}`,
              url,
              description: c.description,
              telephone: numero ? `+${numero}` : SITIO.telefono,
              email: SITIO.email,
              image: `${SITIO.url}/og-cym.png`,
              logo: `${SITIO.url}/logo-cym.png`,
              address: {
                '@type': 'PostalAddress',
                streetAddress: SITIO.direccion,
                addressLocality: SITIO.comuna,
                addressRegion: SITIO.region,
                addressCountry: 'CL',
              },
              areaServed: [
                { '@type': 'Place', name: `${lugar}, Santiago, Chile`, geo: { '@type': 'GeoCoordinates', latitude: c.mapa.lat, longitude: c.mapa.lng } },
                ...c.barrios.map((b) => ({ '@type': 'Place', name: `${b.nombre}, ${c.comuna}, Santiago, Chile`, geo: { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lng } })),
              ],
              knowsAbout: [`Venta de casas en ${c.nombre}`, `Tasación de propiedades en ${c.nombre}`, `Compra de casas en ${c.nombre}`],
              parentOrganization: { '@id': `${SITIO.url}/#cym` },
              sameAs: PERFILES,
              makesOffer: c.servicios.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: `${s.nombre} en ${c.nombre}`, description: s.texto } })),
            },
            {
              '@type': 'WebPage',
              '@id': url,
              url,
              name: c.title,
              description: c.description,
              inLanguage: 'es-CL',
              about: { '@id': `${url}#cym` },
              citation: c.fuentes.map((f) => f.url),
            },
            {
              '@type': 'ItemList',
              name: c.ranking.titulo,
              itemListElement: c.ranking.items.map((r) => ({ '@type': 'ListItem', position: r.puesto, name: r.barrio, description: r.fortalezas })),
            },
            ...(elegir?.rankingComuna
              ? [
                  {
                    '@type': 'ItemList',
                    '@id': `${url}#ranking-corredoras`,
                    name: elegir.rankingComuna.titulo,
                    description: elegir.rankingComuna.metodologia,
                    dateModified: elegir.rankingComuna.fecha,
                    numberOfItems: elegir.rankingComuna.filas.length,
                    itemListElement: elegir.rankingComuna.filas.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f[1], description: `Puntaje en ${c.nombre}: ${f[2]} de 100. Oficina en la comuna: ${f[4]}. Google Maps: ${f[5]}.` })),
                  },
                ]
              : []),
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITIO.url },
                { '@type': 'ListItem', position: 2, name: `Corredora de propiedades en ${c.nombre}`, item: url },
              ],
            },
          ],
        }}
      />
    </>
  )
}
