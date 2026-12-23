const STREET_ONLY_RE = /^(?:вул\.|просп\.|пров\.|бульв\.|майдан|пл\.)/i
const NON_APARTMENT_COMPLEX_RE = /^(?:км|кп|таунхаус)\s+/i

// Curated Ukrainian/Russian aliases for Kharkiv residential complexes
export const COMPLEX_NAME_ALIASES = {
  'бурштиновий': ['янтарний', 'янтарный'],
  'казка': ['сказка'],
  'пташка': ['птичка'],
  'пролісок': ['пролисок'],
  'меридіан': ['меридиан'],
  'мангеттен': ['манхеттен', 'manhattan'],
  'перемоги 2': ['перемоги-2', 'победы 2', 'победы-2'],
  'миру-3': ['миру 3', 'мира-3', 'мира 3'],
  'райдужний': ['радужний', 'радужный'],
  'сокільники': ['сокольники'],
  'гідропарк': ['гидропарк'],
  'шекспіра': ['шекспира'],
  'олексіївські акварелі': ['алексеевские акварели'],
  'воробйові гори': ['воробьевы горы'],
  'річковий квартал': ['речной квартал'],
  'бестужевські сади': ['бестужевские сады'],
  'європейський': ['европейский'],
  'надія': ['надежда'],
  'пурпурові вітрила': ['алые паруса'],
  "подвір'я": ['подворье'],
  'авіаційний': ['авиационный'],
  'спортивний': ['спортивный'],
  'куликовський': ['куликовский'],
  'оазис': ['оазіс'],
}

// Street disambiguation guards for same-name / multi-branch complexes in Kharkiv
const STREET_GUARDS_BY_CLEAN_NAME = {
  // ЖК Райдужний (Мегаінвестбуд, вул. Зубарєва 34а) vs ЖК Райдужний-3 (ЖС-1, просп. Льва Ландау 52)
  'райдужний': { include: ['зубарєв', 'зубарев'] },
  // ЖК Оазис (ЖС-1, Героїв Праці / Нескорених) vs smart-house on Велика Панасівська
  'оазис': { include: ['нескорених', 'героїв праці', 'героев труда'] },
  // ЖК Воробйові гори (Шевченківський пров. / Чернівецька) vs Воробйові гори на Полях / Family (Весела / Авіахімічна)
  'воробйові гори': { exclude: ['авіахіміч', 'авиахимич', 'весел'] },
  'воробйові гори на полях': { include: ['авіахіміч', 'авиахимич', 'весел'] },
  'воробйові гори family': { include: ['авіахіміч', 'авиахимич', 'весел'] },
}

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const normalizeCleanComplexName = (complexName) => {
  const raw = String(complexName || '').trim()
  if (!raw || STREET_ONLY_RE.test(raw) || NON_APARTMENT_COMPLEX_RE.test(raw)) {
    return ''
  }
  const low = raw.toLowerCase().replace(/\s+/g, ' ')
  const stripped = low
    .replace(/^(?:жк|жбк|бфк|клубний будинок|резиденція)\s+/i, '')
    .replace(/[«»"']/g, '')
    .trim()
  if (!stripped || stripped.length < 3 || STREET_ONLY_RE.test(stripped)) {
    return ''
  }
  return stripped
}

const matcherCache = new Map()

const getStrictMatcher = (complexName) => {
  const clean = normalizeCleanComplexName(complexName)
  if (!clean) return null
  if (matcherCache.has(clean)) return matcherCache.get(clean)

  const variants = new Set([clean])
  const aliases = COMPLEX_NAME_ALIASES[clean]
  if (Array.isArray(aliases)) {
    aliases.forEach((a) => variants.add(a))
  }

  const exactTokens = new Set()
  const regexes = []
  for (const v of variants) {
    exactTokens.add(`жк ${v}`)
    exactTokens.add(`жк «${v}`)
    exactTokens.add(`жк «${v}»`)
    exactTokens.add(`жк "${v}`)
    exactTokens.add(`жк "${v}"`)
    exactTokens.add(`жк '${v}`)
    exactTokens.add(`жк '${v}'`)
    regexes.push(
      new RegExp(`(?:^|[\\s,.;:(\\n])жк\\s*[«"']?${escapeRegex(v)}(?=[»"']?(?:$|[\\s,.;:)\\n!]))`, 'i')
    )
  }

  const entry = {
    clean,
    exactTokens,
    regexes,
    streetGuard: STREET_GUARDS_BY_CLEAN_NAME[clean] || null,
  }
  matcherCache.set(clean, entry)
  return entry
}

const passesStreetGuard = (property, streetGuard) => {
  if (!streetGuard) return true
  const addrHay = `${property?.street || ''} ${property?.location || ''} ${property?.title || ''}`.toLowerCase()
  if (!addrHay.trim()) return true

  if (Array.isArray(streetGuard.include) && streetGuard.include.length > 0) {
    if (!streetGuard.include.some((needle) => addrHay.includes(needle))) {
      return false
    }
  }
  if (Array.isArray(streetGuard.exclude) && streetGuard.exclude.length > 0) {
    if (streetGuard.exclude.some((needle) => addrHay.includes(needle))) {
      return false
    }
  }
  return true
}

export const matchesComplexName = (property, complexName) => {
  if (!property || !complexName) return false
  const matcher = getStrictMatcher(complexName)
  if (!matcher) return false
  if (!passesStreetGuard(property, matcher.streetGuard)) return false

  if (property.kw) {
    const tokens = String(property.kw).toLowerCase().split('|')
    for (let i = 0; i < tokens.length; i += 1) {
      if (matcher.exactTokens.has(tokens[i].trim())) {
        return true
      }
    }
  }

  const text = `${property.title || ''} ${property.complex || ''} ${property.description || ''}`.toLowerCase()
  if (!text.includes('жк')) return false
  return matcher.regexes.some((re) => re.test(text))
}

export const buildComplexLiveStats = (complexes, saleProperties = []) => {
  const statsBySlug = new Map()
  if (!Array.isArray(complexes) || complexes.length === 0 || !Array.isArray(saleProperties) || saleProperties.length === 0) {
    return statsBySlug
  }

  const activeApartments = saleProperties.filter(
    (p) => p && !p.is_sold && p.type === 'apartment' && p.price > 0
  )

  for (const complex of complexes) {
    const complexName = complex?.name
    if (!complexName) continue
    let count = 0
    let minPrice = Infinity
    for (let i = 0; i < activeApartments.length; i += 1) {
      const prop = activeApartments[i]
      if (matchesComplexName(prop, complexName)) {
        count += 1
        if (prop.price > 0 && prop.price < minPrice) {
          minPrice = prop.price
        }
      }
    }
    if (count > 0) {
      statsBySlug.set(complex.slug, {
        count,
        minPrice: Number.isFinite(minPrice) ? minPrice : null,
      })
    }
  }

  return statsBySlug
}

export const filterPropertiesForComplex = (properties = [], complexName) => {
  if (!complexName || !Array.isArray(properties)) return []
  return properties.filter(
    (p) => p && !p.is_sold && p.type === 'apartment' && matchesComplexName(p, complexName)
  )
}
