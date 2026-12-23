import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const ROOT_DIR = path.resolve(path.dirname(__filename), '..')
const CONFIG_PATH = path.join(ROOT_DIR, 'src', 'pages', 'realty', 'catalogConfig.js')
const LANDINGS_PATH = path.join(ROOT_DIR, 'src', 'data', 'seoLandings.generated.json')
const NEW_BUILDINGS_PATH = path.join(ROOT_DIR, 'src', 'data', 'newBuildingsIndex.json')
const MATCHER_PATH = path.join(ROOT_DIR, 'src', 'lib', 'complexMatcher.js')
const OUT_PHP = path.join(ROOT_DIR, 'public', 'api', 'subtype_keywords.json')

const { SUBTYPE_MATCH_KEYWORDS } = await import(pathToFileURL(CONFIG_PATH).href)
const { COMPLEX_NAME_ALIASES } = await import(pathToFileURL(MATCHER_PATH).href)

if (!Array.isArray(SUBTYPE_MATCH_KEYWORDS) || SUBTYPE_MATCH_KEYWORDS.length === 0) {
  console.error('SUBTYPE_MATCH_KEYWORDS is empty — refusing to write subtype_keywords.json')
  process.exit(1)
}

const keywordSet = new Set()
const addKeyword = (raw) => {
  if (typeof raw !== 'string') return
  const normalized = raw.trim().toLowerCase()
  if (normalized) keywordSet.add(normalized)
}

SUBTYPE_MATCH_KEYWORDS.forEach(addKeyword)

if (fs.existsSync(LANDINGS_PATH)) {
  const landings = JSON.parse(fs.readFileSync(LANDINGS_PATH, 'utf8'))
  if (Array.isArray(landings)) {
    landings.forEach((item) => {
      const patterns = item?.match?.complexPatterns
      if (Array.isArray(patterns)) {
        patterns.forEach(addKeyword)
      }
    })
  }
}

const addJkVariants = (clean) => {
  if (!clean || clean.length < 3 || /^(?:вул\.|просп\.|пров\.|бульв\.|майдан)/i.test(clean)) return
  addKeyword(`жк ${clean}`)
  addKeyword(`жк «${clean}`)
  addKeyword(`жк "${clean}`)
}

if (fs.existsSync(NEW_BUILDINGS_PATH)) {
  const complexes = JSON.parse(fs.readFileSync(NEW_BUILDINGS_PATH, 'utf8'))
  if (Array.isArray(complexes)) {
    complexes.forEach((c) => {
      const name = String(c?.name || '').trim()
      if (!name || !/^жк\s+/i.test(name)) return
      const clean = name.replace(/^жк\s+/i, '').replace(/[«»"']/g, '').trim().toLowerCase()
      addJkVariants(clean)
      const aliases = COMPLEX_NAME_ALIASES[clean]
      if (Array.isArray(aliases)) {
        aliases.forEach(addJkVariants)
      }
    })
  }
}

const keywords = Array.from(keywordSet)
fs.writeFileSync(OUT_PHP, JSON.stringify(keywords, null, 2) + '\n', 'utf8')
console.log(`Generated ${keywords.length} subtype & complex keywords -> public/api/subtype_keywords.json`)
