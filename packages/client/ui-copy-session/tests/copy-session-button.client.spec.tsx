// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest'
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { ConversationSnapshot, SessionListState } from '@deepseek-ai/dsh-client-runtime/client'
import type { CopySessionButtonProps } from '../src/client/slots.ts'
import { CopySessionButton } from '../src/client/CopySessionButton.tsx'
import { writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'

vi.mock('@deepseek-ai/dsh-client-ui-primitives', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@deepseek-ai/dsh-client-ui-primitives')>()
  return { ...actual, writeClipboard: vi.fn() }
})

afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers() })
beforeEach(() => { vi.mocked(writeClipboard).mockResolvedValue(true) })

const t = (key: string): string => {
  const dict: Record<string, string> = {
    'button.label': '复制会话信息', 'button.copied': '已复制', 'button.disabled': '无内容可复制',
    'summary.firstMessageLabel': '首条用户消息', 'summary.empty': '（无）',
  }
  return dict[key] ?? key
}

function makeSnapshot(opts: { userText?: string; blank?: boolean } = {}): ConversationSnapshot {
  const order = opts.userText !== undefined ? ['k0'] : []
  const store = new Map<string, { kind: string; data?: { content: { type: string; text: string }[] } }>()
  if (opts.userText !== undefined) {
    store.set('k0', { kind: 'user', data: { content: [{ type: 'text', text: opts.userText }] } })
  }
  return {
    chat: { order, nodes: { get: (k?: string) => store.get(k ?? '') } },
    blank: opts.blank ?? false,
  } as unknown as ConversationSnapshot
}

function makeList(): SessionListState {
  return {
    byId: { 's-1': { displayTitle: 'My session' } },
  } as unknown as SessionListState
}

function renderButton(opts: { userText?: string; blank?: boolean; format?: 'title' | 'summary' } = {}): void {
  const props = {
    sessionId: 's-1',
    useSession: ((sel: (s: ConversationSnapshot) => unknown) => sel(makeSnapshot(opts))) as CopySessionButtonProps['useSession'],
    useSessions: ((sel: (s: SessionListState) => unknown) => sel(makeList())) as CopySessionButtonProps['useSessions'],
    t,
    format: opts.format ?? 'summary',
  } as unknown as CopySessionButtonProps
  render(<CopySessionButton {...props} />)
}

describe('CopySessionButton', () => {
  it('renders with the label and copy icon', () => {
    renderButton({ userText: 'hello' })
    expect((screen.getByRole('button', { name: '复制会话信息' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('writes the summary text on click', async () => {
    renderButton({ userText: 'hello' })
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await waitFor(() => {
      expect(vi.mocked(writeClipboard)).toHaveBeenCalledWith('# My session\n\n首条用户消息\n\nhello')
    })
  })

  it('writes the title-only text when format is title', async () => {
    renderButton({ userText: 'hello', format: 'title' })
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await waitFor(() => {
      expect(vi.mocked(writeClipboard)).toHaveBeenCalledWith('# My session')
    })
  })

  it('shows the copied label after a successful write', async () => {
    renderButton({ userText: 'hello' })
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '已复制' }).getAttribute('aria-label')).toBe('已复制')
    })
  })

  it('reverts the copied label after the timeout', async () => {
    vi.useFakeTimers()
    renderButton({ userText: 'hello' })
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await vi.advanceTimersByTimeAsync(0)
    expect(screen.getByRole('button', { name: '已复制' })).toBeDefined()
    await vi.advanceTimersByTimeAsync(1000)
    expect(screen.getByRole('button', { name: '复制会话信息' })).toBeDefined()
  })

  it('stays silent (no copied label) when writeClipboard refuses', async () => {
    vi.mocked(writeClipboard).mockResolvedValueOnce(false)
    renderButton({ userText: 'hello' })
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await waitFor(() => {
      expect(vi.mocked(writeClipboard)).toHaveBeenCalled()
    })
    expect(screen.getByRole('button', { name: '复制会话信息' }).getAttribute('aria-label')).toBe('复制会话信息')
  })

  it('ignores a second click while copied (debounce)', async () => {
    vi.useFakeTimers()
    renderButton({ userText: 'hello' })
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    await vi.advanceTimersByTimeAsync(0)
    fireEvent.click(screen.getByRole('button', { name: '已复制' }))
    expect(vi.mocked(writeClipboard)).toHaveBeenCalledTimes(1)
  })

  it('falls back to the session id when displayTitle is undefined', () => {
    const props = {
      sessionId: 's-1',
      useSession: ((sel: (s: ConversationSnapshot) => unknown) => sel(makeSnapshot({ userText: 'hello' }))) as CopySessionButtonProps['useSession'],
      useSessions: ((sel: (s: SessionListState) => unknown) => sel({ byId: { 's-1': {} } } as unknown as SessionListState)) as CopySessionButtonProps['useSessions'],
      t,
      format: 'title' as const,
    } as unknown as CopySessionButtonProps
    render(<CopySessionButton {...props} />)
    fireEvent.click(screen.getByRole('button', { name: '复制会话信息' }))
    expect(vi.mocked(writeClipboard)).toHaveBeenCalledWith('# s-1')
  })

  it('is disabled when the session is blank', () => {
    renderButton({ blank: true })
    expect((screen.getByRole('button', { name: '复制会话信息' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
