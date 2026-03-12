import { useState } from 'react'
import Dashboard from './pages/Dashboard.jsx'
import Settings from './pages/Settings.jsx'
import { useRefreshLoop } from './hooks/useRefreshLoop.js'
import { useAutoDetect } from './hooks/useAutoDetect.js'

export default function App() {
  const [page, setPage] = useState('dashboard')

  // Kick off auto-detect + refresh loop on mount
  useAutoDetect()
  useRefreshLoop()

  return (
    // Transparent root — window has transparent:true
    <div className="w-full h-full flex flex-col items-center">
      {/* Triangle pointer — sits between menu bar and panel */}
      <div
        style={{
          flexShrink: 0,
          width: 0,
          height: 0,
          borderLeft:   '12px solid transparent',
          borderRight:  '12px solid transparent',
          borderBottom: '12px solid #1c1c1e',
          filter: 'drop-shadow(0 -2px 4px rgba(0,0,0,0.3))',
        }}
      />

      {/* Main panel */}
      <div
        className="flex flex-col w-full"
        style={{
          flex: 1,
          background: '#1c1c1e',
          borderRadius: '14px',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 0 0.5px rgba(255,255,255,0.08)',
        }}
      >
        {page === 'dashboard'
          ? <Dashboard onOpenSettings={() => setPage('settings')} />
          : <Settings onBack={() => setPage('dashboard')} />
        }
      </div>
    </div>
  )
}
