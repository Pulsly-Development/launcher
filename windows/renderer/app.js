'use strict';

const PRESET_LABELS = {
  recommended: 'Pulsly (recommandé)',
  max_performance: 'Performance max',
  quality: 'Qualité visuelle',
  balanced: 'Équilibré',
  compatibility: 'Compatibilité',
};

const PRESET_HINTS = {
  recommended: 'Bon compromis : FPS débloqué, D3D11, textures rapides, télémétrie coupée.',
  max_performance: 'Tout au minimum : ciel gris, ombres et herbe désactivés, textures au plus bas. Pour les PC très faibles.',
  quality: 'Priorité aux graphismes : éclairage Future, textures maximales. FPS non débloqués.',
  balanced: 'Éclairage ShadowMap, 144 FPS, textures rapides.',
  compatibility: 'Réglages proches du client Roblox d’origine, pour résoudre les bugs d’affichage.',
};

let settings = null;

const $ = (id) => document.getElementById(id);

function setStatus(id, message, cls) {
  const el = $(id);
  el.textContent = message;
  el.className = 'status-line ' + (cls || 'muted');
}

function fillPresetSelect(select) {
  select.innerHTML = '';
  for (const [value, label] of Object.entries(PRESET_LABELS)) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label;
    select.appendChild(opt);
  }
}

function syncFormFromSettings() {
  $('preset').value = settings.preset;
  $('quick-preset').value = settings.preset;
  $('fps-unlock').checked = Boolean(settings.fpsUnlock);
  $('fps-cap').value = settings.fpsCap || 240;
  $('fps-cap-value').textContent = $('fps-cap').value;
  $('lighting').value = settings.lighting || 'auto';
  $('gpu-api').value = settings.gpuApi || 'auto';
  $('texture-quality').value = String(settings.textureQuality ?? 1);
  $('telemetry').checked = Boolean(settings.disableTelemetry);
  $('custom-flags').value = JSON.stringify(settings.customFlags || {}, null, 2);
  $('preset-hint').textContent = PRESET_HINTS[settings.preset] || '';
  $('fps-cap-row').style.display = settings.fpsUnlock ? 'block' : 'none';
}

function collectSettings() {
  return {
    ...settings,
    preset: $('preset').value,
    fpsUnlock: $('fps-unlock').checked,
    fpsCap: Number($('fps-cap').value),
    lighting: $('lighting').value,
    gpuApi: $('gpu-api').value,
    textureQuality: Number($('texture-quality').value),
    disableTelemetry: $('telemetry').checked,
    customFlags: settings.customFlags || {},
  };
}

async function refreshStatus() {
  try {
    const status = await window.pulsly.getStatus();
    if (!status.install) {
      $('status-roblox').textContent =
        status.platform === 'win32'
          ? 'Roblox introuvable. Lance Roblox une fois, puis clique sur « Rafraîchir ».'
          : 'Détection disponible uniquement sur Windows.';
      $('status-roblox').className = 'status-line err';
      $('status-flags').textContent = '';
      $('flags-preview').textContent = 'Roblox introuvable.';
    } else {
      $('status-roblox').textContent = `Installé — ${status.install.version}`;
      $('status-roblox').className = 'status-line ok';
      const count = Object.keys(status.activeFlags || {}).length;
      $('status-flags').textContent = count > 0 ? `${count} Fast Flags actifs` : 'Aucun Fast Flag appliqué';
      const preview = await window.pulsly.previewFlags(settings);
      $('flags-preview').textContent = preview;
    }
    $('cache-size').textContent = `Taille du cache : ${formatBytes(status.cacheSizeBytes || 0)}`;
  } catch (err) {
    $('status-roblox').textContent = 'Erreur : ' + err.message;
  }
}

function formatBytes(bytes) {
  if (!bytes) return '0 o';
  const units = ['o', 'Ko', 'Mo', 'Go'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

async function applyProfile(thenLaunch) {
  const current = collectSettings();
  const result = await window.pulsly.applyProfile(current);
  if (result.ok) {
    setStatus('apply-status', `Profil appliqué : ${result.flagCount} flags écrits.`, 'ok');
    setStatus('apply-result', `Profil « ${PRESET_LABELS[current.preset] || current.preset} » appliqué.`, 'ok');
    settings = await window.pulsly.getSettings();
    await refreshStatus();
    if (thenLaunch) {
      await window.pulsly.launch();
    }
  } else {
    setStatus('apply-status', result.error, 'err');
    setStatus('apply-result', result.error, 'err');
  }
}

function bindEvents() {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
      btn.classList.add('active');
      $('view-' + btn.dataset.view).classList.add('active');
      if (btn.dataset.view === 'home' || btn.dataset.view === 'flags' || btn.dataset.view === 'clean') {
        refreshStatus();
      }
    });
  });

  $('tb-min').addEventListener('click', () => window.pulsly.minimize());
  $('tb-max').addEventListener('click', () => window.pulsly.maximize());
  $('tb-close').addEventListener('click', () => window.pulsly.close());

  $('btn-launch').addEventListener('click', async () => {
    await window.pulsly.launch();
  });

  $('btn-apply-launch').addEventListener('click', () => applyProfile(true));
  $('btn-quick-apply').addEventListener('click', async () => {
    settings = { ...settings, preset: $('quick-preset').value };
    syncFormFromSettings();
    await applyProfile(false);
  });

  $('preset').addEventListener('change', () => {
    $('preset-hint').textContent = PRESET_HINTS[$('preset').value] || '';
  });

  $('fps-unlock').addEventListener('change', () => {
    $('fps-cap-row').style.display = $('fps-unlock').checked ? 'block' : 'none';
  });

  $('fps-cap').addEventListener('input', () => {
    $('fps-cap-value').textContent = $('fps-cap').value;
  });

  $('btn-apply').addEventListener('click', () => applyProfile(false));

  $('btn-reset-flags').addEventListener('click', async () => {
    const result = await window.pulsly.removeFlags();
    setStatus('apply-status', result.ok ? 'Flags retirés. Relance Roblox pour un client d’origine.' : result.error, result.ok ? 'ok' : 'err');
    refreshStatus();
  });

  $('btn-validate-flags').addEventListener('click', async () => {
    const result = await window.pulsly.parseCustomFlags($('custom-flags').value);
    setStatus('flags-status', result.ok ? 'JSON valide ✓' : result.error, result.ok ? 'ok' : 'err');
  });

  $('btn-save-flags').addEventListener('click', async () => {
    const result = await window.pulsly.parseCustomFlags($('custom-flags').value);
    if (!result.ok) {
      setStatus('flags-status', result.error, 'err');
      return;
    }
    settings = { ...collectSettings(), customFlags: result.flags };
    await window.pulsly.saveSettings(settings);
    setStatus('flags-status', 'Flags personnalisés enregistrés ✓', 'ok');
    refreshStatus();
  });

  $('btn-refresh-preview').addEventListener('click', refreshStatus);

  $('btn-clear-cache').addEventListener('click', async () => {
    const results = await window.pulsly.clearCache();
    const failed = results.filter((r) => !r.ok).length;
    setStatus('cache-status', failed === 0 ? 'Cache nettoyé ✓' : `Terminé avec ${failed} erreur(s).`, failed === 0 ? 'ok' : 'err');
    refreshStatus();
  });

  $('btn-open-roblox').addEventListener('click', async () => {
    const status = await window.pulsly.getStatus();
    if (status.install) await window.pulsly.openPath(status.install.versionDir);
  });
}

(async function init() {
  settings = await window.pulsly.getSettings();
  fillPresetSelect($('preset'));
  fillPresetSelect($('quick-preset'));
  syncFormFromSettings();
  bindEvents();
  $('app-version').textContent = await window.pulsly.getVersion();
  await refreshStatus();
})();
