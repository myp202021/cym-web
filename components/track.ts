// Eventos de conversión: Pixel de Meta + GA4 + dataLayer (GTM)
type W = Window & { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void; dataLayer?: unknown[] }

export function track(evento: 'whatsapp' | 'formulario' | 'llamada', datos: Record<string, string> = {}) {
  const w = window as W
  if (evento === 'llamada') {
    // 1-12-2026: clic en «Llamar» (página /ig del perfil de Instagram)
    w.fbq?.('track', 'Contact', { ...datos, metodo: 'llamada' })
    w.gtag?.('event', 'click_llamar', datos)
    w.dataLayer?.push({ event: 'cym_llamada', ...datos })
    return
  }
  if (evento === 'whatsapp') {
    w.fbq?.('track', 'Contact', datos)
    w.gtag?.('event', 'click_whatsapp', datos)
  } else {
    w.fbq?.('track', 'Lead', datos)
    w.gtag?.('event', 'generate_lead', datos)
  }
  w.dataLayer?.push({ event: evento === 'whatsapp' ? 'cym_whatsapp' : 'cym_formulario', ...datos })
}
