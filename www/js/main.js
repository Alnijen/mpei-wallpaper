'use strict';

/* =====================================================================
   ЗАПУСК СЦЕНЫ МЭИ И ИНТЕГРАЦИЯ С ELECTRON / CAPACITOR / PWA (iOS)
   ===================================================================== */
function initWallpaper() {
  const scene = new MpeiDesktopWallpaper();
  window.__mpeiScene = scene;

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

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    scene.update(dt);
    scene.render();
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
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
