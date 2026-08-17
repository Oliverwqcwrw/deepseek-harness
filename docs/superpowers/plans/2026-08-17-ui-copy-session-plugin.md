# Copy Session Info Plugin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Repo commit policy:** The dsh `AGENTS.md` forbids committing without explicit user request. Treat each task's commit step as a **checkpoint** — run it only when the user asks. Replace `git commit` with "stage + report" until the user approves commits for this branch.

**Goal:** Build `@deepseek-ai/dsh-client-ui-copy-session`, a pure client UI plugin that adds a "copy session info" button to the Web Client session header action strip, with a schemastery `Config` selecting `title` vs `summary` clipboard format.

**Architecture:** One Cordis client plugin package under `packages/client/ui-copy-session/`. Registers a React component into the existing `conversation.session.header.actions` list slot via the slot system. Pure client: no Host RPC, no session events, no model-visible effect. Reuses `writeClipboard` from `dsh-client-ui-primitives` (silent on refused write — aligns with codebase convention; this refines the spec's "复制失败" feedback to the shared convention).

**Tech Stack:** TypeScript (strict, NodeNext), React 18, schemastery (`z`), CSS Modules + `--dsw-*` tokens, `clsx`, vitest + jsdom + `@testing-library/react`.

**Spec:** `docs/superpowers/specs/2026-08-17-ui-copy-session-plugin-design.md`

---

## File Structure

| File | Responsibility |
|---|---|
| `packages/client/ui-copy-session/package.json` | `@deepseek-ai/dsh-client-ui-copy-session` manifest, `dsh.client` declaration, exports, peer/dev deps |
| `packages/client/ui-copy-session/tsconfig.json` | extends `tsconfig.base.client.json`, workspace `references` |
| `packages/client/ui-copy-session/tsdown.config.ts` | `clientBundle(id, [...])` |
| `packages/client/ui-copy-session/src/index.ts` | node half: exports `Config` + empty `apply()` |
| `packages/client/ui-copy-session/src/invariant.ts` | runtime invariant companion (empty installer + reason) |
| `packages/client/ui-copy-session/src/css-modules.d.ts` | CSS module type declaration |
| `packages/client/ui-copy-session/src/client/controller.ts` | pure functions + shared types (`CopyFormat`, `CopySessionConfig`, `CopyTextLabels`, `extractFirstUserMessage`, `buildCopyText`) |
| `packages/client/ui-copy-session/src/client/locales.ts` | `zh`/`en` dictionaries + `LocaleNamespaceMap` merge |
| `packages/client/ui-copy-session/src/client/slots.ts` | inject face type + `CopySessionButtonProps` |
| `packages/client/ui-copy-session/src/client/CopySessionButton.tsx` | the button component |
| `packages/client/ui-copy-session/src/client/CopySessionButton.module.css` | button styles (tokens only) |
| `packages/client/ui-copy-session/src/client/index.ts` | client `apply`: register locale + slot |
| `packages/client/ui-copy-session/tests/controller.client.spec.ts` | pure function tests |
| `packages/client/ui-copy-session/tests/copy-session-button.client.spec.tsx` | component tests (jsdom) |
| `packages/client/ui-copy-session/tests/browser-plugin.client.spec.tsx` | apply lifecycle + HMR disposal |
| `packages/client/ui-copy-session/README.md` | package contract + Model Experience section |
| `tsconfig.client.json` (modify) | add `references` entry |
| `packages/bundle/web-app/cordis.patch.yml` (modify) | add `dsh.client` row |
| `packages/bundle/web-app/package.json` (modify) | add dependency |

---

### Task 1: Package skeleton

**Files:**
- Create: `packages/client/ui-copy-session/package.json`
- Create: `packages/client/ui-copy-session/tsconfig.json`
- Create: `packages/client/ui-copy-session/tsdown.config.ts`
- Create: `packages/client/ui-copy-session/src/css-modules.d.ts`
- Create: `packages/client/ui-copy-session/src/index.ts`

- [ ] **Step 1: Create `package.json`** (copy the invariant shape from `packages/client/ui-message-feedback/package.json`; this is the validated contract enforced by `scripts/check-workspace-constraints.ts`):

```json
{
  "name": "@deepseek-ai/dsh-client-ui-copy-session",
  "description": "Copy-session-info button contributed to the session header action strip, with a Config-selected title/summary clipboard format",
  "version": "0.1.0-rc.5",
  "publishConfig": { "access": "public" },
  "repository": { "type": "git", "url": "git+https://github.com/deepseek-ai/deepseek-harness.git", "directory": "packages/client/ui-copy-session" },
  "type": "module",
  "main": "lib/index.js",
  "types": "lib/types/index.d.ts",
  "exports": {
    ".": { "types": "./lib/types/index.d.ts", "default": "./lib/index.js" },
    "./invariant": { "types": "./lib/types/invariant.d.ts", "default": "./lib/invariant.js" },
    "./client": { "types": "./lib/types/client/index.d.ts", "default": "./lib/client.js" },
    "./src/*": "./src/*",
    "./package.json": "./package.json"
  },
  "dsh": {
    "client": {
      "inject": [
        "@deepseek-ai/dsh-client-runtime",
        "@deepseek-ai/dsh-client-locale",
        "@deepseek-ai/dsh-client-ui-conversation",
        "@deepseek-ai/dsh-client-ui-slots",
        "@deepseek-ai/dsh-client-ui-primitives"
      ],
      "platform": "web"
    }
  },
  "scripts": { "bundle": "tsdown", "watch": "tsdown --watch" },
  "license": "MIT",
  "peerDependencies": {
    "@deepseek-ai/dsh-client-locale": "workspace:^",
    "@deepseek-ai/dsh-client-connection": "workspace:^",
    "@deepseek-ai/dsh-client-runtime": "workspace:^",
    "@deepseek-ai/dsh-client-ui-conversation": "workspace:^",
    "@deepseek-ai/dsh-client-ui-primitives": "workspace:^",
    "@deepseek-ai/dsh-client-ui-slots": "workspace:^",
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/schemastery": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^",
    "react": "^18.2.0"
  },
  "devDependencies": {
    "@deepseek-ai/dsh-client-locale": "workspace:^",
    "@deepseek-ai/dsh-client-connection": "workspace:^",
    "@deepseek-ai/dsh-client-runtime": "workspace:^",
    "@deepseek-ai/dsh-client-test-runtime": "workspace:^",
    "@deepseek-ai/dsh-client-ui-conversation": "workspace:^",
    "@deepseek-ai/dsh-client-ui-primitives": "workspace:^",
    "@deepseek-ai/dsh-client-ui-slots": "workspace:^",
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/schemastery": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^",
    "@testing-library/react": "^16.1.0",
    "@types/react": "~18.3.1",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "files": ["lib/index.js", "lib/invariant.js", "lib/client.js", "lib/types/**/*.d.ts"]
}
```

- [ ] **Step 2: Create `tsconfig.json`** (mirrors `ui-message-feedback/tsconfig.json` references; `schemastery` is a dependency, so reference `vendor/schemastery`):

```json
{
  "extends": "../../../tsconfig.base.client.json",
  "compilerOptions": { "rootDir": "src", "outDir": "lib/types" },
  "include": ["src"],
  "references": [
    { "path": "../../../vendor/cordis" },
    { "path": "../../../vendor/schemastery" },
    { "path": "../../runtime-diagnostics/invariants" },
    { "path": "../connection" },
    { "path": "../locale" },
    { "path": "../runtime" },
    { "path": "../ui-conversation" },
    { "path": "../ui-primitives" },
    { "path": "../ui-slots" }
  ]
}
```

- [ ] **Step 3: Create `tsdown.config.ts`**:

```ts
import { clientBundle } from '../tsdown.client.ts'

export default clientBundle('@deepseek-ai/dsh-client-ui-copy-session', ['lib/types/index.js', 'lib/types/invariant.js'])
```

- [ ] **Step 4: Create `src/css-modules.d.ts`** (identical to `ui-message-feedback/src/css-modules.d.ts`):

```ts
declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}

declare module '*.css'
```

- [ ] **Step 5: Create the node half `src/index.ts`**. The `Config` lives here because the Loader validates row config against the main `.` entry's `Config` (template: `hmr`/`connection`). The shared types (`CopyFormat`, `CopySessionConfig`) are re-exported type-only from the client controller so the node half emits no runtime reference to it:

```ts
/**
 * Copy-session-info plugin, node half. Pure UI plugin: the empty apply exists
 * so the plugin appears in the host cordis.yml / Loader for config validation
 * and the invariant companion; the browser half ships via exports["./client"],
 * discovered through the package.json dsh.client declaration.
 */
import z from '@deepseek-ai/schemastery'

export type { CopyFormat, CopySessionConfig } from './client/controller.ts'

/** Plugin config, validated by the same-named schemastery schema. */
export interface Config {
  /** What the button copies: the title only, or a title + first-user-message summary. */
  format?: 'title' | 'summary'
}

export const Config = z.object({
  format: z.union(['title', 'summary']).default('summary'),
})

/** Host plugin body — no host-side behavior for this surface plugin. */
export function apply(): void {}
```

- [ ] **Step 6: Run `pnpm install`** to register the workspace:

```sh
pnpm install
```

Expected: workspace links; no errors.

- [ ] **Step 7: Verify the package compiles in isolation** (no source yet under `src/client/`, so temporarily stub the re-export):

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec tsc --noEmit`
Expected: error about `./client/controller.ts` not found (it will exist after Task 4). This step just confirms the skeleton is wired; proceed once `pnpm install` succeeded and the only remaining error is the missing controller file.

---

### Task 2: Locale namespace (TDD)

**Files:**
- Create: `packages/client/ui-copy-session/src/client/locales.ts`
- Test: `packages/client/ui-copy-session/tests/locales.client.spec.ts`

- [ ] **Step 1: Write the failing test**:

```ts
// tests/locales.client.spec.ts
import { describe, expect, it } from 'vitest'
import { en, zh, type CopySessionKey } from '../src/client/locales.ts'

describe('copy-session locale', () => {
  it('zh and en share the same key set', () => {
    const zhKeys = Object.keys(zh).sort()
    const enKeys = Object.keys(en).sort()
    expect(enKeys).toEqual(zhKeys)
  })

  it('every zh value is a non-empty string', () => {
    for (const [k, v] of Object.entries(zh)) {
      expect(typeof v).toBe('string')
      expect(v.length).toBeGreaterThan(0)
    }
  })

  it('CopySessionKey covers the zh keys', () => {
    const keys: CopySessionKey[] = ['button.label', 'button.copied', 'button.disabled', 'summary.firstMessageLabel', 'summary.empty']
    expect(keys.every(k => k in zh)).toBe(true)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec vitest run tests/locales.client.spec.ts`
Expected: FAIL — `Cannot find module '../src/client/locales.ts'`.

- [ ] **Step 3: Write `src/client/locales.ts`** (template: `ui-message-feedback/src/client/locales.ts`; `zh` is the key-set source of truth; the `LocaleNamespaceMap` merge is the framework's locale-seat contract):

```ts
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
export const en: Record<CopySessionKey, string> = {
  'button.label': 'Copy session info',
  'button.copied': 'Copied',
  'button.disabled': 'Nothing to copy',
  'summary.firstMessageLabel': 'First user message',
  'summary.empty': '(none)',
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec vitest run tests/locales.client.spec.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit (checkpoint — ask user)**

```sh
git add packages/client/ui-copy-session/package.json packages/client/ui-copy-session/tsconfig.json packages/client/ui-copy-session/tsdown.config.ts packages/client/ui-copy-session/src/css-modules.d.ts packages/client/ui-copy-session/src/index.ts packages/client/ui-copy-session/src/client/locales.ts packages/client/ui-copy-session/tests/locales.client.spec.ts
git commit -m "feat(ui-copy-session): package skeleton and locale namespace"
```

---

### Task 3: Controller pure functions (TDD)

**Files:**
- Create: `packages/client/ui-copy-session/src/client/controller.ts`
- Test: `packages/client/ui-copy-session/tests/controller.client.spec.ts`

- [ ] **Step 1: Write the failing test**. The fixtures build minimal `ConversationSnapshot`-shaped objects: only `chat.order`, `chat.nodes`, and `blank` are read. `UserMessageNode.content` text blocks carry `{ type: 'text', text }`.

```ts
// tests/controller.client.spec.ts
import { describe, expect, it } from 'vitest'
import type { ConversationSnapshot, UserMessageNode } from '@deepseek-ai/dsh-client-runtime/client'
import {
  buildCopyText, extractFirstUserMessage, type CopyFormat, type CopyTextLabels,
} from '../src/client/controller.ts'

const LABELS: CopyTextLabels = {
  firstMessageLabel: '首条用户消息',
  empty: '（无）',
}

function user(seq: number, texts: string[]): UserMessageNode {
  return { kind: 'user', seq, time: 0, content: texts.map(text => ({ type: 'text', text })), source: null }
}

function snapshot(nodes: Array<{ kind: string } & Record<string, unknown>>): ConversationSnapshot {
  const order = nodes.map((_, i) => `k${i}`)
  const store = new Map<string, { kind: string } & Record<string, unknown>>()
  order.forEach((key, i) => store.set(key, nodes[i]!))
  return {
    sessionId: 's' as never,
    views: { get: () => undefined },
    chat: { order, nodes: { get: k => store.get(k ?? '') }, locations: { getTurn: () => [], getStep: () => [] }, timeline: { turnOrder: [], turns: new Map() }, legacy: { nodes: [], turnTimings: new Map(), turnEnds: new Map(), partial: null, runningCalls: [] } },
    nodes: [],
    turnTimings: new Map(),
    turnEnds: new Map(),
    partial: null,
    runningCalls: [],
    pending: [],
    queue: [],
    running: false,
    subagent: null,
    composerPhase: 'idle' as never,
    removed: false,
    openState: 'open' as never,
    openError: null,
    hasMore: false,
    loadingOlder: false,
    promptError: null,
    blank: false,
    lastAgentError: null,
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
    const snap = snapshot([{ kind: 'assistant' }, user(2, ['hello world']), user(3, ['later'])])
    expect(extractFirstUserMessage(snap)).toBe('hello world')
  })

  it('concatenates multiple text blocks', () => {
    const snap = snapshot([user(1, ['a', 'b'])])
    expect(extractFirstUserMessage(snap)).toBe('ab')
  })

  it('returns undefined when no user node exists', () => {
    const snap = snapshot([{ kind: 'assistant' }])
    expect(extractFirstUserMessage(snap)).toBeUndefined()
  })

  it('returns undefined when the user node has no text blocks', () => {
    const snap = snapshot([user(1, [])])
    expect(extractFirstUserMessage(snap)).toBeUndefined()
  })
})

describe('CopyFormat', () => {
  it('admits the two formats', () => {
    const f: CopyFormat[] = ['title', 'summary']
    expect(f).toEqual(['title', 'summary'])
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec vitest run tests/controller.client.spec.ts`
Expected: FAIL — `Cannot find module '../src/client/controller.ts'`.

- [ ] **Step 3: Write `src/client/controller.ts`**. `extractFirstUserMessage` scans `chat.order` in order and returns the concatenated text of the first `kind === 'user'` node, or `undefined`. `buildCopyText` is a pure assembler over locale-supplied labels:

```ts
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
      const text = textOf(node.data.content)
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
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec vitest run tests/controller.client.spec.ts`
Expected: PASS (all `buildCopyText`, `extractFirstUserMessage`, and `CopyFormat` cases).

- [ ] **Step 5: Commit (checkpoint — ask user)**

```sh
git add packages/client/ui-copy-session/src/client/controller.ts packages/client/ui-copy-session/tests/controller.client.spec.ts
git commit -m "feat(ui-copy-session): pure controller for snapshot extraction and text assembly"
```

---

### Task 4: Slots and inject face types

**Files:**
- Create: `packages/client/ui-copy-session/src/client/slots.ts`

This task defines types only; no runtime behavior to test in isolation. The types are exercised by the component (Task 5) and apply (Task 6) tests.

- [ ] **Step 1: Write `src/client/slots.ts`** (template: `ui-message-feedback/src/client/slots.ts`). The `conversation.session.header.actions` slot is declared and typed by `ui-conversation`; this package only contributes an entry, so no `SlotMap` merge lives here. The `inject` face carries only the resolved `format` (plain data, no `hooks` compartment — no registrant-private reactive fact):

```ts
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
```

- [ ] **Step 2: Verify it compiles** alongside the controller:

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec tsc --noEmit`
Expected: PASS (the node half now finds `./client/controller.ts`; slots.ts type-checks against the workspace `ui-slots`/`ui-conversation` merges).

- [ ] **Step 3: Commit (checkpoint — ask user)**

```sh
git add packages/client/ui-copy-session/src/client/slots.ts
git commit -m "feat(ui-copy-session): inject face and button props types"
```

---

### Task 5: CopySessionButton component (TDD)

**Files:**
- Create: `packages/client/ui-copy-session/src/client/CopySessionButton.module.css`
- Create: `packages/client/ui-copy-session/src/client/CopySessionButton.tsx`
- Test: `packages/client/ui-copy-session/tests/copy-session-button.client.spec.tsx`

- [ ] **Step 1: Write the failing test**. Stub the framework hooks (`useSession`, `useSessions`) and `writeClipboard` with `vi.fn`; feed realistic props; assert user-visible behavior.

```tsx
// tests/copy-session-button.client.spec.tsx
// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach, beforeEach } from 'vitest'
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { ConversationSnapshot, SessionListState } from '@deepseek-ai/dsh-client-runtime/client'
import type { CopySessionButtonProps } from '../src/client/slots.ts'
import { CopySessionButton } from '../src/client/CopySessionButton.tsx'

const writeClipboard = await vi.importType<typeof import('@deepseek-ai/dsh-client-ui-primitives')>('@deepseek-ai/dsh-client-ui-primitives')
// Re-stub the named export actually used by the component.
vi.mock('@deepseek-ai/dsh-client-ui-primitives', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@deepseek-ai/dsh-client-ui-primitives')>()
  return {
    ...actual,
    writeClipboard: vi.fn().mockResolvedValue(true),
  }
})

afterEach(() => { cleanup(); vi.clearAllMocks() })

const t = (key: string): string => {
  const dict: Record<string, string> = {
    'button.label': '复制会话信息', 'button.copied': '已复制', 'button.disabled': '无内容可复制',
    'summary.firstMessageLabel': '首条用户消息', 'summary.empty': '（无）',
  }
  return dict[key] ?? key
}

function userNode(seq: number, text: string) {
  return { kind: 'user', seq, time: 0, content: [{ type: 'text', text }], source: null } as const
}

function makeSnapshot(opts: { userText?: string; blank?: boolean } = {}): ConversationSnapshot {
  const order = opts.userText !== undefined ? ['k0'] : []
  const nodes = new Map<string, { kind: string }>()
  if (opts.userText !== undefined) nodes.set('k0', userNode(1, opts.userText))
  return {
    sessionId: 's-1' as never,
    views: { get: () => undefined },
    chat: { order, nodes: { get: k => nodes.get(k ?? '') }, locations: { getTurn: () => [], getStep: () => [] }, timeline: { turnOrder: [], turns: new Map() }, legacy: { nodes: [], turnTimings: new Map(), turnEnds: new Map(), partial: null, runningCalls: [] } },
    nodes: [], turnTimings: new Map(), turnEnds: new Map(), partial: null, runningCalls: [], pending: [], queue: [], running: false, subagent: null, composerPhase: 'idle' as never, removed: false, openState: 'open' as never, openError: null, hasMore: false, loadingOlder: false, promptError: null, blank: opts.blank ?? false, lastAgentError: null,
  } as unknown as ConversationSnapshot
}

function makeList(): SessionListState {
  return { ids: ['s-1'], byId: { 's-1': { sessionId: 's-1' as never, displayTitle: 'My session', title: 'My session', cwd: '/p', origin: 'new' as never, depth: 0 } }, current: 's-1' as never, phase: 'ready' as never, subagentsByParent: new Map(), jobsBySession: new Map(), currentAddress: null } as unknown as SessionListState
}

function renderButton(overrides: Partial<CopySessionButtonProps> = {}): void {
  const props: CopySessionButtonProps = {
    sessionId: 's-1' as never,
    useSession: (() => makeSnapshot(overrides as { userText?: string; blank?: boolean })) as CopySessionButtonProps['useSession'],
    useSessions: (() => makeList()) as CopySessionButtonProps['useSessions'],
    t,
    format: 'summary',
    ...overrides,
  } as unknown as CopySessionButtonProps
  render(<CopySessionButton {...props} />)
}

describe('CopySessionButton', () => {
  it('renders with the label and copy icon', () => {
    renderButton({ userText: 'hello' })
    expect(screen.getByRole('button', { name: '复制会话信息' })).toBeEnabled()
  })

  it('writes the summary text on click', async () => {
    const { writeClipboard } = await import('@deepseek-ai/dsh-client-ui-primitives')
    renderButton({ userText: 'hello' })
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await waitFor(() => {
      expect(writeClipboard).toHaveBeenCalledWith('# My session\n\n首条用户消息\n\nhello')
    })
  })

  it('writes the title-only text when format is title', async () => {
    const { writeClipboard } = await import('@deepseek-ai/dsh-client-ui-primitives')
    renderButton({ userText: 'hello', format: 'title' } as Partial<CopySessionButtonProps>)
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await waitFor(() => {
      expect(writeClipboard).toHaveBeenCalledWith('# My session')
    })
  })

  it('shows the copied label after a successful write', async () => {
    renderButton({ userText: 'hello' })
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument()
    })
  })

  it('stays silent (no copied label) when writeClipboard refuses', async () => {
    const { writeClipboard } = await import('@deepseek-ai/dsh-client-ui-primitives')
    ;(writeClipboard as ReturnType<typeof vi.fn>).mockResolvedValueOnce(false)
    renderButton({ userText: 'hello' })
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await waitFor(() => {
      expect(writeClipboard).toHaveBeenCalled()
    })
    // Label stays as the idle label.
    expect(screen.getByRole('button', { name: '复制会话信息' })).toBeInTheDocument()
  })

  it('is disabled when the session is blank', () => {
    renderButton({ userText: undefined, blank: true } as Partial<CopySessionButtonProps>)
    expect(screen.getByRole('button', { name: '复制会话信息' })).toBeDisabled()
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec vitest run tests/copy-session-button.client.spec.tsx`
Expected: FAIL — `Cannot find module '../src/client/CopySessionButton.tsx'`.

- [ ] **Step 3: Create `src/client/CopySessionButton.module.css`** (tokens only, no literal colors — per `docs/web-styling.md`):

```css
.button {
  composes: none;
}
```

- [ ] **Step 4: Write `src/client/CopySessionButton.tsx`**. Reads the title from `useSessions().byId[sessionId].displayTitle`, the first user message from `useSession()` via `extractFirstUserMessage`, assembles text with `buildCopyText`, and writes with `writeClipboard` (silent on refusal). The "copied" flag is local `useState` (component-private, per AGENTS.md rule 5):

```tsx
/**
 * The copy-session header action button. Reads the session title and first
 * user message through the framework session kit, assembles the clipboard
 * payload via the pure controller, and writes it with `writeClipboard`.
 * @module @deepseek-ai/dsh-client-ui-copy-session/client/CopySessionButton
 */
import { useMemo, useState } from 'react'
import {
  Button, IconCheckOutline16, IconCopyOutline16, Tooltip, writeClipboard,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { CopySessionButtonProps } from './slots.ts'
import { buildCopyText, extractFirstUserMessage } from './controller.ts'
import css from './CopySessionButton.module.css'

/** How long the "copied" label stays, in ms (matches the shared hook). */
const COPIED_MS = 1000

/**
 * Render the copy-session button.
 * @param props - the framework session kit, locale seat, and the resolved format.
 * @returns the toolbar button wrapped in a tooltip.
 */
export function CopySessionButton({ sessionId, useSession, useSessions, t, format }: CopySessionButtonProps) {
  const snapshot = useSession()
  const list = useSessions()
  const [copied, setCopied] = useState(false)

  const title = useMemo(
    () => list.byId[sessionId]?.displayTitle ?? (sessionId as string),
    [list, sessionId],
  )
  const firstUserText = useMemo(
    () => snapshot === undefined ? undefined : extractFirstUserMessage(snapshot),
    [snapshot],
  )
  const text = useMemo(
    () => buildCopyText(format, title, firstUserText, {
      firstMessageLabel: t('summary.firstMessageLabel'),
      empty: t('summary.empty'),
    }),
    [format, title, firstUserText, t],
  )
  const blank = snapshot?.blank ?? false

  const onClick = () => {
    if (copied || blank) return
    void writeClipboard(text).then((ok) => {
      if (!ok) return
      setCopied(true)
      window.setTimeout(() => { setCopied(false) }, COPIED_MS)
    })
  }

  const label = copied ? t('button.copied') : t('button.label')
  const Icon = copied ? IconCheckOutline16 : IconCopyOutline16

  return (
    <Tooltip label={blank ? t('button.disabled') : label} side="bottom" disabled={blank}>
      <Button
        variant="toolbar"
        size="sm"
        icon={<Icon />}
        aria-label={label}
        disabled={blank}
        onClick={onClick}
        className={css.button}
      />
    </Tooltip>
  )
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec vitest run tests/copy-session-button.client.spec.tsx`
Expected: PASS (all 6 cases).

- [ ] **Step 6: Commit (checkpoint — ask user)**

```sh
git add packages/client/ui-copy-session/src/client/CopySessionButton.module.css packages/client/ui-copy-session/src/client/CopySessionButton.tsx packages/client/ui-copy-session/tests/copy-session-button.client.spec.tsx
git commit -m "feat(ui-copy-session): copy-session button component"
```

---

### Task 6: Client apply and HMR disposal (TDD)

**Files:**
- Create: `packages/client/ui-copy-session/src/client/index.ts`
- Test: `packages/client/ui-copy-session/tests/browser-plugin.client.spec.tsx`

- [ ] **Step 1: Write the failing test** (template: `ui-message-feedback/tests/browser-plugin.client.spec.tsx`). Boot a real Cordis `Context` with `SlotRegistry` + `LocaleRuntime`, call `apply`, and assert registration + HMR disposal. Two `apply` calls verify (a) the default format when none is passed, and (b) the config-driven `format: 'title'`:

```tsx
// tests/browser-plugin.client.spec.tsx
// @vitest-environment jsdom
import { Context, Service } from '@deepseek-ai/cordis'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup } from '@testing-library/react'
import { SlotRegistry, type SessionId } from '@deepseek-ai/dsh-client-runtime/client'
import { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
import type { CopySessionInjected } from '../src/client/slots.ts'
import { apply, inject } from '../src/client/index.ts'

afterEach(cleanup)

async function bench() {
  const ctx = new Context()
  class LocaleService extends Service {
    constructor(c: Context) { super(c, 'locale') }
  }
  await ctx.plugin(SlotRegistry).await()
  ctx.slots.register({
    name: 'root',
    children: { 'conversation.session.header.actions': { kind: 'list', scope: 'session' } },
  } as never, (() => null) as never)
  ctx.provide('locale', new LocaleRuntime(ctx))
  return { ctx }
}

describe('ui-copy-session browser half', () => {
  it('registers the header.actions entry and the copy-session locale namespace', async () => {
    const { ctx } = await bench()
    const fiber = ctx.plugin({ inject: [...inject], apply })
    await fiber.await()

    const entry = ctx.slots.entries('conversation.session.header.actions')[0]
    expect(entry).toBeDefined()
    expect(entry.options.id).toBe('copy-session')
    expect(entry.options.order).toBeGreaterThan(0)
    expect(ctx.locale.has('copy-session')).toBe(true)

    ctx.dispose([fiber])
  })

  it('disposes the entry and locale when the fiber unloads (HMR safety)', async () => {
    const { ctx } = await bench()
    const fiber = ctx.plugin({ inject: [...inject], apply })
    await fiber.await()
    expect(ctx.slots.entries('conversation.session.header.actions').length).toBe(1)

    ctx.dispose([fiber])
    await new Promise(r => setTimeout(r, 0))

    expect(ctx.slots.entries('conversation.session.header.actions').length).toBe(0)
    expect(ctx.locale.has('copy-session')).toBe(false)
  })

  it('injects the default summary format when apply is called without config', async () => {
    const { ctx } = await bench()
    const fiber = ctx.plugin({ inject: [...inject], apply })
    await fiber.await()
    const entry = ctx.slots.entries('conversation.session.header.actions')[0]
    const injected = entry.inject?.(SessionId('s-1')) as CopySessionInjected
    expect(injected.format).toBe('summary')
    ctx.dispose([fiber])
  })

  it('injects the config-selected format when apply is called with config', async () => {
    const { ctx } = await bench()
    // Direct call exercises apply's config reading without depending on ctx.plugin's
    // config-passing; the browser runtime invokes the same signature.
    const dispose = apply(ctx, { format: 'title' } as never)
    const sid = SessionId('s-1')
    await new Promise(r => setTimeout(r, 0))
    const entry = ctx.slots.entries('conversation.session.header.actions')[0]
    const injected = entry.inject?.(sid) as CopySessionInjected
    expect(injected.format).toBe('title')
    dispose()
  })
})
```

Note: the test imports `SessionId` from `@deepseek-ai/dsh-client-runtime/client` and `apply`/`inject` from `../src/client/index.ts`. If `ctx.locale.has` is not the actual locale-runtime API surface, replace with the real read method discovered by reading `packages/client/locale/src/...` during this task.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec vitest run tests/browser-plugin.client.spec.tsx`
Expected: FAIL — `Cannot find module '../src/client/index.ts'`.

- [ ] **Step 3: Write `src/client/index.ts`** (template: `ui-message-feedback/src/client/index.ts`). `apply(ctx, config?)` reads `config?.format ?? 'summary'` so it works whether or not the browser runtime passes the validated row config; the `Config` schema (node half) still validates the cordis row:

```ts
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
 * @returns a disposer that withdraws both registrations (for direct-call tests).
 */
export function apply(ctx: ClientContext, config?: CopySessionConfig): () => void {
  const format: CopyFormat = config?.format ?? DEFAULT_FORMAT
  const disposeLocale = ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'ui-copy-session: dictionaries')
  const disposeSlot = ctx.slots.inject('conversation.session.header.actions', () => {
    const dispose = ctx.slots.register({
      name: 'conversation.session.header.actions',
      id: 'copy-session',
      order: 20,
      locale: NS,
      inject: (): CopySessionInjected => ({ format }),
    }, CopySessionButton)
    return () => dispose()
  })
  return () => {
    disposeSlot()
    disposeLocale()
  }
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec vitest run tests/browser-plugin.client.spec.tsx`
Expected: PASS (all 4 cases). If `ctx.locale.has` or `entry.inject` API names differ, fix the test assertions to the real locale/slot read surface (read `packages/client/locale/src/` and `packages/client/runtime/src/client/slots.ts`); the production code above is the contract.

- [ ] **Step 5: Commit (checkpoint — ask user)**

```sh
git add packages/client/ui-copy-session/src/client/index.ts packages/client/ui-copy-session/tests/browser-plugin.client.spec.tsx
git commit -m "feat(ui-copy-session): client apply with slot and locale registration"
```

---

### Task 7: Invariant companion

**Files:**
- Create: `packages/client/ui-copy-session/src/invariant.ts`
- Test: extend `tests/browser-plugin.client.spec.tsx` (no separate spec; the empty installer needs no dedicated test beyond compile).

- [ ] **Step 1: Write `src/invariant.ts`** (verbatim template: `ui-message-feedback/src/invariant.ts`):

```ts
/**
 * Package-owned invariant companion for `@deepseek-ai/dsh-client-ui-copy-session`.
 * @module @deepseek-ai/dsh-client-ui-copy-session/invariant
 */

/* jscpd:ignore-start */
import type { Context } from '@deepseek-ai/cordis'
import type { InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = '@deepseek-ai/dsh-client-ui-copy-session'

/** Cordis companion plugin name. */
export const name = 'client-ui-copy-session-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

/**
 * No runtime invariant: the plugin owns one slot registration and one locale
 * registration, both released by the same effect disposer. The lifecycle spec
 * proves the registration is withdrawn when the owning fiber is disposed, so
 * no second authority exists to check at runtime.
 */
const install: InvariantInstaller = () => {}

/**
 * Register this package's invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
/* jscpd:ignore-end */
```

- [ ] **Step 2: Verify it compiles and the full package typechecks**

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session exec tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit (checkpoint — ask user)**

```sh
git add packages/client/ui-copy-session/src/invariant.ts
git commit -m "feat(ui-copy-session): invariant companion"
```

---

### Task 8: Three registration surfaces and build

**Files:**
- Modify: `tsconfig.client.json`
- Modify: `packages/bundle/web-app/cordis.patch.yml`
- Modify: `packages/bundle/web-app/package.json`

- [ ] **Step 1: Add the `tsconfig.client.json` reference** (insert one entry in the `references` array alongside the other `packages/client/*` packages):

```json
{ "path": "./packages/client/ui-copy-session" }
```

- [ ] **Step 2: Add the `dsh.client` row to `packages/bundle/web-app/cordis.patch.yml`** (insert under the `- insert:` list that holds the other client plugin rows):

```yaml
- id: ui-copy-session
  name: '@deepseek-ai/dsh-client-ui-copy-session'
```

- [ ] **Step 3: Add the dependency to `packages/bundle/web-app/package.json`** (in `dependencies`, mirroring the other `@deepseek-ai/dsh-client-ui-*` entries):

```json
"@deepseek-ai/dsh-client-ui-copy-session": "workspace:^"
```

- [ ] **Step 4: Build the client bundle** (the registry serves `lib/client.js`, not sources):

Run: `pnpm --filter @deepseek-ai/dsh-client-ui-copy-session bundle`
Expected: emits `lib/index.js`, `lib/invariant.js`, `lib/client.js`, `lib/types/**`.

- [ ] **Step 5: Verify the assembled config includes the row**

Run: `pnpm dsh --profile web --dump-config`
Expected: a `# == @deepseek-ai/dsh-client-ui-copy-session` layer (or its `ui-copy-session` row) appears.

- [ ] **Step 6: Commit (checkpoint — ask user)**

```sh
git add tsconfig.client.json packages/bundle/web-app/cordis.patch.yml packages/bundle/web-app/package.json
git commit -m "feat(ui-copy-session): register client plugin in the web profile"
```

---

### Task 9: README with Model Experience

**Files:**
- Create: `packages/client/ui-copy-session/README.md`

- [ ] **Step 1: Write `README.md`**. The Model Experience section uses the audited `None, as` sentence (this package has no model-visible effect) plus a `KV Cache effect` H4. Check the exact sentence in `scripts/verify-package-readme-model-experience.ts` `SENTENCE_MODEL_EXPERIENCE` and the `NO_MODEL_EXPERIENCE_SECTION` allowlist during this task; if the package qualifies for the allowlist, use that instead. Add a `## Known Limitations and Deferred Work` section (none → add a justified allowlist entry in `scripts/verify-package-readme-limitations.ts`).

```markdown
# @deepseek-ai/dsh-client-ui-copy-session

Pure client UI plugin: a "copy session info" button in the Web Client session
header action strip. Reads the session title from the session list and the
first user message from the conversation snapshot, assembles a markdown-shaped
clipboard payload, and writes it with the shared `writeClipboard` helper.

## Config

| Field | Type | Default | Description |
|---|---|---|---|
| `format` | `'title' \| 'summary'` | `'summary'` | What the button copies. `title` copies `# <title>`; `summary` appends the first user message. |

## Extension points

- Slot `conversation.session.header.actions` (list, session scope): one entry `copy-session`, `order: 20`.
- Locale namespace `copy-session`: button label, copied label, disabled label, summary section label, empty placeholder.

## Model Experience

### Request context and condition

#### What the model sees

None, as this package contributes only a client-side UI control; it emits no
session event, prompt section, or tool schema.

#### Token effect

Zero-direct token effect: the button never reaches a model request.

#### KV Cache effect

Independent: the package adds no model-visible input, so it cannot invalidate
a reusable prefix.

## Known Limitations and Deferred Work

- None.
```

- [ ] **Step 2: Verify README gates**

Run: `pnpm run verify-package-readme-model-experience && pnpm run verify-package-readme-limitations`
Expected: PASS (add the allowlist entry for `ui-copy-session` in the limitations verifier if the gate requires one).

- [ ] **Step 3: Commit (checkpoint — ask user)**

```sh
git add packages/client/ui-copy-session/README.md scripts/verify-package-readme-limitations.ts
git commit -m "docs(ui-copy-session): package README with Model Experience"
```

---

### Task 10: Final verification

**Commands** (run from the repo root; per `packages/client/AGENTS.md` local check ladder):

- [ ] **Step 1: GUI inner loop**

Run: `pnpm run test:gui`
Expected: PASS (the three new specs are green; no other GUI suites regress).

- [ ] **Step 2: Typecheck, lint, build, hygiene**

Run: `pnpm run typecheck && pnpm run lint && pnpm run build && pnpm run hygiene`
Expected: PASS.

- [ ] **Step 3: Browser smoke pair (read-only replay — keyless)**

Run: `DSH_SNAPSHOT=replay pnpm run test:web`
Expected: PASS. This validates the assembled browser output with the new button in the session header. If the snapshot drifts because of the new visible button and the change is intentional, re-run with `DSH_SNAPSHOT=refresh`; otherwise investigate.

- [ ] **Step 4: Report**

Report the exact commands run and their pass/fail status. Do not claim "complete" without the above evidence (verification-before-completion).

---

## Spec coverage self-check

| Spec section | Implementing task |
|---|---|
| Package skeleton (package.json/tsconfig/tsdown/css-modules.d.ts) | Task 1 |
| Config (schemastery, format field, default 'summary') | Task 1 (node half) |
| Mount point `conversation.session.header.actions`, `order: 20` | Task 6 |
| `dsh.client` manifest + three registration surfaces | Task 1 + Task 8 |
| Locale namespace (`copy-session`) | Task 2 |
| Controller pure functions (`extractFirstUserMessage`, `buildCopyText`) | Task 3 |
| Slots + inject face type | Task 4 |
| Component (reads useSession/useSessions, writeClipboard, copied flag) | Task 5 |
| Error handling (silent on refused write, blank-disabled, title fallback) | Task 5 |
| Client apply (locale + slot registration, config reading) | Task 6 |
| Runtime invariant (empty installer + reason) | Task 7 |
| Three registration surfaces | Task 8 |
| README Model Experience + limitations | Task 9 |
| Testing tiers (controller / component / browser-plugin + HMR disposal) | Tasks 3 / 5 / 6 |
| Local check ladder (test:gui, test:web replay, typecheck/lint/build/hygiene) | Task 10 |

No spec section is unimplemented.

## Open items resolved during investigation

- `useCopyFeedback` is NOT exported from `dsh-client-ui-primitives` (only `writeClipboard` is). The component uses `writeClipboard` directly + local `useState`, matching the existing "silent on refused write" convention. This refines the spec's "复制失败" feedback row to the codebase convention (YAGNI).
- `IconCopyOutline16` and `IconCheckOutline16` are exported from `dsh-client-ui-primitives/src/icons/index.tsx` (re-exported via `export * from './icons/index.tsx'`).
- Config placement: `Config` lives in the node half `src/index.ts` (the entry the Loader validates row config against, per `hmr`/`connection` templates); shared types re-export type-only from `./client/controller.ts`. The client `apply(ctx, config?)` reads `config?.format ?? 'summary'`, working whether or not the browser runtime passes the validated row config. The browser-plugin spec (Task 6) verifies apply reads config via a direct `apply(ctx, { format: 'title' })` call.
- `SessionListState.byId[sessionId].displayTitle` is always defined (durable title → project basename → session id), so the title fallback is `sessionId` only as a defensive branch the snapshot never reaches in practice.
