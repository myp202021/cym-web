import type { Metadata } from 'next'
import Script from 'next/script'
import Link from 'next/link'
import Image from 'next/image'
import { Raleway } from 'next/font/google'
import JsonLd from '@/components/JsonLd'
import WhatsAppFlotante from '@/components/WhatsAppFlotante'
import MenuPrincipal from '@/components/MenuPrincipal'
import { SITIO, TRACKING, DESCRIPCION, PERFILES } from '@/lib/sitio'
import { ZONAS } from '@/lib/zonas'
import './globals.css'

const raleway = Raleway({ subsets: ['latin'], weight: ['400', '500', '700', '800'], display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(SITIO.url),
  title: { default: 'Casas en venta en Vitacura y La Dehesa | CyM Propiedades', template: '%s' },
  description: DESCRIPCION,
  applicationName: SITIO.nombre,
  openGraph: { type: 'website', locale: 'es_CL', siteName: SITIO.nombre, images: ['/og-cym.png'] },
  twitter: { card: 'summary_large_image' },
  icons: { icon: [{ url: '/favicon.ico' }, { url: '/favicon-cym.png', type: 'image/png' }], apple: '/favicon-cym.png' },
  robots: { index: true, follow: true },
}

const organizacion = {
  '@context': 'https://schema.org',
  '@type': 'RealEstateAgent',
  '@id': `${SITIO.url}/#cym`,
  name: SITIO.nombre,
  alternateName: SITIO.razon,
  url: SITIO.sitioOficial,
  description: DESCRIPCION,
  logo: `${SITIO.url}/logo-cym.png`,
  image: `${SITIO.url}/og-cym.png`,
  telephone: SITIO.telefono,
  email: SITIO.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: SITIO.direccion,
    addressLocality: SITIO.comuna,
    addressRegion: SITIO.region,
    addressCountry: 'CL',
  },
  areaServed: ZONAS.map((z) => ({ '@type': 'AdministrativeArea', name: `${z.nombre}, ${z.comuna}` })),
  sameAs: PERFILES,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <head>
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${TRACKING.gtm}');`}
        </Script>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${TRACKING.ga4}`} strategy="afterInteractive" />
        <Script id="ga4" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${TRACKING.ga4}');gtag('config','${TRACKING.ga4Myp}');`}
        </Script>
        <Script id="pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${TRACKING.pixel}');fbq('track','PageView');`}
        </Script>
      </head>
      <body className={raleway.className}>
        <noscript>
          <iframe src={`https://www.googletagmanager.com/ns.html?id=${TRACKING.gtm}`} height="0" width="0" style={{ display: 'none', visibility: 'hidden' }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img height="1" width="1" style={{ display: 'none' }} alt="" src={`https://www.facebook.com/tr?id=${TRACKING.pixel}&ev=PageView&noscript=1`} />
        </noscript>
        <JsonLd data={organizacion} />
        <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITIO.nombre, url: SITIO.url, inLanguage: 'es-CL', publisher: { '@id': `${SITIO.url}/#cym` } }} />

        <header className="cabecera">
          <div className="contenedor">
            <Link href="/" className="marca" aria-label="CyM Propiedades, inicio">
              <Image src="/logo-cym.png" alt="CyM Propiedades" width={218} height={56} priority />
            </Link>
            <MenuPrincipal comunas={ZONAS.map((z) => ({ href: `/${z.slug}`, texto: z.nombre }))} />
            <Image src="/oficial/CCP.jpg" alt="Círculo de Corredores de Propiedades" width={133} height={38} className="sello-ccp" />
          </div>
        </header>

        <main>{children}</main>

        <footer className="pie">
          <div className="contenedor pie-grid">
            <div>
              <Image src="/logo-cym-claro.png" alt="CyM Propiedades" width={200} height={52} />
              <p>{DESCRIPCION}</p>
            </div>
            <div>
              <b>Propiedades</b>
              <Link href="/propiedades">Todas las propiedades por comuna</Link>
              {ZONAS.map((z) => (
                <Link key={z.slug} href={`/propiedades/${z.slug}`}>
                  Propiedades en {z.nombre}
                </Link>
              ))}
              <Link href="/guias">Guías del sector oriente</Link>
            </div>
            <div>
              <b>CyM por comuna</b>
              {ZONAS.map((z) => (
                <Link key={z.slug} href={`/${z.slug}`}>
                  Corredora de propiedades en {z.nombre}
                </Link>
              ))}
              <Link href="/ranking-barrios-sector-oriente">Ranking de barrios del sector oriente</Link>
              <Link href="/precios-casas-sector-oriente">Precios de casas en el sector oriente</Link>
              <Link href="/datos-mercado-oriente">Datos del mercado oriente</Link>
              <Link href="/vender-casa-sector-oriente">Vender casa en el sector oriente</Link>
              <Link href="/corredoras-de-propiedades-sector-oriente">Corredoras de propiedades en el sector oriente</Link>
            </div>
            <div>
              <b>Contacto</b>
              <a href={SITIO.sitioOficial} target="_blank" rel="noopener">
                Sitio oficial: www.cympropiedades.cl
              </a>
              <a href={SITIO.telefonoHref}>{SITIO.telefono}</a>
              <a href={`mailto:${SITIO.email}`}>{SITIO.email}</a>
              <span>
                {SITIO.direccion}, {SITIO.comuna}
              </span>
              <a href={SITIO.instagram} target="_blank" rel="noopener">
                Instagram @cym_propiedades
              </a>
            </div>
          </div>
          <p className="contenedor legal">© {new Date().getFullYear()} CyM Propiedades. Precios y disponibilidad sujetos a confirmación del corredor.</p>
        </footer>
      </body>
    </html>
  )
}
