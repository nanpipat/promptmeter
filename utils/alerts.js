/**
 * Analyze usage data and return a list of active alerts.
 *
 * @param {Array<{provider: string, metric_type: string, value: number, limit: number|null}>} usageData
 * @returns {Array<{provider: string, message: string, severity: 'warning'|'error'}>}
 */
export function checkAlerts(usageData) {
  const alerts = []

  for (const usage of usageData) {
    if (usage.loading || usage.error) continue

    // Quota limit alerts
    if (usage.limit && usage.limit > 0) {
      const pct = (usage.value / usage.limit) * 100

      if (pct >= 95) {
        alerts.push({
          provider: usage.provider,
          severity: 'error',
          message: `🔥 ${formatProviderName(usage.provider)} ${usage.metric_type} almost exhausted — ${usage.value} / ${usage.limit}`,
        })
      } else if (pct >= 80) {
        alerts.push({
          provider: usage.provider,
          severity: 'warning',
          message: `⚠ ${formatProviderName(usage.provider)} ${usage.metric_type} at ${Math.round(pct)}% — ${usage.value} / ${usage.limit}`,
        })
      }
    }

    // Cost spike detection: flag if single provider cost > $20 today
    if (usage.metric_type === 'cost' && usage.value > 20) {
      alerts.push({
        provider: usage.provider,
        severity: 'warning',
        message: `🔥 ${formatProviderName(usage.provider)} cost is high today: $${usage.value.toFixed(2)}`,
      })
    }
  }

  return alerts
}

function formatProviderName(provider) {
  const names = {
    openai: 'OpenAI',
    anthropic: 'Anthropic',
    anthropic_messages: 'Claude',
    openrouter: 'OpenRouter',
    cursor: 'Cursor',
    windsurf: 'Windsurf',
    copilot: 'GitHub Copilot',
  }
  return names[provider] || provider
}
