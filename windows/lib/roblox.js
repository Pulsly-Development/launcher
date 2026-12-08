'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const PLAYER_BINARY = 'RobloxPlayerBeta.exe';

function getLocalAppData() {
  if (process.platform !== 'win32') return null;
  return process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
}

function getRobloxRoots() {
  const localAppData = getLocalAppData();
  if (!localAppData) return [];
  const roots = [path.join(localAppData, 'Roblox')];
  const programFiles = process.env['ProgramFiles(x86)'] || process.env.ProgramFiles;
  if (programFiles) roots.push(path.join(programFiles, 'Roblox'));
  return roots.filter((root) => {
    try {
      return fs.statSync(root).isDirectory();
    } catch {
      return false;
    }
  });
}

function listVersionDirs(roots) {
  const versions = [];
  for (const root of roots) {
    const versionsRoot = path.join(root, 'Versions');
    let entries;
    try {
      entries = fs.readdirSync(versionsRoot, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const versionDir = path.join(versionsRoot, entry.name);
      const exePath = path.join(versionDir, PLAYER_BINARY);
      try {
        const stat = fs.statSync(exePath);
        versions.push({
          versionDir,
          exePath,
          version: entry.name,
          mtime: stat.mtimeMs,
        });
      } catch {
        continue;
      }
    }
  }
  versions.sort((a, b) => b.mtime - a.mtime);
  return versions;
}

function findPlayerInstall() {
  const versions = listVersionDirs(getRobloxRoots());
  return versions.length > 0 ? versions[0] : null;
}

function getFlagsFilePath(versionDir) {
  return path.join(versionDir, 'ClientSettings', 'ClientAppSettings.json');
}

function applyFlags(versionDir, flagsObject) {
  const clientSettingsDir = path.join(versionDir, 'ClientSettings');
  fs.mkdirSync(clientSettingsDir, { recursive: true });
  const target = getFlagsFilePath(versionDir);
  const previous = readFlags(versionDir);
  const merged = { ...previous, ...flagsObject };
  for (const [key, value] of Object.entries(merged)) {
    if (value === null || value === undefined) delete merged[key];
  }
  fs.writeFileSync(target, JSON.stringify(merged, null, 2), 'utf8');
  return target;
}

function readFlags(versionDir) {
  const target = getFlagsFilePath(versionDir);
  try {
    const parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function removeFlags(versionDir) {
  const target = getFlagsFilePath(versionDir);
  try {
    fs.rmSync(target, { force: true });
    return true;
  } catch {
    return false;
  }
}

function getCacheDirs() {
  const localAppData = getLocalAppData();
  if (!localAppData) return [];
  const robloxRoot = path.join(localAppData, 'Roblox');
  return [
    path.join(robloxRoot, 'http'),
    path.join(robloxRoot, 'cache'),
    path.join(robloxRoot, 'rbx-storage'),
  ];
}

function clearCache() {
  const results = [];
  for (const dir of getCacheDirs()) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      results.push({ dir, ok: true });
    } catch (err) {
      results.push({ dir, ok: false, error: err.message });
    }
  }
  return results;
}

function getCacheSizeBytes() {
  let total = 0;
  for (const dir of getCacheDirs()) {
    total += directorySize(dir);
  }
  return total;
}

function directorySize(dir) {
  let total = 0;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    try {
      if (entry.isDirectory()) total += directorySize(full);
      else total += fs.statSync(full).size;
    } catch {
      continue;
    }
  }
  return total;
}

function launchPlayer(install, options) {
  const opts = options || {};
  if (!install || !install.exePath) {
    return Promise.reject(new Error("Roblox n'est pas installé ou introuvable."));
  }
  if (opts.useProtocol) {
    return spawnDetached('cmd', ['/c', 'start', '', 'roblox-player://']);
  }
  const args = [];
  if (opts.placeId) args.push('--play', String(opts.placeId));
  return spawnDetached(install.exePath, args);
}

function spawnDetached(command, args) {
  return new Promise((resolve, reject) => {
    try {
      const child = spawn(command, args, {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.on('error', reject);
      child.unref();
      resolve(true);
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  PLAYER_BINARY,
  getLocalAppData,
  getRobloxRoots,
  listVersionDirs,
  findPlayerInstall,
  getFlagsFilePath,
  applyFlags,
  readFlags,
  removeFlags,
  getCacheDirs,
  clearCache,
  getCacheSizeBytes,
  launchPlayer,
  directorySize,
};
