'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = {
  preset: 'recommended',
  fpsUnlock: true,
  fpsCap: 240,
  lighting: 'auto',
  gpuApi: 'd3d11',
  textureQuality: 1,
  disableTelemetry: true,
  customFlags: {},
  useProtocolLaunch: false,
};

function settingsPath(userDataDir) {
  return path.join(userDataDir, 'settings.json');
}

function loadSettings(userDataDir) {
  const target = settingsPath(userDataDir);
  try {
    const parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(userDataDir, settings) {
  const target = settingsPath(userDataDir);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  fs.writeFileSync(target, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

module.exports = { DEFAULT_SETTINGS, settingsPath, loadSettings, saveSettings };
