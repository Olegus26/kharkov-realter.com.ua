import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'uk-UA,uk;q=0.9,en;q=0.5',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
}

const CONCURRENCY = 6
const FETCH_TIMEOUT_MS = 20000
const MAX_RETRIES = 2

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const fetchHtml = async (url) => {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    try {
      const res = await fetch(url, { headers: HEADERS, signal: controller.signal, redirect: 'follow' })
      clearTimeout(timer)
      if (res.status === 404 || res.status === 410) {
        return { status: res.status, html: '' }
      }
      if (res.status >= 200 && res.status < 300) {
        return { status: res.status, html: await res.text() }
      }
      if (attempt < MAX_RETRIES) {
        await sleep(600 * (attempt + 1))
      } else {
        return { status: res.status, html: '' }
      }
    } catch {
      clearTimeout(timer)
      if (attempt < MAX_RETRIES) {
        await sleep(800 * (attempt + 1))
      } else {
        return { status: 0, html: '' }
      }
    }
  }
  return { status: 0, html: '' }
}

const decodeHtmlEntities = (str) =>
  String(str || '')
    .replace(/&sup2;/g, '²')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

const normalizeClass = (raw) => {
  const s = String(raw || '').trim().toLowerCase()
  if (!s) return ''
  if (s.includes('прем') || s.includes('еліт') || s.includes('de luxe') || s.includes('deluxe')) return 'Преміум'
  if (s.includes('бізн')) return 'Бізнес'
  if (s.includes('комф')) return 'Комфорт'
  if (s.includes('екон')) return 'Економ'
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const normalizeDistrict = (raw) => {
  const s = String(raw || '').trim()
  if (!s || s === 'Без району') return ''
  return s.replace(/\s+р-н$/i, ' район')
}

const cleanAddress = (raw) => {
  const s = String(raw || '')
    .replace(/^Харків,\s*/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
  if (!s) return ''
  const parts = s.split(';').map((p) => p.trim()).filter(Boolean)
  if (parts.length <= 2) return parts.join('; ')
  return `${parts[0]} (+ ще ${parts.length - 1} корп.)`
}

const cleanSpecValue = (name, value) => {
  let v = decodeHtmlEntities(value)
  // Clean duplicated developer note like "1801 (3,4, ... дома3,4, ... будинки)"
  if (name === 'Кількість квартир' && v.length > 48) {
    const numMatch = v.match(/^(\d[\d\s]*)/)
    if (numMatch) {
      v = numMatch[1].trim()
    }
  }
  return v
}

const extractSlug = (url, fallbackName, usedSlugs) => {
  let base = ''
  try {
    const u = new URL(url)
    const seg = u.pathname.replace(/\/+$/, '').split('/').pop() || ''
    base = decodeURIComponent(seg)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
  } catch {
    base = ''
  }
  if (!base) {
    base = String(fallbackName || 'jk')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'complex'
  }
  let candidate = base
  let n = 2
  while (usedSlugs.has(candidate)) {
    candidate = `${base}-${n}`
    n += 1
  }
  usedSlugs.add(candidate)
  return candidate
}

const extractRscString = (html) => {
  const chunks = []
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g)) {
    try {
      chunks.push(JSON.parse(`"${m[1]}"`))
    } catch {
      // Skip malformed chunk
    }
  }
  return chunks.join('\n')
}

const extractBalancedJson = (text, startIndex) => {
  const open = text[startIndex]
  const close = open === '[' ? ']' : '}'
  let depth = 0
  let inStr = false
  let escaped = false
  for (let i = startIndex; i < text.length; i++) {
    const ch = text[i]
    if (inStr) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inStr = false
      }
      continue
    }
    if (ch === '"') {
      inStr = true
    } else if (ch === open) {
      depth += 1
    } else if (ch === close) {
      depth -= 1
      if (depth === 0) {
        return text.slice(startIndex, i + 1)
      }
    }
  }
  return null
}

const isBadImageUrl = (url) => {
  const u = String(url || '').trim()
  if (!u || !u.startsWith('https://')) return true
  if (u.includes('lun.ua/images/og.png') || u.includes('lun-logo')) return true
  // LUN schema-project frequently emits dead 404 t.3.1.3/1014/570/*.png thumbnails
  if (u.includes('/t.3.1.3/1014/570/building-origin-image/') && u.endsWith('.png')) return true
  return false
}

const getImageDimensions = (buf) => {
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }
  }
  if (buf.length >= 30 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') {
    const chunk = buf.subarray(12, 16).toString()
    if (chunk === 'VP8X') {
      return {
        w: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)),
        h: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)),
      }
    }
    if (chunk === 'VP8L') {
      const bits = buf.readUInt32LE(21)
      return { w: (bits & 0x3FFF) + 1, h: ((bits >> 14) & 0x3FFF) + 1 }
    }
    if (chunk === 'VP8 ') {
      return { w: buf.readUInt16LE(26) & 0x3FFF, h: buf.readUInt16LE(28) & 0x3FFF }
    }
  }
  if (buf.length >= 16 && buf[0] === 0xFF && buf[1] === 0xD8) {
    let i = 2
    while (i < buf.length - 8) {
      if (buf[i] !== 0xFF) break
      const m = buf[i + 1]
      if (m === 0xC0 || m === 0xC1 || m === 0xC2) {
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) }
      }
      const len = buf.readUInt16BE(i + 2)
      if (!len) break
      i += 2 + len
    }
  }
  return { w: 0, h: 0 }
}

const resolveOptimalLayoutMedia = async (thumbUrl) => {
  const origUrl = thumbUrl.replace(/\/t\.[^/]+\/\d+\/\d+\//, '/origin/').replace(/\.webp$/i, '')
  const hdWebpUrl = thumbUrl.includes('/600/600/')
    ? thumbUrl.replace('/600/600/', '/1600/1600/')
    : thumbUrl

  try {
    const head = await fetch(origUrl, { method: 'HEAD' })
    const size = Number(head.headers.get('content-length')) || 0
    if (head.ok && size > 0 && size <= 450_000) {
      const res = await fetch(origUrl)
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer())
        const { w, h } = getImageDimensions(buf)
        const maxSide = Math.max(w, h)
        const cardUrl = size <= 180_000 && maxSide > 0 && maxSide <= 650 ? origUrl : thumbUrl
        return { image: cardUrl, zoomImage: origUrl, w, h }
      }
    }
  } catch {
    // Fallback to HD WebP below
  }

  try {
    const res = await fetch(hdWebpUrl)
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer())
      const { w, h } = getImageDimensions(buf)
      return { image: thumbUrl, zoomImage: hdWebpUrl, w, h }
    }
  } catch {
    // Fallback
  }

  return { image: thumbUrl, zoomImage: hdWebpUrl, w: 0, h: 0 }
}

const toWatermarkFreeWebp = (url) => {
  const u = String(url || '').trim()
  if (u.includes('/building-origin-image/')) {
    const clean = u
      .replace(/\/t\.[^/]+\/\d+\/\d+\/building-origin-image\//, '/t.1.0.0/1600/1200/building-origin-image/')
      .replace(/\.webp$/i, '')
    return `${clean}.webp`
  }
  return u
}

const toWatermarkFreeOgJpg = (url) => {
  const u = String(url || '').trim()
  if (u.includes('/building-origin-image/')) {
    return u
      .replace(/\/t\.[^/]+\/\d+\/\d+\/building-origin-image\//, '/t.1.0.0/1600/1200/building-origin-image/')
      .replace(/\.webp$/i, '')
  }
  return u
}

const parseMainPage = (html, rawUrl, fallback) => {
  let schema = null
  const schemaMatch = html.match(/<script[^>]*id="schema-project"[^>]*>([\s\S]*?)<\/script>/i)
  if (schemaMatch) {
    try {
      schema = JSON.parse(schemaMatch[1])
    } catch {
      schema = null
    }
  }

  const rsc = extractRscString(html)

  // Extract gallery from RSC first (higher quality), fallback to schema.image; skip branded static-gen-plan maps
  const galleryImages = []
  const seenImages = new Set()

  const addGalleryImage = (url) => {
    const u = String(url || '').trim()
    if (isBadImageUrl(u) || u.includes('static-gen-plan')) return
    const idKey = (u.match(/\/building-origin-image\/(\d+)/) || [])[1] || u
    if (seenImages.has(idKey)) return
    seenImages.add(idKey)
    galleryImages.push(toWatermarkFreeWebp(u))
  }

  const galleryIdx = rsc.indexOf('"gallery":{"images":[')
  if (galleryIdx !== -1) {
    const arrStart = rsc.indexOf('[', galleryIdx)
    const rawArr = extractBalancedJson(rsc, arrStart)
    if (rawArr) {
      try {
        const imgs = JSON.parse(rawArr)
        if (Array.isArray(imgs)) {
          for (const im of imgs) {
            if (im?.imageType === 'static_gen_plan' || String(im?.x2 || '').includes('static-gen-plan')) {
              continue
            }
            if (im?.x2) {
              addGalleryImage(im.x2)
            }
          }
        }
      } catch {
        // Fallback below
      }
    }
  }

  if (Array.isArray(schema?.image)) {
    schema.image.forEach(addGalleryImage)
  } else if (typeof schema?.image === 'string') {
    addGalleryImage(schema.image)
  }

  if (galleryImages.length === 0) {
    const ogMatch = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i)
    if (ogMatch && ogMatch[1] && !isBadImageUrl(ogMatch[1])) {
      addGalleryImage(ogMatch[1])
    }
  }

  // Extract nearest metro stations anchored to this complex's exact pathname
  const metro = []
  try {
    const pathname = new URL(rawUrl).pathname
    const anchor = `"url":"${pathname}","locations":`
    const locIdx = rsc.indexOf(anchor)
    if (locIdx !== -1) {
      const itemsIdx = rsc.indexOf('"items":[', locIdx)
      if (itemsIdx !== -1 && itemsIdx - locIdx < 300) {
        const arrStart = rsc.indexOf('[', itemsIdx)
        const rawArr = extractBalancedJson(rsc, arrStart)
        if (rawArr) {
          const parsedLocs = JSON.parse(rawArr)
          if (Array.isArray(parsedLocs)) {
            for (const loc of parsedLocs.slice(0, 2)) {
              if (!loc?.locationName) continue
              const walk = Number(loc.walkingDuration) || null
              const drive = Number(loc.drivingDuration) || null
              metro.push({
                name: String(loc.locationName).trim(),
                line: String(loc.colorName || '').trim(),
                walkMin: walk,
                driveMin: walk ? null : drive,
              })
            }
          }
        }
      }
    }
  } catch {
    // Ignore metro parse failure
  }

  // Extract developer
  let developer = ''
  if (Array.isArray(schema?.offers?.seller) && schema.offers.seller[0]?.name) {
    developer = decodeHtmlEntities(schema.offers.seller[0].name)
  } else if (schema?.offers?.seller?.name) {
    developer = decodeHtmlEntities(schema.offers.seller.name)
  } else {
    const devMatch = rsc.match(/"developersInfo":\{"developer":\{"companyId":\d+,"name":"([^"]+)"/)
    if (devMatch) developer = decodeHtmlEntities(devMatch[1])
  }

  // Extract characteristics
  const specs = []
  const seenSpecNames = new Set()
  if (Array.isArray(schema?.additionalProperty)) {
    for (const prop of schema.additionalProperty) {
      const name = decodeHtmlEntities(prop?.name)
      const value = cleanSpecValue(name, prop?.value)
      if (!name || !value || seenSpecNames.has(name)) continue
      seenSpecNames.add(name)
      specs.push({ name, value })
    }
  }

  const specByName = Object.fromEntries(specs.map((s) => [s.name.toLowerCase(), s.value]))
  const resolvedClass = normalizeClass(specByName['клас'] || fallback.class || '')
  const resolvedName = decodeHtmlEntities(schema?.name || fallback.jk_name || '')
  const streetAddress = decodeHtmlEntities(schema?.address?.streetAddress || '')
  const resolvedAddress = streetAddress || cleanAddress(fallback.address || '')
  const lat = Number(schema?.geo?.latitude) || null
  const lng = Number(schema?.geo?.longitude) || null

  return {
    name: resolvedName || fallback.jk_name,
    developer,
    class: resolvedClass,
    district: normalizeDistrict(fallback.district),
    address: resolvedAddress,
    fullAddress: decodeHtmlEntities(fallback.address || resolvedAddress),
    lat,
    lng,
    metro,
    cover: galleryImages[0] || '',
    images: galleryImages.slice(0, 6),
    specs,
    floors: specByName['поверховість'] || '',
    buildingsCount: specByName['будинків'] || '',
    technology: specByName['технологія будівництва'] || '',
  }
}

const parseRoomsNumber = (label) => {
  const s = String(label || '').toLowerCase()
  const numMatch = s.match(/(\d+)/)
  if (numMatch) return Number(numMatch[1])
  if (s.includes('смарт') || s.includes('студ')) return 1
  return 0
}

const parseAreaNumbers = (label) => {
  const matches = [...String(label || '').matchAll(/(\d+(?:[.,]\d+)?)/g)]
    .map((m) => Number(m[1].replace(',', '.')))
    .filter((n) => Number.isFinite(n) && n > 5 && n < 1000)
  if (matches.length === 0) return { min: null, max: null }
  return { min: Math.min(...matches), max: Math.max(...matches) }
}

const parseLayoutsPage = (html) => {
  if (!html) return []
  const bodyStart = html.indexOf('<body')
  const body = bodyStart !== -1 ? html.slice(bodyStart) : html
  const blocks = body.split(/<div class="PlansCard(?:\s+[^"]*)?">/).slice(1)

  const layouts = []
  const seen = new Set()

  for (const block of blocks) {
    const imgWebp600 = (block.match(/https:\/\/lun-images\.lunstatic\.net\/[^"'\s,]+600\/600\/layouts\/[^"'\s,]+\.webp/) || [])[0]
    const imgFallback = (block.match(/https:\/\/lun-images\.lunstatic\.net\/[^"'\s,]+\/layouts\/[^"'\s,]+/) || [])[0]
    const image = imgWebp600 || imgFallback || ''
    if (!image) continue

    const descItems = [...block.matchAll(/<div class="PlansCard-item-description">([\s\S]*?)<\/div>/g)].map((m) =>
      decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ''))
    )

    let roomsLabel = ''
    let area = ''
    let floors = ''
    let building = ''
    let delivery = ''
    let status = ''

    for (const item of descItems) {
      if (!item) continue
      const low = item.toLowerCase()
      if (!roomsLabel && (low.includes('кімнат') || low.includes('дворівнев') || low.includes('смарт') || low.includes('студ'))) {
        roomsLabel = item
      } else if (!area && (low.includes('м²') || low.includes('м2'))) {
        area = item
      } else if (!floors && (low.startsWith('поверх') || low.includes('поверхи'))) {
        floors = item.replace(/^поверх(?:и)?:\s*/i, '').trim()
      } else if (!delivery && (/(?:^|\s)\d+\s*кв\.\s*\d{4}/i.test(low) || /^\d{4}\s*(?:р\.|рік)?$/i.test(low))) {
        delivery = item
      } else if (!status && (low.includes('збудован') || low.includes('будуєть') || low.includes('проєкт') || low.includes('заморожен') || low.includes('введен'))) {
        status = item
      } else if (!building && (low.includes('будинок') || low.includes('секці') || low.includes('черг') || low.includes('корп'))) {
        building = item
      }
    }

    const rooms = parseRoomsNumber(roomsLabel)
    const isMultilevel = roomsLabel.toLowerCase().includes('дворівнев')
    const { min: areaMin, max: areaMax } = parseAreaNumbers(area)

    const imgId = (image.match(/\/layouts\/(\d+)/) || [])[1] || image
    const dedupKey = `${imgId}|${rooms}|${area}|${building}`
    if (seen.has(dedupKey)) continue
    seen.add(dedupKey)

    const zoomImage = image.includes('/600/600/')
      ? image.replace('/600/600/', '/1600/1600/')
      : image

    layouts.push({
      id: `${imgId}-${layouts.length + 1}`,
      rooms,
      roomsLabel: roomsLabel || (rooms ? `${rooms} кімн.` : 'Планування'),
      isMultilevel,
      area,
      areaMin,
      areaMax,
      floors,
      building,
      delivery,
      status,
      image,
      zoomImage,
    })
  }

  return layouts
}

const enrichLayoutsMedia = async (layouts) => {
  if (!Array.isArray(layouts) || layouts.length === 0) return layouts
  const enriched = await Promise.all(
    layouts.map(async (l) => {
      const media = await resolveOptimalLayoutMedia(l.image)
      return {
        ...l,
        image: media.image,
        zoomImage: media.zoomImage,
        ...(media.w > 0 && media.h > 0 ? { w: media.w, h: media.h } : {}),
      }
    })
  )
  return enriched
}

const buildSearchKey = (name) =>
  String(name || '')
    .replace(/^(ЖК|КМ|БФК)\s+/i, '')
    .replace(/[«»"']/g, '')
    .trim()

const main = async () => {
  const sourcePath = path.join(ROOT, 'src', 'data', 'complexes.json')
  const rawComplexes = JSON.parse(fs.readFileSync(sourcePath, 'utf8'))

  const usedSlugs = new Set()
  const tasks = rawComplexes.map((item, idx) => ({
    idx,
    raw: item,
    slug: extractSlug(item.url, item.jk_name, usedSlugs),
  }))

  const results = new Array(tasks.length)
  let nextIdx = 0
  let doneCount = 0

  const worker = async () => {
    while (nextIdx < tasks.length) {
      const current = tasks[nextIdx++]
      const { raw, slug } = current
      const isNewUrl = typeof raw.url === 'string' && raw.url.includes('/new/')

      const mainRes = await fetchHtml(raw.url)
      const parsedMain = parseMainPage(mainRes.html, raw.url, raw)

      let layouts = []
      if (isNewUrl) {
        const layoutsUrl = `${raw.url.replace(/\/+$/, '')}-layouts?show_sold=true`
        const layoutsRes = await fetchHtml(layoutsUrl)
        layouts = await enrichLayoutsMedia(parseLayoutsPage(layoutsRes.html))
      }

      const roomsSet = new Set()
      let areaMin = null
      let areaMax = null
      for (const l of layouts) {
        if (l.rooms > 0) roomsSet.add(l.rooms >= 4 ? 4 : l.rooms)
        if (l.areaMin !== null && (areaMin === null || l.areaMin < areaMin)) areaMin = l.areaMin
        if (l.areaMax !== null && (areaMax === null || l.areaMax > areaMax)) areaMax = l.areaMax
      }

      const roomsAvailable = [...roomsSet].sort((a, b) => a - b)

      results[current.idx] = {
        slug,
        jkName: raw.jk_name || parsedMain.name,
        name: parsedMain.name,
        searchKey: buildSearchKey(parsedMain.name),
        developer: parsedMain.developer,
        class: parsedMain.class,
        district: parsedMain.district,
        address: parsedMain.address,
        fullAddress: parsedMain.fullAddress,
        lat: parsedMain.lat,
        lng: parsedMain.lng,
        metro: parsedMain.metro,
        cover: parsedMain.cover,
        images: parsedMain.images,
        specs: parsedMain.specs,
        floors: parsedMain.floors,
        buildingsCount: parsedMain.buildingsCount,
        technology: parsedMain.technology,
        layoutsCount: layouts.length,
        roomsAvailable,
        areaMin,
        areaMax,
        layouts,
      }

      doneCount += 1
      if (doneCount % 20 === 0 || doneCount === tasks.length) {
        console.log(`Synced ${doneCount}/${tasks.length} complexes...`)
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))

  // Sort: complexes with cover + layouts first, then richness, then Ukrainian alphabetical
  const sorted = results
    .filter(Boolean)
    .sort((a, b) => {
      const scoreA = (a.cover ? 1000 : 0) + (a.layoutsCount > 0 ? 500 : 0) + Math.min(a.layoutsCount, 80) + a.specs.length * 5
      const scoreB = (b.cover ? 1000 : 0) + (b.layoutsCount > 0 ? 500 : 0) + Math.min(b.layoutsCount, 80) + b.specs.length * 5
      if (scoreB !== scoreA) return scoreB - scoreA
      return a.name.localeCompare(b.name, 'uk')
    })

  const indexData = sorted.map((c) => ({
    slug: c.slug,
    jkName: c.jkName,
    name: c.name,
    searchKey: c.searchKey,
    developer: c.developer,
    class: c.class,
    district: c.district,
    address: c.address,
    cover: c.cover,
    floors: c.floors,
    buildingsCount: c.buildingsCount,
    technology: c.technology,
    layoutsCount: c.layoutsCount,
    roomsAvailable: c.roomsAvailable,
    areaMin: c.areaMin,
    areaMax: c.areaMax,
    lat: c.lat,
    lng: c.lng,
    metro: c.metro,
  }))

  const detailsMap = {}
  const phpSsrMap = {}

  for (const c of sorted) {
    detailsMap[c.slug] = c
    phpSsrMap[c.slug] = {
      slug: c.slug,
      name: c.name,
      developer: c.developer,
      class: c.class,
      district: c.district,
      address: c.address,
      cover: toWatermarkFreeOgJpg(c.cover),
      layoutsCount: c.layoutsCount,
      roomsAvailable: c.roomsAvailable,
      areaMin: c.areaMin,
      areaMax: c.areaMax,
    }
  }

  fs.writeFileSync(
    path.join(ROOT, 'src', 'data', 'newBuildingsIndex.json'),
    JSON.stringify(indexData),
    'utf8'
  )
  fs.writeFileSync(
    path.join(ROOT, 'src', 'data', 'newBuildingsDetails.json'),
    JSON.stringify(detailsMap),
    'utf8'
  )
  fs.writeFileSync(
    path.join(ROOT, 'public', 'api', 'new_buildings.json'),
    JSON.stringify(phpSsrMap),
    'utf8'
  )

  const totalLayouts = sorted.reduce((acc, c) => acc + c.layoutsCount, 0)
  const withCovers = sorted.filter((c) => c.cover).length
  const withSpecs = sorted.filter((c) => c.specs.length > 0).length
  const withLayouts = sorted.filter((c) => c.layoutsCount > 0).length
  console.log('\n=== SYNC SUMMARY ===')
  console.log(`Complexes: ${sorted.length}`)
  console.log(`With cover photo: ${withCovers}`)
  console.log(`With specs: ${withSpecs}`)
  console.log(`With layouts: ${withLayouts} (total layouts: ${totalLayouts})`)
  console.log(
    `File sizes: index=${(fs.statSync(path.join(ROOT, 'src/data/newBuildingsIndex.json')).size / 1024).toFixed(1)}KB, details=${(fs.statSync(path.join(ROOT, 'src/data/newBuildingsDetails.json')).size / 1024).toFixed(1)}KB, php_ssr=${(fs.statSync(path.join(ROOT, 'public/api/new_buildings.json')).size / 1024).toFixed(1)}KB`
  )
}

main().catch((err) => {
  console.error('Sync failed:', err)
  process.exit(1)
})
