import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // Secure storage (keychain)
  storage: {
    get: (key) => ipcRenderer.invoke('storage:get', key),
    set: (key, value) => ipcRenderer.invoke('storage:set', key, value),
    delete: (key) => ipcRenderer.invoke('storage:delete', key),
  },

  // App controls
  app: {
    getTheme: () => ipcRenderer.invoke('app:theme'),
    hide: () => ipcRenderer.invoke('app:hide'),
  },

  // Tray label update
  tray: {
    updateLabel: (label) => ipcRenderer.send('tray:update-label', label),
  },

  // Auto-detect CLI-authenticated providers
  providers: {
    autoDetect: (force = false) => ipcRenderer.invoke('providers:auto-detect', force),
  },
})
