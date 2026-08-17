/**
 * Copy-session-info plugin, browser half: the copy-session entry in the
 * conversation.session.header.actions strip. The Config format selects the
 * clipboard payload; the node half owns the validated schema.
 * @module @deepseek-ai/dsh-client-ui-copy-session/client
 */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
// Type-only: pulls the ui-conversation SlotMap merge (the header.actions entry).
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
// Type-only: pulls the locale plugin's Context merge (ctx.locale).
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type { CopySessionConfig, CopyFormat } from './controller.ts'
import type { CopySessionInjected } from './slots.ts'
import { CopySessionButton } from './CopySessionButton.tsx'
import { en, zh } from './locales.ts'

export type { CopyFormat, CopySessionConfig } from './controller.ts'
export type { CopySessionInjected, CopySessionButtonProps } from './slots.ts'
export type { CopySessionKey } from './locales.ts'

/** Dictionary namespace owned by this plugin. */
const NS = 'copy-session'

/** Default format when the browser runtime calls apply without a validated config. */
const DEFAULT_FORMAT: CopyFormat = 'summary'

/** Required services: the slot registry and the locale. */
export const inject = ['slots', 'locale']

/**
 * Client plugin body: the copy-session header action and its dictionary.
 * @param ctx - client root context.
 * @param config - validated Config; `format` defaults to `'summary'` when the
 * browser runtime calls apply without passing the validated row config.
 */
export function apply(ctx: ClientContext, config?: CopySessionConfig): void {
  const format: CopyFormat = config?.format ?? DEFAULT_FORMAT
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'ui-copy-session: dictionaries')
  ctx.slots.inject('conversation.session.header.actions', () => {
    const dispose = ctx.slots.register({
      name: 'conversation.session.header.actions',
      id: 'copy-session',
      order: 20,
      locale: NS,
      inject: (): CopySessionInjected => ({ format }),
    }, CopySessionButton)
    return () => dispose()
  })
}
