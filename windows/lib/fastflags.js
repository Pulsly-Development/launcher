'use strict';

const TELEMETRY_FLAGS = {
  FFlagDebugDisableTelemetryEphemeralCounter: 'True',
  FFlagDebugDisableTelemetryEphemeralStat: 'True',
  FFlagDebugDisableTelemetryEventIngest: 'True',
  FFlagDebugDisableTelemetryPoint: 'True',
  FFlagDebugDisableTelemetryV2Counter: 'True',
  FFlagDebugDisableTelemetryV2Event: 'True',
  FFlagDebugDisableTelemetryV2Stat: 'True',
};

const LIGHTING_FLAGS = {
  voxel: {
    FFlagDebugForceFutureIsBrightPhase1: 'True',
    FFlagDebugForceFutureIsBrightPhase2: 'False',
    FFlagDebugForceFutureIsBrightPhase3: 'False',
  },
  shadowmap: {
    FFlagDebugForceFutureIsBrightPhase1: 'False',
    FFlagDebugForceFutureIsBrightPhase2: 'True',
    FFlagDebugForceFutureIsBrightPhase3: 'False',
  },
  future: {
    FFlagDebugForceFutureIsBrightPhase1: 'False',
    FFlagDebugForceFutureIsBrightPhase2: 'False',
    FFlagDebugForceFutureIsBrightPhase3: 'True',
  },
};

const GPU_API_FLAGS = {
  d3d11: { FFlagDebugGraphicsPreferD3D11: 'True' },
  vulkan: { FFlagDebugGraphicsPreferVulkan: 'True' },
  opengl: { FFlagDebugGraphicsPreferOpenGL: 'True' },
};

const ULTRA_LOW_FLAGS = {
  DFFlagTextureQualityOverrideEnabled: 'True',
  DFIntTextureQualityOverride: '0',
  FFlagDebugPauseVoxelizer: 'True',
  FFlagDebugSkyGray: 'True',
  FIntRenderShadowIntensity: '0',
  FIntFRMMinGrassDistance: '0',
  FIntFRMMaxGrassDistance: '0',
  FIntRenderGrassDetailStrands: '0',
  FIntRenderGrassHeightScaler: '0',
  FIntTerrainArraySliceSize: '4',
};

const BALANCED_FLAGS = {
  DFFlagTextureQualityOverrideEnabled: 'True',
  DFIntTextureQualityOverride: '1',
  FIntRenderGrassDetailStrands: '0',
};

const QUALITY_FLAGS = {
  DFFlagTextureQualityOverrideEnabled: 'True',
  DFIntTextureQualityOverride: '3',
};

const PRESETS = {
  recommended: {
    label: 'Pulsly (recommandé)',
    fpsCap: 240,
    lighting: 'auto',
    gpuApi: 'd3d11',
    textureQuality: 1,
    disableTelemetry: true,
    extraFlags: { FFlagDebugGraphicsPreferD3D11: 'True' },
  },
  max_performance: {
    label: 'Performance max',
    fpsCap: 480,
    lighting: 'voxel',
    gpuApi: 'd3d11',
    textureQuality: 0,
    disableTelemetry: true,
    extraFlags: { ...ULTRA_LOW_FLAGS },
  },
  quality: {
    label: 'Qualité visuelle',
    fpsCap: 0,
    lighting: 'future',
    gpuApi: 'd3d11',
    textureQuality: 3,
    disableTelemetry: true,
    extraFlags: { ...QUALITY_FLAGS },
  },
  balanced: {
    label: 'Équilibré',
    fpsCap: 144,
    lighting: 'shadowmap',
    gpuApi: 'd3d11',
    textureQuality: 1,
    disableTelemetry: true,
    extraFlags: { ...BALANCED_FLAGS },
  },
  compatibility: {
    label: 'Compatibilité',
    fpsCap: 60,
    lighting: 'auto',
    gpuApi: 'auto',
    textureQuality: 1,
    disableTelemetry: false,
    extraFlags: {},
  },
};

function applyFlagMap(target, map) {
  if (!map) return;
  for (const [key, value] of Object.entries(map)) {
    if (typeof key !== 'string' || key.length === 0) continue;
    target[key] = String(value);
  }
}

function clampFps(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 9999;
  return Math.min(9999, Math.max(30, Math.round(n)));
}

function normalizeTextureQuality(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(3, Math.max(0, Math.round(n)));
}

function buildFlags(settings) {
  const s = settings || {};
  const flags = {};

  if (s.fpsUnlock) {
    flags.DFIntTaskSchedulerTargetFps = String(clampFps(s.fpsCap));
  }

  if (s.lighting && LIGHTING_FLAGS[s.lighting]) {
    applyFlagMap(flags, LIGHTING_FLAGS[s.lighting]);
  }

  if (s.gpuApi && GPU_API_FLAGS[s.gpuApi]) {
    applyFlagMap(flags, GPU_API_FLAGS[s.gpuApi]);
  }

  if (s.disableTelemetry) {
    applyFlagMap(flags, TELEMETRY_FLAGS);
  }

  const tex = normalizeTextureQuality(s.textureQuality);
  if (tex !== null) {
    flags.DFFlagTextureQualityOverrideEnabled = 'True';
    flags.DFIntTextureQualityOverride = String(tex);
  }

  applyFlagMap(flags, s.extraFlags);
  applyFlagMap(flags, s.customFlags);

  return sortFlags(flags);
}

function sortFlags(flags) {
  const out = {};
  for (const key of Object.keys(flags).sort()) {
    out[key] = String(flags[key]);
  }
  return out;
}

function serializeFlags(flags) {
  return JSON.stringify(sortFlags(flags), null, 2);
}

function parseCustomFlags(jsonText) {
  if (!jsonText || String(jsonText).trim() === '') return { ok: true, flags: {} };
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    return { ok: false, error: 'JSON invalide : ' + err.message, flags: null };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: 'Le JSON doit être un objet { "Flag": "valeur" }', flags: null };
  }
  const flags = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value === 'object' && value !== null) {
      return { ok: false, error: `Valeur invalide pour « ${key} » (objet/tableau interdit)`, flags: null };
    }
    flags[key] = String(value);
  }
  return { ok: true, flags: sortFlags(flags) };
}

module.exports = {
  TELEMETRY_FLAGS,
  LIGHTING_FLAGS,
  GPU_API_FLAGS,
  ULTRA_LOW_FLAGS,
  PRESETS,
  buildFlags,
  serializeFlags,
  parseCustomFlags,
  sortFlags,
  clampFps,
};
