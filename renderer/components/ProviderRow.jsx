import ProviderIcon from './ProviderIcon.jsx'

const PROVIDER_META = {
  openai:            { label: 'OpenAI' },
  anthropic:         { label: 'Anthropic' },
  claude_code:       { label: 'Claude Code' },
  claude_code_quota: { label: 'Claude Code' },
  gemini:            { label: 'Gemini' },
  codex:             { label: 'Codex' },
  openrouter:        { label: 'OpenRouter' },
  cursor:            { label: 'Cursor' },
  windsurf:          { label: 'Windsurf' },
  copilot:           { label: 'GitHub Copilot' },
}

const PROGRESS_COLOR = {
  openai:            '#00c7be',
  anthropic:         '#D97757',
  claude_code:       '#a855f7',
  claude_code_quota: '#a855f7',
  gemini:            '#1a73e8',
  codex:             '#6b7280',
  openrouter:        '#6366f1',
  cursor:            '#00c7be',
  windsurf:          '#06b6d4',
  copilot:           '#3b82f6',
}

function formatPrimary(provider, metric_type, value, limit) {
  // Gemini has no cost API — show "Connected" instead of "$0.00"
  if (provider === 'gemini' && metric_type === 'tokens') return 'Connected'
  switch (metric_type) {
    case 'cost':     return `$${value.toFixed(2)}`
    case 'messages': return limit ? `${value} / ${limit}` : `${value}`
    case 'requests': return limit ? `${value.toLocaleString()} / ${limit.toLocaleString()}` : `${value.toLocaleString()}`
    case 'tokens':   return value > 0 ? `${(value / 1_000_000).toFixed(1)}M` : '—'
    case 'credits':  return `${value.toFixed(2)} cr`
    default:         return String(value)
  }
}

function buildSubtitle(usage) {
  if (usage.subtitle) return usage.subtitle
  const parts = []
  if (usage.metric_type === 'cost' && usage.tokenCount)
    parts.push(`${(usage.tokenCount / 1_000_000).toFixed(1)}M tokens`)
  if (usage.model) parts.push(usage.model)
  if (usage.metric_type === 'messages' && usage.limit)
    parts.push(`${usage.value} / ${usage.limit} messages`)
  if (usage.resetIn) parts.push(`reset in ${usage.resetIn}`)
  if (usage.metric_type === 'requests' && usage.limit)
    parts.push(`${usage.value.toLocaleString()} / ${usage.limit.toLocaleString()} requests`)
  if (usage.modelCount) parts.push(`${usage.modelCount} models`)
  return parts.join(' · ')
}

export default function ProviderRow({ usage }) {
  const meta     = PROVIDER_META[usage.provider] || { label: usage.provider }
  const color    = PROGRESS_COLOR[usage.provider] || '#6b7280'
  const progress = usage.limit ? Math.min((usage.value / usage.limit) * 100, 100) : null
  const isCritical = progress !== null && progress >= 95
  const isWarning  = progress !== null && progress >= 80

  const displayValue = usage.loading ? '…'
    : usage.error ? 'Error'
    : formatPrimary(usage.provider, usage.metric_type, usage.value, usage.limit)

  const subtitle = usage.loading ? 'Loading…' : buildSubtitle(usage)

  const sourceTag = usage.source === 'claude_cli' ? 'cli'
    : usage.source === 'local_stats' ? 'local'
    : usage.source === 'cursor_app' ? 'app'
    : usage.source === 'windsurf_app' ? 'app'
    : usage.source === 'env' ? 'env'
    : null

  return (
    <div className="flex flex-col gap-1.5 px-3 py-3 rounded-xl bg-[#2c2c2e] hover:bg-[#3a3a3c] transition-colors cursor-default">
      <div className="flex items-center gap-2.5">
        <div className="flex-shrink-0">
          <ProviderIcon provider={usage.provider} size={32} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-[13px] font-semibold text-white leading-tight truncate">
              {meta.label}
            </p>
            {sourceTag && (
              <span className="text-[9px] px-1 py-0.5 rounded bg-white/10 text-white/40 font-medium uppercase tracking-wide leading-none">
                {sourceTag}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#8e8e93] leading-tight mt-0.5 truncate">
            {subtitle || '\u00A0'}
          </p>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <span className={`text-[13px] font-semibold tabular-nums ${
            isCritical ? 'text-red-400' : isWarning ? 'text-amber-400' : 'text-white'
          }`}>
            {displayValue}
          </span>
          <span className="text-[#48484a] text-xs font-bold">›</span>
        </div>
      </div>

      {!usage.loading && !usage.error && progress !== null && (
        <div className="h-[3px] bg-[#3a3a3c] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progress}%`,
              backgroundColor: isCritical ? '#ef4444' : isWarning ? '#f59e0b' : color,
            }}
          />
        </div>
      )}
    </div>
  )
}
