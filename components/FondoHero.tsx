import Image from 'next/image'

// Fondos de portada: las mismas fotos de casas del slider de cympropiedades.cl (13 nov 2026),
// para que el sitio se vea como el oficial. Sin velo oscuro: el texto va en un recuadro blanco.
const F = (n: number) => `/oficial/slider${n}.jpg`
export const FONDOS = {
  home: F(26),
  vitacura: F(27),
  'la-dehesa': F(26),
  'san-carlos-de-apoquindo': F(29),
  'las-condes': F(28),
  'la-reina': F(29),
  vender: F(28),
  tasacion: F(27),
  nosotros: F(28),
  contacto: F(26),
} as const

// alt descriptivo (16-12-2026): la auditoría on-page cuenta alt vacío como imagen sin alt.
export default function FondoHero({ src, alt = 'Casa en venta en el sector oriente de Santiago, CyM Propiedades' }: { src?: string; alt?: string }) {
  if (!src) return null
  return (
    <>
      <Image src={src} alt={alt} fill priority sizes="100vw" className="hero-fondo" />
      <span className="hero-velo" aria-hidden="true" />
    </>
  )
}
