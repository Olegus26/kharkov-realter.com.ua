import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const ROOT_DIR = path.resolve(path.dirname(__filename), '..')
const CONFIG_PATH = path.join(ROOT_DIR, 'src', 'pages', 'realty', 'catalogConfig.js')
const OUT_PHP = path.join(ROOT_DIR, 'public', 'api', 'subtype_keywords.json')

const { SUBTYPE_MATCH_KEYWORDS } = await import(pathToFileURL(CONFIG_PATH).href)

if (!Array.isArray(SUBTYPE_MATCH_KEYWORDS) || SUBTYPE_MATCH_KEYWORDS.length === 0) {
  console.error('SUBTYPE_MATCH_KEYWORDS is empty — refusing to write subtype_keywords.json')
  process.exit(1)
}

fs.writeFileSync(OUT_PHP, JSON.stringify(SUBTYPE_MATCH_KEYWORDS, null, 2) + '\n', 'utf8')
console.log(`Generated ${SUBTYPE_MATCH_KEYWORDS.length} subtype keywords -> public/api/subtype_keywords.json`)
