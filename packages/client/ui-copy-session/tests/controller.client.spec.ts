import { describe, expect, it } from 'vitest'
import type { ConversationSnapshot } from '@deepseek-ai/dsh-client-runtime/client'
import {
  buildCopyText, extractFirstUserMessage, type CopyFormat, type CopyTextLabels,
} from '../src/client/controller.ts'

const LABELS: CopyTextLabels = {
  firstMessageLabel: '首条用户消息',
  empty: '（无）',
}

/** Build a ChatNode-shaped user node with the raw UserMessageNode in .data. */
function user(texts: string[]): { kind: string; data: { content: { type: string; text: string }[] } } {
  return { kind: 'user', data: { content: texts.map(text => ({ type: 'text', text })) } }
}

function snapshot(nodes: Array<{ kind: string; data?: { content: { type: string; text: string }[] } }>): ConversationSnapshot {
  const order = nodes.map((_, i) => `k${i}`)
  const store = new Map<string, { kind: string; data?: { content: { type: string; text: string }[] } }>()
  order.forEach((key, i) => store.set(key, nodes[i]!))
  return {
    chat: { order, nodes: { get: (k?: string) => store.get(k ?? '') } },
  } as unknown as ConversationSnapshot
}

describe('buildCopyText', () => {
  it('title format yields only the heading', () => {
    expect(buildCopyText('title', 'My session', 'hello', LABELS)).toBe('# My session')
  })

  it('summary format joins title and first user message', () => {
    expect(buildCopyText('summary', 'My session', 'hello', LABELS)).toBe('# My session\n\n首条用户消息\n\nhello')
  })

  it('summary with undefined first message uses the empty label', () => {
    expect(buildCopyText('summary', 'My session', undefined, LABELS)).toBe('# My session\n\n首条用户消息\n\n（无）')
  })
})

describe('extractFirstUserMessage', () => {
  it('returns the first user node text', () => {
    const snap = snapshot([{ kind: 'assistant' }, user(['hello world']), user(['later'])])
    expect(extractFirstUserMessage(snap)).toBe('hello world')
  })

  it('concatenates multiple text blocks', () => {
    const snap = snapshot([user(['a', 'b'])])
    expect(extractFirstUserMessage(snap)).toBe('ab')
  })

  it('skips non-text content blocks', () => {
    const node = {
      kind: 'user',
      data: {
        content: [
          { type: 'image', url: 'data:...' },
          { type: 'text', text: 'hello' },
          { type: 'file', name: 'a.txt' },
        ],
      },
    } as unknown as { kind: string; data: { content: { type: string; text: string }[] } }
    const snap = snapshot([node])
    expect(extractFirstUserMessage(snap)).toBe('hello')
  })

  it('returns undefined when no user node exists', () => {
    const snap = snapshot([{ kind: 'assistant' }])
    expect(extractFirstUserMessage(snap)).toBeUndefined()
  })

  it('returns undefined when the user node has no text blocks', () => {
    const snap = snapshot([user([])])
    expect(extractFirstUserMessage(snap)).toBeUndefined()
  })
})

describe('CopyFormat', () => {
  it('admits the two formats', () => {
    const f: CopyFormat[] = ['title', 'summary']
    expect(f).toEqual(['title', 'summary'])
  })
})
