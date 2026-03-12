import { useUsageStore } from '../store/useUsageStore.js'
import ProviderRow from '../components/ProviderRow.jsx'
import { useTimeAgo } from '../hooks/useTimeAgo.js'

export default function Dashboard({ onOpenSettings }) {
  const usageData    = useUsageStore((s) => s.usageData)
  const alerts       = useUsageStore((s) => s.alerts)
  const lastUpdated  = useUsageStore((s) => s.lastUpdated)
  const isRefreshing = useUsageStore((s) => s.isRefreshing)
  const budgetLimit  = useUsageStore((s) => s.budgetLimit)
  const getTotalCost = useUsageStore((s) => s.getTotalCost)

  const totalCost  = getTotalCost()
  const timeAgo    = useTimeAgo(lastUpdated)
  const budgetPct  = Math.min((totalCost / budgetLimit) * 100, 100)

  const hasData = usageData.length > 0

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <span className="text-base">⚡</span>
          <span className="text-[15px] font-semibold text-white">AI Usage</span>
        </div>
        <button
          onClick={onOpenSettings}
          className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors text-[#8e8e93] hover:text-white"
          title="Settings"
        >
          <svg width="15" height="15" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd"/>
          </svg>
        </button>
      </div>

      {/* ── Subheader ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 px-4 pb-3">
        <span className="text-[11px] text-[#8e8e93]">Today</span>
        <span className="text-[11px] text-[#48484a]">•</span>
        <span className="text-[11px] text-[#8e8e93]">
          {isRefreshing ? (
            <span className="animate-pulse">Refreshing…</span>
          ) : lastUpdated ? (
            `Updated ${timeAgo}`
          ) : (
            'Loading…'
          )}
        </span>
      </div>

      {/* ── Scrollable content ────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 flex flex-col gap-2">

        {/* Total card */}
        <div className="bg-[#2c2c2e] rounded-xl px-4 py-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] text-[#8e8e93] mb-1">Total</p>
              <p className="text-[28px] font-bold text-white leading-none tabular-nums">
                ${totalCost.toFixed(2)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-[#8e8e93] mb-1">Budget</p>
              <p className="text-[15px] font-semibold text-white tabular-nums">
                ${totalCost.toFixed(2)}
              </p>
            </div>
          </div>
          {/* Budget progress bar */}
          <div className="mt-3 h-[4px] bg-[#3a3a3c] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${budgetPct}%`,
                background: budgetPct >= 90
                  ? '#ef4444'
                  : 'linear-gradient(90deg, #00c7be, #30d158)',
              }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[9px] text-[#636366]">$0</span>
            <span className="text-[9px] text-[#636366]">${budgetLimit}</span>
          </div>
        </div>

        {/* Alerts */}
        {alerts.map((alert, i) => (
          <div
            key={i}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-[12px] ${
              alert.severity === 'error'
                ? 'bg-red-500/15 text-red-400'
                : 'bg-amber-500/15 text-amber-400'
            }`}
          >
            <span>{alert.severity === 'error' ? '🔥' : '⚠️'}</span>
            <span>{alert.message}</span>
          </div>
        ))}

        {/* Provider rows */}
        {!hasData ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
            <p className="text-[13px] text-white/60">No providers detected</p>
            <p className="text-[11px] text-[#636366]">
              Open Settings to add API keys,<br />or set env vars like OPENAI_API_KEY
            </p>
          </div>
        ) : (
          usageData.map((usage) => (
            <ProviderRow key={usage.provider} usage={usage} />
          ))
        )}

        {/* Budget alert footer */}
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#2c2c2e]">
          <span className="text-sm">⚠️</span>
          <span className="text-[11px] text-[#8e8e93]">
            Budget alert at <span className="text-white font-medium">${budgetLimit}</span>
          </span>
        </div>
      </div>
    </div>
  )
}
