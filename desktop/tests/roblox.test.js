import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  getFlagsFilePath,
  applyFlags,
  readFlags,
  removeFlags,
  listVersionDirs,
  directorySize,
} from '../lib/roblox';

let tmpRoot;

beforeEach(() => {
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pulsly-test-'));
});

afterEach(() => {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

function makeInstall(version) {
  const versionDir = path.join(tmpRoot, 'Versions', version);
  fs.mkdirSync(versionDir, { recursive: true });
  fs.writeFileSync(path.join(versionDir, 'RobloxPlayerBeta.exe'), 'fake');
  return versionDir;
}

describe('listVersionDirs', () => {
  it('trouve les installations Roblox et les trie par date décroissante', () => {
    const v1 = makeInstall('version-1');
    const v2 = makeInstall('version-2');
    fs.utimesSync(path.join(v1, 'RobloxPlayerBeta.exe'), new Date(2020, 1, 1), new Date(2020, 1, 1));

    const versions = listVersionDirs([tmpRoot]);
    expect(versions).toHaveLength(2);
    expect(versions[0].version).toBe('version-2');
    expect(versions[1].version).toBe('version-1');
    expect(fs.existsSync(v2)).toBe(true);
  });

  it('ignore les dossiers sans exécutable', () => {
    fs.mkdirSync(path.join(tmpRoot, 'Versions', 'vide'), { recursive: true });
    expect(listVersionDirs([tmpRoot])).toHaveLength(0);
  });

  it('retourne une liste vide pour une racine inexistante', () => {
    expect(listVersionDirs([path.join(tmpRoot, 'nulle-part')])).toEqual([]);
  });
});

describe('flags (ClientAppSettings.json)', () => {
  it('écrit, lit et fusionne les flags', () => {
    const versionDir = makeInstall('version-1');
    applyFlags(versionDir, { A: '1' });
    expect(readFlags(versionDir)).toEqual({ A: '1' });
    expect(fs.existsSync(getFlagsFilePath(versionDir))).toBe(true);

    applyFlags(versionDir, { B: '2' });
    expect(readFlags(versionDir)).toEqual({ A: '1', B: '2' });
  });

  it('supprime les flags à null/undefined lors d’une fusion', () => {
    const versionDir = makeInstall('version-1');
    applyFlags(versionDir, { A: '1', B: '2' });
    applyFlags(versionDir, { A: null });
    expect(readFlags(versionDir)).toEqual({ B: '2' });
  });

  it('removeFlags supprime le fichier', () => {
    const versionDir = makeInstall('version-1');
    applyFlags(versionDir, { A: '1' });
    expect(removeFlags(versionDir)).toBe(true);
    expect(fs.existsSync(getFlagsFilePath(versionDir))).toBe(false);
  });

  it('readFlags tolère un JSON corrompu', () => {
    const versionDir = makeInstall('version-1');
    fs.mkdirSync(path.join(versionDir, 'ClientSettings'), { recursive: true });
    fs.writeFileSync(getFlagsFilePath(versionDir), '{{{');
    expect(readFlags(versionDir)).toEqual({});
  });
});

describe('directorySize', () => {
  it('additionne la taille des fichiers récursivement', () => {
    const dir = path.join(tmpRoot, 'cache');
    fs.mkdirSync(path.join(dir, 'sub'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'a'), '12345');
    fs.writeFileSync(path.join(dir, 'sub', 'b'), '1234567890');
    expect(directorySize(dir)).toBe(15);
  });

  it('retourne 0 pour un dossier absent', () => {
    expect(directorySize(path.join(tmpRoot, 'rien'))).toBe(0);
  });
});
