import { useQuery } from '@tanstack/react-query'
import { getAllObjects, mapObjects } from '@/lib/novostoyApi'

const SELL_TYPE_BY_DEAL = { sale: '2', rent: '1' }
const SNAPSHOT_SIZE = 100
const INTERACTION_EVENTS = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown']

const getSnapshotKey = (deal) => `catalog-snapshot-v7-${deal}`

// Resolves immediately on first user interaction or after `timeoutMs`, preventing heavy JSON parsing from blocking mobile LCP/TBT
export const waitForInteractiveOrIdle = (timeoutMs = 3500) => {
  if (typeof window === 'undefined') return Promise.resolve()

  return new Promise((resolve) => {
    let settled = false

    const cleanup = () => {
      clearTimeout(timer)
      INTERACTION_EVENTS.forEach((evt) => {
        window.removeEventListener(evt, handleInteract, { capture: true })
      })
    }

    const done = () => {
      if (settled) return
      settled = true
      cleanup()
      resolve()
    }

    const handleInteract = () => done()

    const timer = setTimeout(done, timeoutMs)
    INTERACTION_EVENTS.forEach((evt) => {
      window.addEventListener(evt, handleInteract, { passive: true, capture: true })
    })
  })
}

// Snapshot of the freshest objects: shows the sorted catalog immediately while the full feed syncs
export const readSnapshot = (deal) => {
  try {
    localStorage.removeItem(`catalog-snapshot-v2-${deal}`)
    localStorage.removeItem(`catalog-snapshot-v3-${deal}`)
    localStorage.removeItem(`catalog-snapshot-v4-${deal}`)
    localStorage.removeItem(`catalog-snapshot-v5-${deal}`)
    const raw = localStorage.getItem(getSnapshotKey(deal))
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // Storage unavailable or corrupt: skip cached snapshot
  }
  return undefined
}

const writeSnapshot = (deal, items) => {
  const slimItems = items
    .slice(0, SNAPSHOT_SIZE)
    .map(({ description: _description, images: _images, address_full: _addressFull, source_url: _sourceUrl, flat: _flat, ...cardFields }) => cardFields)
  try {
    localStorage.setItem(getSnapshotKey(deal), JSON.stringify(slimItems))
  } catch {
    // Storage unavailable or full: snapshot is only an optimisation
  }
}

const CATALOG_ENDPOINTS = ['/api/catalog', '/api/catalog.php']
let workingCatalogEndpoint = null

const fetchFromServerCache = async (deal) => {
  const candidates = workingCatalogEndpoint
    ? [workingCatalogEndpoint, ...CATALOG_ENDPOINTS.filter((ep) => ep !== workingCatalogEndpoint)]
    : CATALOG_ENDPOINTS

  for (const endpoint of candidates) {
    try {
      // view=lite: short description + first photo only (~5x lighter); full object is loaded on the property page
      const res = await fetch(`${endpoint}?deal=${encodeURIComponent(deal || 'sale')}&view=lite`)
      if (!res.ok) continue
      const contentType = res.headers.get('content-type') || ''
      if (!contentType.includes('application/json')) continue
      const items = await res.json()
      if (Array.isArray(items) && items.length > 0) {
        workingCatalogEndpoint = endpoint
        return items
      }
    } catch {
      // Try next candidate or fall back to direct API scan
    }
  }
  return null
}

export const fetchFullCatalog = async (deal) => {
  const sellType = SELL_TYPE_BY_DEAL[deal]

  const cachedItems = await fetchFromServerCache(deal)
  if (cachedItems) {
    writeSnapshot(deal, cachedItems)
    return cachedItems
  }

  const allItems = await getAllObjects(sellType ? { sell_type: sellType } : {})
  const items = mapObjects(allItems)
  writeSnapshot(deal, items)
  return items
}

export const useCatalogObjects = (deal, options = {}) => {
  const { enabled = true, skipIdleDelay = false } = options

  return useQuery({
    queryKey: ['novostoy-objects', deal],
    enabled,
    queryFn: async () => {
      const cachedSeed = readSnapshot(deal)
      if (!skipIdleDelay && cachedSeed && cachedSeed.length > 0) {
        await waitForInteractiveOrIdle(1500)
      }
      return fetchFullCatalog(deal)
    },
    placeholderData: () => readSnapshot(deal),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}
