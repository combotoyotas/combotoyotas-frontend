'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** El cobro por WhatsApp vive solo en Seguimiento de Clientes. */
export default function RecordatoriosPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/seguimiento-clientes')
  }, [router])

  return (
    <div className="min-h-[40vh] flex items-center justify-center px-4">
      <p className="text-sm text-slate-500">Redirigiendo a Seguimiento de clientes…</p>
    </div>
  )
}