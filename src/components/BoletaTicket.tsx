'use client'

import { useState, useEffect } from 'react'
import { getStorageImageUrl } from '@/lib/storageImageUrl'
import {
  BOLETA_WIDTH,
  BOLETA_FOOTER_HEIGHT,
  BOLETA_ART_DEFAULT_HEIGHT,
  boletaArtHeightForImage,
  boletaTicketTotalHeight,
} from '@/constants/boletaDimensions'
import { getPrincipalGift } from '@/utils/formatBoletaNumeros'
import {
  type AbonoBonoLine,
  computeBonoTicketFlags,
  getAbonosActivosOrdenados,
  mapAbonosApiParaBono,
  resolveBonoFooterDetalle,
} from '@/utils/boletaBonoFooter'
import type { VendedorInfo } from '@/types/boleta'
import BoletaBonoCancelacion from '@/components/BoletaBonoCancelacion'

interface BoletaTicketProps {
  qrUrl: string
  barcode: string
  numero: number
  numeros?: number[]
  numeroPrincipal?: number | null
  imagenUrl?: string | null
  rifaNombre: string
  estado: string
  clienteInfo?: {
    nombre: string
    identificacion?: string
    direccion?: string | null
    telefono?: string | null
  } | null
  deuda?: number | string | null
  totalAbonado?: number | string | null
  reservadaHasta?: string | null
  precio?: number | null
  nota?: string | null
  hideQr?: boolean
  hideIdentificacion?: boolean
  abonos?: AbonoBonoLine[] | null
  vendedorInfo?: VendedorInfo | null
}

function fmtMoney(n: number) {
  return `$${n.toLocaleString('es-CO')}`
}

export default function BoletaTicket(props: BoletaTicketProps) {
  const {
    qrUrl,
    numero,
    numeros,
    numeroPrincipal = null,
    imagenUrl,
    rifaNombre,
    estado,
    clienteInfo,
    deuda,
    precio,
    nota,
    hideQr = false,
    hideIdentificacion = false,
    abonos = null,
    totalAbonado: totalAbonadoProp = null,
    vendedorInfo = null,
  } = props

  const [imageError, setImageError] = useState(false)
  const [artHeight, setArtHeight] = useState(BOLETA_ART_DEFAULT_HEIGHT)
  const imagen = getStorageImageUrl(imagenUrl ?? null) ?? imagenUrl
  const hasImagen = Boolean(imagen && imagen.trim())

  useEffect(() => {
    if (!hasImagen || !imagen) {
      setArtHeight(BOLETA_ART_DEFAULT_HEIGHT)
      return
    }
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      setArtHeight(boletaArtHeightForImage(img.naturalWidth, img.naturalHeight))
    }
    img.onerror = () => setArtHeight(BOLETA_ART_DEFAULT_HEIGHT)
    img.src = imagen
  }, [imagen, hasImagen])

  const estadoNorm = (estado ?? '').toString().trim().toUpperCase()
  const deudaNum =
    typeof deuda === 'number'
      ? deuda
      : deuda
        ? Number(String(deuda).replace(/[^0-9.-]/g, '')) || null
        : null
  const precioNum =
    typeof precio === 'number'
      ? precio
      : precio
        ? Number(String(precio).replace(/[^0-9.-]/g, '')) || null
        : null
  const tieneCliente = Boolean(
    clienteInfo &&
      (clienteInfo.nombre ||
        clienteInfo.identificacion ||
        clienteInfo.direccion ||
        clienteInfo.telefono)
  )

  const abonosNormalizados = mapAbonosApiParaBono(abonos ?? undefined)

  const totalAbonadoNum = (() => {
    const fromLines = abonosNormalizados.length
      ? getAbonosActivosOrdenados(abonosNormalizados).reduce(
          (s, a) => s + (Number(a.monto) || 0),
          0
        )
      : null
    if (fromLines != null && fromLines > 0) return fromLines
    if (totalAbonadoProp != null && totalAbonadoProp !== '') {
      const n =
        typeof totalAbonadoProp === 'number'
          ? totalAbonadoProp
          : Number(String(totalAbonadoProp).replace(/[^0-9.-]/g, '')) || 0
      if (n >= 0) return n
    }
    return fromLines ?? 0
  })()

  const { principal, gift } = getPrincipalGift(numeros, numero, numeroPrincipal)
  const numDisplay = principal ?? numero

  type BarVariant = 'cancelada' | 'bloqueada' | 'reservada' | 'pagada' | 'abonada' | 'disponible'

  let barLabel = 'DISPONIBLE'
  let barVariant: BarVariant = 'disponible'

  const esCancelada = estadoNorm === 'ANULADA' || estadoNorm === 'CANCELADA'
  const esReservada = estadoNorm === 'RESERVADA'
  const esPagada =
    estadoNorm === 'PAGADA' ||
    estadoNorm === 'CON_PAGO' ||
    estadoNorm === 'PAGADO' ||
    estadoNorm === 'VENDIDA' ||
    (tieneCliente &&
      deudaNum === 0 &&
      !['DISPONIBLE', 'RESERVADA'].includes(estadoNorm) &&
      estadoNorm !== 'ABONADA')
  const esAbonada =
    estadoNorm === 'ABONADA' ||
    (tieneCliente && (deudaNum ?? 0) > 0 && !esPagada && !esReservada)

  if (esCancelada) {
    barLabel = 'BOLETA CANCELADA'
    barVariant = 'cancelada'
  } else if (esReservada && !tieneCliente) {
    barLabel = 'BLOQUEADA'
    barVariant = 'bloqueada'
  } else if (esReservada) {
    barLabel = 'RESERVADA'
    barVariant = 'reservada'
  } else if (esPagada) {
    barLabel = 'PAGADA'
    barVariant = 'pagada'
  } else if (esAbonada) {
    barLabel = 'ABONADA'
    barVariant = 'abonada'
  }

  const showCliente =
    !esCancelada &&
    !(esReservada && !tieneCliente) &&
    barVariant !== 'disponible' &&
    tieneCliente

  const saldoShow =
    typeof deudaNum === 'number'
      ? deudaNum
      : esAbonada && precioNum
        ? Math.max(0, precioNum - totalAbonadoNum)
        : esPagada
          ? 0
          : precioNum ?? 0

  const abonoShow =
    totalAbonadoNum > 0
      ? totalAbonadoNum
      : esPagada && precioNum
        ? precioNum
        : 0

  const bonoFlags = computeBonoTicketFlags({
    estado: estadoNorm,
    tieneCliente,
    deudaNum: typeof deudaNum === 'number' ? deudaNum : saldoShow,
  })
  const mostrarBonoAbonos =
    tieneCliente &&
    !esCancelada &&
    barVariant !== 'disponible' &&
    (esAbonada || bonoFlags.esAbonada || (saldoShow > 0 && barVariant !== 'bloqueada'))
  const bonoDetalle = resolveBonoFooterDetalle({
    bonoCancelado: bonoFlags.bonoCancelado || barVariant === 'pagada',
    mostrarAbonos: mostrarBonoAbonos,
    abonos: abonosNormalizados,
    totalAbonado: totalAbonadoNum,
  })

  const ticketHeight = boletaTicketTotalHeight(Math.max(artHeight, BOLETA_ART_DEFAULT_HEIGHT))

  return (
    <div
      className="boleta-ticket boleta-ticket--oficial boleta-ticket--vertical"
      style={{
        width: `${BOLETA_WIDTH}px`,
        height: `${ticketHeight}px`,
        minWidth: `${BOLETA_WIDTH}px`,
      }}
    >
      <div
        className="boleta-ticket__art"
        style={{ width: `${BOLETA_WIDTH}px`, height: `${artHeight}px` }}
      >
        {hasImagen && !imageError && imagen ? (
          <img
            src={imagen}
            alt={rifaNombre}
            crossOrigin="anonymous"
            onLoad={(e) => {
              const img = e.currentTarget
              if (img.naturalWidth > 0) {
                setArtHeight(boletaArtHeightForImage(img.naturalWidth, img.naturalHeight))
              }
            }}
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="boleta-ticket__art-fallback">
            <div>
              <p>
                <strong>{rifaNombre}</strong>
              </p>
              <p>#{String(numDisplay ?? 0).padStart(4, '0')}</p>
            </div>
          </div>
        )}
      </div>

      <div
        className="boleta-ticket__footer"
        style={{ minHeight: `${BOLETA_FOOTER_HEIGHT}px` }}
      >
        <div className="boleta-ticket__footer-row boleta-ticket__footer-row--top">
          <div className="boleta-ticket__rules">
            <p>• boleta sin pagar no juega</p>
            <p>• valida hasta el dia del sorteo</p>
            <p>• juega hasta quedar en poder del publico</p>
          </div>
          <BoletaBonoCancelacion detalle={bonoDetalle} />
          {!esCancelada && barVariant !== 'disponible' ? (
            <div className="boleta-ticket__footer-amounts">
              <p className="boleta-ticket__footer-abono">
                <span className="boleta-ticket__amount-label">Abono</span>{' '}
                <span className="boleta-ticket__amount-value">{fmtMoney(abonoShow)}</span>
              </p>
              <p className="boleta-ticket__footer-saldo">
                <span className="boleta-ticket__amount-label">Saldo pendiente</span>{' '}
                <span className="boleta-ticket__amount-value">{fmtMoney(saldoShow)}</span>
              </p>
            </div>
          ) : (
            <div aria-hidden className="boleta-ticket__footer-top-spacer" />
          )}
          <div
            className={`boleta-ticket__estado-pill boleta-ticket__estado-pill--${barVariant}`}
          >
            {barLabel}
          </div>
        </div>

        <div className="boleta-ticket__footer-row boleta-ticket__footer-row--bottom">
          <div className="boleta-ticket__footer-cliente">
            {esCancelada && (
              <p className="boleta-ticket__cliente-invalid">Esta boleta no tiene validez</p>
            )}
            {esReservada && !tieneCliente && (
              <p className="boleta-ticket__cliente-invalid">Boleta bloqueada momentáneamente</p>
            )}
            {showCliente && (
              <>
                <p className="boleta-ticket__cliente-label">A nombre de:</p>
                <p className="boleta-ticket__cliente-name">{clienteInfo?.nombre ?? '—'}</p>
                {!hideIdentificacion && clienteInfo?.identificacion ? (
                  <p className="boleta-ticket__cliente-id">CC. {clienteInfo.identificacion}</p>
                ) : (
                  <p className="boleta-ticket__cliente-id">
                    {(clienteInfo?.direccion ?? '').trim() || '—'}
                  </p>
                )}
                <p className="boleta-ticket__cliente-tel">
                  Tel. {clienteInfo?.telefono?.trim() || '—'}
                </p>
              </>
            )}
            {vendedorInfo?.nombre && barVariant !== 'disponible' ? (
              <div className="boleta-ticket__vendedor">
                <p className="boleta-ticket__vendedor-name">
                  Vendedor: <span>{vendedorInfo.nombre}</span>
                </p>
                <p className="boleta-ticket__vendedor-tel">
                  Tel. {vendedorInfo.telefono?.trim() || '—'}
                </p>
              </div>
            ) : null}
            {nota ? <p className="boleta-ticket__nota">{nota}</p> : null}
          </div>

          <div className="boleta-ticket__footer-qr">
            {!hideQr && (
              <img src={qrUrl} alt="QR" className="boleta-ticket__qr" crossOrigin="anonymous" />
            )}
          </div>

          <div className="boleta-ticket__footer-num">
            <div className="boleta-ticket__numero-grande">
              #{String(numDisplay ?? 0).padStart(4, '0')}
            </div>
            {gift != null && (
              <div className="boleta-ticket__regalo-line">+ #{String(gift).padStart(4, '0')}</div>
            )}
            <p className="boleta-ticket__numeracion-legal">numeracion autorizada 0000 a 10000</p>
          </div>
        </div>
      </div>
    </div>
  )
}