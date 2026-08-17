/**
 * The copy-session header action button. Reads the session title and first
 * user message through the framework session kit selector hooks, assembles
 * the clipboard payload via the pure controller, and writes it with
 * `writeClipboard` (silent on refusal).
 * @module @deepseek-ai/dsh-client-ui-copy-session/client/CopySessionButton
 */
import { useMemo, useState } from 'react'
import {
  IconCheckOutline16, IconCopyOutline16, Tooltip, writeClipboard,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { CopySessionButtonProps } from './slots.ts'
import { buildCopyText, extractFirstUserMessage } from './controller.ts'
import css from './CopySessionButton.module.css'

/** How long the "copied" label stays, in ms. */
const COPIED_MS = 1000

/**
 * Render the copy-session button.
 * @param props - the framework session kit, locale seat, and the resolved format.
 * @returns the toolbar button wrapped in a tooltip.
 */
export function CopySessionButton({ sessionId, useSession, useSessions, t, format }: CopySessionButtonProps) {
  const title = useSessions(s => s.byId[sessionId]?.displayTitle ?? (sessionId as string))
  const firstUserText = useSession(s => extractFirstUserMessage(s))
  const blank = useSession(s => s.blank)
  const [copied, setCopied] = useState(false)

  const text = useMemo(
    () => buildCopyText(format, title, firstUserText, {
      firstMessageLabel: t('summary.firstMessageLabel'),
      empty: t('summary.empty'),
    }),
    [format, title, firstUserText, t],
  )

  const onClick = () => {
    if (copied) return
    void writeClipboard(text).then((ok) => {
      if (!ok) return
      setCopied(true)
      window.setTimeout(() => { setCopied(false) }, COPIED_MS)
    })
  }

  const label = copied ? t('button.copied') : t('button.label')
  const Icon = copied ? IconCheckOutline16 : IconCopyOutline16

  return (
    <Tooltip label={blank ? t('button.disabled') : label} side="bottom">
      <button
        type="button"
        className={css.button}
        aria-label={label}
        disabled={blank}
        onClick={onClick}
      >
        <Icon />
      </button>
    </Tooltip>
  )
}
