export const CATALOG_STATE_STORAGE_KEY = 'kr_catalog_states_v2'
export const CATALOG_SCROLL_STORAGE_KEY = 'kr_catalog_scrolls_v2'
export const LAST_CATALOG_PATH_KEY = 'kr_last_catalog_path'
export const CATALOG_RETURN_SCROLL_KEY = 'catalogReturnScroll'

export const CORE_CATALOG_PATHS = {
  sale: {
    apartment: '/flats',
    house: '/houses',
    commercial: '/realtys',
  },
  rent: {
    apartment: '/orenda-kvartyr',
    house: '/orenda-budynkiv',
    commercial: '/orenda-komertsii',
  },
}

const MAX_STORED_PATHS = 30

const getStorage = () => {
  if (typeof window === 'undefined') return null
  try {
    return window.sessionStorage || null
  } catch {
    return null
  }
}

const getHistory = () => {
  if (typeof window === 'undefined') return null
  try {
    return window.history || null
  } catch {
    return null
  }
}

export const normalizeCatalogPath = (pathname) => {
  const cleaned = String(pathname || '').replace(/\/+$/, '')
  return cleaned || '/flats'
}

const toStringList = (val) => {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof val === 'string') {
    return val ? val.split(',').map((item) => item.trim()).filter(Boolean) : []
  }
  return []
}

const toBool = (val) => val === true || val === 'true' || val === '1' || val === 1

const toText = (val) => (val == null ? '' : String(val))

const isParams = (source) => typeof URLSearchParams !== 'undefined' && source instanceof URLSearchParams

const hasField = (source, key) => {
  if (!source) return false
  if (isParams(source)) return source.has(key)
  return Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined
}

const getField = (source, key) => {
  if (!source) return undefined
  if (isParams(source)) return source.get(key)
  return source[key]
}

const readStorageMap = (storageKey) => {
  const storage = getStorage()
  if (!storage) return {}
  try {
    const raw = storage.getItem(storageKey)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

const writeStorageMap = (storageKey, map) => {
  const storage = getStorage()
  if (!storage) return
  try {
    const keys = Object.keys(map)
    const trimmed = keys.length > MAX_STORED_PATHS
      ? Object.fromEntries(keys.slice(keys.length - MAX_STORED_PATHS).map((k) => [k, map[k]]))
      : map
    storage.setItem(storageKey, JSON.stringify(trimmed))
  } catch {
    // Storage unavailable or quota exceeded
  }
}

export const buildDefaultCatalogState = ({
  seoLanding = null,
  defaultCategory = 'apartment',
  defaultDeal = null,
  defaultDistricts = null,
} = {}) => ({
  deal: seoLanding?.deal || defaultDeal || 'sale',
  category: seoLanding?.category || defaultCategory || 'apartment',
  searchQuery: '',
  sortBy: 'date_desc',
  subTypes: Array.isArray(seoLanding?.subTypes) ? [...seoLanding.subTypes] : [],
  minPrice: '',
  maxPrice: '',
  minArea: '',
  maxArea: '',
  searchComplex: seoLanding?.searchComplex || '',
  searchStreet: '',
  searchHouse: '',
  metroStations: Array.isArray(seoLanding?.metroStations) ? [...seoLanding.metroStations] : [],
  districts: Array.isArray(seoLanding?.districts)
    ? [...seoLanding.districts]
    : Array.isArray(defaultDistricts)
      ? [...defaultDistricts]
      : [],
  states: [],
  minFloor: '',
  maxFloor: '',
  minFloorsTotal: '',
  maxFloorsTotal: '',
  filterEoselia: Boolean(seoLanding?.eoselia),
  filterErecovery: Boolean(seoLanding?.erecovery),
  filterTender: false,
  viewMode: 'list',
  showAdvancedFilters: false,
  currentPage: 1,
})

export const mergeWithDefaultCatalogState = (defaultState, snapshot) => {
  if (!snapshot || typeof snapshot !== 'object') return { ...defaultState }

  return {
    deal: defaultState.deal,
    category: defaultState.category,
    searchQuery: typeof snapshot.searchQuery === 'string' ? snapshot.searchQuery : defaultState.searchQuery,
    sortBy: typeof snapshot.sortBy === 'string' && snapshot.sortBy ? snapshot.sortBy : defaultState.sortBy,
    subTypes: Array.isArray(snapshot.subTypes) ? toStringList(snapshot.subTypes) : [...defaultState.subTypes],
    minPrice: snapshot.minPrice != null ? toText(snapshot.minPrice) : defaultState.minPrice,
    maxPrice: snapshot.maxPrice != null ? toText(snapshot.maxPrice) : defaultState.maxPrice,
    minArea: snapshot.minArea != null ? toText(snapshot.minArea) : defaultState.minArea,
    maxArea: snapshot.maxArea != null ? toText(snapshot.maxArea) : defaultState.maxArea,
    searchComplex: typeof snapshot.searchComplex === 'string' ? snapshot.searchComplex : defaultState.searchComplex,
    searchStreet: typeof snapshot.searchStreet === 'string' ? snapshot.searchStreet : defaultState.searchStreet,
    searchHouse: typeof snapshot.searchHouse === 'string' ? snapshot.searchHouse : defaultState.searchHouse,
    metroStations: Array.isArray(snapshot.metroStations)
      ? toStringList(snapshot.metroStations)
      : [...defaultState.metroStations],
    districts: Array.isArray(snapshot.districts) ? toStringList(snapshot.districts) : [...defaultState.districts],
    states: Array.isArray(snapshot.states) ? toStringList(snapshot.states) : [...defaultState.states],
    minFloor: snapshot.minFloor != null ? toText(snapshot.minFloor) : defaultState.minFloor,
    maxFloor: snapshot.maxFloor != null ? toText(snapshot.maxFloor) : defaultState.maxFloor,
    minFloorsTotal: snapshot.minFloorsTotal != null ? toText(snapshot.minFloorsTotal) : defaultState.minFloorsTotal,
    maxFloorsTotal: snapshot.maxFloorsTotal != null ? toText(snapshot.maxFloorsTotal) : defaultState.maxFloorsTotal,
    filterEoselia: typeof snapshot.filterEoselia === 'boolean' ? snapshot.filterEoselia : defaultState.filterEoselia,
    filterErecovery:
      typeof snapshot.filterErecovery === 'boolean' ? snapshot.filterErecovery : defaultState.filterErecovery,
    filterTender: typeof snapshot.filterTender === 'boolean' ? snapshot.filterTender : defaultState.filterTender,
    viewMode: snapshot.viewMode === 'map' ? 'map' : 'list',
    showAdvancedFilters:
      typeof snapshot.showAdvancedFilters === 'boolean'
        ? snapshot.showAdvancedFilters
        : defaultState.showAdvancedFilters,
    currentPage: Math.max(1, Number(snapshot.currentPage) || 1),
  }
}

export const applyPresetOrParamsToState = (baseState, source, { reset = false, defaultState = baseState } = {}) => {
  const next = reset
    ? {
        ...defaultState,
        deal: defaultState.deal || 'sale',
        searchQuery: '',
        sortBy: 'date_desc',
        subTypes: [],
        minPrice: '',
        maxPrice: '',
        minArea: '',
        maxArea: '',
        searchComplex: '',
        searchStreet: '',
        searchHouse: '',
        metroStations: [],
        districts: [],
        states: [],
        minFloor: '',
        maxFloor: '',
        minFloorsTotal: '',
        maxFloorsTotal: '',
        filterEoselia: false,
        filterErecovery: false,
        filterTender: false,
        viewMode: 'list',
        showAdvancedFilters: false,
        currentPage: 1,
      }
    : { ...baseState }

  if (!source) return next

  next.deal = defaultState.deal || 'sale'
  next.category = defaultState.category || 'apartment'
  if (hasField(source, 'q')) {
    next.searchQuery = toText(getField(source, 'q'))
  } else if (hasField(source, 'searchQuery')) {
    next.searchQuery = toText(getField(source, 'searchQuery'))
  }
  if (hasField(source, 'sort')) {
    next.sortBy = toText(getField(source, 'sort')) || 'date_desc'
  } else if (hasField(source, 'sortBy')) {
    next.sortBy = toText(getField(source, 'sortBy')) || 'date_desc'
  }
  if (hasField(source, 'subTypes')) {
    next.subTypes = toStringList(getField(source, 'subTypes'))
  }
  if (hasField(source, 'minPrice')) next.minPrice = toText(getField(source, 'minPrice'))
  if (hasField(source, 'maxPrice')) next.maxPrice = toText(getField(source, 'maxPrice'))
  if (hasField(source, 'minArea')) next.minArea = toText(getField(source, 'minArea'))
  if (hasField(source, 'maxArea')) next.maxArea = toText(getField(source, 'maxArea'))
  if (hasField(source, 'searchComplex')) next.searchComplex = toText(getField(source, 'searchComplex'))
  if (hasField(source, 'searchStreet')) next.searchStreet = toText(getField(source, 'searchStreet'))
  if (hasField(source, 'searchHouse')) next.searchHouse = toText(getField(source, 'searchHouse'))
  if (hasField(source, 'metroStations')) next.metroStations = toStringList(getField(source, 'metroStations'))
  if (hasField(source, 'districts')) next.districts = toStringList(getField(source, 'districts'))
  if (hasField(source, 'states')) next.states = toStringList(getField(source, 'states'))
  if (hasField(source, 'minFloor')) next.minFloor = toText(getField(source, 'minFloor'))
  if (hasField(source, 'maxFloor')) next.maxFloor = toText(getField(source, 'maxFloor'))
  if (hasField(source, 'minFloorsTotal')) next.minFloorsTotal = toText(getField(source, 'minFloorsTotal'))
  if (hasField(source, 'maxFloorsTotal')) next.maxFloorsTotal = toText(getField(source, 'maxFloorsTotal'))

  if (hasField(source, 'eoselia') || hasField(source, 'filterEoselia') || hasField(source, 'program')) {
    next.filterEoselia =
      toBool(getField(source, 'eoselia')) ||
      toBool(getField(source, 'filterEoselia')) ||
      getField(source, 'program') === 'eoselia'
  }
  if (hasField(source, 'erecovery') || hasField(source, 'filterErecovery') || hasField(source, 'program')) {
    next.filterErecovery =
      toBool(getField(source, 'erecovery')) ||
      toBool(getField(source, 'filterErecovery')) ||
      getField(source, 'program') === 'erecovery'
  }
  if (hasField(source, 'tender') || hasField(source, 'filterTender')) {
    next.filterTender = toBool(getField(source, 'tender')) || toBool(getField(source, 'filterTender'))
  }
  if (hasField(source, 'viewMode')) {
    next.viewMode = getField(source, 'viewMode') === 'map' ? 'map' : 'list'
  }
  if (hasField(source, 'showAdvancedFilters')) {
    next.showAdvancedFilters = toBool(getField(source, 'showAdvancedFilters'))
  }
  if (hasField(source, 'page')) {
    next.currentPage = Math.max(1, Number(getField(source, 'page')) || 1)
  } else if (hasField(source, 'currentPage')) {
    next.currentPage = Math.max(1, Number(getField(source, 'currentPage')) || 1)
  }

  return next
}

export const readHistoryCatalogState = (normalizedPath, locationKey = '') => {
  const history = getHistory()
  if (!history) return null
  try {
    const snapshot = history.state?.catalogSnapshot
    if (!snapshot || typeof snapshot !== 'object') return null
    if (snapshot.path !== normalizedPath) return null
    if (locationKey && snapshot.locationKey && snapshot.locationKey !== locationKey) return null
    return snapshot.state && typeof snapshot.state === 'object' ? snapshot.state : null
  } catch {
    return null
  }
}

export const readSessionCatalogState = (normalizedPath) => {
  const map = readStorageMap(CATALOG_STATE_STORAGE_KEY)
  const entry = map[normalizedPath]
  return entry && typeof entry === 'object' ? entry : null
}

export const writeSavedCatalogState = (normalizedPath, locationKey, stateSnapshot) => {
  const storage = getStorage()
  if (storage) {
    const map = readStorageMap(CATALOG_STATE_STORAGE_KEY)
    delete map[normalizedPath]
    map[normalizedPath] = stateSnapshot
    writeStorageMap(CATALOG_STATE_STORAGE_KEY, map)
    try {
      storage.setItem(LAST_CATALOG_PATH_KEY, normalizedPath)
      storage.removeItem('catalogParams')
    } catch {
      // Storage unavailable
    }
  }

  const history = getHistory()
  if (!history || typeof history.replaceState !== 'function') return
  try {
    const currentState = history.state && typeof history.state === 'object' ? history.state : {}
    history.replaceState(
      {
        ...currentState,
        catalogSnapshot: {
          path: normalizedPath,
          locationKey: locationKey || '',
          state: stateSnapshot,
        },
      },
      ''
    )
  } catch {
    // History API restricted
  }
}

export const readLastCatalogPath = () => {
  const storage = getStorage()
  if (!storage) return null
  try {
    const raw = storage.getItem(LAST_CATALOG_PATH_KEY)
    return raw ? normalizeCatalogPath(raw) : null
  } catch {
    return null
  }
}

export const readSavedCatalogScroll = (normalizedPath) => {
  const map = readStorageMap(CATALOG_SCROLL_STORAGE_KEY)
  const val = Number(map[normalizedPath])
  return Number.isFinite(val) && val >= 0 ? Math.round(val) : 0
}

export const writeSavedCatalogScroll = (normalizedPath, scrollY) => {
  const safeY = Number.isFinite(Number(scrollY)) && Number(scrollY) >= 0 ? Math.round(Number(scrollY)) : 0
  const map = readStorageMap(CATALOG_SCROLL_STORAGE_KEY)
  delete map[normalizedPath]
  map[normalizedPath] = safeY
  writeStorageMap(CATALOG_SCROLL_STORAGE_KEY, map)
}

export const markCatalogReturnScroll = () => {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.setItem(CATALOG_RETURN_SCROLL_KEY, '1')
  } catch {
    // Storage unavailable
  }
}

export const consumeCatalogReturnScroll = () => {
  const storage = getStorage()
  if (!storage) return false
  try {
    const flag = storage.getItem(CATALOG_RETURN_SCROLL_KEY) === '1'
    storage.removeItem(CATALOG_RETURN_SCROLL_KEY)
    return flag
  } catch {
    return false
  }
}

export const clearCatalogReturnScroll = () => {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.removeItem(CATALOG_RETURN_SCROLL_KEY)
  } catch {
    // Storage unavailable
  }
}

export const resolveInitialCatalogState = ({
  normalizedPath,
  locationKey = '',
  locationState = null,
  locationSearch = '',
  navType = 'PUSH',
  seoLanding = null,
  defaultCategory = 'apartment',
  defaultDeal = null,
  defaultDistricts = null,
} = {}) => {
  const path = normalizeCatalogPath(normalizedPath)
  const defaultState = buildDefaultCatalogState({
    seoLanding,
    defaultCategory,
    defaultDeal,
    defaultDistricts,
  })
  const preset = locationState?.catalogPreset

  // 1. Explicit reset CTA on a new navigation (PUSH / REPLACE)
  if (preset?.reset && navType !== 'POP') {
    writeSavedCatalogScroll(path, 0)
    clearCatalogReturnScroll()
    return {
      state: applyPresetOrParamsToState(defaultState, preset, { reset: true, defaultState }),
      isRestored: false,
    }
  }

  // 2. Exact browser history entry snapshot (Back / Forward POP or F5 reload on this entry)
  if (navType === 'POP') {
    const historySnapshot = readHistoryCatalogState(path, locationKey)
    if (historySnapshot) {
      return {
        state: mergeWithDefaultCatalogState(defaultState, historySnapshot),
        isRestored: true,
      }
    }
  }

  // 3. Explicit URL query string on a fresh entry
  if (locationSearch) {
    const fromQuery = applyPresetOrParamsToState(
      defaultState,
      new URLSearchParams(locationSearch),
      { reset: false, defaultState }
    )
    const state = preset && !preset.reset
      ? applyPresetOrParamsToState(fromQuery, preset, { reset: false, defaultState })
      : fromQuery
    return { state, isRestored: false }
  }

  // 4. Saved per-path session state in this tab
  const sessionSnapshot = readSessionCatalogState(path)
  if (sessionSnapshot) {
    const restored = mergeWithDefaultCatalogState(defaultState, sessionSnapshot)
    const state = preset && !preset.reset
      ? applyPresetOrParamsToState(restored, preset, { reset: false, defaultState })
      : restored
    return { state, isRestored: true }
  }

  // 5. First visit to this catalog path in this tab
  if (preset) {
    return {
      state: applyPresetOrParamsToState(defaultState, preset, { reset: false, defaultState }),
      isRestored: false,
    }
  }

  return { state: defaultState, isRestored: false }
}

const sameStringList = (a = [], b = []) => {
  const listA = toStringList(a).sort()
  const listB = toStringList(b).sort()
  if (listA.length !== listB.length) return false
  return listA.every((item, idx) => item === listB[idx])
}

export const resolveDealSwitchNavigation = ({
  nextDeal,
  category = 'apartment',
  currentLanding = null,
  allLandings = [],
  currentState = {},
}) => {
  const targetDeal = nextDeal === 'rent' ? 'rent' : 'sale'
  const viewOnlyState = currentState.viewMode === 'map'
    ? { catalogPreset: { viewMode: 'map' } }
    : undefined

  const exactMatch = (allLandings || []).find((landing) => {
    if (landing.deal !== targetDeal || landing.category !== category) return false
    if (!sameStringList(landing.districts, currentState.districts)) return false
    if (!sameStringList(landing.metroStations, currentState.metroStations)) return false
    if (!sameStringList(landing.subTypes, currentState.subTypes)) return false
    if ((landing.searchComplex || '') !== (currentState.searchComplex || '')) return false
    const wantEoselia = targetDeal === 'sale' ? Boolean(currentState.filterEoselia) : false
    const wantErecovery = targetDeal === 'sale' ? Boolean(currentState.filterErecovery) : false
    if (Boolean(landing.eoselia) !== wantEoselia) return false
    if (Boolean(landing.erecovery) !== wantErecovery) return false
    return true
  })

  if (exactMatch?.path) {
    return { pathname: exactMatch.path, state: viewOnlyState }
  }

  const fallbackPath =
    CORE_CATALOG_PATHS[targetDeal]?.[category] ||
    (targetDeal === 'rent' ? '/orenda-kvartyr' : '/flats')

  if (currentLanding && !currentLanding.isCore) {
    return {
      pathname: fallbackPath,
      state: {
        catalogPreset: {
          reset: true,
          districts: currentState.districts || [],
          metroStations: currentState.metroStations || [],
          subTypes: currentState.subTypes || [],
          searchComplex: currentState.searchComplex || '',
          searchStreet: currentState.searchStreet || '',
          searchHouse: currentState.searchHouse || '',
          q: currentState.searchQuery || '',
          minArea: currentState.minArea || '',
          maxArea: currentState.maxArea || '',
          states: currentState.states || [],
          minFloor: currentState.minFloor || '',
          maxFloor: currentState.maxFloor || '',
          minFloorsTotal: currentState.minFloorsTotal || '',
          maxFloorsTotal: currentState.maxFloorsTotal || '',
          viewMode: currentState.viewMode || 'list',
        },
      },
    }
  }

  return { pathname: fallbackPath, state: viewOnlyState }
}
