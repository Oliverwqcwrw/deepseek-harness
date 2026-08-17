/**
 * The copy-session entry's injected face. The target
 * 'conversation.session.header.actions' slot is declared and typed by
 * ui-conversation; this package only contributes the entry, so no SlotMap
 * merge lives here. The framework session kit (sessionId, useSession,
 * useSessions) and the locale seat arrive through the props shares; the inject
 * face carries only the resolved Config format.
 * @module @deepseek-ai/dsh-client-ui-copy-session/client/slots
 */
import type {
  InjectFace, PropsLocale, PropsRuntime,
} from '@deepseek-ai/dsh-client-ui-slots'
// Type-only: pulls the ui-conversation SlotMap merge (the header.actions entry).
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
// Type-only: pulls this package's LocaleNamespaceMap merge (the 'copy-session' seat).
import type {} from './locales.ts'
import type { CopyFormat } from './controller.ts'

/** Injected business face of one copy-session header action. */
export interface CopySessionInjected {
  /** The Config-selected clipboard format. */
  format: CopyFormat
}

/** Full props of the copy-session header action entry. */
export type CopySessionButtonProps =
  PropsRuntime<'conversation.session.header.actions'>
  & PropsLocale<'copy-session'>
  & InjectFace<CopySessionInjected>
