// Eventos de conversión: Pixel de Meta + dataLayer. GA4 los toma desde GTM-KWFRHBX6 (cym_whatsapp → click_whatsapp,
// cym_formulario → generate_lead, cym_llamada → click_llamar), 11-12-2026.
type W = Window & { fbq?: (...a: unknown[]) => void; dataLayer?: unknown[] }

export function track(evento: 'whatsapp' | 'formulario' | 'llamada', datos: Record<string, string> = {}) {
  const w = window as W
  if (evento === 'llamada') {
    // 1-12-2026: clic en «Llamar» (página /ig del perfil de Instagram)
    w.fbq?.('track', 'Contact', { ...datos, metodo: 'llamada' })
    w.dataLayer?.push({ event: 'cym_llamada', ...datos })
    return
  }
  if (evento === 'whatsapp') {
    w.fbq?.('track', 'Contact', datos)
  } else {
    w.fbq?.('track', 'Lead', datos)
  }
  w.dataLayer?.push({ event: evento === 'whatsapp' ? 'cym_whatsapp' : 'cym_formulario', ...datos })
}
