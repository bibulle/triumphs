import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('./cache.js', () => ({
  getCachedCatalog: vi.fn().mockResolvedValue(null),
  setCachedCatalog: vi.fn().mockResolvedValue(undefined),
}))

import * as cache from './cache.js'
import {
  clearStringVariables, mergeVariables, rememberStringVariables, resolveStringVariables,
} from './stringVariables.js'

const DESC = 'Terminez la mission en {var:457790546} minutes ou moins.'

beforeEach(() => {
  vi.clearAllMocks()
  clearStringVariables()
  delete process.env.MONGODB_URL
})
afterEach(() => { delete process.env.MONGODB_URL })

describe('mergeVariables', () => {
  it('prefers a non-zero value, but keeps 0 when it is the only one', () => {
    expect(mergeVariables([{ a: 0, b: 0, c: 1 }, undefined, { a: 5, b: 0, c: 2 }])).toEqual({ a: 5, b: 0, c: 1 })
  })
})

describe('resolveStringVariables', () => {
  it('replaces tokens in nested strings without mutating the input', async () => {
    await rememberStringVariables('Alice', { '457790546': 15, '1': 3, '2': 0 })
    const input = [{ id: 't', descFr: DESC, done: true, pt: undefined, sub: { x: '{var:1} min {var:2} s' } }]
    expect(await resolveStringVariables(input)).toEqual([
      { id: 't', descFr: 'Terminez la mission en 15 minutes ou moins.', done: true, sub: { x: '3 min 0 s' } },
    ])
    expect(input[0].descFr).toBe(DESC)
  })

  it('shows "?" when the value is unknown', async () => {
    expect(await resolveStringVariables(DESC)).toBe('Terminez la mission en ? minutes ou moins.')
  })

  it('does not depend on the order in which players were fetched', async () => {
    await rememberStringVariables('Bob', { '1': 20 })
    await rememberStringVariables('Alice', { '1': 10 })
    expect(await resolveStringVariables('{var:1}')).toBe('10')
  })

  it('reads the persisted values after a restart', async () => {
    process.env.MONGODB_URL = 'mongodb://fake'
    vi.mocked(cache.getCachedCatalog).mockResolvedValueOnce({ Alice: { '457790546': 15 } })
    expect(await resolveStringVariables(DESC)).toContain('en 15 minutes')
  })

  it('does not read the cache when there is nothing to replace', async () => {
    process.env.MONGODB_URL = 'mongodb://fake'
    expect(await resolveStringVariables({ a: 'plain' })).toEqual({ a: 'plain' })
    expect(cache.getCachedCatalog).not.toHaveBeenCalled()
  })

  it('survives MongoDB failures', async () => {
    process.env.MONGODB_URL = 'mongodb://fake'
    vi.mocked(cache.getCachedCatalog).mockRejectedValueOnce(new Error('down'))
    expect(await resolveStringVariables('{var:1}')).toBe('?')
    vi.mocked(cache.setCachedCatalog).mockRejectedValueOnce(new Error('down'))
    await rememberStringVariables('Alice', { '1': 4 })
    expect(await resolveStringVariables('{var:1}')).toBe('4')
  })
})
