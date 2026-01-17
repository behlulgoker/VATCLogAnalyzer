const { app, BrowserWindow } = require('electron');
const path = require('node:path');

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    backgroundColor: '#0f172a',
    titleBarStyle: 'hidden', // Hide standard native title bar
    titleBarOverlay: {
      color: '#00000000', // Transparent so it takes the app's bg color
      symbolColor: '#94a3b8', // Window control icon color
      height: 30 // Reduced from 40 to 30 for a slimmer look
    },
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false, // Keeping this for compatibility with existing code structure
      webSecurity: false // Often helps with local file loading in some environments
    },
    // Use dist/icon.svg in production, public/icon.svg in dev
    icon: path.join(__dirname, '../dist/icon.svg') 
  });

  mainWindow.setMenuBarVisibility(false);

  // VITE_DEV_SERVER_URL is provided by vite-plugin-electron in dev mode
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    // In production, load the built html file
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});