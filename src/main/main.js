const { app, BrowserWindow, Tray, nativeImage, ipcMain, screen, nativeTheme } = require('electron');
const path = require('path');
const { ClaudeProvider } = require('./providers/claude');
const { CursorProvider } = require('./providers/cursor');
const { CodexProvider } = require('./providers/codex');

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

// Hide dock icon (menu bar app only)
if (app.dock) app.dock.hide();

let tray = null;
let mainWindow = null;
let providers = {};

const isDev = process.env.NODE_ENV === 'development';

const WINDOW_WIDTH = 380;
const WINDOW_HEIGHT = 520;

function createTrayIcon(statusColor = 'normal') {
  // Create a simple 22x22 icon for the tray (template image for macOS)
  const size = 22;
  const canvas = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 22 22">
      <rect x="3" y="4" width="16" height="14" rx="3" fill="none" stroke="black" stroke-width="1.5"/>
      <rect x="6" y="8" width="${statusColor === 'critical' ? '10' : statusColor === 'caution' ? '7' : '4'}" height="2.5" rx="1.25" fill="black"/>
      <rect x="6" y="12" width="6" height="2.5" rx="1.25" fill="black"/>
    </svg>
  `;
  return nativeImage.createFromBuffer(
    Buffer.from(canvas),
    { width: size, height: size }
  );
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    show: false,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    closable: true,
    fullscreenable: false,
    skipTaskbar: true,
    transparent: true,
    vibrancy: 'under-window',
    visualEffectState: 'active',
    backgroundColor: '#00000000',
    hasShadow: true,
    roundedCorners: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  mainWindow.on('blur', () => {
    if (mainWindow && mainWindow.isVisible()) {
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function showWindow() {
  if (!mainWindow) {
    createWindow();
  }

  const trayBounds = tray.getBounds();
  const windowBounds = mainWindow.getBounds();
  const display = screen.getDisplayNearestPoint({ x: trayBounds.x, y: trayBounds.y });

  // Position window below tray icon, centered
  const x = Math.round(trayBounds.x + trayBounds.width / 2 - windowBounds.width / 2);
  const y = Math.round(trayBounds.y + trayBounds.height + 4);

  // Ensure window stays within screen bounds
  const maxX = display.workArea.x + display.workArea.width - windowBounds.width;
  const finalX = Math.min(Math.max(x, display.workArea.x), maxX);

  mainWindow.setPosition(finalX, y, false);
  mainWindow.show();
  mainWindow.focus();
}

function toggleWindow() {
  if (mainWindow && mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    showWindow();
  }
}

async function refreshAllProviders() {
  const results = {};
  for (const [name, provider] of Object.entries(providers)) {
    try {
      results[name] = await provider.fetch();
    } catch (err) {
      results[name] = {
        name: provider.displayName,
        error: err.message,
        status: 'error',
      };
    }
  }
  return results;
}

function setupIPC() {
  ipcMain.handle('get-usage-data', async () => {
    return refreshAllProviders();
  });

  ipcMain.handle('refresh-provider', async (_event, providerName) => {
    const provider = providers[providerName];
    if (!provider) return { error: 'Provider not found' };
    try {
      return await provider.fetch();
    } catch (err) {
      return { error: err.message, status: 'error' };
    }
  });

  ipcMain.handle('get-theme', () => {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
  });

  ipcMain.on('close-window', () => {
    if (mainWindow) mainWindow.hide();
  });

  ipcMain.on('quit-app', () => {
    app.quit();
  });

  // Listen for theme changes
  nativeTheme.on('updated', () => {
    if (mainWindow) {
      mainWindow.webContents.send('theme-changed', nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
    }
  });
}

app.whenReady().then(() => {
  // Initialize providers
  providers = {
    claude: new ClaudeProvider(),
    cursor: new CursorProvider(),
    codex: new CodexProvider(),
  };

  // Create tray
  const icon = createTrayIcon();
  icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.setToolTip('PromptMeter');
  tray.on('click', toggleWindow);
  tray.on('right-click', toggleWindow);

  // Create window
  createWindow();

  // Setup IPC handlers
  setupIPC();

  // Auto-refresh every 60 seconds
  setInterval(async () => {
    if (mainWindow) {
      const data = await refreshAllProviders();
      mainWindow.webContents.send('usage-updated', data);

      // Update tray icon based on worst status
      const statuses = Object.values(data).map(d => d.percentUsed || 0);
      const maxUsed = Math.max(...statuses, 0);
      let statusColor = 'normal';
      if (maxUsed >= 80) statusColor = 'critical';
      else if (maxUsed >= 50) statusColor = 'caution';

      const newIcon = createTrayIcon(statusColor);
      newIcon.setTemplateImage(true);
      tray.setImage(newIcon);
    }
  }, 60000);
});

app.on('window-all-closed', (e) => {
  e.preventDefault(); // Keep app running in tray
});
