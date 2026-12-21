import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

// Build-time selector for active series/event icon & OG image from public/assets/.
// Reads SERIES_LIST directly from src/data/collectibles.ts (single source of truth):
// 1. Currently running event (isActive + within startsAt..endsAt)
// 2. Latest active series in SERIES_LIST (even if permanent / non-event)
// Falls back to icon.png / og-image.jpg if series-specific asset does not exist.
interface ParsedSeriesMeta {
  code: string
  isActive: boolean
  isLimited: boolean
  startsAt?: string
  endsAt?: string
}

function parseSeriesList(collectiblesPath: string): ParsedSeriesMeta[] {
  if (!fs.existsSync(collectiblesPath)) return []
  const source = fs.readFileSync(collectiblesPath, 'utf8')
  const startMatch = source.match(/export\s+const\s+SERIES_LIST[^=]*=\s*\[/)
  if (!startMatch || startMatch.index === undefined) return []

  const arrayStart = startMatch.index + startMatch[0].length
  let bracketDepth = 1
  let cursor = arrayStart
  while (cursor < source.length && bracketDepth > 0) {
    const ch = source[cursor]
    if (ch === '[') bracketDepth += 1
    else if (ch === ']') bracketDepth -= 1
    cursor += 1
  }
  const arrayBody = source.slice(arrayStart, cursor - 1)

  const blocks: string[] = []
  let braceDepth = 0
  let blockStart = -1
  for (let i = 0; i < arrayBody.length; i += 1) {
    const ch = arrayBody[i]
    if (ch === '{') {
      if (braceDepth === 0) blockStart = i
      braceDepth += 1
    } else if (ch === '}') {
      braceDepth -= 1
      if (braceDepth === 0 && blockStart !== -1) {
        blocks.push(arrayBody.slice(blockStart, i + 1))
        blockStart = -1
      }
    }
  }

  return blocks
    .map((block): ParsedSeriesMeta | null => {
      const code = block.match(/code:\s*['"]([^'"]+)['"]/)?.[1]?.toLowerCase()
      if (!code) return null
      const isActive = /isActive:\s*true/.test(block)
      const isLimited = /isLimited:\s*true/.test(block)
      const startsAt = block.match(/startsAt:\s*['"]([^'"]+)['"]/)?.[1]
      const endsAt = block.match(/endsAt:\s*['"]([^'"]+)['"]/)?.[1]
      return { code, isActive, isLimited, startsAt, endsAt }
    })
    .filter((entry): entry is ParsedSeriesMeta => entry !== null)
}

function resolveActiveSeriesCode(seriesList: ParsedSeriesMeta[], now: number): string | null {
  const isWithinWindow = (s: ParsedSeriesMeta) => {
    const started = !s.startsAt || now >= new Date(s.startsAt).getTime()
    const notEnded = !s.endsAt || now <= new Date(s.endsAt).getTime()
    return started && notEnded
  }

  // 1. Prefer active limited/event series currently within its window (latest entry wins)
  const activeEvents = seriesList.filter(
    (s) => s.isActive && (s.isLimited || s.startsAt || s.endsAt) && isWithinWindow(s)
  )
  if (activeEvents.length > 0) {
    return activeEvents[activeEvents.length - 1].code
  }

  // 2. Otherwise pick the latest active permanent/started series (even non-event)
  const activePermanent = seriesList.filter((s) => s.isActive && isWithinWindow(s))
  if (activePermanent.length > 0) {
    return activePermanent[activePermanent.length - 1].code
  }

  return null
}

function activeSeriesMetaPlugin(): Plugin {
  return {
    name: 'capit-active-series-meta',
    transformIndexHtml(html) {
      const rootDir = process.cwd()
      const assetsDir = path.resolve(rootDir, 'public', 'assets')
      const collectiblesPath = path.resolve(rootDir, 'src', 'data', 'collectibles.ts')

      const seriesList = parseSeriesList(collectiblesPath)
      const code = resolveActiveSeriesCode(seriesList, Date.now())

      const ogFile =
        code && fs.existsSync(path.join(assetsDir, `og-image-${code}.jpg`))
          ? `og-image-${code}.jpg`
          : 'og-image.jpg'
      const iconFile =
        code && fs.existsSync(path.join(assetsDir, `icon-${code}.png`))
          ? `icon-${code}.png`
          : 'icon.png'

      const ogUrl = `https://capit.web.id/assets/${ogFile}`
      const iconHref = `./assets/${iconFile}`

      return html
        .replace(
          /<meta property="og:image" content="[^"]*"\s*\/>/,
          `<meta property="og:image" content="${ogUrl}" />`
        )
        .replace(
          /<meta name="twitter:image" content="[^"]*"\s*\/>/,
          `<meta name="twitter:image" content="${ogUrl}" />`
        )
        .replace(
          /<link rel="apple-touch-icon"[^>]*\/>/,
          `<link rel="apple-touch-icon" sizes="180x180" href="${iconHref}" />`
        )
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), activeSeriesMetaPlugin()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-three', test: /[\\/]node_modules[\\/]three[\\/]/ },
            { name: 'vendor-r3f', test: /[\\/]node_modules[\\/]@react-three[\\/](fiber|drei)[\\/]/ },
            { name: 'vendor-rapier', test: /[\\/]node_modules[\\/](@react-three[\\/]rapier|@dimforge)[\\/]/ },
            { name: 'vendor-supabase', test: /[\\/]node_modules[\\/]@supabase[\\/]/ },
          ],
        },
      },
    },
  },
})
