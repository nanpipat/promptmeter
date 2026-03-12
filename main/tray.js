import { Tray, Menu, nativeImage, app } from 'electron'
import { join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

let tray = null

export function createTray(onClickCallback) {
  // Use a template image for macOS menu bar (monochrome)
  const iconPath = join(__dirname, '../assets/trayIconTemplate.png')
  let icon

  try {
    icon = nativeImage.createFromPath(iconPath)
    icon.setTemplateImage(true)
  } catch {
    // Fallback: create a simple 16x16 icon programmatically
    icon = nativeImage.createEmpty()
  }

  tray = new Tray(icon)
  tray.setTitle('⚡ --')
  tray.setToolTip('PromptMeter — AI Usage Monitor')

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open Dashboard', click: onClickCallback },
    { type: 'separator' },
    { label: 'Refresh Now', click: () => { /* trigger refresh via ipc */ } },
    { type: 'separator' },
    { label: 'Quit PromptMeter', click: () => app.quit() },
  ])

  // Pass tray bounds to callback so the window can be positioned under the icon
  tray.on('click', (_event, bounds) => onClickCallback(bounds))
  tray.on('right-click', () => tray.popUpContextMenu(contextMenu))
}

/**
 * Returns the current screen bounds of the tray icon.
 * @returns {Electron.Rectangle | null}
 */
export function getTrayBounds() {
  return tray && !tray.isDestroyed() ? tray.getBounds() : null
}

/**
 * Update the text shown next to the tray icon.
 * @param {string} label  e.g. "$18.42" or "120 req"
 */
export function updateTrayLabel(label) {
  if (tray && !tray.isDestroyed()) {
    tray.setTitle(`⚡ ${label}`)
  }
}
