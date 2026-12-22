import { getCachedCatalog, setCachedCatalog } from './cache.js'

/**
 * Bungie texts can embed dynamic values as `{var:<hash>}` (e.g. "in {var:457790546} minutes").
 * The values are not in the manifest: they come from players' profiles (component 1200).
 */
export type StringVariables = Record<string, number>

const CACHE_KEY = 'string_variables_v1'
const TOKEN = /\{var:(\d+)\}/g
/** Shown when no player profile gives the value */
const UNKNOWN = '?'

let byPlayer: Record<string, StringVariables> = {}

/** Merges sources by priority; a non-zero value wins over a 0, which often means "not set". */
export function mergeVariables(sources: Array<StringVariables | undefined>): StringVariables {
  const merged: StringVariables = {}
  for (const source of sources) {
    for (const [hash, value] of Object.entries(source ?? {})) {
      if (!merged[hash]) merged[hash] = value
    }
  }
  return merged
}

/** Never throws: missing variables must not break the player's progress. */
export async function rememberStringVariables(player: string, variables: StringVariables): Promise<void> {
  if (Object.keys(variables).length === 0) return
  byPlayer[player] = variables
  if (!process.env.MONGODB_URL) return
  await setCachedCatalog(CACHE_KEY, { ...byPlayer }).catch(e =>
    console.warn('[stringVariables] cache write failed:', (e as Error).message))
}

async function getStringVariables(): Promise<StringVariables> {
  let source = byPlayer
  if (Object.keys(source).length === 0 && process.env.MONGODB_URL) {
    source = await getCachedCatalog<typeof byPlayer>(CACHE_KEY).catch(() => null) ?? {}
  }
  // Fixed player order, so that a text does not change from one refresh to the next
  return mergeVariables(Object.keys(source).sort().map(name => source[name]))
}

function replaceTokens<T>(value: T, variables: StringVariables): T {
  if (typeof value === 'string') {
    return value.replace(TOKEN, (_token, hash: string) => String(variables[hash] ?? UNKNOWN)) as T
  }
  if (Array.isArray(value)) return value.map(v => replaceTokens(v, variables)) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceTokens(v, variables)])) as T
  }
  return value
}

/** Returns a copy of `value` with the `{var:…}` tokens of all its strings replaced. */
export async function resolveStringVariables<T>(value: T): Promise<T> {
  if (!JSON.stringify(value)?.includes('{var:')) return value
  return replaceTokens(value, await getStringVariables())
}

/** Test helper */
export function clearStringVariables(): void {
  byPlayer = {}
}
