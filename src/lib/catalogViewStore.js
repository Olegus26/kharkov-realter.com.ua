import { useSyncExternalStore } from 'react'

let isCatalogMapMode = false
const listeners = new Set()

export const setCatalogMapActive = (nextValue) => {
  const normalized = Boolean(nextValue)
  if (isCatalogMapMode === normalized) return
  isCatalogMapMode = normalized
  listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const getSnapshot = () => isCatalogMapMode

export const useIsCatalogMapActive = () => useSyncExternalStore(subscribe, getSnapshot, () => false)
