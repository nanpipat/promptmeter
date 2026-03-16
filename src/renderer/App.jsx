import React, { useState, useEffect, useCallback } from 'react';
import TitleBar from './components/TitleBar';
import ProviderCard from './components/ProviderCard';
import StatusFooter from './components/StatusFooter';
import EmptyState from './components/EmptyState';

// Mock data for development when electron API is not available
const MOCK_DATA = {
  claude: {
    name: 'Claude Code',
    icon: 'claude',
    status: 'connected',
    percentUsed: 42,
    plan: 'max',
    limits: [
      { label: '5h Session Limit', used: 84, total: 200, percentUsed: 42, type: 'session', resetAt: new Date(Date.now() + 3600000 * 3).toISOString() },
      { label: '7-Day Rolling Limit', used: 310, total: 1000, percentUsed: 31, type: 'rolling' },
    ],
    localStats: { totalConversations: 156, todayConversations: 12 },
  },
  cursor: {
    name: 'Cursor',
    icon: 'cursor',
    status: 'connected',
    percentUsed: 68,
    plan: 'pro',
    limits: [
      { label: 'Fast Requests (Premium)', used: 340, total: 500, percentUsed: 68, type: 'monthly' },
      { label: 'Slow Requests', used: 47, total: null, percentUsed: 0, type: 'monthly', unlimited: true },
    ],
    resetDate: new Date(2026, 3, 1).toISOString(),
  },
  codex: {
    name: 'Codex CLI',
    icon: 'codex',
    status: 'connected',
    percentUsed: 85,
    plan: 'plus',
    limits: [
      { label: 'API Usage (this month)', used: '$102.00', total: '$120.00', percentUsed: 85, type: 'monthly', isCost: true },
    ],
  },
};

function App() {
  const [theme, setTheme] = useState('dark');
  const [usageData, setUsageData] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);

  const isElectron = typeof window !== 'undefined' && window.electronAPI;

  const fetchData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      if (isElectron) {
        const data = await window.electronAPI.getUsageData();
        setUsageData(data);
      } else {
        // Dev mode: use mock data
        await new Promise((r) => setTimeout(r, 800));
        setUsageData(MOCK_DATA);
      }
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Failed to fetch usage data:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [isElectron]);

  useEffect(() => {
    // Get theme
    if (isElectron) {
      window.electronAPI.getTheme().then(setTheme);
      window.electronAPI.onThemeChanged(setTheme);
      window.electronAPI.onUsageUpdated((data) => {
        setUsageData(data);
        setLastRefresh(new Date());
      });
    } else {
      // Check prefers-color-scheme for dev mode
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setTheme(prefersDark ? 'dark' : 'light');
    }

    // Initial fetch
    fetchData();
  }, [isElectron, fetchData]);

  const handleRefresh = () => {
    if (!isRefreshing) fetchData();
  };

  const handleClose = () => {
    if (isElectron) {
      window.electronAPI.closeWindow();
    }
  };

  const handleQuit = () => {
    if (isElectron) {
      window.electronAPI.quitApp();
    }
  };

  const providers = usageData ? Object.entries(usageData) : [];

  // Calculate worst status for overall indicator
  const worstPercent = providers.reduce((max, [, data]) => {
    return Math.max(max, data.percentUsed || 0);
  }, 0);

  return (
    <div className={`app-container ${theme}`} data-theme={theme}>
      {/* Arrow pointing to tray */}
      <div className="tray-arrow" />

      <div className="glass-panel">
        <TitleBar
          onClose={handleClose}
          onQuit={handleQuit}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
          theme={theme}
        />

        <div className="content-scroll">
          {!usageData ? (
            <EmptyState loading />
          ) : providers.length === 0 ? (
            <EmptyState />
          ) : (
            providers.map(([key, data]) => (
              <ProviderCard key={key} provider={data} theme={theme} />
            ))
          )}
        </div>

        <StatusFooter
          lastRefresh={lastRefresh}
          isRefreshing={isRefreshing}
          worstPercent={worstPercent}
          theme={theme}
        />
      </div>
    </div>
  );
}

export default App;
