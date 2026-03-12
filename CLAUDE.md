# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
npm run dev          # Start Vite dev server (port 5173) + Electron
npm run build:mac    # Build macOS DMG (production)
npm run build        # Full build with electron-builder
npm run preview      # Preview built Vite output
```

There are no test or lint scripts defined. Set `VITE_USE_MOCK=true` in `.env` to use mock data without real API keys.

## Architecture Overview

PromptMeter is a macOS menu bar app (Electron + React + Vite) that aggregates AI usage/cost across providers into a single popup window.

### Process Separation

**Main Process** (`main/`):
- `main.js` — App lifecycle, tray icon, popup window management, IPC handlers
- `tray.js` — Tray icon creation and click-to-show-popup logic
- `preload.js` — Context bridge exposing `window.electronAPI` to renderer (storage, tray, autoDetect)

**Renderer Process** (`renderer/`) — React SPA bundled by Vite:
- `App.jsx` → routes between `Dashboard` and `Settings` pages via local state
- `store/useUsageStore.js` — Zustand store; single source of truth for usage data, alerts, settings
- `hooks/useRefreshLoop.js` — Polls `aggregateAll()` on configurable interval (15s–5m)
- `hooks/useAutoDetect.js` — Runs `autoDetectProviders()` on mount

### Data Flow

1. `useRefreshLoop` calls `aggregateAll()` from `services/usageAggregator.js`
2. Aggregator resolves API keys (Keychain manual keys OR auto-detected env/CLI keys)
3. Each provider file (`providers/*.js`) exports `fetchXxxUsage(apiKey)` → `{ cost, tokens, messages, limit, ... }`
4. Results update Zustand store → triggers re-render
5. Tray label updated with total cost via IPC (`window.electronAPI.tray.updateLabel`)

### Adding a New Provider

1. Create `providers/yourprovider.js` exporting `fetchYourProviderUsage(apiKey)`
2. Register it in `services/usageAggregator.js`
3. Add auto-detection logic in `utils/autoDetect.js` if applicable
4. Add icon to `renderer/components/ProviderIcon.jsx`

### Security Model

- API keys stored exclusively in macOS Keychain via `keytar` (never on disk)
- Electron `contextIsolation: true`, no `nodeIntegration` — all Node access goes through preload context bridge
- Auto-detected keys read from env vars or local CLI config files (`~/.claude/`, `~/Library/Application Support/Cursor/`)

### Vite/Electron Build

- `vite-plugin-electron` bundles `main/main.js` and `main/preload.js` → `dist-electron/`
- Renderer bundle → `dist/`
- `keytar` and `electron` are externalized (loaded at runtime, never bundled)

### State Shape (Zustand)

```js
{
  usageData: [],          // Array of provider metrics
  detectedProviders: {},  // { [providerId]: { key, source, label } }
  alerts: [],             // Active quota/cost-spike alerts
  refreshInterval: 30000, // ms
  budgetLimit: 50,        // USD
  getTotalCost(),         // Derived: sum of all provider costs
}
```

### Popup Positioning

The popup window is positioned programmatically in `main.js` based on tray icon bounds — centered horizontally on the icon, below the menu bar, clamped to screen bounds.
