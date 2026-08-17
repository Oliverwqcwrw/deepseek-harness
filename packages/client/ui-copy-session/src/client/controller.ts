/**
 * Pure extraction and assembly for the copy-session button. No React, no
 * framework hooks — testable with plain fixtures.
 * @module @deepseek-ai/dsh-client-ui-copy-session/client/controller
 */
import type { ConversationSnapshot, UserMessageNode } from '@deepseek-ai/dsh-client-runtime/client'

/** Clipboard format selected by Config. */
export type CopyFormat = 'title' | 'summary'

/** Validated plugin config (the Config schema lives in the node half). */
export interface CopySessionConfig {
  /** What the button copies. */
  format: CopyFormat
}

/** Locale-supplied labels passed into the assembler so it stays pure. */
export interface CopyTextLabels {
  readonly firstMessageLabel: string
  readonly empty: string
}

/**
 * Concatenate the text blocks of one user message.
 * @param content - the user node's content blocks.
 * @returns the joined text, or '' when no text block is present.
 */
function textOf(content: UserMessageNode['content']): string {
  let text = ''
  for (const block of content) {
    if (block.type === 'text') text += block.text
  }
  return text
}

/**
 * Extract the first user-authored message text from a conversation snapshot,
 * scanning chat nodes in timeline order.
 * @param snapshot - the per-session conversation snapshot.
 * @returns the concatenated text, or `undefined` when no user message (or no
 * text block) exists yet.
 */
export function extractFirstUserMessage(snapshot: ConversationSnapshot): string | undefined {
  for (const key of snapshot.chat.order) {
    const node = snapshot.chat.nodes.get(key)
    if (node !== undefined && node.kind === 'user') {
      const text = textOf((node.data as UserMessageNode).content)
      return text === '' ? undefined : text
    }
  }
  return undefined
}

/**
 * Assemble the clipboard payload from extracted primitives and locale labels.
 * @param format - the Config-selected format.
 * @param title - the session display title (always defined by the list row).
 * @param firstUserText - the first user message text, or `undefined`.
 * @param labels - locale-supplied section label and empty placeholder.
 * @returns the markdown-shaped clipboard text.
 */
export function buildCopyText(
  format: CopyFormat,
  title: string,
  firstUserText: string | undefined,
  labels: CopyTextLabels,
): string {
  if (format === 'title') return `# ${title}`
  return `# ${title}\n\n${labels.firstMessageLabel}\n\n${firstUserText ?? labels.empty}`
}
