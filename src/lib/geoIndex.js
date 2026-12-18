let geoIndexPromise = null

const STREET_TYPE_REGEX =
  /(^|\s+)(вул\.|вулиця|пров\.|провулок|просп\.|проспект|пр-т|пер\.|ул\.|улица|шосе|шоссе|наб\.|набережна|набережная|бульвар|бул\.|б-р|майдан|м-н|площа|пл\.|площадь|в'їзд|в’їзд|в-д|вїзд|въезд|тупик|туп\.|узв\.|узвіз|спуск|пр-д|проїзд|проезд)(\s+|$)/gi

const OPTIONAL_TITLES_REGEX = /(^|\s+)(академіка|академика|акад|професора|профессора|проф|генерала|ген)(\s+|$)/gi

const normalizeStreet = (name) => {
  if (!name) return ''
  return String(name)
    .toLowerCase()
    .replace(/['’`ʼ]/g, "'")
    .replace(STREET_TYPE_REGEX, ' ')
    .replace(STREET_TYPE_REGEX, ' ')
    .replace(/[.,"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const buildSortedTokensKey = (normalized) => {
  if (!normalized) return ''
  return normalized.split(' ').filter(Boolean).sort().join(' ')
}

const stripAcademicTitles = (normalized) => {
  if (!normalized) return ''
  return normalized.replace(OPTIONAL_TITLES_REGEX, ' ').replace(/\s+/g, ' ').trim()
}

const normalizeHouse = (building) => {
  if (!building) return []
  const clean = String(building).trim().toUpperCase()
  if (!clean) return []

  const variants = [
    clean,
    clean.replace(/\s+/g, '-'),
    clean.replace(/[\s-]+/g, ''),
    clean.replace(/-/g, ' '),
  ]
  const digits = clean.replace(/[^\d]/g, '')
  if (digits) variants.push(digits)
  return Array.from(new Set(variants))
}

const computeStreetMidpoint = (streetEntry, streetHouses) => {
  const bounds = streetEntry?.map_bounds
  const hasBounds =
    bounds &&
    typeof bounds.top_lat === 'number' &&
    typeof bounds.bottom_lat === 'number' &&
    typeof bounds.top_lon === 'number' &&
    typeof bounds.bottom_lon === 'number'

  const centerLat = hasBounds ? (bounds.top_lat + bounds.bottom_lat) / 2 : null
  const centerLon = hasBounds ? (bounds.top_lon + bounds.bottom_lon) / 2 : null

  if (streetHouses && typeof streetHouses === 'object') {
    const houseCoords = Object.values(streetHouses).filter(
      (pt) => Array.isArray(pt) && typeof pt[0] === 'number' && typeof pt[1] === 'number'
    )

    if (houseCoords.length > 0) {
      const targetLat =
        centerLat !== null
          ? centerLat
          : houseCoords.reduce((acc, pt) => acc + pt[0], 0) / houseCoords.length
      const targetLon =
        centerLon !== null
          ? centerLon
          : houseCoords.reduce((acc, pt) => acc + pt[1], 0) / houseCoords.length

      // Snap to the closest actual point along the street so curved/L-shaped streets never place pins off-road
      let bestPoint = houseCoords[0]
      let bestDistSq = Infinity
      for (let i = 0; i < houseCoords.length; i++) {
        const pt = houseCoords[i]
        const dLat = pt[0] - targetLat
        const dLon = pt[1] - targetLon
        const distSq = dLat * dLat + dLon * dLon
        if (distSq < bestDistSq) {
          bestDistSq = distSq
          bestPoint = pt
        }
      }
      return bestPoint
    }
  }

  if (centerLat !== null && centerLon !== null) {
    return [centerLat, centerLon]
  }

  return null
}

export const getGeoIndex = async () => {
  if (geoIndexPromise) return geoIndexPromise

  geoIndexPromise = (async () => {
    const [streetsModule, housesModule] = await Promise.all([
      import('@/data/streets.json'),
      import('@/data/houses.json'),
    ])

    const streets = streetsModule.default || streetsModule
    const houses = housesModule.default || housesModule

    const streetMap = new Map()
    const tokenStreetMap = new Map()

    const addCandidate = (map, key, entry) => {
      if (!key) return
      if (!map.has(key)) map.set(key, [])
      const list = map.get(key)
      if (!list.includes(entry)) list.push(entry)
    }

    streets.forEach((s) => {
      const names = [s.current_name, ...(s.old_names || [])]
      names.forEach((n) => {
        const norm = normalizeStreet(n)
        if (!norm) return
        addCandidate(streetMap, norm, s)
        addCandidate(tokenStreetMap, buildSortedTokensKey(norm), s)

        const stripped = stripAcademicTitles(norm)
        if (stripped && stripped !== norm) {
          addCandidate(tokenStreetMap, buildSortedTokensKey(stripped), s)
        }
      })
    })

    const resolveCandidates = (street) => {
      const clean = normalizeStreet(street)
      if (!clean) return null

      const direct = streetMap.get(clean)
      if (direct && direct.length > 0) return direct

      const byTokens = tokenStreetMap.get(buildSortedTokensKey(clean))
      if (byTokens && byTokens.length > 0) return byTokens

      const stripped = stripAcademicTitles(clean)
      if (stripped) {
        const byStripped =
          streetMap.get(stripped) || tokenStreetMap.get(buildSortedTokensKey(stripped))
        if (byStripped && byStripped.length > 0) return byStripped
      }

      return null
    }

    const findLocation = (street, building) => {
      if (!street) return null
      const candidates = resolveCandidates(street)
      if (!candidates || candidates.length === 0) return null

      const cleanBuilding = building ? String(building).trim() : ''

      if (cleanBuilding) {
        const houseVariants = normalizeHouse(cleanBuilding)

        // 1. Exact house match across candidate streets
        for (const s of candidates) {
          const streetHouses = houses[s.street_id]
          if (!streetHouses) continue
          for (const hv of houseVariants) {
            if (streetHouses[hv]) {
              return { coords: streetHouses[hv], precision: 'building' }
            }
          }
        }

        // 2. Base house number match (e.g. '14-А' -> '14')
        const digits = cleanBuilding.replace(/[^\d]/g, '')
        if (digits) {
          for (const s of candidates) {
            const streetHouses = houses[s.street_id]
            if (streetHouses && streetHouses[digits]) {
              return { coords: streetHouses[digits], precision: 'building' }
            }
          }
        }
      }

      // 3. Middle of the street (always used when building is absent or hidden for houses)
      for (const s of candidates) {
        const midpoint = computeStreetMidpoint(s, houses[s.street_id])
        if (midpoint) {
          return { coords: midpoint, precision: 'street' }
        }
      }

      return null
    }

    const findCoords = (street, building) => {
      const result = findLocation(street, building)
      return result ? result.coords : null
    }

    return {
      streets,
      houses,
      streetMap,
      findLocation,
      findCoords,
      normalizeStreet,
    }
  })()

  return geoIndexPromise
}
