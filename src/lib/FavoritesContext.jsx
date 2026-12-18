import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { trackFavorite } from '@/lib/analytics'

const FavoritesContext = createContext(null)
export const FAVORITES_KEY = 'favorites'
const LEGACY_FAVORITES_KEY = 'kharkov-realter-favorites'
const FAVORITES_ITEMS_KEY = 'kharkov-realter-favorites-items'

export const normalizeFavoriteIds = (rawList) => {
  if (!Array.isArray(rawList)) return []
  const seen = new Set()
  const result = []

  rawList.forEach((rawId) => {
    const strId = String(rawId || '').trim()
    if (!strId || seen.has(strId)) return
    seen.add(strId)
    result.push(strId)
  })

  return result
}

const readStorage = (key, fallback) => {
  if (typeof window === 'undefined') return fallback
  try {
    const stored = localStorage.getItem(key)
    if (!stored) return fallback
    return JSON.parse(stored)
  } catch {
    return fallback
  }
}

const readInitialFavorites = () => {
  if (typeof window === 'undefined') return []
  try {
    const currentRaw = localStorage.getItem(FAVORITES_KEY)
    if (currentRaw !== null) {
      return normalizeFavoriteIds(JSON.parse(currentRaw))
    }

    const legacyRaw = localStorage.getItem(LEGACY_FAVORITES_KEY)
    if (legacyRaw) {
      const migrated = normalizeFavoriteIds(JSON.parse(legacyRaw))
      if (migrated.length > 0) {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(migrated))
        return migrated
      }
    }
  } catch {
    // Storage unavailable or corrupted
  }
  return []
}

export const FavoritesProvider = ({ children }) => {
  const [favorites, setFavorites] = useState(readInitialFavorites)
  const [favoriteItems, setFavoriteItems] = useState(() => readStorage(FAVORITES_ITEMS_KEY, {}))
  const favoritesRef = useRef(favorites)

  useEffect(() => {
    favoritesRef.current = favorites
  }, [favorites])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites))
    } catch {
      // Storage unavailable or full
    }
  }, [favorites])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      localStorage.setItem(FAVORITES_ITEMS_KEY, JSON.stringify(favoriteItems))
    } catch {
      // Storage unavailable or full
    }
  }, [favoriteItems])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleStorageSync = (e) => {
      if (e.key === FAVORITES_KEY) {
        setFavorites(e.newValue ? normalizeFavoriteIds(JSON.parse(e.newValue)) : [])
      } else if (e.key === FAVORITES_ITEMS_KEY) {
        setFavoriteItems(e.newValue ? JSON.parse(e.newValue) || {} : {})
      }
    }

    window.addEventListener('storage', handleStorageSync)
    return () => window.removeEventListener('storage', handleStorageSync)
  }, [])

  const toggleFavorite = useCallback((id, propertyData = null) => {
    if (!id) return
    const stringId = String(id).trim()
    if (!stringId) return

    const wasSaved = favoritesRef.current.includes(stringId)
    trackFavorite(wasSaved ? 'remove' : 'add', stringId)

    setFavorites((prev) => {
      const isSaved = prev.includes(stringId)
      if (isSaved) {
        setFavoriteItems((prevItems) => {
          if (!prevItems[stringId]) return prevItems
          const nextItems = { ...prevItems }
          delete nextItems[stringId]
          return nextItems
        })
        return prev.filter((favId) => favId !== stringId)
      }

      if (propertyData) {
        setFavoriteItems((prevItems) => ({
          ...prevItems,
          [stringId]: propertyData,
        }))
      }
      return [...prev, stringId]
    })
  }, [])

  const saveFavoriteItem = useCallback((propertyData) => {
    if (!propertyData?.id) return
    const stringId = String(propertyData.id).trim()
    if (!stringId) return

    setFavoriteItems((prevItems) => {
      if (prevItems[stringId]) return prevItems
      return {
        ...prevItems,
        [stringId]: propertyData,
      }
    })
  }, [])

  const addFavorites = useCallback((ids = [], itemsById = {}) => {
    const incoming = normalizeFavoriteIds(ids)
    if (incoming.length === 0) return

    setFavorites((prev) => normalizeFavoriteIds([...prev, ...incoming]))

    if (itemsById && typeof itemsById === 'object') {
      setFavoriteItems((prevItems) => {
        let changed = false
        const nextItems = { ...prevItems }
        incoming.forEach((id) => {
          const item = itemsById[id]
          if (item?.id && !nextItems[id]) {
            nextItems[id] = item
            changed = true
          }
        })
        return changed ? nextItems : prevItems
      })
    }
  }, [])

  const removeFavorite = useCallback((id) => {
    if (!id) return
    const stringId = String(id).trim()

    setFavorites((prev) => prev.filter((favId) => favId !== stringId))
    setFavoriteItems((prevItems) => {
      if (!prevItems[stringId]) return prevItems
      const nextItems = { ...prevItems }
      delete nextItems[stringId]
      return nextItems
    })
  }, [])

  const isFavorite = useCallback((id) => {
    if (!id) return false
    return favorites.includes(String(id).trim())
  }, [favorites])

  const value = useMemo(
    () => ({
      favorites,
      favoriteItems,
      toggleFavorite,
      saveFavoriteItem,
      addFavorites,
      removeFavorite,
      isFavorite,
    }),
    [favorites, favoriteItems, toggleFavorite, saveFavoriteItem, addFavorites, removeFavorite, isFavorite]
  )

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export const useFavorites = () => {
  const context = useContext(FavoritesContext)
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider')
  }
  return context
}
