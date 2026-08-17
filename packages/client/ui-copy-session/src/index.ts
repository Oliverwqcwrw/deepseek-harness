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
