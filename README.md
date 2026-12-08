# Pulsly

<p align="center">
  <img src="desktop/assets/logo.svg" width="96" alt="Pulsly" />
</p>

**Pulsly** est un launcher Roblox non officiel, orienté performance, pour **Windows** (application de bureau) et **Android** (application compagnon). Projet 100 % indépendant : **aucun code issu de Bloxstrap/Corestrap**.

## Ce que fait Pulsly

### Pulsly pour Windows (Electron)
- **Profils de performance prêts à l'emploi** : Pulsly (recommandé), Performance max, Équilibré, Qualité visuelle, Compatibilité.
- **Déblocage des FPS** (limite réglable jusqu'à 9999) via `DFIntTaskSchedulerTargetFps`.
- **Éclairage** : Voxel / ShadowMap / Future ou automatique.
- **API graphique** : Direct3D 11 / Vulkan / OpenGL.
- **Qualité des textures** (0 à 3) et désactivation des éléments coûteux (herbe, ombres, voxelizer) dans le profil Performance max.
- **Désactivation de la télémétrie** du client Roblox.
- **Éditeur de Fast Flags** avec validation JSON et fusion intelligente par-dessus le profil actif.
- **Nettoyage du cache** Roblox (HTTP, cache local) avec calcul de la taille.
- **Lancement en un clic** (« Appliquer & lancer »), détection automatique de l'installation Roblox.
- Interface sombre 100 % custom avec barre de titre personnalisée, en français.

### Pulsly Mobile (Android)
Application compagnon **conforme aux CGU de Roblox** (aucune modification de l'APK ni des fichiers du client) :
- Libérateur de RAM : ferme les applications en arrière-plan (sauf Roblox) avant de jouer.
- Lancement rapide de Roblox + raccourci vers les infos appli pour vider son cache.
- Guide de réglages performance pour l'application Roblox Android.

> Modifier le client Roblox Android exigerait de repackager son APK, ce qui enfreint les CGU de Roblox et expose à un bannissement. Pulsly Mobile reste donc volontairement un optimiseur externe.

## Installation

### Windows
1. Va dans l'onglet **Actions** du dépôt GitHub et télécharge l'artefact `Pulsly-Windows` (généré à chaque push sur `main`), ou compile toi-même :
   ```bash
   cd desktop
   npm install
   npm run dist   # installeur NSIS + version portable dans dist/
   ```
2. Lance Roblox une fois pour que Pulsly puisse détecter son dossier, puis applique ton profil.

> Les modifications sont écrites dans `Versions\<version>\ClientSettings\ClientAppSettings.json` (fichier de configuration local lu par le client Roblox). Le bouton « Retirer les flags » restaure le client d'origine.

### Android
Télécharge l'artefact `Pulsly-Android` (APK debug) depuis l'onglet **Actions**, ou compile :
```bash
gradle -p mobile :app:assembleDebug
```

## Développement

```bash
cd desktop
npm install
npm start        # lance l'app en mode dev
npm test         # tests unitaires (vitest)
npm run lint     # vérification syntaxe
```

Structure :
```
desktop/    Application Electron (main, preload, renderer, lib fastflags/roblox/store, tests)
mobile/     Application Android Kotlin (optimiseur compagnon)
.github/    Workflows CI (exe Windows + APK Android)
```

## Avertissement
Pulsly n'est ni affilié à, ni approuvé par Roblox Corporation. Il ne triche pas et n'exploite pas le jeu : il ajuste uniquement des fichiers de configuration locaux et le cache. Utilise-le à tes propres risques et respecte les [CGU de Roblox](https://en.help.roblox.com/hc/articles/203313410).

## Licence
[MIT](LICENSE)
