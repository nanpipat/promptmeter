import { create } from 'zustand'
import { checkAlerts } from '../../utils/alerts.js'

export const useUsageStore = create((set, get) => ({
  usageData: [],
  detectedProviders: {},
  alerts: [],
  lastUpdated: null,
  isRefreshing: false,
  autoDetectDone: false,
  refreshInterval: 30,
  budgetLimit: 50,

  setDetectedProviders: (detected) => set({ detectedProviders: detected }),
  setAutoDetectDone: (v) => set({ autoDetectDone: v }),

  setProviderLoading: (provider) =>
    set((state) => {
      const existing = state.usageData.find((u) => u.provider === provider)
      if (existing) {
        return { usageData: state.usageData.map((u) =>
          u.provider === provider ? { ...u, loading: true, error: null } : u) }
      }
      return { usageData: [...state.usageData,
        { provider, metric_type: 'cost', value: 0, limit: null, unit: 'usd',
          timestamp: new Date().toISOString(), loading: true, error: null }] }
    }),

  setProviderData: (usage) =>
    set((state) => {
      const updated = state.usageData.filter((u) => u.provider !== usage.provider)
      const newData = [...updated, { ...usage, loading: false, error: null }]
      return { usageData: newData, alerts: checkAlerts(newData), lastUpdated: new Date().toISOString() }
    }),

  setProviderError: (provider, error) =>
    set((state) => ({ usageData: state.usageData.map((u) =>
      u.provider === provider ? { ...u, loading: false, error } : u) })),

  setIsRefreshing: (val) => set({ isRefreshing: val }),
  setRefreshInterval: (seconds) => set({ refreshInterval: seconds }),
  setBudgetLimit: (limit) => set({ budgetLimit: limit }),

  getTotalCost: () =>
    get().usageData
      .filter((u) => u.metric_type === 'cost' && !u.loading && !u.error)
      .reduce((sum, u) => sum + (u.value || 0), 0),
}))
