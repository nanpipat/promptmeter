# PromptMeter ⚡

> Monitor your AI usage directly from the macOS menu bar.

PromptMeter is a macOS menu bar app that aggregates cost, token usage, request counts, and message quotas from multiple AI providers — all in one compact interface.

---

## Features

- **Menu Bar Widget** — Shows total cost at a glance (e.g. `⚡ $18.42`)
- **Usage Dashboard** — Per-provider breakdown with progress bars
- **Cost Chart** — Visual bar chart of spend by provider
- **Usage Alerts** — Warns on cost spikes and quota limits
- **Secure Storage** — API keys stored in macOS Keychain via keytar
- **Auto Refresh** — Configurable interval (15s, 30s, 1m, 5m)

## Supported Providers (MVP)

| Provider | Metrics |
|----------|---------|
| OpenAI | Cost + Tokens |
| Anthropic | Cost + Messages |
| OpenRouter | Cost + Credits |

---

## Getting Started

### Prerequisites

- Node.js >= 18
- macOS (for menu bar + Keychain support)

### Install

```bash
npm install
```

### Development

```bash
cp .env.example .env
# Set VITE_USE_MOCK=true to use mock data without real API keys
npm run dev
```

### Build macOS App

```bash
npm run build:mac
# Output: dist/PromptMeter.dmg
```

---

## Project Structure

```
promptmeter/
├── main/               # Electron main process
│   ├── main.js         # App entry, IPC handlers
│   ├── tray.js         # Menu bar tray setup
│   └── preload.js      # Context bridge
├── renderer/           # React UI
│   ├── App.jsx
│   ├── pages/          # Dashboard, Settings
│   ├── components/     # ProviderRow, AlertBanner, UsageChart, RefreshButton
│   ├── store/          # Zustand store
│   ├── hooks/          # useRefreshLoop
│   └── styles/
├── providers/          # API integrations
│   ├── openai.js
│   ├── anthropic.js
│   └── openrouter.js
├── services/
│   └── usageAggregator.js
└── utils/
    ├── storage.js      # keytar wrapper
    └── alerts.js       # Alert detection logic
```

---

## Adding an API Key

1. Open PromptMeter from the menu bar
2. Go to **Settings**
3. Paste your API key for each provider
4. Click **Save** — the key is stored in macOS Keychain

---

## Configuration

| Setting | Default | Options |
|---------|---------|---------|
| Refresh Interval | 30s | 15s, 30s, 1m, 5m |

---

## Roadmap

- [ ] Cursor / Windsurf / GitHub Copilot integrations
- [ ] AI cost forecasting
- [ ] Team dashboards
- [ ] Slack alerts
- [ ] Cost breakdown by model
- [ ] Daily email reports
