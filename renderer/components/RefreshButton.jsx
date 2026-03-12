import { useUsageStore } from '../store/useUsageStore.js'
import { aggregateAll } from '../../services/usageAggregator.js'

export default function RefreshButton() {
  const isRefreshing = useUsageStore((s) => s.isRefreshing)
  const setIsRefreshing = useUsageStore((s) => s.setIsRefreshing)

  const handleRefresh = async () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    await aggregateAll()
    setIsRefreshing(false)
  }

  return (
    <button
      onClick={handleRefresh}
      disabled={isRefreshing}
      className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
      title="Refresh now"
    >
      <span className={`text-sm ${isRefreshing ? 'animate-spin' : ''}`}>↻</span>
    </button>
  )
}
