export const isValidStatPrice = (item, deal = 'sale', category = '') => {
  if (!item || item.is_sold) return false
  const price = Number(item.price)
  if (!Number.isFinite(price) || price < 1000) return false

  const effectiveCategory = category || item.type || 'apartment'
  if (deal === 'rent') {
    const maxCap = effectiveCategory === 'apartment' ? 150000 : 500000
    return price <= maxCap
  }

  const maxCap = effectiveCategory === 'apartment' ? 1500000 : effectiveCategory === 'house' ? 3000000 : 5000000
  if (price > maxCap) return false

  const area = Number(item.area) || 0
  if ((effectiveCategory === 'apartment' || effectiveCategory === 'house') && area > 0 && price / area > 15000) {
    return false
  }
  return true
}

const computeMedian = (values = []) => {
  if (!Array.isArray(values) || values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return Math.round(sorted[mid])
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2)
}

export const computeCatalogMarketStats = (items = [], category = 'apartment', deal = 'sale') => {
  const activeWithPrice = []
  const byRoomPrices = { 1: [], 2: [], 3: [] }

  for (const item of Array.isArray(items) ? items : []) {
    if (!isValidStatPrice(item, deal, category)) continue
    const price = Number(item.price)
    activeWithPrice.push(price)

    if (category === 'apartment') {
      const r = Number(item.rooms)
      if (r === 1 || r === 2 || r === 3) {
        byRoomPrices[r].push(price)
      }
    }
  }

  if (activeWithPrice.length === 0) {
    return { totalCount: 0, minPrice: 0, avgPrice: 0, maxPrice: 0, byRooms: {} }
  }

  const byRooms = {}
  ;[1, 2, 3].forEach((r) => {
    const list = byRoomPrices[r]
    if (list.length === 0) return
    byRooms[r] = {
      count: list.length,
      minPrice: Math.min(...list),
      avgPrice: computeMedian(list),
    }
  })

  return {
    totalCount: activeWithPrice.length,
    minPrice: Math.min(...activeWithPrice),
    avgPrice: computeMedian(activeWithPrice),
    maxPrice: Math.max(...activeWithPrice),
    byRooms,
  }
}
