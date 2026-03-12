// Preload script — CommonJS (no compilation needed; .cjs forces CJS regardless of package.json "type")
const { contextBridge, ipcRenderer } = require('electron')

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

  // OAuth login / logout / token refresh
  auth: {
    login:    (provider)          => ipcRenderer.invoke('auth:login', provider),
    logout:   (provider)          => ipcRenderer.invoke('auth:logout', provider),
    getToken: (provider)          => ipcRenderer.invoke('auth:get-token', provider),
  },
})
