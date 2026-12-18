const SESSION_PREFIX = 'kr_viewed_obekt_'

export const formatViewsLabel = (rawCount) => {
  const count = Math.max(0, Number(rawCount) || 0)
  const mod100 = count % 100
  const mod10 = count % 10

  if (mod100 >= 11 && mod100 <= 14) {
    return `${count} переглядів`
  }
  if (mod10 === 1) {
    return `${count} перегляд`
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return `${count} перегляди`
  }
  return `${count} переглядів`
}

export const recordPropertyView = async (propertyId) => {
  if (!propertyId || typeof window === 'undefined') return null

  const cleanId = String(propertyId).trim()
  if (!cleanId) return null

  const sessionKey = `${SESSION_PREFIX}${cleanId}`
  let alreadyViewedInTab = false

  try {
    alreadyViewedInTab = sessionStorage.getItem(sessionKey) === '1'
  } catch {
    alreadyViewedInTab = false
  }

  try {
    const response = alreadyViewedInTab
      ? await fetch(`/api/views?id=${encodeURIComponent(cleanId)}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        })
      : await fetch('/api/views', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ id: cleanId }),
        })

    if (!response.ok) return null

    const data = await response.json()
    if (!alreadyViewedInTab) {
      try {
        sessionStorage.setItem(sessionKey, '1')
      } catch {
        // Ignore storage quota errors
      }
    }

    if (typeof data?.views === 'number') {
      return data.views
    }
    return null
  } catch {
    return null
  }
}
