'use client'
import { useEffect, useState } from 'react'
import { ZONAS_WA, DIRECTOR, completo, enlaceDe, numeroDe, type Pedido } from '@/lib/salidaWa'
import { medirSalidaOrganico } from './Medicion'
import { IconoWA } from './BotonWhatsApp'

// Con todos los datos, abre WhatsApp al tiro; si falta algo, la persona elige tipo, operación y comuna (o va a la central).
export default function SalidaWhatsApp({ pedido, via }: { pedido: Pedido; via: string }) {
  const [p, setP] = useState<Pedido>(pedido)
  const listo = completo(pedido)

  const medir = (x: Pedido, eligio: boolean) =>
    medirSalidaOrganico(x.red, {
      origen: `${x.red === 'instagram' ? 'ig' : 'fb'}_${via}${eligio ? '_eligio' : ''}`,
      zona: x.zona || null, destino: DIRECTOR[numeroDe(x)] || 'Central', codigo: x.codigo || null,
      tipo_propiedad: x.tipo || null, operacion: x.operacion || null,
    })

  useEffect(() => {
    if (!listo) return
    medir(pedido, false)
    const t = setTimeout(() => location.replace(enlaceDe(pedido)), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const opcion = (activo: boolean) => ({ className: 'btn' + (activo ? ' btn-wa' : ''), style: { margin: '4px' } as React.CSSProperties })

  return (
    <section className="seccion">
      <div className="contenedor" style={{ maxWidth: 560 }}>
        {listo ? (
          <>
            <h1>Abriendo WhatsApp…</h1>
            <p>Te conectamos con el equipo de CyM{pedido.tipo === 'Departamento' ? ' de departamentos' : pedido.zona ? ` en ${pedido.zona}` : ''}. Si no se abre solo, toca el botón.</p>
            <a className="btn btn-wa ancho" href={enlaceDe(pedido)}><IconoWA /> Abrir WhatsApp</a>
          </>
        ) : (
          <>
            <h1>Habla con CyM por WhatsApp</h1>
            <p>Cuéntanos qué buscas y te conectamos con el director de la zona.</p>
            {!pedido.tipo && (
              <p><b>¿Casa o departamento?</b><br />
                {(['Casa', 'Departamento'] as const).map((t) => <button key={t} {...opcion(p.tipo === t)} onClick={() => setP({ ...p, tipo: t })}>{t}</button>)}
              </p>
            )}
            {!pedido.operacion && (
              <p><b>¿Qué quieres hacer?</b><br />
                {[['comprar', 'Comprar'], ['arrendar', 'Arrendar'], ['vender', 'Vender o tasar']].map(([v, n]) => <button key={v} {...opcion(p.operacion === v)} onClick={() => setP({ ...p, operacion: v })}>{n}</button>)}
              </p>
            )}
            {!pedido.zona && (
              <p><b>¿En qué comuna?</b><br />
                {ZONAS_WA.map((z) => <button key={z} {...opcion(p.zona === z)} onClick={() => setP({ ...p, zona: z })}>{z}</button>)}
              </p>
            )}
            <a className="btn btn-wa ancho" href={enlaceDe(p)} onClick={() => medir(p, true)}><IconoWA /> Abrir WhatsApp</a>
            <small className="nota">Se abrirá WhatsApp con tu mensaje listo. Solo tienes que enviarlo.</small>
          </>
        )}
      </div>
    </section>
  )
}
