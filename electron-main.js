'use strict';

const { app, BrowserWindow } = require('electron');
const path = require('path');

// Разрешаем мгновенный запуск синтезатора Web Audio API (YM2612 + SN76489)
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 360,
    minHeight: 480,
    backgroundColor: '#080c14',
    title: 'МЭИ — Живые обои',
    icon: path.join(__dirname, 'www', 'icons', 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.setMenuBarVisibility(false);
  const indexPath = path.join(__dirname, 'www', 'index.html');
  win.loadFile(indexPath);

  // Запрещаем открытие всплывающих окон и переходы на внешние URL
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://') || !url.endsWith('/www/index.html')) {
      event.preventDefault();
    }
  });

  // Клавиша F11 переключает полноэкранный режим окна на ПК
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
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
