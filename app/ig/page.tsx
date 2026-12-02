// Página que se abre desde el enlace del perfil de Instagram de CyM (@cym_propiedades). 1-12-2026.
// Diseño: maqueta cym-maqueta-ig.vercel.app (rojo #C0121B, grafito, crema, Cormorant Garamond + Inter).
// Destacadas y conteos: catálogo publicado en cympropiedades.cl (lib/ig.ts), renovado cada día por catalogo-cym.yml.
import type { Metadata, Viewport } from 'next'
import Image from 'next/image'
import { Cormorant_Garamond, Inter } from 'next/font/google'
import IgCabecera, { BotonWA, BotonLlamar } from '@/components/IgCabecera'
import FormularioContacto from '@/components/FormularioContacto'
import { destacadas, SEGMENTOS, SUGERENCIAS, listadoOficial } from '@/lib/ig'
import { SITIO } from '@/lib/sitio'
import './ig.css'

const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['600', '700'], display: 'swap', variable: '--ig-serif' })
const sans = Inter({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--ig-sans' })

export const metadata: Metadata = {
  title: 'Casas en venta y tasación en el sector oriente | CyM Propiedades',
  description:
    'Casas y departamentos en venta en Vitacura, Lo Barnechea, Las Condes y San Carlos de Apoquindo. ¿Cuánto vale tu casa? Tasación sin costo con CyM. Escríbenos por WhatsApp.',
  alternates: { canonical: '/ig' },
  // Página de entrada desde Instagram: no compite con la portada en Google.
  robots: { index: false, follow: true },
  openGraph: {
    title: 'CyM Propiedades · Casas en venta y tasación',
    description: 'Casas en Vitacura, Lo Barnechea y Las Condes. Tasación sin costo.',
    url: '/ig',
    images: [{ url: '/ig/og-ig.jpg', width: 1200, height: 630, alt: 'Casa con piscina en venta, CyM Propiedades' }],
  },
}

export const viewport: Viewport = { themeColor: '#FFFFFF', width: 'device-width', initialScale: 1 }

const miles = (n?: string) => (n ? Number(n).toLocaleString('es-CL') : '')

export default function PaginaInstagram() {
  const lista = destacadas(8)
  return (
    <div className={`igp ${serif.variable} ${sans.variable}`} id="inicio">
      <IgCabecera sugerencias={SUGERENCIAS} />

      <section className="ig-hero">
        <Image src="/ig/hero-6054.webp" alt="Casa con jardín y piscina en Lo Barnechea, publicada por CyM Propiedades" fill priority sizes="(max-width: 720px) 100vw, 720px" quality={70} />
        <div className="ig-hero-texto">
          <h1>Casas en venta en el sector oriente</h1>
          <p>Vitacura · Lo Barnechea · Las Condes · La Reina</p>
        </div>
      </section>

      <nav className="ig-chips" aria-label="Buscar por segmento">
        {SEGMENTOS.map((s) => (
          <a key={s.texto} href={s.href}>
            {s.texto}
          </a>
        ))}
      </nav>

      <div className="ig-acciones">
        <BotonWA texto="Escríbenos por WhatsApp" origen="ig_inicio" />
        <BotonLlamar origen="ig_inicio" />
      </div>

      <section aria-labelledby="dest">
        <div className="ig-sec">
          <h2 id="dest">Destacadas</h2>
          <a href={listadoOficial()}>Ver todas →</a>
        </div>
        <div className="ig-cards">
          {lista.map((p) => (
            <a key={p.codigo} className="ig-card" href={p.url_ficha}>
              <span className="ig-ph">
                <Image src={p.fotos[0]} alt={`${p.tipo} en venta en ${p.sector}, código ${p.codigo}`} fill sizes="232px" quality={65} />
                <b>{p.tipo}</b>
              </span>
              <span className="ig-in">
                <span className="ig-uf">{p.precio}</span>
                <span className="ig-t">
                  {p.tipo} · {p.sector}
                </span>
                <span className="ig-d">
                  {[
                    p.dormitorios ? `${p.dormitorios} dorm.` : '',
                    p.banos ? `${p.banos} baños` : '',
                    p.m2_construidos ? `${miles(p.m2_construidos)} m²` : '',
                    p.m2_terreno ? `${miles(p.m2_terreno)} m² terreno` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <span className="ig-cod">Código {p.codigo}</span>
              </span>
            </a>
          ))}
        </div>
        <p className="ig-nota">Tomadas del listado de cympropiedades.cl, que revisamos cada día. Precios y disponibilidad sujetos a confirmación.</p>
      </section>

      <section className="ig-tasa" id="tasar" aria-labelledby="tasa">
        <h2 id="tasa">¿Cuánto vale tu casa?</h2>
        <p>Te decimos el valor real con datos de tu barrio. La tasación es sin costo y sin compromiso.</p>
        <FormularioContacto origen="ig_tasacion" corto elegirZona boton="Tasar mi casa" />
        <p className="ig-eq">Valor = terreno (m² × UF/m² del sector) + construido</p>
      </section>

      <section className="ig-trust" aria-label="CyM en cifras">
        <div>
          <b>12 años</b>
          <span>en el mercado</span>
        </div>
        <div>
          <b>+100.000</b>
          <span>compradores</span>
        </div>
      </section>

      <section className="ig-contacto">
        <h2>¿Buscas o vendes en el sector oriente?</h2>
        <p>Cuéntanos qué necesitas y un corredor de CyM de tu comuna te responde.</p>
        <div className="ig-acciones">
          <BotonWA texto="WhatsApp" origen="ig_contacto" />
          <BotonLlamar texto={`Llamar ${SITIO.telefono}`} origen="ig_contacto" />
        </div>
      </section>

      <footer className="ig-pie">
        <p>
          <b>CyM Propiedades</b> · {SITIO.direccion}, {SITIO.comuna}
        </p>
        <p>
          <a href={SITIO.sitioOficial}>www.cympropiedades.cl</a> · <a href="/">cympropiedadeschile.cl</a> · <a href="/privacidad">Privacidad</a>
        </p>
      </footer>

      <BotonWA texto="" origen="ig_flotante" className="ig-flota" etiqueta="Escribir a CyM por WhatsApp" />
    </div>
  )
}
