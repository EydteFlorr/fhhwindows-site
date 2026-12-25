const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('node:path');

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['https:', 'http:']);

ipcMain.handle('fhh:open-external', async (event, rawUrl) => {
  const owner = BrowserWindow.fromWebContents(event.sender);
  if (!owner || !String(event.senderFrame?.url || '').startsWith('file://')) {
    throw new Error('Untrusted renderer');
  }
  if (typeof rawUrl !== 'string' || rawUrl.length > 2048) {
    throw new Error('Invalid URL');
  }
  let parsed;
  try { parsed = new URL(rawUrl); } catch (_) { throw new Error('Invalid URL'); }
  if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
    throw new Error('Only HTTP and HTTPS links are allowed');
  }
  await shell.openExternal(parsed.toString());
  return true;
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 980,
    minHeight: 640,
    title: 'FHH OS Desktop',
    backgroundColor: '#0b1119',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false
    }
  });

  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) shell.openExternal(parsed.toString());
    } catch (_) {}
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
