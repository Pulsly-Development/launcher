import { describe, it, expect } from 'vitest';
import {
  buildFlags,
  serializeFlags,
  parseCustomFlags,
  sortFlags,
  clampFps,
  PRESETS,
} from '../lib/fastflags';

describe('clampFps', () => {
  it('bornes la valeur entre 30 et 9999', () => {
    expect(clampFps(0)).toBe(9999);
    expect(clampFps(-5)).toBe(9999);
    expect(clampFps(10)).toBe(30);
    expect(clampFps(240.7)).toBe(241);
    expect(clampFps('abc')).toBe(9999);
  });
});

describe('buildFlags', () => {
  it('débloque les FPS via DFIntTaskSchedulerTargetFps', () => {
    const flags = buildFlags({ fpsUnlock: true, fpsCap: 240 });
    expect(flags.DFIntTaskSchedulerTargetFps).toBe('240');
  });

  it('utilise 9999 si aucun cap', () => {
    const flags = buildFlags({ fpsUnlock: true, fpsCap: 0 });
    expect(flags.DFIntTaskSchedulerTargetFps).toBe('9999');
  });

  it('n’écrit pas la limite si le déverrouillage est désactivé', () => {
    const flags = buildFlags({ fpsUnlock: false, fpsCap: 240 });
    expect(flags.DFIntTaskSchedulerTargetFps).toBeUndefined();
  });

  it('applique le mode d’éclairage', () => {
    expect(buildFlags({ lighting: 'future' }).FFlagDebugForceFutureIsBrightPhase3).toBe('True');
    expect(buildFlags({ lighting: 'voxel' }).FFlagDebugForceFutureIsBrightPhase1).toBe('True');
    expect(buildFlags({ lighting: 'auto' }).FFlagDebugForceFutureIsBrightPhase3).toBeUndefined();
  });

  it('applique l’API graphique', () => {
    expect(buildFlags({ gpuApi: 'vulkan' }).FFlagDebugGraphicsPreferVulkan).toBe('True');
    expect(buildFlags({ gpuApi: 'auto' }).FFlagDebugGraphicsPreferD3D11).toBeUndefined();
  });

  it('désactive la télémétrie', () => {
    const flags = buildFlags({ disableTelemetry: true });
    expect(flags.FFlagDebugDisableTelemetryEventIngest).toBe('True');
    expect(Object.keys(flags).filter((k) => k.startsWith('FFlagDebugDisableTelemetry')).length).toBeGreaterThanOrEqual(7);
  });

  it('applique la qualité des textures avec bornes 0-3', () => {
    expect(buildFlags({ textureQuality: 2 })).toMatchObject({
      DFFlagTextureQualityOverrideEnabled: 'True',
      DFIntTextureQualityOverride: '2',
    });
    expect(buildFlags({ textureQuality: 99 }).DFIntTextureQualityOverride).toBe('3');
    expect(buildFlags({ textureQuality: -1 }).DFIntTextureQualityOverride).toBe('0');
    expect(buildFlags({ textureQuality: 'x' }).DFFlagTextureQualityOverrideEnabled).toBeUndefined();
  });

  it('fusionne les flags personnalisés en dernier (priorité)', () => {
    const flags = buildFlags({
      fpsUnlock: true,
      fpsCap: 240,
      customFlags: { DFIntTaskSchedulerTargetFps: '360', MonFlag: true },
    });
    expect(flags.DFIntTaskSchedulerTargetFps).toBe('360');
    expect(flags.MonFlag).toBe('true');
  });

  it('chaque preset produit des flags valides et triés', () => {
    for (const [name, preset] of Object.entries(PRESETS)) {
      const flags = buildFlags(preset);
      const keys = Object.keys(flags);
      expect(keys).toEqual([...keys].sort(), `preset ${name} non trié`);
      expect(keys.length).toBeGreaterThan(0);
      for (const value of Object.values(flags)) {
        expect(typeof value).toBe('string');
      }
    }
  });
});

describe('serializeFlags', () => {
  it('produit un JSON trié et parsable', () => {
    const json = serializeFlags({ B: '2', A: '1' });
    expect(JSON.parse(json)).toEqual({ A: '1', B: '2' });
    expect(json.indexOf('"A"')).toBeLessThan(json.indexOf('"B"'));
  });
});

describe('parseCustomFlags', () => {
  it('accepte un objet JSON simple', () => {
    const result = parseCustomFlags('{ "MonFlag": "True", "Autre": 5 }');
    expect(result.ok).toBe(true);
    expect(result.flags).toEqual({ Autre: '5', MonFlag: 'True' });
  });

  it('accepte une chaîne vide', () => {
    expect(parseCustomFlags('').ok).toBe(true);
    expect(parseCustomFlags('   ').flags).toEqual({});
  });

  it('rejette un JSON cassé', () => {
    const result = parseCustomFlags('{ pas du json');
    expect(result.ok).toBe(false);
    expect(result.error).toContain('JSON invalide');
  });

  it('rejette les tableaux et les valeurs objets', () => {
    expect(parseCustomFlags('[]').ok).toBe(false);
    expect(parseCustomFlags('{ "a": { "b": 1 } }').ok).toBe(false);
  });
});

describe('sortFlags', () => {
  it('trie les clés et convertit les valeurs en chaînes', () => {
    expect(sortFlags({ Z: 1, A: true })).toEqual({ A: 'true', Z: '1' });
  });
});
