import { describe, it, expect } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, settingsPath } from '../lib/store';
import fs from 'fs';
import os from 'os';
import path from 'path';

describe('store', () => {
  it('retourne les défauts si aucun fichier', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pulsly-store-'));
    try {
      expect(loadSettings(dir)).toEqual(DEFAULT_SETTINGS);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('sauvegarde puis recharge en fusionnant avec les défauts', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pulsly-store-'));
    try {
      saveSettings(dir, { preset: 'max_performance', fpsCap: 480 });
      const loaded = loadSettings(dir);
      expect(loaded.preset).toBe('max_performance');
      expect(loaded.fpsCap).toBe(480);
      expect(loaded.disableTelemetry).toBe(DEFAULT_SETTINGS.disableTelemetry);
      expect(fs.existsSync(settingsPath(dir))).toBe(true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('tolère un fichier corrompu', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pulsly-store-'));
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(settingsPath(dir), 'pas du json');
      expect(loadSettings(dir)).toEqual(DEFAULT_SETTINGS);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
