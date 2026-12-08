'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('pulsly', {
  getSettings: () => invoke('settings:get'),
  saveSettings: (settings) => invoke('settings:save', settings),
  getStatus: () => invoke('roblox:status'),
  applyProfile: (settings) => invoke('roblox:apply', settings),
  removeFlags: () => invoke('roblox:removeFlags'),
  launch: (options) => invoke('roblox:launch', options || {}),
  clearCache: () => invoke('roblox:clearCache'),
  previewFlags: (settings) => invoke('flags:preview', settings),
  parseCustomFlags: (jsonText) => invoke('flags:parseCustom', jsonText),
  openPath: (target) => invoke('shell:openPath', target),
  getVersion: () => invoke('app:version'),
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
});
