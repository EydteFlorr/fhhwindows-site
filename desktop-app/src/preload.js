const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('fhhDesktop', Object.freeze({
  version: '1.0.0',
  platform: process.platform,
  appName: 'FHH OS Desktop'
}));
