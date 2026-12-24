'use strict';

/* =====================================================================
   ЗАПУСК СЦЕНЫ МЭИ И ИНТЕГРАЦИЯ С WALLPAPER ENGINE / ELECTRON / CAPACITOR / PWA
   ===================================================================== */
const WE_SNAPSHOT_KEY = 'mpei_we_last_props_v1';

const weBridge = {
  scene: null,
  paused: false,
  fpsLimit: 0,
  syncMode: 'mpei',
  manualSeason: 2,
  manualTimeMode: 'auto',
  manualWeather: 'clear',
  customLat: '55.755',
  customLon: '37.708',
  pendingUserProps: null,
  initialSyncDone: false,
  rafId: null,
  lastTime: 0,
  lastFrameTime: 0,
  startLoop: null
};

function _loadWeSnapshot() {
  try {
    const raw = localStorage.getItem(WE_SNAPSHOT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const clean = Object.create(null);
        for (const k of Object.keys(parsed)) {
          if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
          clean[k] = parsed[k];
        }
        return clean;
      }
    }
  } catch (e) {}
  return null;
}

function _saveWeSnapshot(snap) {
  try {
    localStorage.setItem(WE_SNAPSHOT_KEY, JSON.stringify(snap));
  } catch (e) {}
}

function _hasSavedLocalPrefs() {
  try {
    return Boolean(localStorage.getItem(SETTINGS_KEY));
  } catch (e) {
    return false;
  }
}

function applyWallpaperUserProperties(scene, properties) {
  if (!scene || !properties) return;

  const keys = Object.keys(properties);
  if (keys.length === 0) return;

  // Отличаем стартовый дамп всех свойств Wallpaper Engine (при перезагрузке / обновлении экрана)
  // от живого редактирования конкретного свойства в правой панели WE.
  const isStartupBatch = !weBridge.initialSyncDone || keys.length >= 6;
  weBridge.initialSyncDone = true;

  const prevSnap = _loadWeSnapshot();
  const hasLocal = _hasSavedLocalPrefs();
  const nextSnap = Object.assign(Object.create(null), prevSnap || {});

  // Всегда держим локальный кеш координат и ручных полей синхронизированным с панелью WE
  if (properties.we_lat && properties.we_lat.value !== undefined) {
    weBridge.customLat = String(properties.we_lat.value);
  }
  if (properties.we_lon && properties.we_lon.value !== undefined) {
    weBridge.customLon = String(properties.we_lon.value);
  }
  if (properties.we_sync_mode && properties.we_sync_mode.value !== undefined) {
    weBridge.syncMode = String(properties.we_sync_mode.value);
  } else if (properties.we_realistic && properties.we_realistic.value !== undefined) {
    weBridge.syncMode = Boolean(properties.we_realistic.value) ? 'mpei' : 'manual';
  }
  if (properties.we_season && properties.we_season.value !== undefined) {
    const v = parseInt(properties.we_season.value, 10);
    if (Number.isFinite(v)) weBridge.manualSeason = v;
  }
  if (properties.we_time_mode && properties.we_time_mode.value !== undefined) {
    weBridge.manualTimeMode = String(properties.we_time_mode.value);
  }
  if (properties.we_weather && properties.we_weather.value !== undefined) {
    weBridge.manualWeather = String(properties.we_weather.value);
  } else if (properties.we_precip && properties.we_precip.value !== undefined) {
    const on = Boolean(properties.we_precip.value);
    weBridge.manualWeather = on ? (weBridge.manualSeason === 2 ? 'snow' : 'rain') : 'clear';
  }

  // Фильтруем: при стартовом дампе применяем только те свойства, которые реально изменились
  // в правой панели WE с прошлого запуска (чтобы не сбрасывать настройки, сделанные через меню часов).
  // Если пользователь уже имеет сохранённые настройки в localStorage, но снимка WE ещё не было —
  // просто фиксируем базовый снимок без сброса текущих настроек.
  const effectiveProps = Object.create(null);
  const preserveExistingOnFirstSnap = isStartupBatch && !prevSnap && hasLocal;

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const prop = properties[k];
    if (!prop || prop.value === undefined) continue;
    const valStr = String(prop.value);
    const hadPrev = prevSnap && Object.prototype.hasOwnProperty.call(prevSnap, k);
    const changed = !hadPrev || String(prevSnap[k]) !== valStr;
    nextSnap[k] = prop.value;

    if (!isStartupBatch) {
      // Живой клик/перетаскивание в правой панели WE — применяем всегда
      effectiveProps[k] = prop;
    } else if (!preserveExistingOnFirstSnap && (!hasLocal || (hadPrev && changed))) {
      // Первый запуск вообще (!hasLocal) ИЛИ пользователь реально поменял свойство в WE до перезагрузки
      effectiveProps[k] = prop;
    }
  }

  _saveWeSnapshot(nextSnap);

  if (Object.keys(effectiveProps).length === 0) return;

  if (effectiveProps.we_aspect && effectiveProps.we_aspect.value !== undefined) {
    const v = parseInt(effectiveProps.we_aspect.value, 10);
    if (Number.isFinite(v)) scene.setAspect(v);
  }
  if (effectiveProps.we_zoom && effectiveProps.we_zoom.value !== undefined) {
    const v = Number(effectiveProps.we_zoom.value);
    if (Number.isFinite(v)) scene.setCameraZoom(v);
  }
  if (effectiveProps.we_bottom_offset && effectiveProps.we_bottom_offset.value !== undefined) {
    const v = Number(effectiveProps.we_bottom_offset.value);
    if (Number.isFinite(v)) scene.setBottomOffsetPct(v);
  }
  if (effectiveProps.we_dim && effectiveProps.we_dim.value !== undefined) {
    const v = Number(effectiveProps.we_dim.value);
    if (Number.isFinite(v)) scene.setBgDimPct(v);
  }

  if ((effectiveProps.we_lat && effectiveProps.we_lat.value !== undefined) ||
      (effectiveProps.we_lon && effectiveProps.we_lon.value !== undefined)) {
    scene.setCustomCoords(weBridge.customLat, weBridge.customLon);
  }

  const syncModeChanged = Boolean(effectiveProps.we_sync_mode || effectiveProps.we_realistic);
  const seasonChanged = Boolean(effectiveProps.we_season);
  const timeModeChanged = Boolean(effectiveProps.we_time_mode);
  const weatherChanged = Boolean(effectiveProps.we_weather || effectiveProps.we_precip);

  if (syncModeChanged) {
    if (weBridge.syncMode === 'mpei') {
      scene.setTimeMode('realistic_mpei');
    } else if (weBridge.syncMode === 'custom') {
      scene.setCustomCoords(weBridge.customLat, weBridge.customLon);
      scene.setTimeMode('realistic_custom');
    } else {
      scene.setSeason(weBridge.manualSeason);
      if (weBridge.manualTimeMode === 'day') scene.setNight(false);
      else if (weBridge.manualTimeMode === 'night') scene.setNight(true);
      else scene.setTimeMode('auto');
      scene.setWeather(weBridge.manualWeather);
    }
  } else {
    // Адресное применение каждого поля без сброса соседних
    if (seasonChanged) scene.setSeason(weBridge.manualSeason);
    if (timeModeChanged) {
      if (weBridge.manualTimeMode === 'day') scene.setNight(false);
      else if (weBridge.manualTimeMode === 'night') scene.setNight(true);
      else scene.setTimeMode('auto');
    }
    if (weatherChanged) scene.setWeather(weBridge.manualWeather);
  }

  if (effectiveProps.we_peds && effectiveProps.we_peds.value !== undefined) {
    scene.setPedDensityPct(Number(effectiveProps.we_peds.value));
  }
  if (effectiveProps.we_smokers && effectiveProps.we_smokers.value !== undefined) {
    scene.setSmokerDensityPct(Number(effectiveProps.we_smokers.value));
  }
  if (effectiveProps.we_cars && effectiveProps.we_cars.value !== undefined) {
    scene.setCarDensityPct(Number(effectiveProps.we_cars.value));
  }
  if (effectiveProps.we_riders && effectiveProps.we_riders.value !== undefined) {
    scene.setRiderDensityPct(Number(effectiveProps.we_riders.value));
  }
  if (effectiveProps.we_crt && effectiveProps.we_crt.value !== undefined) {
    scene.setCrt(Boolean(effectiveProps.we_crt.value));
  }
  if (effectiveProps.we_show_temp && effectiveProps.we_show_temp.value !== undefined) {
    scene.setShowClockTemp(Boolean(effectiveProps.we_show_temp.value));
  }
  if (effectiveProps.we_dynamic_rhythm && effectiveProps.we_dynamic_rhythm.value !== undefined) {
    scene.setDynamicRhythm(Boolean(effectiveProps.we_dynamic_rhythm.value));
  }
  if (effectiveProps.we_volume && effectiveProps.we_volume.value !== undefined) {
    scene.setMusicVolumePct(Number(effectiveProps.we_volume.value));
  }
  if (effectiveProps.we_sfx && effectiveProps.we_sfx.value !== undefined) {
    scene.setSfxEnabled(Boolean(effectiveProps.we_sfx.value));
  }
  if (effectiveProps.we_sfx_volume && effectiveProps.we_sfx_volume.value !== undefined) {
    scene.setSfxVolumePct(Number(effectiveProps.we_sfx_volume.value));
  }
  if (effectiveProps.we_track && effectiveProps.we_track.value !== undefined) {
    const t = parseInt(effectiveProps.we_track.value, 10);
    if (Number.isFinite(t)) scene.setMusicTrack(t);
  }
}

// Официальный обработчик событий Wallpaper Engine (регистрируется сразу до DOMContentLoaded)
window.wallpaperPropertyListener = {
  setPaused(isPaused) {
    const nextPaused = Boolean(isPaused);
    if (weBridge.paused === nextPaused) return;
    weBridge.paused = nextPaused;

    if (weBridge.scene && weBridge.scene.audio) {
      weBridge.scene.audio.setWallpaperPaused(nextPaused);
    }

    if (nextPaused) {
      if (weBridge.rafId !== null) {
        cancelAnimationFrame(weBridge.rafId);
        weBridge.rafId = null;
      }
    } else if (weBridge.startLoop && weBridge.rafId === null) {
      weBridge.lastTime = performance.now();
      weBridge.lastFrameTime = 0;
      weBridge.startLoop();
    }
  },

  applyGeneralProperties(properties) {
    if (properties && Number.isFinite(properties.fps)) {
      weBridge.fpsLimit = properties.fps > 0 ? Math.max(10, properties.fps) : 0;
    }
  },

  applyUserProperties(properties) {
    if (!properties) return;
    if (weBridge.scene) {
      applyWallpaperUserProperties(weBridge.scene, properties);
    } else {
      weBridge.pendingUserProps = Object.assign(weBridge.pendingUserProps || {}, properties);
    }
  }
};

function initWallpaper() {
  const scene = new MpeiDesktopWallpaper();
  window.__mpeiScene = scene;
  weBridge.scene = scene;

  if (weBridge.pendingUserProps) {
    applyWallpaperUserProperties(scene, weBridge.pendingUserProps);
    weBridge.pendingUserProps = null;
  }
  if (scene.audio && weBridge.paused) {
    scene.audio.setWallpaperPaused(true);
  }

  // Поддержка системной кнопки «Назад» на Android (Capacitor 6 App plugin + запасной вариант Cordova)
  const handleBackNavigation = (e) => {
    if (!scene.settingsOverlay.classList.contains('is-hidden')) {
      if (e && e.preventDefault) e.preventDefault();
      scene.toggleSettings(false);
      return true;
    }
    return false;
  };

  const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (capApp && typeof capApp.addListener === 'function') {
    capApp.addListener('backButton', ({ canGoBack }) => {
      if (!handleBackNavigation(null) && !canGoBack && typeof capApp.exitApp === 'function') {
        capApp.exitApp();
      }
    });
  } else {
    document.addEventListener('backbutton', handleBackNavigation);
  }

  weBridge.lastTime = performance.now();

  function loop(now) {
    if (weBridge.paused) {
      weBridge.rafId = null;
      return;
    }
    weBridge.rafId = requestAnimationFrame(loop);

    const dt = Math.min(0.05, Math.max(0, (now - weBridge.lastTime) / 1000));
    weBridge.lastTime = now;
    scene.update(dt);
    scene.render();
  }

  weBridge.startLoop = () => {
    if (!weBridge.paused && weBridge.rafId === null) {
      weBridge.rafId = requestAnimationFrame(loop);
    }
  };

  // Отрисовываем первый кадр сразу и запускаем цикл, если обои не на паузе
  scene.render();
  weBridge.startLoop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initWallpaper);
} else {
  initWallpaper();
}

// Регистрация офлайн-воркера для веб-приложения (iPhone / мобильный браузер по http/https)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
