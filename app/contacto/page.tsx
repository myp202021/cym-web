import { FAQ_CYM } from '@/lib/faqs'
import Faq from '@/components/Faq'
import FondoHero, { FONDOS } from '@/components/FondoHero'
import FormularioContacto from '@/components/FormularioContacto'
import BotonWhatsApp from '@/components/BotonWhatsApp'
import { SITIO, mensajeWeb } from '@/lib/sitio'
import SitioOficial from '@/components/SitioOficial'

export const metadata = {
  title: 'Contacto CyM Propiedades: corredora en el sector oriente',
  description: 'Contacta a CyM Propiedades por WhatsApp, al teléfono +56 9 3401 8822 o con el formulario. Oficina en Av. La Dehesa 1844, of. 313, Lo Barnechea.',
  alternates: { canonical: '/contacto' },
}

export default function Contacto() {
  return (
    <>
      <section className="hero hero-zona">
        <FondoHero src={FONDOS.contacto} />
        <div className="contenedor">
          <p className="sobretitulo">Contacto</p>
          <h1>Conversemos sobre tu propiedad</h1>
          <p className="bajada">
            {SITIO.direccion}, {SITIO.comuna} · <a href={SITIO.telefonoHref}>{SITIO.telefono}</a> · <a href={`mailto:${SITIO.email}`}>{SITIO.email}</a>
          </p>
          <BotonWhatsApp texto="Escríbenos por WhatsApp" mensaje={mensajeWeb(['Quiero información de propiedades.'])} origen="contacto" />
        </div>
      </section>
      <section className="seccion">
        <div className="contenedor angosto">
          <h2>Formulario de contacto</h2>
          <p className="intro-seccion">Responde en menos de un minuto. Un corredor de CyM te contactará a la brevedad.</p>
          <FormularioContacto origen="contacto" />
        </div>
      </section>
      <Faq items={FAQ_CYM.slice(0, 4)} titulo="Preguntas frecuentes sobre CyM Propiedades" />
      <SitioOficial />
    </>
  )
}
