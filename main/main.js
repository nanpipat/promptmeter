import { app, BrowserWindow, ipcMain, nativeTheme, screen } from 'electron'
import { join } from 'path'
import { fileURLToPath } from 'url'
import { createTray, getTrayBounds } from './tray.js'
import { getCredential, setCredential, deleteCredential } from '../utils/storage.js'
import { autoDetectProviders } from '../utils/autoDetect.js'
import { loginWithGoogle, refreshGoogleToken } from './oauth.js'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const isDev = process.env.NODE_ENV === 'development'

const WIN_WIDTH  = 380
const WIN_HEIGHT = 580   // extra height for the triangle pointer

let mainWindow = null
let cachedDetected = null

app.setName('PromptMeter')
app.dock?.hide()

app.whenReady().then(async () => {
  // Run auto-detect once at startup (non-blocking)
  autoDetectProviders().then(r => { cachedDetected = r }).catch(() => {})

  createTray(showWindow)

  app.setLoginItemSettings({ openAtLogin: false, name: 'PromptMeter' })
})

app.on('window-all-closed', () => {
  // Keep running in background (menu bar app)
})

// ─── Window positioning ────────────────────────────────────────────────────

/**
 * Calculate the (x, y) to place the popup window directly below the tray icon,
 * horizontally centered on it, clamped within the display bounds.
 *
 * @param {Electron.Rectangle} trayBounds
 * @returns {{ x: number, y: number }}
 */
function getWindowPosition(trayBounds) {
  const display = screen.getDisplayNearestPoint({
    x: Math.round(trayBounds.x + trayBounds.width / 2),
    y: Math.round(trayBounds.y),
  })

  const { workArea } = display

  // Center the window horizontally on the tray icon
  let x = Math.round(trayBounds.x + trayBounds.width / 2 - WIN_WIDTH / 2)
  // Place it just below the menu bar (trayBounds.y + trayBounds.height + small gap)
  let y = Math.round(trayBounds.y + trayBounds.height + 2)

  // Clamp so it never goes off-screen left/right
  x = Math.max(workArea.x + 8, Math.min(x, workArea.x + workArea.width - WIN_WIDTH - 8))
  // Clamp bottom (shouldn't happen on macOS but defensive)
  y = Math.min(y, workArea.y + workArea.height - WIN_HEIGHT - 8)

  return { x, y }
}

// ─── Window creation / toggle ──────────────────────────────────────────────

function showWindow(trayBounds) {
  // Toggle visibility if window already exists
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isVisible()) {
      mainWindow.hide()
      return
    }
    // Reposition in case the user moved the icon or switched monitors
    if (trayBounds) {
      const { x, y } = getWindowPosition(trayBounds)
      mainWindow.setPosition(x, y, false)
    }
    mainWindow.show()
    mainWindow.focus()
    return
  }

  // First launch — create the window off-screen, then reposition before showing
  mainWindow = new BrowserWindow({
    width: WIN_WIDTH,
    height: WIN_HEIGHT,
    x: 0,
    y: 0,
    show: false,
    frame: false,
    resizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    transparent: true,
    vibrancy: 'under-window',
    visualEffectState: 'active',
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
  } else {
    mainWindow.loadFile(join(__dirname, '../dist/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    // Position now that we know the real window size
    const bounds = trayBounds || getTrayBounds()
    if (bounds) {
      const { x, y } = getWindowPosition(bounds)
      mainWindow.setPosition(x, y, false)
    }
    mainWindow.show()
    mainWindow.focus()
  })

  // Hide when focus lost (click outside)
  mainWindow.on('blur', () => {
    mainWindow.hide()
  })
}

// ─── IPC Handlers ──────────────────────────────────────────────────────────

ipcMain.handle('storage:get', async (_event, key) => {
  return getCredential(key)
})

ipcMain.handle('storage:set', async (_event, key, value) => {
  return setCredential(key, value)
})

ipcMain.handle('storage:delete', async (_event, key) => {
  return deleteCredential(key)
})

ipcMain.handle('app:theme', () => {
  return nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
})

ipcMain.handle('app:hide', () => mainWindow?.hide())

// Return auto-detected providers; pass force=true to re-scan
ipcMain.handle('providers:auto-detect', async (_e, force = false) => {
  if (force || !cachedDetected) {
    cachedDetected = await autoDetectProviders().catch((e) => {
      console.error('[main] autoDetect error:', e)
      return {}
    })
  }
  return cachedDetected
})

ipcMain.on('tray:update-label', (_event, label) => {
  import('./tray.js').then(({ updateTrayLabel }) => updateTrayLabel(label))
})

// ── OAuth login handlers ────────────────────────────────────────────────────

ipcMain.handle('auth:login', async (_e, provider) => {
  if (provider === 'gemini') {
    const tokens = await loginWithGoogle()
    // Store tokens in Keychain
    await setCredential('promptmeter:gemini:access_token',  tokens.access_token)
    await setCredential('promptmeter:gemini:refresh_token', tokens.refresh_token)
    await setCredential('promptmeter:gemini:expires_at',
      String(Date.now() + tokens.expires_in * 1000))
    // Invalidate cache so next auto-detect re-reads
    cachedDetected = null
    return { success: true }
  }
  throw new Error(`Unknown provider: ${provider}`)
})

ipcMain.handle('auth:logout', async (_e, provider) => {
  if (provider === 'gemini') {
    await deleteCredential('promptmeter:gemini:access_token')
    await deleteCredential('promptmeter:gemini:refresh_token')
    await deleteCredential('promptmeter:gemini:expires_at')
    cachedDetected = null
    return { success: true }
  }
  throw new Error(`Unknown provider: ${provider}`)
})

// Returns a valid (possibly refreshed) access token for a provider
ipcMain.handle('auth:get-token', async (_e, provider) => {
  if (provider === 'gemini') {
    const expiresAt    = await getCredential('promptmeter:gemini:expires_at')
    let   accessToken  = await getCredential('promptmeter:gemini:access_token')
    const refreshToken = await getCredential('promptmeter:gemini:refresh_token')
    if (!accessToken && !refreshToken) return null

    // Refresh if expired (with 60s buffer)
    if (!accessToken || !expiresAt || Date.now() > Number(expiresAt) - 60_000) {
      if (!refreshToken) return null
      const fresh = await refreshGoogleToken(refreshToken)
      accessToken = fresh.access_token
      await setCredential('promptmeter:gemini:access_token', accessToken)
      await setCredential('promptmeter:gemini:expires_at',
        String(Date.now() + fresh.expires_in * 1000))
    }
    return accessToken
  }
  return null
})
