'use strict';

/* =====================================================================
   ЗАПУСК СЦЕНЫ МЭИ И ИНТЕГРАЦИЯ С WALLPAPER ENGINE / ELECTRON / CAPACITOR / PWA
   ===================================================================== */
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
  rafId: null,
  lastTime: 0,
  lastFrameTime: 0,
  startLoop: null
};

function applyWallpaperUserProperties(scene, properties) {
  if (!scene || !properties) return;

  if (properties.we_aspect && properties.we_aspect.value !== undefined) {
    const v = parseInt(properties.we_aspect.value, 10);
    if (Number.isFinite(v)) scene.setAspect(v);
  }
  if (properties.we_zoom && properties.we_zoom.value !== undefined) {
    const v = Number(properties.we_zoom.value);
    if (Number.isFinite(v)) scene.setCameraZoom(v);
  }
  if (properties.we_bottom_offset && properties.we_bottom_offset.value !== undefined) {
    const v = Number(properties.we_bottom_offset.value);
    if (Number.isFinite(v)) scene.setBottomOffsetPct(v);
  }
  if (properties.we_dim && properties.we_dim.value !== undefined) {
    const v = Number(properties.we_dim.value);
    if (Number.isFinite(v)) scene.setBgDimPct(v);
  }

  let coordsTouched = false;
  if (properties.we_lat && properties.we_lat.value !== undefined) {
    weBridge.customLat = String(properties.we_lat.value);
    coordsTouched = true;
  }
  if (properties.we_lon && properties.we_lon.value !== undefined) {
    weBridge.customLon = String(properties.we_lon.value);
    coordsTouched = true;
  }
  if (coordsTouched) {
    scene.setCustomCoords(weBridge.customLat, weBridge.customLon);
  }

  let envTouched = false;
  if (properties.we_sync_mode && properties.we_sync_mode.value !== undefined) {
    weBridge.syncMode = String(properties.we_sync_mode.value);
    envTouched = true;
  } else if (properties.we_realistic && properties.we_realistic.value !== undefined) {
    weBridge.syncMode = Boolean(properties.we_realistic.value) ? 'mpei' : 'manual';
    envTouched = true;
  }
  if (properties.we_season && properties.we_season.value !== undefined) {
    const v = parseInt(properties.we_season.value, 10);
    if (Number.isFinite(v)) {
      weBridge.manualSeason = v;
      envTouched = true;
    }
  }
  if (properties.we_time_mode && properties.we_time_mode.value !== undefined) {
    weBridge.manualTimeMode = String(properties.we_time_mode.value);
    envTouched = true;
  }
  if (properties.we_weather && properties.we_weather.value !== undefined) {
    weBridge.manualWeather = String(properties.we_weather.value);
    envTouched = true;
  } else if (properties.we_precip && properties.we_precip.value !== undefined) {
    const on = Boolean(properties.we_precip.value);
    weBridge.manualWeather = on ? (weBridge.manualSeason === 2 ? 'snow' : 'rain') : 'clear';
    envTouched = true;
  }

  if (envTouched) {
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
  }
  if (properties.we_peds && properties.we_peds.value !== undefined) {
    scene.setMaxPeds(Number(properties.we_peds.value));
  }
  if (properties.we_smokers && properties.we_smokers.value !== undefined) {
    scene.setSmokerCount(Number(properties.we_smokers.value));
  }
  if (properties.we_cars && properties.we_cars.value !== undefined) {
    scene.setMaxCarsPerDir(Number(properties.we_cars.value));
  }
  if (properties.we_riders && properties.we_riders.value !== undefined) {
    scene.setMaxRiders(Number(properties.we_riders.value));
  }
  if (properties.we_crt && properties.we_crt.value !== undefined) {
    scene.setCrt(Boolean(properties.we_crt.value));
  }
  if (properties.we_show_temp && properties.we_show_temp.value !== undefined) {
    scene.setShowClockTemp(Boolean(properties.we_show_temp.value));
  }
  if (properties.we_volume && properties.we_volume.value !== undefined) {
    scene.setMusicVolumePct(Number(properties.we_volume.value));
  }
  if (properties.we_sfx && properties.we_sfx.value !== undefined) {
    scene.setSfxEnabled(Boolean(properties.we_sfx.value));
  }
  if (properties.we_track && properties.we_track.value !== undefined) {
    const t = parseInt(properties.we_track.value, 10);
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
