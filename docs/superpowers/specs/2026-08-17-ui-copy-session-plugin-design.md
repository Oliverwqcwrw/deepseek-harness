# Design: Web Client "Copy Session Info" Plugin

Status: Approved (design phase) — pending implementation plan
Date: 2026-08-17
Owner: agent

## Goal

Build a third-party UI-enhancement plugin for the dsh Web Client that adds a
"copy session info" button to the session header action strip. The plugin is a
pure client surface: no Host RPC, no durable session events, no model-visible
effect. It teaches the full slot-system + locale + Config + CSS module stack
on a bounded, self-contained feature.

## Non-goals

- No Host-side code beyond the empty node-half shell.
- No Conversation Node (no durable event family).
- No popover/dropdown menu (single button only).
- No tool, no LLM adapter, no session event emission.

## Architecture and package layout

Package: `@deepseek-ai/dsh-client-ui-copy-session`, located at
`packages/client/ui-copy-session/`. Pure client plugin (no host RPC, no
session events).

```
packages/client/ui-copy-session/
├── package.json              # @deepseek-ai/dsh-client-ui-copy-session
│                             # exports: . / ./invariant / ./client / ./src/* / ./package.json
│                             # dsh.client: { platform: 'web',
│                             #   inject: [@deepseek-ai/dsh-client-runtime,
│                             #            @deepseek-ai/dsh-client-locale,
│                             #            @deepseek-ai/dsh-client-ui-conversation,
│                             #            @deepseek-ai/dsh-client-ui-slots] }
├── tsconfig.json             # extends tsconfig.base.client.json
├── tsdown.config.ts          # clientBundle(id, ['lib/types/index.js','lib/types/invariant.js'])
├── README.md                 # with Model Experience section
└── src/
    ├── index.ts              # node-half apply: empty (pure client plugin)
    ├── invariant.ts          # runtime invariant companion (empty installer + reason)
    ├── css-modules.d.ts      # CSS Module type declaration
    └── client/
        ├── index.ts          # client apply: register slot + locale + Config validation
        ├── CopySessionButton.tsx   # component (pure props, no ctx)
        ├── controller.ts     # pure functions: snapshot -> data -> text
        ├── locales.ts       # zh + en namespace
        └── slots.ts          # SlotMap inject declaration + inject face type
```

### Three registration surfaces

Missing any one fails at a different, later point (per
`packages/client/AGENTS.md` new-plugin checklist):

1. `tsconfig.client.json` aggregate `references` — add one entry.
2. `packages/bundle/web-app/cordis.patch.yml` — add one `dsh.client` row.
3. `packages/bundle/web-app/package.json` `dependencies` — add the package.

### Mount point

Slot `conversation.session.header.actions` (kind `list`, scope `session`,
owner `ConversationHeaderActionOwnerProps`). The slot doc states an empty owner
share is self-sufficient: the framework session kit provides `sessionId`,
`useSession`, `useSessions`, `useInput`, `inputActions`. The apply `inject`
declares only `['slots', 'locale']` (Cordis service names). The `dsh.client`
manifest's `inject` list above is a different, informational field: package-
name dependency edges for preflight display and HMR diffing, not service
activation order.

### Config

schemastery-validated, exported as `Config`. The `format` field selects what
the button copies. This satisfies the repo convention "No hardcoded tunables
in plugins": a deployment-varying choice is a validated Config field,
changeable from cordis.yml.

```ts
type CopyFormat = 'title' | 'summary'
interface CopySessionConfig { format: CopyFormat }
const Config = z.object({
  format: z.union(['title', 'summary']).default('summary'),
})
```

The function-form client `apply` receives the validated config as its second
parameter (template: `hmr`'s `apply(ctx: Context, config: Config)`).

## Component and data flow

### Config

Validated `Config` (schemastery) with one field `format: 'title' | 'summary'`,
default `'summary'`. The function-form client `apply` receives the validated
config as its second parameter.

### inject face (`slots.ts`)

Pure data, no `hooks` compartment (no registrant-private reactive fact, no
cross-entry shared state):

```ts
interface CopySessionInjected { format: CopyFormat }
type CopySessionButtonProps =
  PropsRuntime<'conversation.session.header.actions'>
  & PropsLocale<'copy-session'>
  & InjectFace<CopySessionInjected>
```

No store (only a 2-second "copied" flag, which is component-local `useState`).
No children slots.

### Controller (`controller.ts`, pure, no React)

Two pure functions:

```ts
extractFirstUserMessage(snapshot: ConversationSnapshot): string | undefined
buildCopyText(format: CopyFormat, title: string, firstUserText: string | undefined, labels: CopyTextLabels): string
```

- `extractFirstUserMessage` scans `snapshot.chat` nodes in timeline order and
  returns the concatenated text of the first user-authored text node, or
  `undefined` when no user message exists yet.
- `buildCopyText` assembles the clipboard payload:
  - `title` format: `# ${title}`
  - `summary` format: `# ${title}\n\n${labels.firstMessageLabel}\n\n${firstUserText ?? labels.empty}`

Splitting extraction from assembly keeps both testable without React. The
assembler receives locale label strings as parameters, so it stays a pure
function of its inputs.

### Component data flow (`CopySessionButton.tsx`)

```
useSessions()  -> list -> find sessionId -> row.displayTitle  -+
useSession()   -> snapshot -> extractFirstUserMessage         +-> buildCopyText() -> text
props.format (inject face)                                    +
props.t (locale) -> labels                                     +
                                                                |
                              click -> navigator.clipboard.writeText(text)
                                |          success: useState 'copied' 2s -> clear
                                |          failure: useState 'failed' 2s -> clear
```

Title source: `useSessions()` (a standing global hook available on
session-scoped components via `PropsRuntime`), find the current session row by
`sessionId`, read `displayTitle` (always defined: durable title, project
basename, then session id). Title is not in `ConversationSnapshot`.

First user message source: `useSession()` snapshot, via
`extractFirstUserMessage`.

### apply (`client/index.ts`)

```ts
export const inject = ['slots', 'locale']
export function apply(ctx: ClientContext, config: CopySessionConfig): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'ui-copy-session: dictionaries')
  ctx.slots.inject('conversation.session.header.actions', () => {
    const dispose = ctx.slots.register({
      name: 'conversation.session.header.actions',
      id: 'copy-session',
      order: 20,                 // avoid the negative reserved range (static session context)
      locale: NS,
      inject: (): CopySessionInjected => ({ format: config.format }),
    }, CopySessionButton)
    return () => dispose()
  })
}
```

### Why no store / controller class

Only a 2-second "copied" feedback, which is component-private state. It does
not cross components and does not survive remounts, so per AGENTS.md rule 5 it
lives in local `useState`. `ui-message-feedback` has a controller class
because it owns per-session durable sidecar state; this plugin has none.

### node-half (`src/index.ts`)

Empty `apply` shell. Pure client plugin: the empty apply exists so the plugin
appears in the host cordis.yml / Loader; the browser half ships via
`exports["./client"]`, discovered through the `dsh.client` declaration.

## Error handling

| Scenario | Handling |
|---|---|
| `navigator.clipboard` absent (insecure context / old browser) | optional-chain guard, fall to the `try/catch` failure branch, show "复制失败" for 2s |
| `writeText` rejects (permission denied) | same `catch`, show "复制失败"; never throw into the render layer |
| Title absent (new session) | `displayTitle` always has a value (falls back to session id); no special case |
| First user message absent (`extractFirstUserMessage` returns `undefined`) | `summary` format uses `labels.empty` placeholder (e.g. "（无）"); no error |
| Blank session (`snapshot.blank === true`) | button `disabled` + tooltip `t('button.disabled')`; nothing to copy |
| Unmount while clipboard promise in flight | `useRef(false)` + `useEffect` cleanup; `clearTimeout` the 2s timer; never `setState` an unmounted component |

The clipboard call lives in an async `handleCopy` inside the component. Its
`catch` contains every failure to the UI feedback boundary; it never throws
upward. This is a UI tolerance boundary, not a program contract boundary.

## Runtime invariant

`src/invariant.ts` uses an empty installer with a real reason (template:
`ui-message-feedback`'s invariant companion):

> No runtime invariant: the plugin owns one slot registration and one locale
> registration, both released by the same effect disposer. The lifecycle spec
> proves the registration is withdrawn when the owning fiber is disposed, so
> no second authority exists to check at runtime.

## Testing

Tests live under `tests/`. Each spec file starts with
`// @vitest-environment jsdom` (the shared config stays node-env). Per-file
100% coverage is the CI gate; genuinely unreachable arms take a
`/* v8 ignore -- <reason> */` comment with a real reason.

### Tier 1 — `controller.client.spec.ts` (pure, no React)

- `buildCopyText('title', ...)` -> `# 标题`.
- `buildCopyText('summary', ...)` with first message -> full markdown.
- `buildCopyText('summary', ...)` with `undefined` first message -> uses
  `labels.empty` placeholder.
- `extractFirstUserMessage(snapshot)` returns first user node's concatenated
  text.
- `extractFirstUserMessage` with no user node -> `undefined`.
- `extractFirstUserMessage` with multiple user nodes -> the first one.

### Tier 2 — `copy-session-button.client.spec.tsx` (jsdom component)

Feed realistic props (stub `useSessions`/`useSession` returning fixtures);
assert user-visible behavior, not class names, hook internals, or render
counts:

- Renders the button + tooltip copy.
- Click -> `navigator.clipboard.writeText` called with the expected text.
- Success -> shows "已复制" for ~2s then clears.
- `writeText` rejects -> shows "复制失败".
- `snapshot.blank === true` -> button `disabled`.
- `format: 'title'` -> copies the title-only format.

### Tier 3 — `browser-plugin.client.spec.tsx` (apply lifecycle)

Drive `apply` through a fixture runtime:

- `slots.register` called with `name === 'conversation.session.header.actions'`,
  `id === 'copy-session'`, positive `order`.
- `locale.register(NS, { zh, en })` called.
- **HMR disposal test** (repo testing policy mandates it): dispose the apply
  fiber -> the slot entry disappears from `slots.entries(...)`, and the locale
  registration is withdrawn.
- The `inject` face's `format` equals the config value passed into `apply`.

## README Model Experience section

This plugin is not model-visible (pure client UI; no session events, no
prompt contribution). The README uses the audited `None, as ...` sentence
from `SENTENCE_MODEL_EXPERIENCE` in
`scripts/verify-package-readme-model-experience.ts`, followed by a
`KV Cache effect` H4 with one non-empty paragraph. It does not expand into
another package's work. The limitations allowlist is independent.

## Local check commands

Per `packages/client/AGENTS.md` local check ladder:

1. `pnpm run test:gui` — inner loop, seconds; covers the three new specs.
2. `DSH_SNAPSHOT=replay pnpm run test:web` — because this plugin changes
   visible assembled output (a new button in the session header), run the
   browser smoke pair in read-only replay mode (keyless).
3. `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, `pnpm run hygiene`
   before pushing (narrowest rung that covers the diff).
4. Do not run `test:coverage` locally until specs are green; CI owns the
   per-file 100% gate.

## Open implementation notes

- Confirm the exact ChatNode user-message kind/shape while writing
  `extractFirstUserMessage`; the design specifies the contract (first
  user-authored text node in timeline order), not the node discriminant.
- Confirm `PropsLocale` exposes a `t(key)` accessor matching the
  `ui-message-feedback` pattern (`t: (key) => string`).
- Pin the `order` value (20) to avoid colliding with existing entries in
  `conversation.session.header.actions`; verify against the assembled config
  via `dsh --profile web --dump-config`.
