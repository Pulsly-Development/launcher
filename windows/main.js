'use strict';

const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const fastflags = require('./lib/fastflags');
const roblox = require('./lib/roblox');
const store = require('./lib/store');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1060,
    height: 680,
    minWidth: 880,
    minHeight: 560,
    frame: false,
    backgroundColor: '#0b0d14',
    icon: path.join(__dirname, 'assets', 'logo.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

function registerIpc() {
  ipcMain.handle('settings:get', () => store.loadSettings(app.getPath('userData')));

  ipcMain.handle('settings:save', (_event, settings) => {
    const custom = settings.customFlags;
    if (custom && typeof custom !== 'object') {
      throw new Error('customFlags doit être un objet');
    }
    return store.saveSettings(app.getPath('userData'), settings);
  });

  ipcMain.handle('roblox:status', () => {
    const install = roblox.findPlayerInstall();
    const settings = store.loadSettings(app.getPath('userData'));
    return {
      platform: process.platform,
      install,
      cacheSizeBytes: roblox.getCacheSizeBytes(),
      activeFlags: install ? roblox.readFlags(install.versionDir) : {},
      appliedPreset: settings.preset,
    };
  });

  ipcMain.handle('roblox:apply', (_event, settings) => {
    const saved = store.saveSettings(app.getPath('userData'), settings);
    const install = roblox.findPlayerInstall();
    if (!install) {
      return { ok: false, error: "Roblox n'a pas été trouvé. Lance Roblox une fois puis réessaie." };
    }
    const flags = fastflags.buildFlags(saved);
    const target = roblox.applyFlags(install.versionDir, flags);
    return { ok: true, target, flagCount: Object.keys(flags).length };
  });

  ipcMain.handle('roblox:removeFlags', () => {
    const install = roblox.findPlayerInstall();
    if (!install) return { ok: false, error: 'Roblox introuvable.' };
    const ok = roblox.removeFlags(install.versionDir);
    return { ok, target: roblox.getFlagsFilePath(install.versionDir) };
  });

  ipcMain.handle('roblox:launch', (_event, options) => {
    const install = roblox.findPlayerInstall();
    const settings = store.loadSettings(app.getPath('userData'));
    return roblox.launchPlayer(install, {
      useProtocol: Boolean(options && options.useProtocol) || settings.useProtocolLaunch,
      placeId: options && options.placeId,
    });
  });

  ipcMain.handle('roblox:clearCache', () => roblox.clearCache());

  ipcMain.handle('flags:preview', (_event, settings) => fastflags.serializeFlags(fastflags.buildFlags(settings)));

  ipcMain.handle('flags:parseCustom', (_event, jsonText) => fastflags.parseCustomFlags(jsonText));

  ipcMain.handle('shell:openPath', async (_event, target) => {
    if (typeof target !== 'string' || target.length === 0) return false;
    const result = await shell.openPath(target);
    return result === '';
  });

  ipcMain.handle('app:version', () => app.getVersion());

  ipcMain.on('window:minimize', () => mainWindow && mainWindow.minimize());
  ipcMain.on('window:maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.on('window:close', () => mainWindow && mainWindow.close());

  ipcMain.handle('dialog:error', (_event, title, message) =>
    dialog.showErrorBox(String(title || 'Erreur'), String(message || ''))
  );
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
