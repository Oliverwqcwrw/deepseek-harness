import { describe, expect, it } from 'vitest'
import { en, zh, type CopySessionKey } from '../src/client/locales.ts'

describe('copy-session locale', () => {
  it('zh and en share the same key set', () => {
    const zhKeys = Object.keys(zh).sort()
    const enKeys = Object.keys(en).sort()
    expect(enKeys).toEqual(zhKeys)
  })

  it('every zh value is a non-empty string', () => {
    for (const [, v] of Object.entries(zh)) {
      expect(typeof v).toBe('string')
      expect(v.length).toBeGreaterThan(0)
    }
  })

  it('CopySessionKey covers the zh keys', () => {
    const keys: CopySessionKey[] = ['button.label', 'button.copied', 'button.disabled', 'summary.firstMessageLabel', 'summary.empty']
    expect(keys.every(k => k in zh)).toBe(true)
  })
})
