const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getUsageData: () => ipcRenderer.invoke('get-usage-data'),
  refreshProvider: (name) => ipcRenderer.invoke('refresh-provider', name),
  getTheme: () => ipcRenderer.invoke('get-theme'),
  closeWindow: () => ipcRenderer.send('close-window'),
  quitApp: () => ipcRenderer.send('quit-app'),
  onUsageUpdated: (callback) => {
    ipcRenderer.on('usage-updated', (_event, data) => callback(data));
  },
  onThemeChanged: (callback) => {
    ipcRenderer.on('theme-changed', (_event, theme) => callback(theme));
  },
});
