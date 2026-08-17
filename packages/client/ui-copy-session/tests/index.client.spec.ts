import { describe, expect, it } from 'vitest'
import { Config, apply } from '../src/index.ts'

describe('node half', () => {
  it('defaults format to summary', () => {
    expect(Config({}).format).toBe('summary')
  })

  it('accepts title format', () => {
    expect(Config({ format: 'title' }).format).toBe('title')
  })

  it('rejects an unknown format', () => {
    expect(() => Config({ format: 'loud' as never })).toThrow()
  })

  it('apply is a no-op', () => {
    expect(apply()).toBeUndefined()
  })
})
