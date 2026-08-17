/** `copy-session` namespace dictionaries. */

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh = {
  'button.label': '复制会话信息',
  'button.copied': '已复制',
  'button.disabled': '无内容可复制',
  'summary.firstMessageLabel': '首条用户消息',
  'summary.empty': '（无）',
} satisfies Record<string, string>

/** The copy-session namespace key union. */
export type CopySessionKey = keyof typeof zh

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The copy-session button's copy. */
    'copy-session': CopySessionKey
  }
}

/** English dictionary, checked complete against the zh key set. */
export const en = {
  'button.label': 'Copy session info',
  'button.copied': 'Copied',
  'button.disabled': 'Nothing to copy',
  'summary.firstMessageLabel': 'First user message',
  'summary.empty': '(none)',
} satisfies Record<CopySessionKey, string>
