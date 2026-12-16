import SitioOficial from '@/components/SitioOficial'
import { faqFicha } from '@/lib/faqs'
import Faq from '@/components/Faq'
import WhatsAppFlotante from '@/components/WhatsAppFlotante'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import type { Metadata } from 'next'
import BotonWhatsApp from '@/components/BotonWhatsApp'
import FormularioContacto from '@/components/FormularioContacto'
import TarjetaPropiedad from '@/components/TarjetaPropiedad'
import JsonLd from '@/components/JsonLd'
import { PROPIEDADES, porCodigo, porZona, titulo, uf, zonaAgente, numeroPropiedad, sinOptimizar, zonaOComuna as buscarZona } from '@/lib/propiedades'
import { SITIO, mensajeWeb } from '@/lib/sitio'

type Props = { params: Promise<{ zona: string; codigo: string }> }

export function generateStaticParams() {
  return PROPIEDADES.map((p) => ({ zona: p.zona, codigo: p.codigo }))
}

function primeraQueCabe(max: number, opciones: string[]) {
  return opciones.find((o) => o.length <= max) || opciones[opciones.length - 1]
}

function datosPagina(zonaSlug: string, codigo: string) {
  const p = porCodigo(codigo)
  const z = buscarZona(zonaSlug)
  if (!p || !z || p.zona !== z.slug) return null
  const lugar = p.sector ? `${p.sector}, ${p.comuna}` : p.comuna
  const zonaTxt = p.sector || z.nombre
  const m2 = p.m2_construidos ? ` de ${p.m2_construidos} m²` : ''
  const h1 = `${p.tipo}${m2} en venta en ${zonaTxt}`
  // Título y descripción dentro de 60 y 155 caracteres (16-12-2026): se prueba de la forma más completa a la más corta.
  const title = primeraQueCabe(60, [
    `${p.tipo} en venta en ${zonaTxt}, ${p.precio} · Cód. ${p.codigo} | CyM`,
    `${p.tipo} en ${zonaTxt}, ${p.precio} · Cód. ${p.codigo} | CyM`,
    `${p.tipo} en ${zonaTxt}, ${p.precio} · ${p.codigo} | CyM`,
    `${p.tipo} en ${zonaTxt}, ${p.precio} | CyM`,
  ])
  const desc0 = [
    `${p.tipo}${m2}`,
    p.m2_terreno ? ` en terreno de ${p.m2_terreno} m²` : '',
    p.dormitorios ? ` con ${p.dormitorios} dormitorios${p.banos ? ` y ${p.banos} baños` : ''}` : '',
    ` en ${zonaTxt}${p.sector || z.nombre !== z.comuna ? `, ${p.comuna}` : ""}. ${p.precio}.`,
  ].join('')
  const description = primeraQueCabe(155, [`${desc0} Agenda tu visita con CyM Propiedades.`, `${desc0} Agenda tu visita con CyM.`, desc0, desc0.slice(0, 152).replace(/\s+\S*$/, '') + '…'])
  return { p, z, lugar, title, description, h1 }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { zona, codigo } = await params
  const d = datosPagina(zona, codigo)
  if (!d) return {}
  const ruta = `/propiedades/${d.z.slug}/${d.p.codigo}`
  return {
    title: d.title,
    description: d.description,
    alternates: { canonical: ruta },
    openGraph: { title: d.title, description: d.description, url: ruta, images: d.p.fotos.slice(0, 1) },
  }
}

export default async function PaginaPropiedad({ params }: Props) {
  const { zona, codigo } = await params
  const d = datosPagina(zona, codigo)
  // Propiedad que salió de campaña: lleva a la página de su zona (o a la portada) en vez de un 404.
  if (!d) redirect(buscarZona(zona) ? `/propiedades/${zona}` : '/')
  const { p, z, lugar } = d
  const url = `${SITIO.url}/propiedades/${z.slug}/${p.codigo}`
  const tipoArt = p.tipo === 'Casa' ? 'la casa' : 'el departamento'
  const mensaje = mensajeWeb([`Me interesa ${tipoArt} código ${p.codigo} en ${zonaAgente(p, z.nombre)}.`])
  const relacionadas = porZona(z.slug)
    .filter((x) => x.codigo !== p.codigo)
    .slice(0, 3)
  const precioUF = uf(p.precio)

  return (
    <>
      <nav className="migas contenedor" aria-label="Ruta">
        <Link href="/">Inicio</Link> / <Link href={`/propiedades/${z.slug}`}>Propiedades en {z.nombre}</Link> / <span>Código {p.codigo}</span>
      </nav>

      <section className="seccion ficha">
        <div className="contenedor ficha-grid">
          <div>
            <div className="galeria">
              {p.fotos.slice(0, 7).map((f, i) => (
                <div key={f} className={i === 0 ? 'foto principal' : 'foto'}>
                  <Image src={f} alt={`${titulo(p)}, foto ${i + 1}`} fill sizes={i === 0 ? '(max-width: 900px) 100vw, 760px' : '250px'} priority={i === 0} unoptimized={sinOptimizar(p)} />
                </div>
              ))}
            </div>
            <h2>Descripción</h2>
            {p.descripcion.split('\n').map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>

          <aside className="ficha-lateral">
            <p className="sobretitulo">
              {p.tipo} en {p.operacion.toLowerCase()} · {lugar}
            </p>
            <h1>{d.h1}</h1>
            <p className="bajada-ficha">{titulo(p)}</p>
            <p className="precio grande">{p.precio}</p>
            <dl className="atributos">
              <div>
                <dt>Código</dt>
                <dd>{p.codigo}</dd>
              </div>
              {p.dormitorios ? (
                <div>
                  <dt>Dormitorios</dt>
                  <dd>{p.dormitorios}</dd>
                </div>
              ) : null}
              {p.banos ? (
                <div>
                  <dt>Baños</dt>
                  <dd>{p.banos}</dd>
                </div>
              ) : null}
              {p.m2_construidos ? (
                <div>
                  <dt>Construidos</dt>
                  <dd>{p.m2_construidos} m²</dd>
                </div>
              ) : null}
              {p.m2_terreno ? (
                <div>
                  <dt>Terreno</dt>
                  <dd>{p.m2_terreno} m²</dd>
                </div>
              ) : null}
            </dl>
            <BotonWhatsApp texto="Cotizar por WhatsApp" mensaje={mensaje} origen={`ficha_${p.codigo}`} className="btn btn-wa ancho" numero={numeroPropiedad(p)} />
            <a className="btn btn-borde ancho" href={SITIO.telefonoHref}>
              Llamar {SITIO.telefono}
            </a>
            <p className="nota">
              Ficha oficial:{' '}
              <a href={p.url_ficha} target="_blank" rel="noopener">
                cympropiedades.cl
              </a>
            </p>
          </aside>
        </div>
      </section>

      <section className="seccion gris" id="contacto">
        <div className="contenedor angosto">
          <h2>¿Te interesa esta propiedad?</h2>
          <p className="intro-seccion">Déjanos tus datos y el corredor de {z.nombre} te enviará la información completa y coordinará la visita.</p>
          <FormularioContacto origen={`ficha_${p.codigo}`} zona={zonaAgente(p, z.nombre)} codigo={p.codigo} />
        </div>
      </section>

      {relacionadas.length > 0 && (
        <section className="seccion">
          <div className="contenedor">
            <h2>Otras propiedades en {z.nombre}</h2>
            <div className="grilla">
              {relacionadas.map((x) => (
                <TarjetaPropiedad key={x.codigo} p={x} nombreZona={z.nombre} />
              ))}
            </div>
            <p className="centro">
              <Link href={`/propiedades/${z.slug}`} className="btn btn-borde">
                Ver todas las propiedades en {z.nombre}
              </Link>
            </p>
          </div>
        </section>
      )}

      <SitioOficial codigo={p.codigo} />
      <WhatsAppFlotante zona={z.nombre} propiedad={{ codigo: p.codigo, tipo: p.tipo, zona: z.nombre }} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': p.tipo === 'Casa' ? 'SingleFamilyResidence' : p.tipo === 'Departamento' ? 'Apartment' : 'Place',
              '@id': `${url}#inmueble`,
              name: titulo(p),
              url,
              image: p.fotos.slice(0, 6),
              description: p.descripcion.slice(0, 500),
              ...(p.dormitorios ? { numberOfBedrooms: p.dormitorios, numberOfRooms: p.dormitorios } : {}),
              ...(p.banos ? { numberOfBathroomsTotal: p.banos } : {}),
              ...(p.m2_construidos ? { floorSize: { '@type': 'QuantitativeValue', value: Number(p.m2_construidos.replace(',', '.')), unitCode: 'MTK' } } : {}),
              address: { '@type': 'PostalAddress', addressLocality: p.comuna, addressRegion: SITIO.region, addressCountry: 'CL' },
            },
            {
              '@type': 'RealEstateListing',
              url,
              name: d.title,
              description: d.description,
              image: p.fotos[0],
              about: { '@id': `${url}#inmueble` },
              provider: { '@id': `${SITIO.url}/#cym` },
              ...(isNaN(precioUF)
                ? {}
                : {
                    offers: {
                      '@type': 'Offer',
                      price: precioUF,
                      priceCurrency: 'CLF',
                      availability: 'https://schema.org/InStock',
                      businessFunction: 'http://purl.org/goodrelations/v1#Sell',
                      seller: { '@id': `${SITIO.url}/#cym` },
                    },
                  }),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITIO.url },
                { '@type': 'ListItem', position: 2, name: `Propiedades en ${z.nombre}`, item: `${SITIO.url}/propiedades/${z.slug}` },
                { '@type': 'ListItem', position: 3, name: `Código ${p.codigo}`, item: url },
              ],
            },
          ],
        }}
      />
      <Faq items={faqFicha(p, z.nombre)} titulo="Preguntas frecuentes" />
    </>
  )
}
