// @vitest-environment jsdom
import { Context } from '@deepseek-ai/cordis'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup } from '@testing-library/react'
import { SlotRegistry, type SessionId } from '@deepseek-ai/dsh-client-runtime/client'
import { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
import type { CopySessionInjected } from '../src/client/slots.ts'
import { apply, inject } from '../src/client/index.ts'

afterEach(cleanup)

const sid = (k: string): SessionId => k as SessionId

async function bench() {
  const ctx = new Context()
  await ctx.plugin(SlotRegistry).await()
  ctx.slots.register({
    name: 'root',
    children: { 'conversation.session.header.actions': { kind: 'list', scope: 'session' } },
  } as never, (() => null) as never)
  ctx.provide('locale', new LocaleRuntime(ctx))
  return { ctx }
}

describe('ui-copy-session browser half', () => {
  it('registers the header.actions entry with the copy-session id, order, and locale', async () => {
    const { ctx } = await bench()
    const fiber = ctx.plugin({ inject: [...inject], apply })
    await fiber.await()

    const entry = ctx.slots.entries('conversation.session.header.actions')[0]
    expect(entry).toBeDefined()
    expect(entry!.options.id).toBe('copy-session')
    expect(entry!.options.order).toBe(20)
    expect(entry!.locale).toBe('copy-session')
    expect(entry!.inject).toBeInstanceOf(Function)
  })

  it('disposes the entry when the plugin fiber unloads (HMR safety)', async () => {
    const { ctx } = await bench()
    const fiber = ctx.plugin({ inject: [...inject], apply })
    await fiber.await()
    expect(ctx.slots.entries('conversation.session.header.actions').length).toBe(1)

    await fiber.dispose()
    await new Promise(r => setTimeout(r, 0))

    expect(ctx.slots.entries('conversation.session.header.actions').length).toBe(0)
  })

  it('injects the default summary format when apply is called without config', async () => {
    const { ctx } = await bench()
    const fiber = ctx.plugin({ inject: [...inject], apply })
    await fiber.await()

    const entry = ctx.slots.entries('conversation.session.header.actions')[0]!
    const injected = entry.inject!(sid('s-1') as never) as unknown as CopySessionInjected
    expect(injected.format).toBe('summary')
  })

  it('injects the config-selected format when apply is called with config', async () => {
    const { ctx } = await bench()
    const fiber = ctx.plugin({
      inject: [...inject],
      apply: (c: typeof ctx) => apply(c, { format: 'title' }),
    })
    await fiber.await()

    const entry = ctx.slots.entries('conversation.session.header.actions')[0]!
    const injected = entry.inject!(sid('s-1') as never) as unknown as CopySessionInjected
    expect(injected.format).toBe('title')
  })
})
