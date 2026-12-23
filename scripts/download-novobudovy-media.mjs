import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const MEDIA_BASE = path.join(ROOT, 'novobudovy-media', 'images', 'novobudovy')
const PHOTOS_DIR = path.join(MEDIA_BASE, 'photos')
const LAYOUTS_DIR = path.join(MEDIA_BASE, 'layouts')

const CONCURRENCY = 24
const MAX_RETRIES = 3
const TIMEOUT_MS = 25000

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const downloadFile = async (url, destPath) => {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 256) {
    return { ok: true, cached: true, bytes: fs.statSync(destPath).size }
  }

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        },
        signal: controller.signal,
      })
      clearTimeout(timer)
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer())
        if (buf.length > 100) {
          fs.writeFileSync(destPath, buf)
          return { ok: true, cached: false, bytes: buf.length }
        }
      }
      if (attempt < MAX_RETRIES) await sleep(500 * (attempt + 1))
    } catch {
      clearTimeout(timer)
      if (attempt < MAX_RETRIES) await sleep(700 * (attempt + 1))
    }
  }
  return { ok: false, cached: false, bytes: 0 }
}

const getPhotoFileName = (url) => {
  const m = String(url || '').match(/\/building-origin-image\/(\d+)\.([a-z0-9]+)(?:\.webp)?$/i)
  if (!m) return null
  return `${m[1]}.webp`
}

const getLayoutFileName = (url) => {
  const m = String(url || '').match(/\/layouts\/(\d+)\.([a-z0-9]+)(\.webp)?$/i)
  if (!m) return null
  const ext = m[3] ? 'webp' : m[2].toLowerCase()
  return `${m[1]}.${ext}`
}

const main = async () => {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true })
  fs.mkdirSync(LAYOUTS_DIR, { recursive: true })

  const detailsPath = path.join(ROOT, 'src', 'data', 'newBuildingsDetails.json')
  const indexPath = path.join(ROOT, 'src', 'data', 'newBuildingsIndex.json')
  const phpPath = path.join(ROOT, 'public', 'api', 'new_buildings.json')

  const details = JSON.parse(fs.readFileSync(detailsPath, 'utf8'))

  // Collect all unique remote photo & layout tasks
  const tasks = []
  const seenDest = new Set()
  const photoUrlToLocal = new Map()
  const layoutUrlToLocal = new Map()

  for (const c of Object.values(details)) {
    const allPhotos = [c.cover, ...(c.images || [])].filter(Boolean)
    for (const url of allPhotos) {
      if (!url.startsWith('https://')) continue
      const fileName = getPhotoFileName(url)
      if (!fileName) continue
      const localPath = `/images/novobudovy/photos/${fileName}`
      photoUrlToLocal.set(url, localPath)
      const destPath = path.join(PHOTOS_DIR, fileName)
      if (!seenDest.has(destPath)) {
        seenDest.add(destPath)
        tasks.push({ type: 'photo', url, destPath, localPath })
      }
    }

    for (const l of c.layouts || []) {
      // Use the highest-quality local target (zoomImage is already optimal origin or 1600px webp)
      const bestUrl = l.zoomImage || l.image
      if (!bestUrl || !bestUrl.startsWith('https://')) continue
      const fileName = getLayoutFileName(bestUrl)
      if (!fileName) continue
      const localPath = `/images/novobudovy/layouts/${fileName}`
      layoutUrlToLocal.set(bestUrl, localPath)
      if (l.image) layoutUrlToLocal.set(l.image, localPath)
      const destPath = path.join(LAYOUTS_DIR, fileName)
      if (!seenDest.has(destPath)) {
        seenDest.add(destPath)
        tasks.push({ type: 'layout', url: bestUrl, destPath, localPath })
      }
    }
  }

  console.log(`Downloading ${tasks.length} unique media files (${tasks.filter((t) => t.type === 'photo').length} photos + ${tasks.filter((t) => t.type === 'layout').length} layouts)...`)

  let idx = 0
  let done = 0
  let failed = []
  let totalPhotoBytes = 0
  let totalLayoutBytes = 0

  const worker = async () => {
    while (idx < tasks.length) {
      const task = tasks[idx++]
      const res = await downloadFile(task.url, task.destPath)
      if (!res.ok) {
        failed.push(task)
      } else if (task.type === 'photo') {
        totalPhotoBytes += res.bytes
      } else {
        totalLayoutBytes += res.bytes
      }
      done += 1
      if (done % 250 === 0 || done === tasks.length) {
        console.log(`Progress: ${done}/${tasks.length} (failed: ${failed.length})`)
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker))

  if (failed.length > 0) {
    console.error(`FAILED ${failed.length} downloads:`, failed.slice(0, 10).map((f) => f.url))
    process.exit(1)
  }

  // Rewrite JSON datasets to point 100% to local /images/novobudovy/... paths
  for (const c of Object.values(details)) {
    if (c.cover && photoUrlToLocal.has(c.cover)) {
      c.cover = photoUrlToLocal.get(c.cover)
    }
    if (Array.isArray(c.images)) {
      c.images = c.images.map((u) => photoUrlToLocal.get(u) || u)
    }
    if (Array.isArray(c.layouts)) {
      c.layouts = c.layouts.map((l) => {
        const local = layoutUrlToLocal.get(l.zoomImage) || layoutUrlToLocal.get(l.image)
        if (!local) return l
        return {
          ...l,
          image: local,
          zoomImage: local,
        }
      })
    }
  }

  const indexData = JSON.parse(fs.readFileSync(indexPath, 'utf8')).map((c) => ({
    ...c,
    cover: (c.cover && photoUrlToLocal.get(c.cover)) || details[c.slug]?.cover || c.cover,
  }))

  const phpData = JSON.parse(fs.readFileSync(phpPath, 'utf8'))
  for (const [slug, item] of Object.entries(phpData)) {
    const localCover = details[slug]?.cover || ''
    item.cover = localCover ? `https://kharkov-realter.com.ua${localCover}` : ''
  }

  fs.writeFileSync(detailsPath, JSON.stringify(details), 'utf8')
  fs.writeFileSync(indexPath, JSON.stringify(indexData), 'utf8')
  fs.writeFileSync(phpPath, JSON.stringify(phpData), 'utf8')

  console.log('\n=== LOCAL MEDIA MIGRATION COMPLETE ===')
  console.log(`Photos:  ${tasks.filter((t) => t.type === 'photo').length} files (${(totalPhotoBytes / 1024 / 1024).toFixed(1)} MB)`)
  console.log(`Layouts: ${tasks.filter((t) => t.type === 'layout').length} files (${(totalLayoutBytes / 1024 / 1024).toFixed(1)} MB)`)
  console.log(`Total:   ${tasks.length} files (${((totalPhotoBytes + totalLayoutBytes) / 1024 / 1024).toFixed(1)} MB)`)
  console.log(`Folder:  ${MEDIA_BASE}`)
}

main().catch((err) => {
  console.error('Migration failed:', err)
  process.exit(1)
})
