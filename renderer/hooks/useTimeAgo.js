import { useState, useEffect } from 'react'

export function useTimeAgo(timestamp) {
  const [label, setLabel] = useState('—')

  useEffect(() => {
    if (!timestamp) { setLabel('—'); return }

    const update = () => {
      const secs = Math.floor((Date.now() - new Date(timestamp)) / 1000)
      if (secs < 5)  { setLabel('just now'); return }
      if (secs < 60) { setLabel(`${secs}s ago`); return }
      const mins = Math.floor(secs / 60)
      if (mins < 60) { setLabel(`${mins}m ago`); return }
      setLabel(`${Math.floor(mins / 60)}h ago`)
    }

    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [timestamp])

  return label
}
