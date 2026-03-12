import { useState, useEffect } from 'react'
import { useUsageStore } from '../store/useUsageStore.js'
import ProviderIcon from '../components/ProviderIcon.jsx'

// Providers that use OAuth login
const OAUTH_PROVIDERS = [
  {
    id:    'gemini',
    label: 'Google Gemini',
    desc:  'Sign in with your Google account',
    color: '#1a73e8',
  },
]

// Providers that use API keys
const APIKEY_PROVIDERS = [
  { id: 'openai',     label: 'OpenAI',     placeholder: 'sk-...',    storageKey: 'promptmeter:openai:apikey',     url: 'https://platform.openai.com/api-keys' },
  { id: 'anthropic',  label: 'Anthropic',  placeholder: 'sk-ant-...', storageKey: 'promptmeter:anthropic:apikey', url: 'https://console.anthropic.com/settings/keys' },
  { id: 'openrouter', label: 'OpenRouter', placeholder: 'sk-or-...', storageKey: 'promptmeter:openrouter:apikey', url: 'https://openrouter.ai/keys' },
]

export default function Settings({ onBack }) {
  const [keys, setKeys]           = useState({})
  const [saved, setSaved]         = useState({})
  const [oauthStatus, setOAuth]   = useState({}) // { gemini: 'connected' | 'loading' | null }
  const refreshInterval           = useUsageStore((s) => s.refreshInterval)
  const setRefreshInterval        = useUsageStore((s) => s.setRefreshInterval)
  const budgetLimit               = useUsageStore((s) => s.budgetLimit)
  const setBudgetLimit            = useUsageStore((s) => s.setBudgetLimit)
  const detectedProviders         = useUsageStore((s) => s.detectedProviders)
  const setAutoDetectDone         = useUsageStore((s) => s.setAutoDetectDone)

  // Load saved API keys + OAuth status on mount
  useEffect(() => {
    const load = async () => {
      const loaded = {}
      for (const p of APIKEY_PROVIDERS) {
        const val = await window.electronAPI?.storage.get(p.storageKey).catch(() => null)
        if (val) loaded[p.id] = val
      }
      setKeys(loaded)

      // Check which OAuth providers are already connected
      const oauthLoaded = {}
      for (const p of OAUTH_PROVIDERS) {
        const token = await window.electronAPI?.auth.getToken(p.id).catch(() => null)
        oauthLoaded[p.id] = token ? 'connected' : null
      }
      setOAuth(oauthLoaded)
    }
    load()
  }, [])

  // ── API Key handlers ──────────────────────────────────────────────────────

  const handleSave = async (provider) => {
    const key = keys[provider.id]
    if (!key?.trim()) return
    await window.electronAPI?.storage.set(provider.storageKey, key.trim()).catch(() => {})
    setSaved((s) => ({ ...s, [provider.id]: true }))
    setTimeout(() => setSaved((s) => ({ ...s, [provider.id]: false })), 2000)
  }

  const handleDeleteKey = async (provider) => {
    await window.electronAPI?.storage.delete(provider.storageKey).catch(() => {})
    setKeys((k) => ({ ...k, [provider.id]: '' }))
  }

  // ── OAuth handlers ────────────────────────────────────────────────────────

  const handleOAuthLogin = async (provider) => {
    setOAuth((s) => ({ ...s, [provider.id]: 'loading' }))
    try {
      await window.electronAPI?.auth.login(provider.id)
      setOAuth((s) => ({ ...s, [provider.id]: 'connected' }))
      // Trigger re-detect so the new token gets picked up immediately
      setAutoDetectDone(false)
      const result = await window.electronAPI?.providers.autoDetect(true)
      if (result) useUsageStore.getState().setDetectedProviders(result)
      setAutoDetectDone(true)
    } catch (e) {
      console.error('OAuth login failed:', e)
      setOAuth((s) => ({ ...s, [provider.id]: null }))
    }
  }

  const handleOAuthLogout = async (provider) => {
    await window.electronAPI?.auth.logout(provider.id).catch(() => {})
    setOAuth((s) => ({ ...s, [provider.id]: null }))
  }

  const autoDetectedIds = Object.keys(detectedProviders)

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 pt-4 pb-3">
        <button
          onClick={onBack}
          className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors text-[#8e8e93] hover:text-white text-xl leading-none"
        >
          ‹
        </button>
        <span className="text-[15px] font-semibold text-white">Settings</span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4 flex flex-col gap-4">

        {/* Auto-detected (CLI / env) */}
        {autoDetectedIds.length > 0 && (
          <section>
            <p className="text-[11px] font-semibold text-[#636366] uppercase tracking-wider mb-2 px-1">
              Auto-detected
            </p>
            <div className="flex flex-col gap-1.5">
              {autoDetectedIds.map((id) => {
                const d = detectedProviders[id]
                return (
                  <div key={id} className="flex items-center justify-between bg-[#2c2c2e] rounded-xl px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <ProviderIcon provider={id} size={24} />
                      <div>
                        <p className="text-[12px] font-medium text-white">{d.label}</p>
                        <p className="text-[10px] text-[#636366]">{d.source}</p>
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-1 rounded-full bg-green-500/20 text-green-400 font-medium">
                      ✓ Active
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* OAuth login providers */}
        <section>
          <p className="text-[11px] font-semibold text-[#636366] uppercase tracking-wider mb-2 px-1">
            Connect Account
          </p>
          <div className="flex flex-col gap-2">
            {OAUTH_PROVIDERS.map((provider) => {
              const status = oauthStatus[provider.id]
              const isConnected = status === 'connected'
              const isLoading   = status === 'loading'
              return (
                <div key={provider.id} className="bg-[#2c2c2e] rounded-xl px-3 py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <ProviderIcon provider={provider.id} size={28} />
                      <div>
                        <p className="text-[13px] font-semibold text-white">{provider.label}</p>
                        <p className="text-[10px] text-[#636366]">{provider.desc}</p>
                      </div>
                    </div>
                    {isConnected ? (
                      <button
                        onClick={() => handleOAuthLogout(provider)}
                        className="px-3 py-1.5 text-[11px] rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors font-medium"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <button
                        onClick={() => handleOAuthLogin(provider)}
                        disabled={isLoading}
                        className="px-3 py-1.5 text-[11px] rounded-lg bg-[#1a73e8]/20 text-[#4da3ff] hover:bg-[#1a73e8]/30 transition-colors font-medium disabled:opacity-50"
                      >
                        {isLoading ? 'Opening…' : 'Login'}
                      </button>
                    )}
                  </div>
                  {isConnected && (
                    <p className="text-[10px] text-green-400 mt-2 pl-0.5">✓ Connected · token auto-refreshes</p>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* API Key providers */}
        <section>
          <p className="text-[11px] font-semibold text-[#636366] uppercase tracking-wider mb-2 px-1">
            API Keys
          </p>
          <div className="flex flex-col gap-2">
            {APIKEY_PROVIDERS.map((provider) => (
              <div key={provider.id} className="bg-[#2c2c2e] rounded-xl px-3 py-3">
                <div className="flex items-center gap-2 mb-2">
                  <ProviderIcon provider={provider.id} size={18} />
                  <label className="text-[11px] font-medium text-[#8e8e93]">
                    {provider.label}
                  </label>
                  <a
                    href="#"
                    onClick={(e) => { e.preventDefault(); window.electronAPI?.app.hide?.() }}
                    className="ml-auto text-[10px] text-[#48484a] hover:text-purple-400 transition-colors"
                  >
                    Get key ↗
                  </a>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={keys[provider.id] || ''}
                    placeholder={provider.placeholder}
                    onChange={(e) => setKeys((k) => ({ ...k, [provider.id]: e.target.value }))}
                    className="flex-1 text-[12px] bg-[#3a3a3c] border border-white/5 rounded-lg px-2.5 py-1.5 text-white placeholder-[#48484a] outline-none focus:border-purple-500/50 font-mono"
                  />
                  <button
                    onClick={() => handleSave(provider)}
                    className={`px-2.5 text-[11px] rounded-lg font-medium transition-colors ${
                      saved[provider.id]
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30'
                    }`}
                  >
                    {saved[provider.id] ? '✓' : 'Save'}
                  </button>
                  {keys[provider.id] && (
                    <button
                      onClick={() => handleDeleteKey(provider)}
                      className="px-2 text-[#48484a] hover:text-red-400 transition-colors text-sm"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <p className="text-[9px] text-[#48484a] mt-1.5">Stored in macOS Keychain</p>
              </div>
            ))}
          </div>
        </section>

        {/* Refresh interval */}
        <section>
          <p className="text-[11px] font-semibold text-[#636366] uppercase tracking-wider mb-2 px-1">
            Refresh Interval
          </p>
          <div className="bg-[#2c2c2e] rounded-xl px-3 py-3 flex gap-2 flex-wrap">
            {[15, 30, 60, 300].map((secs) => (
              <button
                key={secs}
                onClick={() => setRefreshInterval(secs)}
                className={`px-3 py-1.5 text-[11px] rounded-lg font-medium transition-colors ${
                  refreshInterval === secs
                    ? 'bg-purple-500/30 text-purple-300'
                    : 'bg-[#3a3a3c] text-[#8e8e93] hover:text-white'
                }`}
              >
                {secs < 60 ? `${secs}s` : `${secs / 60}m`}
              </button>
            ))}
          </div>
        </section>

        {/* Budget limit */}
        <section>
          <p className="text-[11px] font-semibold text-[#636366] uppercase tracking-wider mb-2 px-1">
            Budget Alert
          </p>
          <div className="bg-[#2c2c2e] rounded-xl px-3 py-3 flex gap-2 flex-wrap">
            {[10, 25, 50, 100, 200].map((amt) => (
              <button
                key={amt}
                onClick={() => setBudgetLimit(amt)}
                className={`px-3 py-1.5 text-[11px] rounded-lg font-medium transition-colors ${
                  budgetLimit === amt
                    ? 'bg-amber-500/30 text-amber-300'
                    : 'bg-[#3a3a3c] text-[#8e8e93] hover:text-white'
                }`}
              >
                ${amt}
              </button>
            ))}
          </div>
        </section>

        <div className="text-center text-[10px] text-[#48484a] pt-2">PromptMeter v1.0.0</div>
      </div>
    </div>
  )
}
