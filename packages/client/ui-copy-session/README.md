# @deepseek-ai/dsh-client-ui-copy-session

English | [中文](README.zh.md)

Copy-session-info plugin, browser half: a copy button contributed as the `copy-session` entry (order 20) of the `conversation.session.header.actions` strip, declared by `ui-conversation` and rendered in the session header action row. The Config `format` field selects the clipboard payload: `'title'` copies the session display title as a markdown H1; `'summary'` appends the first user-authored message text under a locale-labeled heading. The default is `'summary'`.

The button reads the session display title through `useSessions` and the first user message through `useSession`, both framework selector hooks over the conversation snapshot. The pure `buildCopyText` assembler joins these with locale labels; `writeClipboard` writes the result. The button is disabled when the session is blank (no messages yet).

## Model Experience

None, as the copy button is a browser-side UI control that never enters the Session log, model context, or telemetry; clipboard output is derived from already-logged conversation state and is never visible to the model.

#### KV Cache effect

None; no clipboard operation touches the history tail.

## Known Limitations and Deferred Work

- **Header strip only** — the copy button appears only in the session header action strip; sidebar list items and message-level rows do not carry it.
- **Silent clipboard failure** — when the Async Clipboard API is unavailable (insecure context or unsupported browser), `writeClipboard` returns `false` and the click produces no visible error; the "copied" confirmation never appears.
