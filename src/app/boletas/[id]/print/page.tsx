'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import { boletaApi } from '@/lib/boletaApi'
import BoletaTicket from '@/components/BoletaTicket'
import ResponsiveBoletaWrapper from '@/components/ResponsiveBoletaWrapper'
import { downloadBoletaImage, isMobileDevice } from '@/utils/downloadBoletaImage'
import { getModuleLastPath } from '@/lib/moduleLastPath'
import { isAdminRole, readUserRolFromStorage } from '@/lib/moduleSessionCache'
import type { BoletaDetail } from '@/types/boleta'
import { resolveBoletaVendedorDisplay } from '@/utils/boletaVendedorDisplay'

export default function BoletaPrintPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const soloFoto = searchParams.get('foto') === '1'
  const [boleta, setBoleta] = useState<BoletaDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)

  const vendedorBoleta = useMemo(
    () =>
      boleta
        ? resolveBoletaVendedorDisplay({
            venta_vendedor_info: boleta.venta_vendedor_info,
            vendedor_info: boleta.vendedor_info,
            inventario_info: boleta.inventario_info,
            vendedor_nombre: boleta.vendedor_nombre,
            vendedor_telefono:
              boleta.vendedor_info?.telefono ?? boleta.venta_vendedor_info?.telefono ?? null,
            linea_venta_nombre: boleta.linea_venta_nombre,
            linea_venta_telefono: boleta.linea_venta_telefono,
          })
        : null,
    [boleta]
  )

  // Helper to build filename: boleta_0001_CC_123456 or boleta_0001
  const buildFilename = useCallback((b: BoletaDetail) => {
    const num = b.numero.toString().padStart(4, '0')
    const cedula = b.cliente_info?.identificacion
    return cedula ? `boleta_${num}_CC_${cedula}` : `boleta_${num}`
  }, [])

  const handleDownloadImage = useCallback(async () => {
    if (!boleta) return
    setDownloading(true)
    try {
      await downloadBoletaImage({
        selector: '.print-boleta-container .boleta-ticket',
        fileName: buildFilename(boleta),
        delivery: 'save',
      })
    } catch (err) {
      console.error('Error al descargar imagen:', err)
    } finally {
      setDownloading(false)
    }
  }, [boleta, buildFilename])

  useEffect(() => {
    const token = localStorage.getItem('token')
    
    if (!token) {
      router.push('/login')
      return
    }

    fetchBoletaDetail()
  }, [router])

  const fetchBoletaDetail = async () => {
    try {
      setLoading(true)
      const boletaId = params.id as string
      
      if (!boletaId) {
        setError('ID de boleta no proporcionado')
        return
      }

      const response = await boletaApi.getBoletaById(boletaId)
      setBoleta(response.data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los detalles de la boleta')
    } finally {
      setLoading(false)
    }
  }

  const handlePrint = useCallback(() => {
    if (boleta) {
      // Set document.title so the PDF filename matches
      const originalTitle = document.title
      document.title = buildFilename(boleta)
      window.print()
      // Restore original title after print dialog
      setTimeout(() => { document.title = originalTitle }, 1000)
    } else {
      window.print()
    }
  }, [boleta, buildFilename])

  const volver = useCallback(() => {
    if (isAdminRole(readUserRolFromStorage())) {
      router.push('/boletas/ver')
      return
    }
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
      return
    }
    router.push(getModuleLastPath('boletas', '/boletas/ver'))
  }, [router])

  useEffect(() => {
    if (!boleta) return
    if (soloFoto || isMobileDevice()) {
      const t = setTimeout(() => {
        void handleDownloadImage()
      }, 600)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => handlePrint(), 1000)
    return () => clearTimeout(t)
  }, [boleta, soloFoto, handleDownloadImage, handlePrint])

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-slate-500">Cargando boleta para impresión...</div>
      </div>
    )
  }

  if (error || !boleta) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg max-w-md">
          <h2 className="text-lg font-medium mb-2">Error</h2>
          <p>{error || 'No se encontró la boleta'}</p>
          <button
            type="button"
            onClick={() => volver()}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 min-h-[44px]"
          >
            Volver
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-8 pb-28 lg:pb-8">
      <div className="no-print mb-4 lg:hidden">
        <button
          type="button"
          onClick={volver}
          className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 min-h-[44px]"
        >
          ← Volver a boletas
        </button>
      </div>
      {/* Print Controls - Hidden when printing */}
      <div className="no-print mb-6 flex flex-wrap justify-center gap-3">
        <button
          onClick={handlePrint}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Imprimir Boleta
        </button>
        <button
          onClick={handleDownloadImage}
          disabled={downloading}
          className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          {downloading ? 'Guardando…' : 'Descargar foto'}
        </button>
        <button
          type="button"
          onClick={volver}
          className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors min-h-[44px]"
        >
          Volver
        </button>
      </div>

      {/* Mismo componente BoletaTicket que la vista de detalle — diseño idéntico */}
      <div className="flex justify-center print-boleta-container">
        <ResponsiveBoletaWrapper>
          <BoletaTicket
            qrUrl={boleta.qr_url}
            barcode={boleta.barcode}
            numero={boleta.numero}
            numeros={(boleta as any).numeros}
            numeroPrincipal={(boleta as any).numero_principal}
            imagenUrl={boleta.imagen_url}
            rifaNombre={boleta.rifa_nombre}
            estado={boleta.estado}
            clienteInfo={boleta.cliente_info}
            deuda={boleta.boleta_financiero?.saldo_pendiente ?? boleta.venta_info?.saldo_pendiente}
            totalAbonado={
              boleta.boleta_financiero?.total_pagado ?? boleta.venta_info?.total_pagado
            }
            reservadaHasta={boleta.bloqueo_hasta}
            precio={boleta.boleta_financiero?.precio_boleta}
            nota={boleta.nota}
            abonos={boleta.abonos}
            vendedorInfo={vendedorBoleta}
          />
        </ResponsiveBoletaWrapper>
      </div>

      {/* Additional Information - Hidden when printing */}
      <div className="no-print mt-6 max-w-4xl mx-auto bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-medium text-slate-900 mb-4">Información Adicional</h3>
        
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-slate-600">ID Boleta:</span>
            <p className="font-medium text-slate-900">{boleta.id}</p>
          </div>
          <div>
            <span className="text-slate-600">Código Barras:</span>
            <p className="font-mono text-slate-900">{boleta.barcode}</p>
          </div>
          <div>
            <span className="text-slate-600">Fecha Creación:</span>
            <p className="text-slate-900">{new Date(boleta.created_at).toLocaleString('es-CO')}</p>
          </div>
          <div>
            <span className="text-slate-600">QR URL:</span>
            <p className="text-slate-900 break-all">{boleta.qr_url}</p>
          </div>
          {boleta.boleta_financiero && (
            <>
              <div>
                <span className="text-slate-600">Precio Boleta:</span>
                <p className="font-medium text-slate-900">
                  {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(boleta.boleta_financiero.precio_boleta)}
                </p>
              </div>
              <div>
                <span className="text-slate-600">Saldo Pendiente:</span>
                <p className="font-medium text-orange-600">
                  {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(boleta.boleta_financiero.saldo_pendiente)}
                </p>
              </div>
            </>
          )}
        </div>

        {boleta.cliente_info && (
          <div className="mt-4 pt-4 border-t border-slate-200">
            <h4 className="font-medium text-slate-900 mb-2">Información del Cliente</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-600">Nombre:</span>
                <p className="text-slate-900">{boleta.cliente_info.nombre}</p>
              </div>
              <div>
                <span className="text-slate-600">Teléfono:</span>
                <p className="text-slate-900">{boleta.cliente_info.telefono}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: 3224px 1417px;
            margin: 0;
          }
          
          body {
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          
          .min-h-screen {
            min-height: auto !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
          }
          
          .no-print {
            display: none !important;
          }

          /* Center and scale the 800x352 component up to 3224x1417 for print */
          .print-boleta-container {
            width: 3224px !important;
            height: 1417px !important;
            display: flex !important;
            justify-content: center !important;
            align-items: center !important;
            overflow: hidden !important;
          }

          .print-boleta-container .boleta-ticket {
            transform: scale(4.03) !important;
            transform-origin: center center !important;
            width: 800px !important;
            height: auto !important;
          }
          
          img {
            page-break-inside: avoid;
          }
        }
      `}</style>
    </div>
  )
}
