import type { BoletaSearchMode } from '@/utils/boletaSearch'

const VIEWS_KEY = 'boletas-ver-views-v1'
const LAST_RIFA_KEY = 'boletas-ver-last-rifa'

export type BoletaListViewState = {
  searchTerm: string
  searchMode: BoletaSearchMode
  currentPage: number
  itemsPerPage: number
  filtroEstado: string | null
  filtroLineaId: string | 'TODAS'
  vistaModo: 'tabla' | 'grilla'
  scrollY: number
  clientesRecordadosIds: string[]
}

type ViewsByRifa = Record<string, BoletaListViewState>

function readViews(): ViewsByRifa {
  if (typeof window === 'undefined') return {}
  try {
    const raw = sessionStorage.getItem(VIEWS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as ViewsByRifa
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeViews(views: ViewsByRifa) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(VIEWS_KEY, JSON.stringify(views))
  } catch {
    /* quota */
  }
}

export function loadBoletaListViewForRifa(rifaId: string): BoletaListViewState | null {
  if (!rifaId) return null
  const views = readViews()
  const snap = views[rifaId]
  return snap ?? null
}

export function saveBoletaListViewForRifa(rifaId: string, state: BoletaListViewState) {
  if (!rifaId) return
  const views = readViews()
  views[rifaId] = state
  writeViews(views)
}

export function loadBoletaListLastRifaId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return sessionStorage.getItem(LAST_RIFA_KEY)
  } catch {
    return null
  }
}

export function saveBoletaListLastRifaId(rifaId: string) {
  if (typeof window === 'undefined' || !rifaId) return
  try {
    sessionStorage.setItem(LAST_RIFA_KEY, rifaId)
  } catch {
    /* ignore */
  }
}

export function mergeScrollIntoBoletaListView(rifaId: string, scrollY: number) {
  if (!rifaId) return
  const views = readViews()
  const prev = views[rifaId]
  if (prev) {
    views[rifaId] = { ...prev, scrollY }
    writeViews(views)
  }
}