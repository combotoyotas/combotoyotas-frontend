'use client'

import {
  type BonoFooterDetalle,
  bonoAbonoLineFontPx,
  bonoAbonoLinesGapPx,
  formatMontoBono,
} from '@/utils/boletaBonoFooter'

const BONO_BAND_PX = 64

export default function BoletaBonoCancelacion({ detalle }: { detalle: BonoFooterDetalle }) {
  if (detalle.kind === 'empty') {
    return <div className="boleta-ticket__bono boleta-ticket__bono--empty" aria-hidden />
  }

  return (
    <div className="boleta-ticket__bono">
      <p className="boleta-ticket__bono-title">Bono de cancelación</p>
      {detalle.kind === 'cancelado' ? (
        <p className="boleta-ticket__bono-cancelado">CANCELADO</p>
      ) : detalle.kind === 'pendiente' ? (
        <p className="boleta-ticket__bono-pendiente">Sin abonos</p>
      ) : (
        <div
          className="boleta-ticket__bono-lines"
          style={{ gap: `${bonoAbonoLinesGapPx(detalle.lineas.length)}px` }}
        >
          {detalle.lineas.map((l, i) => (
            <p
              key={i}
              className="boleta-ticket__bono-line"
              style={{
                fontSize: `${bonoAbonoLineFontPx(BONO_BAND_PX, detalle.lineas.length)}px`,
              }}
            >
              <span>{formatMontoBono(l.monto)}</span>
              <span className="boleta-ticket__bono-dot">·</span>
              <span>{l.fechaLabel}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}