<p align="center">
  <img src="docs/logo.svg" alt="PromptMeter Logo" width="160" height="160">
</p>

<h1 align="center">PromptMeter</h1>

<p align="center">
  <strong>The ultimate macOS menu bar companion for AI power users.</strong><br>
  Track Claude Code, Cursor, and Codex CLI usage limits with surgical precision.
</p>

---

## Quick Start

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build
```

## Architecture

```
src/
├── main/                    # Electron main process
│   ├── main.js             # App entry, Tray, Window management
│   ├── preload.js          # Context bridge for IPC
│   └── providers/          # Data fetching modules
│       ├── claude.js       # Claude Code usage provider
│       ├── cursor.js       # Cursor IDE usage provider
│       └── codex.js        # Codex CLI usage provider
└── renderer/               # React UI
    ├── main.jsx            # React entry
    ├── App.jsx             # Main app component
    ├── styles/
    │   └── global.css      # Glassmorphism theme
    └── components/
        ├── TitleBar.jsx    # Window title bar
        ├── ProviderCard.jsx # Provider usage card
        ├── ProgressBar.jsx # Adaptive progress bar
        ├── ProviderIcon.jsx # SVG provider icons
        ├── StatusBadge.jsx # Status indicator
        ├── StatusFooter.jsx # Footer with refresh status
        ├── EmptyState.jsx  # Empty/loading state
        └── Logo.jsx        # App logo component
```

## Features

- **Menu Bar Tray App** — Lives in macOS menu bar, click to expand
- **Glassmorphism UI** — Semi-transparent design with blur effects
- **Multi-Provider** — Claude Code, Cursor, Codex CLI
- **Adaptive Progress Bars** — Green/Yellow/Red based on usage
- **Auto-Refresh** — Updates every 60 seconds
- **Dark/Light Mode** — Follows macOS system theme
- **Zero Data Collection** — All data stays local

## Provider Detection

| Provider | Config Location | Method |
|----------|----------------|--------|
| Claude Code | `~/.claude/` | Local files + API |
| Cursor | `~/Library/Application Support/Cursor/` | Local SQLite + API |
| Codex CLI | `~/.codex/auth.json` | API token |

## License

MIT
