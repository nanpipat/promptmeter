/**
 * Aggregates real usage data from all detected/configured providers.
 * A provider is only fetched and shown if an API key exists (manual or auto-detected).
 * No mock data is used.
 */
import { fetchOpenAIUsage }     from '../providers/openai.js'
import { fetchAnthropicUsage }  from '../providers/anthropic.js'
import { fetchOpenRouterUsage } from '../providers/openrouter.js'
import { fetchCursorUsage }     from '../providers/cursor.js'
import { fetchGeminiUsage }     from '../providers/gemini.js'
import { useUsageStore }        from '../renderer/store/useUsageStore.js'

// ── Key resolution helpers ────────────────────────────────────────────────

async function getStoredKey(storageKey) {
  try { return await window.electronAPI?.storage.get(storageKey) ?? null }
  catch { return null }
}

/**
 * Return the best available API key for a provider:
 *   1. Manually saved key (macOS Keychain via storageKey)
 *   2. Auto-detected key (env var / CLI files)
 *   Returns null if nothing is available.
 */
async function resolveKey(storageKey, detectedId) {
  if (storageKey) {
    const manual = await getStoredKey(storageKey)
    if (manual) return { key: manual, source: 'manual' }
  }
  const detected = useUsageStore.getState().detectedProviders
  const d = detected[detectedId]
  if (d?.key) return { key: d.key, source: d.source }
  return null
}

// ── Main aggregator ───────────────────────────────────────────────────────

export async function aggregateAll() {
  const { setProviderLoading, setProviderData, setProviderError } =
    useUsageStore.getState()

  const tasks = [

    // ── Claude Code ─────────────────────────────────────────────────────────
    {
      id: 'claude_code',
      resolve: async () => {
        // Prefer manual/env API key
        const keyResult = await resolveKey('promptmeter:anthropic:apikey', 'claude_code')
        if (keyResult) return keyResult
        // No API key — still run if installed (will use local stats-cache.json)
        const d = useUsageStore.getState().detectedProviders['claude_code']
        if (d?.installed) return { key: null, source: d.source }
        return null
      },
      run: async ({ key, source }) => {
        const detected = useUsageStore.getState().detectedProviders['claude_code']

        // OAuth mode (no API key) — read from local JSONL files
        if (!key) {
          const s = detected?.localStats
          const msgs    = s?.messageCount ?? 0
          const input   = s?.inputTokens ?? 0
          const output  = s?.outputTokens ?? 0
          const total   = input + output + (s?.cacheReadTokens ?? 0) + (s?.cacheCreateTokens ?? 0)

          // Rough cost estimate: $3/1M input, $15/1M output, $0.30/1M cache read, $3.75/1M cache create
          const costUsd = s
            ? (input / 1e6) * 3.0
              + (output / 1e6) * 15.0
              + ((s.cacheReadTokens ?? 0) / 1e6) * 0.30
              + ((s.cacheCreateTokens ?? 0) / 1e6) * 3.75
            : 0

          const totalK = (total / 1_000).toFixed(0)
          const subtitle = msgs > 0
            ? `${totalK}K tokens today`
            : 'No usage today'

          return [{
            provider: 'claude_code',
            metric_type: 'messages',
            value: msgs,
            limit: null,
            unit: 'messages',
            subtitle,
            source: 'local_stats',
            timestamp: new Date().toISOString(),
          }]
        }

        // API key available — fetch from Anthropic
        const d = await fetchAnthropicUsage(key)
        const entries = [{
          provider: 'claude_code',
          metric_type: 'cost',
          value: d.cost,
          limit: null,
          unit: 'usd',
          subtitle: d.tokens ? `${(d.tokens / 1_000_000).toFixed(1)}M tokens · Claude` : 'Claude',
          source,
          timestamp: new Date().toISOString(),
        }]
        if (d.messages != null) {
          entries.push({
            provider: 'claude_code_quota',
            metric_type: 'messages',
            value: d.messages,
            limit: d.limit ?? 100,
            unit: 'messages',
            subtitle: `${d.messages} / ${d.limit ?? 100} messages · reset in 2h`,
            source,
            timestamp: new Date().toISOString(),
          })
        }
        return entries
      },
    },

    // ── Gemini ───────────────────────────────────────────────────────────────
    {
      id: 'gemini',
      resolve: async () => {
        // 1. Manual API key
        const manual = await getStoredKey('promptmeter:gemini:apikey')
        if (manual) return { key: manual, source: 'manual', authType: 'apikey' }
        // 2. OAuth token (from Connect with Google)
        const oauthToken = await window.electronAPI?.auth.getToken('gemini')
        if (oauthToken) return { key: oauthToken, source: 'oauth', authType: 'oauth' }
        // 3. Env var (auto-detected)
        const detected = useUsageStore.getState().detectedProviders['gemini']
        if (detected?.key) return { key: detected.key, source: detected.source, authType: 'apikey' }
        return null
      },
      run: async ({ key, source, authType }) => {
        const d = await fetchGeminiUsage(key, authType)
        return [{
          provider: 'gemini',
          metric_type: 'tokens',
          value: 0,
          limit: null,
          unit: 'tokens',
          subtitle: `${d.topModel} · ${d.modelCount} models`,
          source,
          timestamp: new Date().toISOString(),
        }]
      },
    },

    // ── OpenAI ───────────────────────────────────────────────────────────────
    {
      id: 'openai',
      resolve: () => resolveKey('promptmeter:openai:apikey', 'openai'),
      run: async ({ key, source }) => {
        const d = await fetchOpenAIUsage(key)
        return [{
          provider: 'openai',
          metric_type: 'cost',
          value: d.cost,
          limit: null,
          unit: 'usd',
          tokenCount: d.tokens,
          model: 'GPT-4o',
          subtitle: `${(d.tokens / 1_000_000).toFixed(1)}M tokens · GPT-4o`,
          source,
          timestamp: new Date().toISOString(),
        }]
      },
    },

    // ── OpenAI Codex CLI ─────────────────────────────────────────────────────
    // Codex uses the OpenAI API — reuse the same fetch, show separately
    {
      id: 'codex',
      resolve: () => resolveKey(null, 'codex'),
      run: async ({ key, source }) => {
        const d = await fetchOpenAIUsage(key)
        return [{
          provider: 'codex',
          metric_type: 'cost',
          value: d.cost,
          limit: null,
          unit: 'usd',
          tokenCount: d.tokens,
          subtitle: `${(d.tokens / 1_000_000).toFixed(1)}M tokens · Codex`,
          source,
          timestamp: new Date().toISOString(),
        }]
      },
    },

    // ── OpenRouter ───────────────────────────────────────────────────────────
    {
      id: 'openrouter',
      resolve: () => resolveKey('promptmeter:openrouter:apikey', 'openrouter'),
      run: async ({ key, source }) => {
        const d = await fetchOpenRouterUsage(key)
        return [{
          provider: 'openrouter',
          metric_type: 'cost',
          value: d.cost,
          limit: null,
          unit: 'usd',
          subtitle: d.modelCount ? `${d.modelCount} models` : 'OpenRouter',
          source,
          timestamp: new Date().toISOString(),
        }]
      },
    },

    // ── Cursor ───────────────────────────────────────────────────────────────
    {
      id: 'cursor',
      resolve: () => resolveKey(null, 'cursor'),
      run: async ({ key, source }) => {
        const d = await fetchCursorUsage(key)
        return [{
          provider: 'cursor',
          metric_type: 'requests',
          value: d.requests,
          limit: d.limit,
          unit: 'requests',
          model: d.model,
          subtitle: `${d.requests.toLocaleString()} / ${d.limit.toLocaleString()} requests`,
          source,
          timestamp: new Date().toISOString(),
        }]
      },
    },

  ]

  await Promise.allSettled(tasks.map(async (task) => {
    const resolved = await task.resolve()

    // ← KEY RULE: skip entirely if no key available
    if (!resolved) return

    setProviderLoading(task.id)

    try {
      const entries = await task.run(resolved)
      for (const entry of entries) setProviderData(entry)

      // Keep tray label in sync
      const total = useUsageStore.getState().getTotalCost()
      window.electronAPI?.tray.updateLabel(`$${total.toFixed(2)}`)
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.message || 'Request failed'
      setProviderError(task.id, msg)
    }
  }))
}
