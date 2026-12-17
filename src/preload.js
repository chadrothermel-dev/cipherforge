const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cipherForgeAPI', {
  copyToClipboard: (text) => ipcRenderer.invoke('clipboard:write', text),
  clearClipboard: (expectedText) => ipcRenderer.invoke('clipboard:clear', expectedText),
  getAppVersion: () => ipcRenderer.invoke('app:version')
});
