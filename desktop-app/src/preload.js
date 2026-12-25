const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fhhDesktop', Object.freeze({
  version: '1.0.5',
  platform: process.platform,
  appName: 'FHH OS Desktop',
  openExternal: (url) => ipcRenderer.invoke('fhh:open-external', url)
}));
