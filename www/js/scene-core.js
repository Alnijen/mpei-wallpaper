'use strict';

/* =====================================================================
   3. ОСНОВНОЙ ДВИЖОК ПАНОРАМЫ МЭИ 16:9
   ===================================================================== */
class MpeiDesktopWallpaper {
  constructor() {
    this.canvas = document.getElementById('sceneCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.crtOverlay = document.getElementById('crtOverlay');
    this.dimOverlay = document.getElementById('dimOverlay');
    this.settingsOverlay = document.getElementById('settingsOverlay');
    this.settingsSheet = document.getElementById('settingsSheet');

    this.seasonNameLabel = document.getElementById('seasonNameLabel');
    this.dayTimeNameLabel = document.getElementById('dayTimeNameLabel');
    this.weatherNameLabel = document.getElementById('weatherNameLabel');
    this.crtStateLabel = document.getElementById('crtStateLabel');
    this.tempToggleBtn = document.getElementById('tempToggleBtn');
    this.tempStateLabel = document.getElementById('tempStateLabel');
    this.dynamicRhythmToggleBtn = document.getElementById('dynamicRhythmToggleBtn');
    this.dynamicRhythmStateLabel = document.getElementById('dynamicRhythmStateLabel');
    this.settingsTabBtns = Array.from(document.querySelectorAll('[data-settings-tab]'));
    this.settingsTabPanels = Array.from(document.querySelectorAll('[data-tab-panel]'));
    this.activeSettingsTab = 'weather';

    this.locationBar = document.getElementById('locationBar');
    this.locModeBtns = Array.from(document.querySelectorAll('[data-loc-mode]'));
    this.syncModeLabel = document.getElementById('syncModeLabel');
    this.customCoordsRow = document.getElementById('customCoordsRow');
    this.coordPresetBtns = Array.from(document.querySelectorAll('[data-coord]'));
    this.latInput = document.getElementById('latInput');
    this.lonInput = document.getElementById('lonInput');
    this.liveWeatherStatus = document.getElementById('liveWeatherStatus');

    this.pedRange = document.getElementById('pedRange');
    this.pedInput = document.getElementById('pedInput');
    this.smokerRange = document.getElementById('smokerRange');
    this.smokerInput = document.getElementById('smokerInput');
    this.carRange = document.getElementById('carRange');
    this.carInput = document.getElementById('carInput');
    this.riderSliderBar = document.getElementById('riderSliderBar');
    this.riderRange = document.getElementById('riderRange');
    this.riderInput = document.getElementById('riderInput');
    this.reloadSceneBtn = document.getElementById('reloadSceneBtn');

    this.pedDensityPct = 50;
    this.smokerDensityPct = 50;
    this.carDensityPct = 50;
    this.riderDensityPct = 30;
    this.maxPeds = 55;
    this.smokerCount = 28;
    this.maxCarsPerDir = 10;
    this.maxRiders = 8;

    this.screenFrame = document.querySelector('.screen-frame');
    this.aspectNameLabel = document.getElementById('aspectNameLabel');
    this.aspectBtns = Array.from(document.querySelectorAll('[data-aspect]'));
    this.zoomRange = document.getElementById('zoomRange');
    this.zoomInput = document.getElementById('zoomInput');
    this.uiScaleRange = document.getElementById('uiScaleRange');
    this.uiScaleInput = document.getElementById('uiScaleInput');
    this.bottomOffsetRange = document.getElementById('bottomOffsetRange');
    this.bottomOffsetInput = document.getElementById('bottomOffsetInput');
    this.dimRange = document.getElementById('dimRange');
    this.dimInput = document.getElementById('dimInput');

    this.seasonBtns = Array.from(document.querySelectorAll('[data-season]'));
    this.nightBtns  = Array.from(document.querySelectorAll('[data-night]'));
    this.weatherBtns = Array.from(document.querySelectorAll('[data-weather]'));

    this.aspectIdx = 0; // 0 = 16:9, 1 = 16:10, 2 = 21:9, ...
    this.autoAspect = true;
    this.cameraZoom = 100; // Масштаб камеры в % (75..140) внутри выбранного разрешения
    this.uiScalePct = 100; // Масштаб интерфейса (меню настроек) в % (75..160)
    this.bottomOffsetPct = 0; // Отступ снизу в % (0.0..10.0) под панель задач Windows / док
    this.bgDimPct = 0; // Затемнение фона в % (0..80) для читаемости ярлыков рабочего стола
    this.settingsOpenedAt = 0; // Защита от случайного закрытия/нажатия в меню на телефонах при тапе на часы
    this.menuGuardUntil = 0; // Глобальная задержка 500 мс на все нажатия внутри открытого меню
    this.viewW = W;
    this.viewH = H;
    this.padX = 0;
    this.padY = 0;
    this.padBot = 0;

    this.seasonIdx = 2; // Зима по умолчанию
    this.isNight = false;
    this.locationMode = 'mpei'; // 'mpei' | 'custom'
    this.seasonAuto = true;
    this.dayTimeAuto = true;
    this.weatherAuto = true;
    this.timeMode = 'realistic_mpei'; // Совместимость со старым полем ('manual' | 'auto' | 'realistic_mpei' | 'realistic_custom')
    this.realClockCheckTimer = 0;
    this.weatherType = 'clear'; // 'clear' | 'cloudy' | 'overcast' | 'fog' | 'rain' | 'snow' | 'blizzard' | 'storm'
    this.customLat = MPEI_COORDS.lat;
    this.customLon = MPEI_COORDS.lon;
    this.realTempC = null;
    this.realWeatherType = null;
    this.realCloudCover = null;
    this.realIsDay = null;
    this.realUtcOffsetSec = null;
    this.realWeatherFetchedAt = 0;
    this.realWeatherKey = '';
    this._weatherFetchInFlight = false;
    this.lightningFlash = 0;
    this.nextLightningTimer = 11 + Math.random() * 12;
    this.showClockTemp = true;
    this.dynamicRhythm = true;
    this.crtEnabled = true;
    this._rhythmCache = null;
    this._rhythmCacheKey = '';

    this.pinkGirl = { x: 199, y: 272, jumpY: 0, jumpVy: 0, squeakTimer: 0, heartY: 0, joinedCart: false };
    this.cartGroup = null;
    this.nextCartTimer = 60 + Math.random() * 60;
    this.nextCartDir = 1;

    this._loadPrefs();
    this._updateAutoTimeAndSeason(false);
    if (this.isRealisticMode()) {
      this._fetchRealWeather(false);
    }
    this._applyAspectGeometry();

    this.weatherDrops = Array.from({ length: 220 }, () => ({
      x: Math.random() * 1200,
      y: Math.random() * 920,
      speed: 16 + Math.random() * 16,
      phase: Math.random() * 6.28
    }));

    this.time = 0;
    this.clouds = this._createClouds();
    this.blizzardWindPos = 0;
    this.blizzardWindCurr = 1;
    this.blizzardWindTarget = 1;
    this.blizzardWindTimer = 50 + Math.random() * 30;

    this.porticoWindows = this._createPorticoWindows();
    this.wingWindows = this._createWingWindows();
    this.auditoriumRows = this._createAuditoriumRows();
    this.distantWhiteWindows = this._createDistantWhiteWindows();

    this.edgeLightTimer = 10 + Math.random() * 12;
    this.porticoLightTimer = 14 + Math.random() * 18;
    this.auditoriumTimer = 14 + Math.random() * 16;
    this.distantWinTimer = 4 + Math.random() * 6;
    this._applyInitialWindowsForRhythm();

    this._facadeLayerDirty = true;
    this._plazaItems = [];
    this._plazaPool = [];

    this.silhouettes = [];
    this.nextSilhouetteTimer = 2.0 + Math.random() * 2.5;

    this.pedLightGreen = false;
    this.pedLightTimer = 8.0;

    this.cars = [];
    this.sideCars = [];
    this.distantCars = [];
    this.carSpawnUpperTimer = 0.9;
    this.carSpawnLowerTimer = 1.4;
    this.distantSpawnLeftTimer = 1.1;
    this.distantSpawnRightTimer = 2.0;
    this.tram = null;
    this.tramSpawnTimer = 3.2;
    this.nextTramDir = 1;
    this.lastTramWasSweeper = false;

    this.people = [];
    this.nextPedTimer = 0.45;
    this.nextSmokeEventTimer = 18 + Math.random() * 16;
    this.puffs = [];

    this._seedInitialCrowd();
    this._seedInitialTraffic();

    this.skyCaches = {};
    this.skyOverscan = this._getSkyCanvas();

    this._bindControls();
    this._syncEnvUI();
    this._initWallpaperAudio();
  }

  _initWallpaperAudio() {
    this.audio = new MegaDriveFMAudio();
    this.wpMusicActive = false;
    this.musicSource = 'fm'; // 'fm' | 'custom'
    this.customTracks = [];  // [{ name, url, isBlob }]
    this.customTrackIndex = 0;
    this.customPlaying = false;
    this.customPaused = false;
    this.customPlaylistOpen = false;
    this.customAudio = typeof Audio !== 'undefined' ? new Audio() : null;
    if (this.customAudio) {
      this.customAudio.preload = 'metadata';
      this.customAudio.addEventListener('ended', () => {
        if (!this.customPlaying || this.customTracks.length === 0) return;
        const mode = this.audio ? this.audio.playMode : 'one';
        if (mode === 'one') {
          this.customAudio.currentTime = 0;
          this.customAudio.play().catch(() => {});
        } else if (mode === 'shuffle' && this.customTracks.length > 1) {
          let nextIdx = this.customTrackIndex;
          while (nextIdx === this.customTrackIndex) {
            nextIdx = Math.floor(Math.random() * this.customTracks.length);
          }
          this.playCustomTrack(nextIdx);
        } else {
          const nextIdx = (this.customTrackIndex + 1) % this.customTracks.length;
          this.playCustomTrack(nextIdx);
        }
      });
    }

    this.musicSrcBtns = Array.from(document.querySelectorAll('[data-music-src]'));
    this.fmTrackGrid = document.getElementById('fmTrackGrid');
    this.customPlaylistBox = document.getElementById('customPlaylistBox');
    this.customPlaylistActions = document.getElementById('customPlaylistActions');
    this.pickMusicFolderBtn = document.getElementById('pickMusicFolderBtn');
    this.pickMusicFilesBtn = document.getElementById('pickMusicFilesBtn');
    this.togglePlaylistBtn = document.getElementById('togglePlaylistBtn');
    this.customFolderInput = document.getElementById('customFolderInput');
    this.customFilesInput = document.getElementById('customFilesInput');
    this.customPlaylistHint = document.getElementById('customPlaylistHint');
    this.customPlaylistDrawer = document.getElementById('customPlaylistDrawer');
    this.isWallpaperEngine = Boolean(window.wallpaperRequestRandomFileForProperty || window.wallpaperRegisterAudioListener);

    this.unifiedMusicLabel = document.getElementById('unifiedMusicLabel');
    this.musicModeBtn = document.getElementById('musicModeBtn');
    this.musicPrevBtn = document.getElementById('musicPrevBtn');
    this.musicPlayPauseBtn = document.getElementById('musicPlayPauseBtn');
    this.musicNextBtn = document.getElementById('musicNextBtn');
    this.musicOffChip = document.getElementById('musicOffChip');
    this.musicProgressTrack = document.getElementById('musicProgressTrack');
    this.musicProgressFill = document.getElementById('musicProgressFill');
    this.musicSeekRange = document.getElementById('musicSeekRange');
    this.musicTimeLabel = document.getElementById('musicTimeLabel');
    this._isSeekingMusic = false;
    this.unifiedMusicBtns = Array.from(document.querySelectorAll('[data-umusic]'));
    this.musicVolRange = document.getElementById('musicVolRange');
    this.musicVolInput = document.getElementById('musicVolInput');
    this.sfxToggleBtn = document.getElementById('sfxToggleBtn');
    this.sfxStateLabel = document.getElementById('sfxStateLabel');
    this.sfxVolSliderBar = document.getElementById('sfxVolSliderBar');
    this.sfxVolRange = document.getElementById('sfxVolRange');
    this.sfxVolInput = document.getElementById('sfxVolInput');

    let restoreMusicActive = false;
    try {
      const raw = localStorage.getItem(AUDIO_PREFS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (Number.isInteger(p.trackIndex) && p.trackIndex >= 0 && p.trackIndex < TRACK_TITLES.length) {
          this.audio.trackIndex = p.trackIndex;
        }
        if (p.playMode === 'one' || p.playMode === 'all' || p.playMode === 'shuffle') {
          this.audio.setPlayMode(p.playMode);
        }
        if (Number.isFinite(p.musicVolume)) this.audio.setMusicVolume(p.musicVolume);
        if (Number.isFinite(p.sfxVolume)) this.audio.setSfxVolume(p.sfxVolume);
        if (typeof p.sfxEnabled === 'boolean') this.audio.setSfxEnabled(p.sfxEnabled);
        if (p.musicActive === true) restoreMusicActive = true;
      }
    } catch (e) {}

    if (this.customAudio) {
      this.customAudio.volume = Math.max(0, Math.min(1, this.audio.musicVolume ?? 1));
    }

    this._saveAudioPrefs = () => {
      try {
        localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify({
          trackIndex: this.audio.trackIndex,
          playMode: this.audio.playMode,
          musicActive: this.wpMusicActive,
          musicVolume: this.audio.musicVolume,
          sfxVolume: this.audio.sfxVolume,
          sfxEnabled: this.audio.sfxEnabled
        }));
      } catch (e) {}
    };

    const PLAY_MODE_LABELS = { one: 'ПОВТОР ТРЕКА', all: 'ПО ПОРЯДКУ', shuffle: 'СЛУЧАЙНО' };
    const formatMusicTime = (sec) => {
      if (!Number.isFinite(sec) || sec < 0) return '0:00';
      const total = Math.floor(sec);
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${m}:${String(s).padStart(2, '0')}`;
    };
    this._formatMusicTime = formatMusicTime;

    this._updateMusicSeekDisplay = (force = false) => {
      if (!this.musicSeekRange && !this.musicTimeLabel) return;
      if (this._isSeekingMusic && !force) return;
      if (this.musicSource === 'custom') {
        const dur = (this.customAudio && Number.isFinite(this.customAudio.duration) && this.customAudio.duration > 0)
          ? this.customAudio.duration
          : 0;
        const cur = (this.customPlaying && this.customAudio && Number.isFinite(this.customAudio.currentTime))
          ? Math.max(0, Math.min(dur || this.customAudio.currentTime, this.customAudio.currentTime))
          : 0;
        const val = dur > 0 ? Math.round((cur / dur) * 1000) : 0;
        if (this.musicSeekRange) this.musicSeekRange.value = String(val);
        if (this.musicTimeLabel) this.musicTimeLabel.textContent = `${formatMusicTime(cur)} / ${formatMusicTime(dur)}`;
      } else {
        const info = this.audio && typeof this.audio.getTrackTimeInfo === 'function'
          ? this.audio.getTrackTimeInfo()
          : { current: 0, duration: 0, ratio: 0 };
        const fmOn = this.wpMusicActive && this.audio && this.audio.musicEnabled;
        const cur = fmOn ? info.current : 0;
        const val = fmOn ? Math.round(info.ratio * 1000) : 0;
        if (this.musicSeekRange) this.musicSeekRange.value = String(val);
        if (this.musicTimeLabel) this.musicTimeLabel.textContent = `${formatMusicTime(cur)} / ${formatMusicTime(info.duration)}`;
      }
    };

    if (this.customAudio) {
      this.customAudio.addEventListener('loadedmetadata', () => {
        if (this._updateMusicSeekDisplay) this._updateMusicSeekDisplay(true);
      });
    }

    this._renderCustomPlaylistDrawer = () => {
      if (!this.customPlaylistDrawer) return;
      this.customPlaylistDrawer.textContent = '';
      if (this.customTracks.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'custom-playlist-hint';
        empty.style.padding = '4px 5px';
        empty.textContent = 'Список пуст. Выбери папку или аудиофайлы.';
        this.customPlaylistDrawer.appendChild(empty);
        return;
      }
      this.customTracks.forEach((tr, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'custom-track-item' + (this.customPlaying && idx === this.customTrackIndex ? ' is-active' : '');
        const span = document.createElement('span');
        span.className = 'custom-track-name';
        span.textContent = `${idx + 1}. ${tr.name}`;
        btn.appendChild(span);
        btn.addEventListener('click', () => {
          this.setMusicSource('custom');
          this.playCustomTrack(idx);
        });
        this.customPlaylistDrawer.appendChild(btn);
      });
    };

    this._syncMusicUI = () => {
      const isCustom = this.musicSource === 'custom';
      const fmOn = !isCustom && this.wpMusicActive && this.audio.musicEnabled;
      const customOn = isCustom && this.customPlaying && this.customTracks.length > 0;
      const activeOn = isCustom ? customOn : fmOn;
      const isPaused = isCustom ? (customOn && this.customPaused) : (fmOn && this.audio.isPaused);

      this.musicSrcBtns.forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-music-src') === this.musicSource);
      });
      if (this.fmTrackGrid) this.fmTrackGrid.style.display = isCustom ? 'none' : 'grid';
      if (this.customPlaylistBox) this.customPlaylistBox.style.display = isCustom ? 'flex' : 'none';

      if (this.unifiedMusicLabel) {
        if (isCustom) {
          if (this.isWallpaperEngine) {
            this.unifiedMusicLabel.textContent = 'СВОЙ ПЛЕЙЛИСТ: НЕДОСТУПЕН В WE';
          } else if (this.customTracks.length === 0) {
            this.unifiedMusicLabel.textContent = 'СВОЙ ПЛЕЙЛИСТ: ПУСТО';
          } else if (!customOn) {
            this.unifiedMusicLabel.textContent = 'СВОЙ ПЛЕЙЛИСТ: СТОП';
          } else {
            const tr = this.customTracks[this.customTrackIndex];
            this.unifiedMusicLabel.textContent = `${this.customTrackIndex + 1}/${this.customTracks.length}: ${tr ? tr.name : ''}` + (isPaused ? ' (ПАУЗА)' : '');
          }
        } else if (!fmOn) {
          this.unifiedMusicLabel.textContent = 'МУЗЫКА: ВЫКЛ';
        } else {
          this.unifiedMusicLabel.textContent = TRACK_TITLES[this.audio.trackIndex] + (isPaused ? ' (ПАУЗА)' : '');
        }
      }
      if (this.musicModeBtn) {
        this.musicModeBtn.textContent = PLAY_MODE_LABELS[this.audio.playMode] || 'ПОВТОР ТРЕКА';
        this.musicModeBtn.classList.toggle('is-active', this.audio.playMode === 'one' || this.audio.playMode === 'shuffle');
      }
      if (this.musicPlayPauseBtn) {
        this.musicPlayPauseBtn.textContent = (activeOn && !isPaused) ? '⏸ ПАУЗА' : '▶ ИГРАТЬ';
        this.musicPlayPauseBtn.classList.toggle('is-active', activeOn && !isPaused);
      }
      if (this.musicOffChip) {
        this.musicOffChip.classList.toggle('is-active', !activeOn);
      }
      if (this._updateMusicSeekDisplay) {
        this._updateMusicSeekDisplay(true);
      }
      if (this.customPlaylistActions) {
        this.customPlaylistActions.style.display = this.isWallpaperEngine ? 'none' : 'flex';
      }
      if (this.togglePlaylistBtn) {
        this.togglePlaylistBtn.textContent = `СПИСОК (${this.customTracks.length})`;
        this.togglePlaylistBtn.classList.toggle('is-active', this.customPlaylistOpen);
      }
      if (this.customPlaylistDrawer) {
        this.customPlaylistDrawer.style.display = (!this.isWallpaperEngine && this.customPlaylistOpen) ? 'block' : 'none';
      }
      if (this.customPlaylistHint) {
        if (this.isWallpaperEngine) {
          this.customPlaylistHint.textContent = 'Wallpaper Engine не даёт читать локальные MP3 с диска — свой плейлист работает в версиях EXE, HTML и Android. В WE доступны 14 встроенных FM-треков.';
          this.customPlaylistHint.style.display = 'block';
        } else {
          this.customPlaylistHint.textContent = 'Выбери папку или аудиофайлы (.mp3, .wav, .ogg, .flac, .m4a).';
          this.customPlaylistHint.style.display = this.customTracks.length === 0 ? 'block' : 'none';
        }
      }
      if (!this.isWallpaperEngine && this.customPlaylistOpen) {
        this._renderCustomPlaylistDrawer();
      }
      if (this.sfxStateLabel) {
        this.sfxStateLabel.textContent = this.audio.sfxEnabled ? 'ВКЛ' : 'ВЫКЛ';
      }
      const sfxPct = String(Math.round((this.audio.sfxVolume ?? 1) * 100));
      if (this.sfxVolRange) this.sfxVolRange.value = sfxPct;
      if (this.sfxVolInput) this.sfxVolInput.value = sfxPct;
      if (this.sfxVolSliderBar) {
        this.sfxVolSliderBar.style.opacity = this.audio.sfxEnabled ? '1' : '0.48';
      }
      const volPct = String(Math.round((this.audio.musicVolume ?? 1) * 100));
      if (this.musicVolRange) this.musicVolRange.value = volPct;
      if (this.musicVolInput) this.musicVolInput.value = volPct;
      this.unifiedMusicBtns.forEach((b) => {
        const idx = parseInt(b.getAttribute('data-umusic'), 10);
        b.classList.toggle('is-active', fmOn && idx === this.audio.trackIndex);
      });
    };

    this.audio.onTrackAutoChange = () => {
      if (this._syncMusicUI) this._syncMusicUI();
      if (this._saveAudioPrefs) this._saveAudioPrefs();
    };

    this.musicSrcBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setMusicSource(btn.getAttribute('data-music-src') === 'custom' ? 'custom' : 'fm');
      });
    });

    if (this.pickMusicFolderBtn && this.customFolderInput) {
      this.pickMusicFolderBtn.addEventListener('click', () => {
        this.customFolderInput.value = '';
        this.customFolderInput.click();
      });
      this.customFolderInput.addEventListener('change', () => {
        this._loadCustomFileList(this.customFolderInput.files);
      });
    }

    if (this.pickMusicFilesBtn && this.customFilesInput) {
      this.pickMusicFilesBtn.addEventListener('click', () => {
        this.customFilesInput.value = '';
        this.customFilesInput.click();
      });
      this.customFilesInput.addEventListener('change', () => {
        this._loadCustomFileList(this.customFilesInput.files);
      });
    }

    if (this.togglePlaylistBtn) {
      this.togglePlaylistBtn.addEventListener('click', () => {
        this.customPlaylistOpen = !this.customPlaylistOpen;
        this._syncMusicUI();
      });
    }

    if (this.musicSeekRange) {
      const applySeekFromSlider = (commitAudio) => {
        const ratio = Math.max(0, Math.min(1, Number(this.musicSeekRange.value) / 1000));
        if (this.musicSource === 'custom') {
          if (this.customTracks.length === 0 || !this.customAudio) return;
          if (!this.customPlaying) {
            this.playCustomTrack(this.customTrackIndex);
          }
          const dur = (Number.isFinite(this.customAudio.duration) && this.customAudio.duration > 0)
            ? this.customAudio.duration
            : 0;
          if (dur > 0) {
            const targetSec = ratio * dur;
            if (this.musicTimeLabel) {
              this.musicTimeLabel.textContent = `${this._formatMusicTime(targetSec)} / ${this._formatMusicTime(dur)}`;
            }
            if (commitAudio) {
              try {
                this.customAudio.currentTime = Math.min(dur - 0.05, Math.max(0, targetSec));
              } catch (e) {}
            }
          }
        } else if (this.audio) {
          if (!this.wpMusicActive || !this.audio.musicEnabled) {
            this.setMusicTrack(this.audio.trackIndex);
          }
          if (typeof this.audio.seekTrackProgress === 'function') {
            this.audio.seekTrackProgress(ratio);
          }
          const info = typeof this.audio.getTrackTimeInfo === 'function'
            ? this.audio.getTrackTimeInfo()
            : { current: 0, duration: 0 };
          if (this.musicTimeLabel) {
            this.musicTimeLabel.textContent = `${this._formatMusicTime(info.current)} / ${this._formatMusicTime(info.duration)}`;
          }
        }
      };

      this.musicSeekRange.addEventListener('pointerdown', () => { this._isSeekingMusic = true; });
      this.musicSeekRange.addEventListener('mousedown', () => { this._isSeekingMusic = true; });
      this.musicSeekRange.addEventListener('touchstart', () => { this._isSeekingMusic = true; }, { passive: true });
      const endSeek = () => {
        if (!this._isSeekingMusic) return;
        this._isSeekingMusic = false;
        applySeekFromSlider(true);
      };
      window.addEventListener('pointerup', endSeek);
      window.addEventListener('mouseup', endSeek);
      window.addEventListener('touchend', endSeek);
      window.addEventListener('pointercancel', endSeek);
      this.musicSeekRange.addEventListener('input', () => {
        applySeekFromSlider(true);
      });
      this.musicSeekRange.addEventListener('change', () => {
        this._isSeekingMusic = false;
        applySeekFromSlider(true);
      });
    }

    if (this.musicModeBtn) {
      this.musicModeBtn.addEventListener('click', () => {
        const order = ['one', 'all', 'shuffle'];
        const next = order[(order.indexOf(this.audio.playMode) + 1) % order.length];
        this.audio.setPlayMode(next);
        this._syncMusicUI();
        this._saveAudioPrefs();
      });
    }

    if (this.musicPrevBtn) {
      this.musicPrevBtn.addEventListener('click', () => {
        if (this.musicSource === 'custom') {
          if (this.customTracks.length === 0) return;
          const prevIdx = (this.customTrackIndex - 1 + this.customTracks.length) % this.customTracks.length;
          this.playCustomTrack(prevIdx);
        } else {
          const prevIdx = (this.audio.trackIndex - 1 + TRACK_TITLES.length) % TRACK_TITLES.length;
          this.setMusicTrack(prevIdx);
        }
      });
    }

    if (this.musicNextBtn) {
      this.musicNextBtn.addEventListener('click', () => {
        if (this.musicSource === 'custom') {
          if (this.customTracks.length === 0) return;
          let nextIdx;
          if (this.audio.playMode === 'shuffle' && this.customTracks.length > 1) {
            nextIdx = this.customTrackIndex;
            while (nextIdx === this.customTrackIndex) {
              nextIdx = Math.floor(Math.random() * this.customTracks.length);
            }
          } else {
            nextIdx = (this.customTrackIndex + 1) % this.customTracks.length;
          }
          this.playCustomTrack(nextIdx);
        } else {
          let nextIdx;
          if (this.audio.playMode === 'shuffle' && TRACK_TITLES.length > 1) {
            nextIdx = this.audio.trackIndex;
            while (nextIdx === this.audio.trackIndex) {
              nextIdx = Math.floor(Math.random() * TRACK_TITLES.length);
            }
          } else {
            nextIdx = (this.audio.trackIndex + 1) % TRACK_TITLES.length;
          }
          this.setMusicTrack(nextIdx);
        }
      });
    }

    if (this.musicPlayPauseBtn) {
      this.musicPlayPauseBtn.addEventListener('click', () => {
        if (this.musicSource === 'custom') {
          if (this.customTracks.length === 0) return;
          if (!this.customPlaying) {
            this.playCustomTrack(this.customTrackIndex);
          } else if (this.customPaused) {
            this.customPaused = false;
            if (this.customAudio) this.customAudio.play().catch(() => {});
            this._syncMusicUI();
          } else {
            this.customPaused = true;
            if (this.customAudio) this.customAudio.pause();
            this._syncMusicUI();
          }
          return;
        }
        const musicOn = this.wpMusicActive && this.audio.musicEnabled;
        if (!musicOn) {
          this.setMusicTrack(this.audio.trackIndex);
        } else {
          this.audio.setPaused(!this.audio.isPaused);
          this._syncMusicUI();
        }
      });
    }

    if (this.sfxToggleBtn) {
      this.sfxToggleBtn.addEventListener('click', () => {
        const nextVal = !this.audio.sfxEnabled;
        this.setSfxEnabled(nextVal);
        if (nextVal) this.audio.playUiClick();
      });
    }

    if (this.sfxVolRange && this.sfxVolInput) {
      bindRangeNumberPair(this.sfxVolRange, this.sfxVolInput, 0, 100, false, (val) => {
        this.setSfxVolumePct(val);
      });
    }

    if (this.musicOffChip) {
      this.musicOffChip.addEventListener('click', () => {
        if (this.musicSource === 'custom') {
          this.stopCustomMusic();
        } else {
          this.setMusicTrack(-1);
        }
      });
    }

    this.unifiedMusicBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-umusic'), 10) || 0;
        this.setMusicSource('fm');
        this.setMusicTrack(idx);
      });
    });

    if (this.musicVolRange && this.musicVolInput) {
      bindRangeNumberPair(this.musicVolRange, this.musicVolInput, 0, 100, false, (val) => {
        this.setMusicVolumePct(val);
      });
    }

    if (restoreMusicActive) {
      this.wpMusicActive = true;
      this.audio.setMusicEnabled(true);
      this.audio.setTrack(this.audio.trackIndex, false);
      this.audio.startMusic();
    }

    this._syncMusicUI();
  }

  _extractTrackTitle(rawPath) {
    let base = String(rawPath || '').replace(/\\/g, '/').split('/').pop() || 'Трек';
    try { base = decodeURIComponent(base); } catch (e) {}
    return base.replace(/\.[^.]+$/, '') || base;
  }

  _isAudioFileName(name) {
    return /\.(mp3|wav|ogg|flac|m4a|aac|opus|webm)$/i.test(String(name || ''));
  }

  _clearCustomBlobUrls() {
    for (const tr of this.customTracks) {
      if (tr && tr.isBlob && tr.url) {
        try { URL.revokeObjectURL(tr.url); } catch (e) {}
      }
    }
  }

  _loadCustomFileList(fileList) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter(f => (f.type && f.type.startsWith('audio/')) || this._isAudioFileName(f.name));
    if (files.length === 0) return;
    files.sort((a, b) => a.name.localeCompare(b.name, 'ru', { numeric: true, sensitivity: 'base' }));
    this.stopCustomMusic();
    this._clearCustomBlobUrls();
    this.customTracks = files.map(f => ({
      name: this._extractTrackTitle(f.name),
      url: URL.createObjectURL(f),
      isBlob: true
    }));
    this.customTrackIndex = 0;
    this.musicSource = 'custom';
    this.customPlaylistOpen = true;
    this.playCustomTrack(0);
  }

  setWallpaperEngineMode(enabled) {
    const next = Boolean(enabled);
    if (this.isWallpaperEngine === next) return;
    this.isWallpaperEngine = next;
    if (this._syncMusicUI) this._syncMusicUI();
  }

  setWeCustomMusicUrls(urls) {
    const audioUrls = (urls || []).filter(u => this._isAudioFileName(u));
    audioUrls.sort((a, b) => this._extractTrackTitle(a).localeCompare(this._extractTrackTitle(b), 'ru', { numeric: true, sensitivity: 'base' }));
    const prevUrl = (this.customTracks[this.customTrackIndex] && this.customTracks[this.customTrackIndex].url) || '';
    this._clearCustomBlobUrls();
    this.customTracks = audioUrls.map(u => ({
      name: this._extractTrackTitle(u),
      url: u,
      isBlob: false
    }));
    if (this.customTracks.length === 0) {
      this.stopCustomMusic();
    } else {
      const sameIdx = this.customTracks.findIndex(t => t.url === prevUrl);
      this.customTrackIndex = sameIdx >= 0 ? sameIdx : 0;
    }
    if (this._syncMusicUI) this._syncMusicUI();
  }

  setMusicSource(src) {
    const next = src === 'custom' ? 'custom' : 'fm';
    if (this.musicSource === next) return;
    this.musicSource = next;
    if (next === 'custom') {
      if (this.wpMusicActive) {
        this.wpMusicActive = false;
        this.audio.stopMusic();
        if (this._saveAudioPrefs) this._saveAudioPrefs();
      }
    } else {
      this.stopCustomMusic();
    }
    if (this._syncMusicUI) this._syncMusicUI();
  }

  playCustomTrack(idx) {
    if (!this.customAudio || this.customTracks.length === 0) return;
    // Останавливаем FM-синт, чтобы не накладывались 2 источника
    if (this.wpMusicActive) {
      this.wpMusicActive = false;
      this.audio.stopMusic();
      if (this._saveAudioPrefs) this._saveAudioPrefs();
    }
    const clamped = ((Math.round(idx) % this.customTracks.length) + this.customTracks.length) % this.customTracks.length;
    this.customTrackIndex = clamped;
    this.customPlaying = true;
    this.customPaused = false;
    this.customAudio.src = this.customTracks[clamped].url;
    this.customAudio.volume = Math.max(0, Math.min(1, this.audio ? (this.audio.musicVolume ?? 1) : 1));
    this.customAudio.play().catch(() => {});
    if (this._syncMusicUI) this._syncMusicUI();
  }

  stopCustomMusic() {
    this.customPlaying = false;
    this.customPaused = false;
    if (this.customAudio) {
      try {
        this.customAudio.pause();
        this.customAudio.currentTime = 0;
      } catch (e) {}
    }
    if (this.musicProgressFill) this.musicProgressFill.style.width = '0%';
    if (this._syncMusicUI) this._syncMusicUI();
  }

  setCustomWallpaperPaused(paused) {
    if (!this.customAudio || !this.customPlaying || this.customPaused) return;
    if (paused) {
      this.customAudio.pause();
    } else {
      this.customAudio.play().catch(() => {});
    }
  }

  setMusicTrack(idx) {
    if (!this.audio) return;
    if (idx < 0) {
      this.wpMusicActive = false;
      this.audio.stopMusic();
    } else {
      this.stopCustomMusic();
      this.musicSource = 'fm';
      const clamped = Math.max(0, Math.min(TRACK_TITLES.length - 1, Math.round(idx)));
      this.audio.setMusicEnabled(true);
      this.wpMusicActive = true;
      this.audio.setTrack(clamped, true);
      this.audio.startMusic();
    }
    if (this._syncMusicUI) this._syncMusicUI();
    if (this._saveAudioPrefs) this._saveAudioPrefs();
  }

  setMusicVolumePct(pct) {
    if (!this.audio) return;
    const clamped = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (!Number.isFinite(clamped)) return;
    this.audio.setMusicVolume(clamped / 100);
    if (this.customAudio) {
      this.customAudio.volume = clamped / 100;
    }
    if (this._syncMusicUI) this._syncMusicUI();
    if (this._saveAudioPrefs) this._saveAudioPrefs();
  }

  setSfxEnabled(flag) {
    if (!this.audio) return;
    this.audio.setSfxEnabled(Boolean(flag));
    if (this._syncMusicUI) this._syncMusicUI();
    if (this._saveAudioPrefs) this._saveAudioPrefs();
  }

  setSfxVolumePct(pct) {
    if (!this.audio) return;
    const clamped = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (!Number.isFinite(clamped)) return;
    this.audio.setSfxVolume(clamped / 100);
    if (this._syncMusicUI) this._syncMusicUI();
    if (this._saveAudioPrefs) this._saveAudioPrefs();
  }

  _pctToCount(pct, maxAbs) {
    const p = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (!Number.isFinite(p) || p <= 0) return 0;
    return Math.max(1, Math.round((p / 100) * maxAbs));
  }

  setPedDensityPct(pct) {
    const p = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (!Number.isFinite(p)) return;
    this.pedDensityPct = p;
    this.maxPeds = this._pctToCount(p, 110);
    const peds = this.people.filter(x => x.kind === 'ped');
    while (peds.length > this.maxPeds) {
      const victim = peds.pop();
      const idx = this.people.indexOf(victim);
      if (idx !== -1) this.people.splice(idx, 1);
    }
    this._syncEnvUI();
    this._savePrefs();
  }

  setSmokerDensityPct(pct) {
    const p = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (!Number.isFinite(p)) return;
    this.smokerDensityPct = p;
    this.smokerCount = this._pctToCount(p, 55);
    const smokers = this.people.filter(x => x.kind === 'smoker');
    if (this.smokerCount === 0) {
      this.people = this.people.filter(x => x.kind !== 'smoker');
    } else if (smokers.length > this.smokerCount) {
      for (let k = smokers.length - 1; k >= this.smokerCount; k--) {
        const idx = this.people.indexOf(smokers[k]);
        if (idx !== -1) this.people.splice(idx, 1);
      }
    } else if (smokers.length < this.smokerCount) {
      this.nextSmokeEventTimer = Math.min(this.nextSmokeEventTimer || 0, 0.4);
    }
    this._syncEnvUI();
    this._savePrefs();
  }

  setCarDensityPct(pct) {
    const p = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (!Number.isFinite(p)) return;
    this.carDensityPct = p;
    this.maxCarsPerDir = this._pctToCount(p, 20);
    for (const d of [-1, 1]) {
      const laneCars = this.cars.filter(c => c.dir === d);
      while (laneCars.length > this.maxCarsPerDir) {
        const victim = laneCars.pop();
        const idx = this.cars.indexOf(victim);
        if (idx !== -1) this.cars.splice(idx, 1);
      }
    }
    if (this.maxCarsPerDir === 0) {
      this.sideCars = [];
      this.distantCars = [];
    }
    this._syncEnvUI();
    this._savePrefs();
  }

  setRiderDensityPct(pct) {
    const p = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (!Number.isFinite(p)) return;
    this.riderDensityPct = p;
    this.maxRiders = this._pctToCount(p, 28);
    const riders = this.people.filter(x => x.isRider);
    while (riders.length > this.maxRiders) {
      const victim = riders.pop();
      const idx = this.people.indexOf(victim);
      if (idx !== -1) this.people.splice(idx, 1);
    }
    this._syncEnvUI();
    this._savePrefs();
  }

  setMaxPeds(val) {
    this.setPedDensityPct(Math.round((Math.max(0, Math.min(110, Number(val))) / 110) * 100));
  }

  setSmokerCount(val) {
    this.setSmokerDensityPct(Math.round((Math.max(0, Math.min(55, Number(val))) / 55) * 100));
  }

  setMaxCarsPerDir(val) {
    this.setCarDensityPct(Math.round((Math.max(0, Math.min(20, Number(val))) / 20) * 100));
  }

  setMaxRiders(val) {
    this.setRiderDensityPct(Math.round((Math.max(0, Math.min(28, Number(val))) / 28) * 100));
  }

  _loadPrefs() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (Number.isInteger(p.aspectIdx) && p.aspectIdx >= 0 && p.aspectIdx < ASPECT_MODES.length) {
        this.aspectIdx = p.aspectIdx;
      }
      if (typeof p.autoAspect === 'boolean') {
        this.autoAspect = p.autoAspect;
      }
      if (Number.isFinite(p.cameraZoom)) {
        this.cameraZoom = Math.max(75, Math.min(140, Math.round(p.cameraZoom)));
      }
      if (Number.isFinite(p.uiScalePct)) {
        this.uiScalePct = Math.max(75, Math.min(160, Math.round(p.uiScalePct)));
      }
      if (Number.isFinite(p.bottomOffsetPct)) {
        this.bottomOffsetPct = Math.max(0, Math.min(10, Math.round(p.bottomOffsetPct * 10) / 10));
      }
      if (Number.isFinite(p.bgDimPct)) {
        this.bgDimPct = Math.max(0, Math.min(80, Math.round(p.bgDimPct)));
      }
      if (Number.isInteger(p.seasonIdx) && p.seasonIdx >= 0 && p.seasonIdx < SEASONS.length) {
        this.seasonIdx = p.seasonIdx;
      }
      if (typeof p.isNight === 'boolean') this.isNight = p.isNight;
      if (typeof p.seasonAuto === 'boolean' || typeof p.dayTimeAuto === 'boolean' || typeof p.weatherAuto === 'boolean') {
        this.locationMode = p.locationMode === 'custom' ? 'custom' : 'mpei';
        this.seasonAuto = Boolean(p.seasonAuto);
        this.dayTimeAuto = Boolean(p.dayTimeAuto);
        this.weatherAuto = Boolean(p.weatherAuto);
        this._syncLegacyTimeMode();
      } else {
        // Миграция со старого единого timeMode
        if (p.timeMode === 'realistic' || p.timeMode === 'realistic_mpei') {
          this.locationMode = 'mpei';
          this.seasonAuto = true;
          this.dayTimeAuto = true;
          this.weatherAuto = true;
        } else if (p.timeMode === 'realistic_custom') {
          this.locationMode = 'custom';
          this.seasonAuto = true;
          this.dayTimeAuto = true;
          this.weatherAuto = true;
        } else if (p.timeMode === 'auto') {
          this.locationMode = 'mpei';
          this.seasonAuto = false;
          this.dayTimeAuto = true;
          this.weatherAuto = false;
        } else {
          this.locationMode = 'mpei';
          this.seasonAuto = false;
          this.dayTimeAuto = false;
          this.weatherAuto = false;
        }
        this._syncLegacyTimeMode();
      }
      if (typeof p.weatherType === 'string' && WEATHER_MODES.some(w => w.id === p.weatherType)) {
        this.weatherType = p.weatherType;
      } else if (typeof p.isPrecip === 'boolean' && p.isPrecip) {
        this.weatherType = SEASONS[this.seasonIdx].id === 'winter' ? 'snow' : 'rain';
      }
      if (Number.isFinite(p.customLat)) this.customLat = Math.max(-90, Math.min(90, Math.round(p.customLat * 1000) / 1000));
      if (Number.isFinite(p.customLon)) this.customLon = Math.max(-180, Math.min(180, Math.round(p.customLon * 1000) / 1000));
      if (typeof p.showClockTemp === 'boolean') this.showClockTemp = p.showClockTemp;
      if (typeof p.dynamicRhythm === 'boolean') this.dynamicRhythm = p.dynamicRhythm;
      if (typeof p.crtEnabled === 'boolean') this.crtEnabled = p.crtEnabled;
      if (Number.isFinite(p.pedDensityPct)) {
        this.pedDensityPct = Math.max(0, Math.min(100, Math.round(p.pedDensityPct)));
      } else if (Number.isFinite(p.maxPeds)) {
        this.pedDensityPct = Math.max(0, Math.min(100, Math.round((p.maxPeds / 60) * 100)));
      }
      if (Number.isFinite(p.smokerDensityPct)) {
        this.smokerDensityPct = Math.max(0, Math.min(100, Math.round(p.smokerDensityPct)));
      } else if (Number.isFinite(p.smokerCount)) {
        this.smokerDensityPct = Math.max(0, Math.min(100, Math.round((p.smokerCount / 30) * 100)));
      }
      if (Number.isFinite(p.carDensityPct)) {
        this.carDensityPct = Math.max(0, Math.min(100, Math.round(p.carDensityPct)));
      } else if (Number.isFinite(p.maxCarsPerDir)) {
        this.carDensityPct = Math.max(0, Math.min(100, Math.round((p.maxCarsPerDir / 20) * 100)));
      }
      if (Number.isFinite(p.riderDensityPct)) {
        this.riderDensityPct = Math.max(0, Math.min(100, Math.round(p.riderDensityPct)));
      } else if (Number.isFinite(p.maxRiders)) {
        this.riderDensityPct = Math.max(0, Math.min(100, Math.round((p.maxRiders / 15) * 100)));
      }
      this.maxPeds = this._pctToCount(this.pedDensityPct, 110);
      this.smokerCount = this._pctToCount(this.smokerDensityPct, 55);
      this.maxCarsPerDir = this._pctToCount(this.carDensityPct, 20);
      this.maxRiders = this._pctToCount(this.riderDensityPct, 28);
    } catch (e) {}
  }

  _savePrefs() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        aspectIdx: this.aspectIdx,
        autoAspect: this.autoAspect,
        cameraZoom: this.cameraZoom,
        uiScalePct: this.uiScalePct,
        bottomOffsetPct: this.bottomOffsetPct,
        bgDimPct: this.bgDimPct,
        seasonIdx: this.seasonIdx,
        isNight: this.isNight,
        locationMode: this.locationMode,
        seasonAuto: this.seasonAuto,
        dayTimeAuto: this.dayTimeAuto,
        weatherAuto: this.weatherAuto,
        timeMode: this.timeMode,
        weatherType: this.weatherType,
        isPrecip: this.isPrecip,
        customLat: this.customLat,
        customLon: this.customLon,
        showClockTemp: this.showClockTemp,
        dynamicRhythm: this.dynamicRhythm,
        crtEnabled: this.crtEnabled,
        pedDensityPct: this.pedDensityPct,
        smokerDensityPct: this.smokerDensityPct,
        carDensityPct: this.carDensityPct,
        riderDensityPct: this.riderDensityPct,
        maxPeds: this.maxPeds,
        smokerCount: this.smokerCount,
        maxCarsPerDir: this.maxCarsPerDir,
        maxRiders: this.maxRiders
      }));
    } catch (e) {}
  }

  _syncLegacyTimeMode() {
    if (this.seasonAuto || this.weatherAuto) {
      this.timeMode = this.locationMode === 'custom' ? 'realistic_custom' : 'realistic_mpei';
    } else if (this.dayTimeAuto) {
      this.timeMode = this.locationMode === 'custom' ? 'realistic_custom' : 'auto';
    } else {
      this.timeMode = 'manual';
    }
  }

  isRealisticMode() {
    return Boolean(this.seasonAuto || this.dayTimeAuto || this.weatherAuto);
  }

  needsOpenMeteo() {
    return this.isRealisticMode();
  }

  get isRain() {
    return this.weatherType === 'rain' || this.weatherType === 'storm';
  }

  get isFog() {
    return this.weatherType === 'fog';
  }

  get isBlizzard() {
    return this.weatherType === 'blizzard';
  }

  get isSnow() {
    return this.weatherType === 'snow' || this.weatherType === 'blizzard';
  }

  get isStorm() {
    return this.weatherType === 'storm';
  }

  get isOvercast() {
    return this.weatherType === 'overcast' || this.isFog || this.isRain || this.isSnow;
  }

  get isPrecip() {
    return this.isRain || this.isSnow;
  }

  set isPrecip(flag) {
    this.weatherType = flag ? (this.season === 'winter' ? 'snow' : 'rain') : 'clear';
  }

  getCloudDensity() {
    if (this.isFog) {
      if (this.weatherAuto && Number.isFinite(this.realCloudCover)) {
        return Math.max(0.35, Math.min(0.65, this.realCloudCover / 100));
      }
      return 0.52;
    }
    if (this.weatherAuto && Number.isFinite(this.realCloudCover)) {
      const raw = this.realCloudCover / 100;
      if (this.isOvercast) {
        return Math.max(0.86, Math.min(1.0, raw));
      }
      if (this.weatherType === 'cloudy') {
        return Math.max(0.45, Math.min(0.78, raw));
      }
      if (this.realCloudCover < 8) return 0;
      return Math.max(0.12, Math.min(0.35, raw));
    }
    if (this.weatherType === 'clear') return 0.34;
    if (this.weatherType === 'cloudy') return 0.68;
    return 1.0;
  }

  getActiveCoords() {
    if (this.locationMode === 'custom') {
      return { lat: this.customLat, lon: this.customLon };
    }
    return MPEI_COORDS;
  }

  getLocationDate() {
    if (this.isRealisticMode()) {
      const coords = this.getActiveCoords();
      const offsetSec = Number.isFinite(this.realUtcOffsetSec)
        ? this.realUtcOffsetSec
        : (this.locationMode === 'custom' ? Math.round(coords.lon / 15) * 3600 : 10800);
      const d = new Date(Date.now() + offsetSec * 1000);
      return {
        month: d.getUTCMonth(),
        dayOfWeek: d.getUTCDay(),
        hours: d.getUTCHours(),
        minutes: d.getUTCMinutes(),
        seconds: d.getUTCSeconds()
      };
    }
    const d = new Date();
    return {
      month: d.getMonth(),
      dayOfWeek: d.getDay(),
      hours: d.getHours(),
      minutes: d.getMinutes(),
      seconds: d.getSeconds()
    };
  }

  _interpDayCurve(pts, mins) {
    const m = ((mins % 1440) + 1440) % 1440;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      let aM = a[0], bM = b[0];
      let cur = m;
      if (bM <= aM) {
        bM += 1440;
        if (cur < aM) cur += 1440;
      }
      if (cur >= aM && cur <= bM) {
        const t = bM === aM ? 0 : (cur - aM) / (bM - aM);
        // Мягкая S-кривая (smoothstep) для плавных переходов без резких изломов
        const s = t * t * (3 - 2 * t);
        return a[1] + (b[1] - a[1]) * s;
      }
    }
    return 1.0;
  }

  getLivingRhythm(forceRecalc = false) {
    if (!this.dynamicRhythm) {
      return {
        enabled: false,
        pedMult: 1.0,
        carMult: 1.0,
        smokerMult: 1.0,
        riderMult: 1.0,
        maxRovers: 1,
        roverIntervalScale: 1.0,
        courierChance: 0.09,
        allowBus: true,
        allowTram: true,
        nightSweeperOnly: false,
        mpeiWingLitRatio: 0.72,
        mpeiPorticoLitRatio: 1.0,
        mpeiAudLitRatio: 0.72,
        wingSilMax: 5,
        porticoSilMax: 3,
        porticoSilInterval: 1.0,
        resLitRatio: this.isNight ? 0.15 : 0.50,
        shopLitRatio: this.isNight ? 0.0 : 0.80,
        archEnterBias: this.isNight ? 0.0 : 1.0,
        archExitBias: this.isNight ? 0.0 : 1.0,
        mpeiOpen: !this.isNight,
        isQuietNight: false,
        pedSpeedBoost: 1.0,
        allowCartGroup: !this.isNight,
        allowPinkGirl: !this.isNight,
        isDeepNight: false,
        isSunday: false
      };
    }

    let mins, dayOfWeek;
    if (!this.dayTimeAuto) {
      // Ручной выбор День/Ночь: фиксированный дневной (13:20) или тихий ночной профиль (02:30, без автобусов/трамваев)
      dayOfWeek = 3; // типовой будний день (среда)
      mins = this.isNight ? (2 * 60 + 30) : (13 * 60 + 20);
    } else {
      const loc = this.getLocationDate();
      dayOfWeek = loc.dayOfWeek;
      mins = loc.hours * 60 + loc.minutes;
    }

    const cacheKey = `${this.dayTimeAuto ? 'A' : 'M'}_${this.isNight ? 1 : 0}_${dayOfWeek}_${mins}`;
    if (!forceRecalc && this._rhythmCache && this._rhythmCacheKey === cacheKey) {
      return this._rhythmCache;
    }

    const isSunday = dayOfWeek === 0;
    const isSaturday = dayOfWeek === 6;
    const isWeekend = isSunday || isSaturday;
    const isDeepNight = mins >= 30 && mins < 350; // 00:30 – 05:50
    const isQuietNight = isDeepNight || mins < 360 || mins >= 1380; // 23:00 – 06:00 (тихая ночь: макс 1–2 человека и 1–2 машины)

    // 1. Точное расписание общественного транспорта (будни и выходные)
    // Будни: автобусы 05:51–01:53, трамваи 05:53–01:17
    // Выходные: автобусы 05:51–02:05, трамваи 07:11–01:41
    const allowBus = isWeekend
      ? (mins >= 5 * 60 + 51 || mins <= 2 * 60 + 5)
      : (mins >= 5 * 60 + 51 || mins <= 1 * 60 + 53);
    const allowTram = isWeekend
      ? (mins >= 7 * 60 + 11 || mins <= 1 * 60 + 41)
      : (mins >= 5 * 60 + 53 || mins <= 1 * 60 + 17);
    const nightSweeperOnly = !allowTram;

    // 2. Расписание пар МЭИ (будни = 1.0, суббота = 0.55, воскресенье = 0)
    const classes = [
      { start: 9 * 60 + 20,  end: 10 * 60 + 50, w: 1.00 },
      { start: 11 * 60 + 10, end: 12 * 60 + 45, w: 1.00 },
      { start: 13 * 60 + 45, end: 15 * 60 + 20, w: 0.95 },
      { start: 15 * 60 + 35, end: 17 * 60 + 10, w: 0.85 },
      { start: 17 * 60 + 20, end: 18 * 60 + 50, w: 0.52 },
      { start: 18 * 60 + 55, end: 20 * 60 + 25, w: 0.30 },
      { start: 20 * 60 + 30, end: 22 * 60 + 0,  w: 0.22 }
    ];

    let rushIn = 0;      // за 20 мин до пары и 5 мин после начала
    let rushOut = 0;     // за 10 мин до конца пары и на перемене
    let inClassCalm = 0; // спокойное время во время пары
    let lunchBreak = 0;  // большой обеденный перерыв 12:45–13:45

    if (!isSunday) {
      const satFactor = isSaturday ? 0.55 : 1.0;
      for (let i = 0; i < classes.length; i++) {
        const cl = classes[i];
        // В субботу вечерние пары (6 и 7) почти отсутствуют
        const w = cl.w * (isSaturday && i >= 5 ? 0.12 : satFactor);

        // Приход на пару: start-20 .. start+5 (пик за 6 мин до начала)
        if (mins >= cl.start - 20 && mins <= cl.start + 5) {
          const peak = cl.start - 6;
          const span = mins <= peak ? 14 : 11;
          const v = Math.max(0, 1 - Math.abs(mins - peak) / span);
          rushIn = Math.max(rushIn, v * w);
        }
        // Выход с пары: end-10 .. end+12 (пик на end+1)
        if (mins >= cl.end - 10 && mins <= cl.end + 12) {
          const peak = cl.end + 1;
          const span = 11;
          const v = Math.max(0, 1 - Math.abs(mins - peak) / span);
          rushOut = Math.max(rushOut, v * w);
        }
        // Во время самой пары: start+6 .. end-11
        if (mins > cl.start + 5 && mins < cl.end - 10) {
          inClassCalm = Math.max(inClassCalm, w);
        }
      }
      // Большой обеденный перерыв 12:45 – 13:45
      if (mins >= 12 * 60 + 40 && mins <= 13 * 60 + 45) {
        const center = 13 * 60 + 12;
        const v = Math.max(0.35, 1 - Math.abs(mins - center) / 40);
        lunchBreak = v * satFactor;
      }
    }

    // 3. Базовая процентная кривая машин (0.0..1.0 от ползунка: 100% в вечерний час пик, ~65% днём, ~11% ночью)
    let carMult = this._interpDayCurve([
      [0,        0.18],
      [120,      0.12],
      [270,      0.11],
      [360,      0.28],
      [450,      0.62],
      [525,      0.92], // 08:45 утренний час пик
      [630,      0.65],
      [840,      0.65],
      [1000,     0.78],
      [1095,     1.00], // 18:15 вечерний час пик (100% от ползунка)
      [1200,     0.64],
      [1320,     0.38],
      [1410,     0.22]
    ], mins);
    if (isWeekend && mins >= 390 && mins <= 660) {
      carMult *= 0.78;
    } else if (isSunday && mins > 660 && mins < 1200) {
      carMult *= 0.86;
    }
    carMult = Math.max(0.08, Math.min(1.0, carMult));

    // 4. Пешеходы: процентная кривая (0.0..1.0 от ползунка: 100% на переменах/обеде, ~55-60% во время пары, ~10% ночью)
    let pedBase = this._interpDayCurve([
      [0,        0.14],
      [120,      0.10],
      [270,      0.09],
      [360,      0.18],
      [450,      0.40],
      [540,      0.64],
      [780,      0.66],
      [1050,     0.64],
      [1170,     0.50],
      [1290,     0.32],
      [1380,     0.18]
    ], mins);
    let pedMult = pedBase;
    if (isSunday) {
      // В воскресенье спокойный городской выходной (без студенческих волн)
      if (mins >= 480 && mins <= 1260) pedMult = pedBase * 0.74;
    } else {
      pedMult = pedBase
        + rushIn * 0.38
        + rushOut * 0.34
        + lunchBreak * 0.28
        - inClassCalm * 0.12;
    }
    pedMult = Math.max(0.08, Math.min(1.0, pedMult));

    // 5. Курящие (0.0..1.0 от ползунка): корпус МЭИ открыт 08:00–22:00; пик на дневных переменах/обеде, мало вечером (<=20%), 0 ночью
    let smokerMult = 0;
    if (mins >= 470 && mins <= 1330) {
      const isEveningHomeRush = mins >= 1020 && mins <= 1170; // 17:00–19:30 все спешат домой
      if (isSunday) {
        smokerMult = (mins >= 570 && mins <= 1140) ? 0.12 : 0;
      } else {
        const dayCurve = this._interpDayCurve([
          [470,  0.0],
          [530,  0.48], // перед 1-й парой
          [600,  0.30],
          [800,  0.40],
          [980,  0.32],
          [1040, 0.16], // 17:20 вечер — мало курящих
          [1140, 0.13],
          [1240, 0.11],
          [1330, 0.0]
        ], mins);
        const breakBoost = isEveningHomeRush
          ? (rushOut * 0.10)
          : (rushOut * 0.56 + lunchBreak * 0.62 + rushIn * 0.24);
        smokerMult = Math.max(0, (dayCurve + breakBoost - inClassCalm * 0.10) * (isSaturday ? 0.55 : 1.0));
        if (isEveningHomeRush) smokerMult = Math.min(smokerMult, 0.20);
        smokerMult = Math.min(1.0, smokerMult);
      }
    }

    // 6. Вело и самокаты (0.0..1.0 от ползунка: ночью почти нет, 100% в тёплый дневной/вечерний пик)
    const riderMult = Math.max(0, Math.min(1.0, this._interpDayCurve([
      [0,    0.08],
      [120,  0.0],
      [360,  0.12],
      [510,  0.68],
      [780,  0.90],
      [1080, 1.00],
      [1260, 0.52],
      [1380, 0.16]
    ], mins)));

    // 7. Роботы-доставщики Яндекса: 0 глубокой ночью, до 2 в обед и ужин
    let maxRovers = 1;
    let roverIntervalScale = 1.0;
    if (mins < 390 || mins >= 1410) {
      // 23:30 – 06:30 роботов 0
      maxRovers = 0;
      roverIntervalScale = 2.0;
    } else if ((mins >= 690 && mins <= 930) || (mins >= 1050 && mins <= 1290)) {
      // 11:30–15:30 (обеды) и 17:30–21:30 (ужины) — до 2 роботов, выезжают почаще
      maxRovers = 2;
      roverIntervalScale = 0.65;
    } else if (mins >= 1290) {
      maxRovers = 1;
      roverIntervalScale = 1.55;
    } else {
      maxRovers = 1;
      roverIntervalScale = 1.15;
    }

    // 7б. Курьеры-люди на электровелосипедах (доля в потоке: 1–2% ночью, пики в обед 11:30–15:30 и ужин 17:30–22:00)
    const courierChance = this._interpDayCurve([
      [0,    0.03],
      [90,   0.015], // 01:30
      [240,  0.01],  // 04:00 редкий ночной курьер
      [420,  0.02],  // 07:00
      [510,  0.06],  // 08:30 утро
      [660,  0.08],  // 11:00
      [780,  0.14],  // 13:00 обеденный пик
      [930,  0.12],  // 15:30
      [1005, 0.09],  // 16:45 между пиками
      [1140, 0.16],  // 19:00 вечерний пик ужинов
      [1290, 0.14],  // 21:30
      [1350, 0.05],  // 22:30 спад
      [1420, 0.03]   // 23:40
    ], mins);

    // 8. Окна и силуэты МЭИ (главный корпус работает с 08:00 до 22:00):
    // В нерабочее время (22:15 – 07:45): крылья и угловые аудитории 0%, силуэтов 0, симметричный дежурный свет во всех 5 центральных окнах портика на каждом этаже!
    // В воскресенье днём (08:00–22:00): работают сотрудники, часть аудиторий горит (~24%), основная жизнь и свет — в центральной части!
    let mpeiWingLitRatio, mpeiPorticoLitRatio, mpeiAudLitRatio, wingSilMax, porticoSilMax;
    if (mins < 465 || mins >= 1335) {
      // 22:15 – 07:45: МЭИ закрыт — симметричный дежурный свет в 5 центральных окнах портика, 0 силуэтов
      mpeiWingLitRatio = 0.0;
      mpeiAudLitRatio = 0.0;
      mpeiPorticoLitRatio = 1.0;
      wingSilMax = 0;
      porticoSilMax = 0;
    } else if (isSunday) {
      // Воскресенье (08:00–22:00): сотрудники работают днём и вечером преимущественно в центральной части + часть аудиторий
      const workCurve = this._interpDayCurve([
        [465,  0.0],  // 07:45 открытие
        [510,  0.50], // 08:30
        [660,  1.0],  // 11:00
        [1050, 0.90], // 17:30
        [1200, 0.55], // 20:00
        [1315, 0.25], // 21:55 до 22:00
        [1335, 0.0]   // 22:15 закрыто
      ], mins);
      mpeiPorticoLitRatio = 1.0;
      mpeiWingLitRatio = 0.24 * workCurve;
      mpeiAudLitRatio = 0.20 * workCurve;
      wingSilMax = workCurve > 0.45 ? 1 : 0;
      porticoSilMax = workCurve > 0.20 ? 2 : 0;
    } else {
      const satLight = isSaturday ? 0.62 : 1.0;
      mpeiWingLitRatio = this._interpDayCurve([
        [465,  0.0],  // 07:45 открывается корпус
        [485,  0.26], // 08:05 начало работы МЭИ
        [555,  0.84], // 09:15 к 1-й паре
        [960,  0.86], // 16:00 разгар учебного дня
        [1040, 0.68], // 17:20 (5-я пара)
        [1140, 0.42], // 19:00 (вечерники)
        [1260, 0.26], // 21:00 (последняя пара до 22:00)
        [1315, 0.18], // 21:55 окончание последней пары
        [1335, 0.0]   // 22:15 корпус закрыт
      ], mins) * satLight;
      if (isSaturday && mins > 1080) mpeiWingLitRatio *= 0.35;

      mpeiAudLitRatio = Math.min(0.90, mpeiWingLitRatio * 1.02);
      mpeiPorticoLitRatio = 1.0;

      if (mins < 480 || mins > 1320) {
        wingSilMax = 0;
        porticoSilMax = 0;
      } else if (mins >= 530 && mins <= 1050) {
        wingSilMax = isSaturday ? 3 : 5;
        porticoSilMax = isSaturday ? 2 : (rushIn > 0.25 || rushOut > 0.25 || lunchBreak > 0.25 ? 4 : 3);
      } else {
        wingSilMax = isSaturday ? 1 : 2;
        porticoSilMax = isSaturday ? 1 : 2;
      }
    }

    // 9. Жилые дома (ЖК «Лефортово Парк» и дом № 19) и витрины 1-го этажа
    // Ночью в жилых домах горит в ~3 раза меньше окон, а 1-е этажи (магазины) не горят
    const resLitRatio = this._interpDayCurve([
      [0,    0.09],
      [90,   0.05],
      [270,  0.04],
      [390,  0.18],
      [480,  0.42],
      [600,  0.26],
      [960,  0.32],
      [1080, 0.56], // 18:00 возвращаются домой
      [1230, 0.62], // 20:30 пик домашнего уюта
      [1320, 0.24], // 22:00
      [1380, 0.14], // 23:00
      [1420, 0.10]
    ], mins);
    const shopLitRatio = (!this.isNight && mins >= 480 && mins < 1320) ? 0.84 : 0.0; // Магазины 1-го этажа ночью выключены

    // 10. Поток в арки / из арок МЭИ и скорость бегущих к началу пары (корпус открыт строго 08:00–22:00)
    const mpeiOpen = mins >= 480 && mins < 1320; // МЭИ работает с 08:00 до 22:00
    let archEnterBias = 1.0;
    let archExitBias = 1.0;
    let pedSpeedBoost = 1.0;
    if (!mpeiOpen) {
      // После закрытия МЭИ (22:00–08:00) люди не заходят в корпус и не выходят из него
      archEnterBias = 0.0;
      archExitBias = 0.0;
    } else if (isSunday) {
      archEnterBias = 0.28;
      archExitBias = 0.28;
    } else {
      archEnterBias = Math.min(2.10, 0.75 + rushIn * 1.15 + lunchBreak * 0.85 - inClassCalm * 0.25);
      archExitBias = Math.min(2.15, 0.75 + rushOut * 1.20 + lunchBreak * 0.95 - inClassCalm * 0.25);
      pedSpeedBoost = 1.0 + rushIn * 0.18 + rushOut * 0.08 + lunchBreak * 0.06;
    }

    const allowPinkGirl = mpeiOpen;
    const allowCartGroup = !isSunday && mpeiOpen;

    this._rhythmCache = {
      enabled: true,
      mins,
      dayOfWeek,
      mpeiOpen,
      isQuietNight,
      pedMult,
      carMult,
      smokerMult,
      riderMult,
      maxRovers,
      roverIntervalScale,
      courierChance,
      allowBus,
      allowTram,
      nightSweeperOnly,
      mpeiWingLitRatio,
      mpeiPorticoLitRatio,
      mpeiAudLitRatio,
      wingSilMax,
      porticoSilMax,
      porticoSilInterval: (rushIn > 0.25 || rushOut > 0.25 || lunchBreak > 0.25) ? 0.65 : 1.0,
      resLitRatio,
      shopLitRatio,
      archEnterBias,
      archExitBias,
      pedSpeedBoost,
      allowCartGroup,
      allowPinkGirl,
      isDeepNight,
      isSunday
    };
    this._rhythmCacheKey = cacheKey;
    return this._rhythmCache;
  }

  _getEffectiveMaxPeds() {
    if (this.maxPeds <= 0) return 0;
    const r = this.getLivingRhythm();
    if (!r.enabled) return this.maxPeds;
    if (r.isQuietNight) {
      // Тихой ночью на сцене максимум 1–2 человека
      return Math.min(this.maxPeds, 2);
    }
    const minFloor = Math.min(this.maxPeds, 2);
    return Math.min(this.maxPeds, Math.max(minFloor, Math.round(this.maxPeds * r.pedMult)));
  }

  _getEffectiveMaxCars() {
    if (this.maxCarsPerDir <= 0) return 0;
    const r = this.getLivingRhythm();
    if (!r.enabled) return this.maxCarsPerDir;
    if (r.isQuietNight) {
      // Тихой ночью максимум 1–2 машины на всей сцене
      return Math.min(this.maxCarsPerDir, 1);
    }
    const minFloor = Math.min(this.maxCarsPerDir, 1);
    return Math.min(this.maxCarsPerDir, Math.max(minFloor, Math.round(this.maxCarsPerDir * r.carMult)));
  }

  _getEffectiveSmokerCount() {
    if (this.smokerCount <= 0) return 0;
    const r = this.getLivingRhythm();
    if (!r.enabled) return this.smokerCount;
    if (r.smokerMult <= 0.02) return 0;
    return Math.min(this.smokerCount, Math.max(2, Math.round(this.smokerCount * r.smokerMult)));
  }

  _getEffectiveMaxRiders() {
    if (this.maxRiders <= 0 || this.season === 'winter') return 0;
    const r = this.getLivingRhythm();
    if (!r.enabled) return this.maxRiders;
    if (r.riderMult <= 0.04) return 0;
    return Math.min(this.maxRiders, Math.max(1, Math.round(this.maxRiders * r.riderMult)));
  }

  _applyInitialWindowsForRhythm() {
    const r = this.getLivingRhythm(true);
    if (this.wingWindows) {
      for (let i = 0; i < this.wingWindows.length; i++) {
        const w = this.wingWindows[i];
        w.pendingOff = false;
        w.lit = Math.random() < r.mpeiWingLitRatio;
        if (!w.lit || r.wingSilMax === 0) w.guest = null;
      }
    }
    if (this.porticoWindows) {
      // Все 5 центральных окон портика на каждом этаже горят симметрично (x = 237, 275, 313, 351, 389)
      const targetLit = Math.round(this.porticoWindows.length * r.mpeiPorticoLitRatio);
      for (let i = 0; i < this.porticoWindows.length; i++) {
        this.porticoWindows[i].lit = i < targetLit;
      }
    }
    if (this.auditoriumRows) {
      for (let i = 0; i < this.auditoriumRows.length; i++) {
        this.auditoriumRows[i].lit = Math.random() < r.mpeiAudLitRatio;
      }
    }
    if (this.sideRisalitLit) {
      const p = r.mpeiWingLitRatio;
      this.sideRisalitLit = p <= 0.05
        ? [false, false, false, false]
        : [
          Math.random() < Math.min(0.9, p + 0.15),
          Math.random() < Math.min(0.9, p + 0.15),
          Math.random() < Math.min(0.9, p + 0.25),
          Math.random() < Math.min(0.9, p + 0.15)
        ];
    }
    if (this.distantWhiteWindows) {
      for (let i = 0; i < this.distantWhiteWindows.length; i++) {
        const w = this.distantWhiteWindows[i];
        const isShop = w.kind === 'shop' || w.kind === 'house19_shop';
        w.lit = Math.random() < (isShop ? r.shopLitRatio : r.resLitRatio);
      }
    }
    if (r.porticoSilMax === 0 && this.silhouettes) {
      this.silhouettes.length = 0;
    }
    this._facadeLayerDirty = true;
  }

  _computeCalendarSeasonIdx(month, lat = MPEI_COORDS.lat) {
    // Для Южного полушария (например, Австралия, lat < 0) сезоны зеркально инвертируются
    const m = lat < 0 ? ((month + 6) % 12) : month;
    if (m === 11 || m === 0 || m === 1) return 2; // Зима
    if (m >= 2 && m <= 4) return 3;               // Весна
    if (m >= 5 && m <= 7) return 0;               // Лето
    return 1;                                     // Осень
  }

  _computeAutoNight(locDate, seasonId) {
    const mins = locDate.hours * 60 + locDate.minutes;
    if (seasonId === 'summer') {
      return mins >= 21 * 60 + 30 || mins < 3 * 60 + 30; // 21:30 – 03:30
    }
    if (seasonId === 'spring') {
      return mins >= 20 * 60 || mins < 5 * 60 + 30;      // 20:00 – 05:30
    }
    if (seasonId === 'autumn') {
      return mins >= 18 * 60 + 30 || mins < 7 * 60;      // 18:30 – 07:00
    }
    return mins >= 16 * 60 + 30 || mins < 8 * 60 + 30;   // Зима: 16:30 – 08:30
  }

  _mapOpenMeteoWeather(code, cloudCover, rain, snowfall, precip, windSpeed = 0) {
    const c = Number(code);
    if (c === 95 || c === 96 || c === 99) return 'storm';
    const isSnowCode = c === 71 || c === 73 || c === 75 || c === 77 || c === 85 || c === 86;
    if (isSnowCode || (snowfall > 0.05 && snowfall >= rain)) {
      if (c === 75 || c === 86 || snowfall >= 1.5 || windSpeed >= 24) return 'blizzard';
      return 'snow';
    }
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || rain > 0.05 || precip > 0.12) return 'rain';
    if (c === 45 || c === 48) return 'fog';
    if (c === 3 || cloudCover >= 75) return 'overcast';
    if (c === 1 || c === 2 || cloudCover >= 30) return 'cloudy';
    return 'clear';
  }

  _applyRealWeatherPayload(payload, key) {
    if (!payload || !this.needsOpenMeteo()) return;
    this.realWeatherKey = key;
    this.realWeatherFetchedAt = payload.fetchedAt || Date.now();
    this.realTempC = Number.isFinite(payload.tempC) ? payload.tempC : null;
    this.realWeatherType = (payload.weatherType && WEATHER_MODES.some(w => w.id === payload.weatherType))
      ? payload.weatherType
      : null;
    this.realCloudCover = Number.isFinite(payload.cloudCover) ? payload.cloudCover : null;
    this.realIsDay = typeof payload.isDay === 'boolean' ? payload.isDay : null;
    this.realUtcOffsetSec = Number.isFinite(payload.utcOffsetSec) ? payload.utcOffsetSec : null;
    if (this.weatherAuto && payload.weatherType && WEATHER_MODES.some(w => w.id === payload.weatherType)) {
      this.weatherType = payload.weatherType;
      if (this.weatherType !== 'storm') this.lightningFlash = 0;
    }
    this._updateAutoTimeAndSeason(true);
    this._pruneDisallowedTransit();
    if (this.skyOverscan !== undefined) {
      this.skyOverscan = this._getSkyCanvas();
    }
    if (this._syncEnvUI) this._syncEnvUI();
  }

  _fetchRealWeather(force = false) {
    if (!this.needsOpenMeteo() || typeof fetch !== 'function') return;
    const coords = this.getActiveCoords();
    const lat = Math.round(coords.lat * 1000) / 1000;
    const lon = Math.round(coords.lon * 1000) / 1000;
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    const TTL_MS = 20 * 60 * 1000; // Обновление раз в 20 минут

    // 1. Проверяем локальный кэш для мгновенного отображения при старте
    if (!force && this.realWeatherKey !== key) {
      try {
        const raw = localStorage.getItem(LIVE_WEATHER_CACHE_KEY);
        if (raw) {
          const cached = JSON.parse(raw);
          if (cached && cached.key === key && (Date.now() - cached.fetchedAt) < TTL_MS) {
            this._applyRealWeatherPayload(cached, key);
            return;
          }
        }
      } catch (e) {}
    }

    if (!force && this.realWeatherKey === key && (Date.now() - this.realWeatherFetchedAt) < TTL_MS) {
      return;
    }
    if (this._weatherFetchInFlight) return;
    this._weatherFetchInFlight = true;
    this.realWeatherFetchedAt = Date.now(); // защита от спама при отсутствии сети

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      '&current=temperature_2m,weather_code,is_day,cloud_cover,precipitation,rain,snowfall,wind_speed_10m&timezone=auto';

    let timerId = null;
    let fetchOpts = {};
    if (typeof AbortController === 'function') {
      const ctrl = new AbortController();
      fetchOpts = { signal: ctrl.signal };
      timerId = setTimeout(() => ctrl.abort(), 8000);
    }

    fetch(url, fetchOpts)
      .then((res) => (res && res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.current) return;
        const cur = data.current;
        const wType = this._mapOpenMeteoWeather(
          cur.weather_code,
          Number(cur.cloud_cover) || 0,
          Number(cur.rain) || 0,
          Number(cur.snowfall) || 0,
          Number(cur.precipitation) || 0,
          Number(cur.wind_speed_10m) || 0
        );
        const payload = {
          key,
          fetchedAt: Date.now(),
          tempC: Number.isFinite(Number(cur.temperature_2m)) ? Number(cur.temperature_2m) : null,
          cloudCover: Number.isFinite(Number(cur.cloud_cover)) ? Number(cur.cloud_cover) : null,
          isDay: cur.is_day === 1 ? true : (cur.is_day === 0 ? false : null),
          utcOffsetSec: Number.isFinite(Number(data.utc_offset_seconds)) ? Number(data.utc_offset_seconds) : null,
          weatherType: wType
        };
        try {
          localStorage.setItem(LIVE_WEATHER_CACHE_KEY, JSON.stringify(payload));
        } catch (e) {}
        // Применяем только если пользователь всё ещё на тех же координатах и включён хотя бы один авторежим
        const curCoords = this.getActiveCoords();
        const curKey = `${curCoords.lat.toFixed(2)},${curCoords.lon.toFixed(2)}`;
        if (this.needsOpenMeteo() && curKey === key) {
          this._applyRealWeatherPayload(payload, key);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (timerId) clearTimeout(timerId);
        this._weatherFetchInFlight = false;
      });
  }

  _updateAutoTimeAndSeason(refreshSky = true) {
    if (!this.seasonAuto && !this.dayTimeAuto) return false;
    const locDate = this.getLocationDate();
    const coords = this.getActiveCoords();
    let changed = false;

    if (this.seasonAuto) {
      const calSeason = this._computeCalendarSeasonIdx(locDate.month, coords.lat);
      if (this.seasonIdx !== calSeason) {
        this.seasonIdx = calSeason;
        if (this.season === 'winter') {
          if (this.people) this.people = this.people.filter(p => !p.isRider);
          if (this.cars) this.cars = this.cars.filter(c => c.pal.bodyType !== 'moto');
          if (this.sideCars) this.sideCars = this.sideCars.filter(sc => sc.pal.bodyType !== 'moto');
          if (this.distantCars) this.distantCars = this.distantCars.filter(dc => dc.pal.bodyType !== 'moto');
        } else if (!this.isSnow && this.tram && this.tram.isSweeper) {
          this.tram = null;
          this.tramSpawnTimer = 1.2;
        }
        changed = true;
      }
    }

    if (this.dayTimeAuto) {
      const wantNight = (typeof this.realIsDay === 'boolean')
        ? !this.realIsDay
        : this._computeAutoNight(locDate, SEASONS[this.seasonIdx].id);
      if (this.isNight !== wantNight) {
        this.isNight = wantNight;
        changed = true;
      }
    }

    if (changed && refreshSky && this.skyCaches) {
      this.skyOverscan = this._getSkyCanvas();
      this._syncEnvUI();
    }
    return changed;
  }

  _computeAdaptiveMode() {
    const lwSize = (typeof window !== 'undefined' && window.__mpeiLwSize && window.__mpeiLwSize.w > 0 && window.__mpeiLwSize.h > 0)
      ? window.__mpeiLwSize
      : null;
    const winW = lwSize ? lwSize.w : Math.max(240, window.innerWidth || 712);
    const winH = lwSize ? lwSize.h : Math.max(240, window.innerHeight || 400);
    const r = winW / winH;

    let w, h, isMobile = false;

    if (r >= 1.6) {
      // Широкоформатные и ультраширокие экраны (16:10, 16:9, 21:9+) — полный фасад с удлинёнными крыльями и павильонами
      h = 496;
      w = Math.round((496 * r) / 2) * 2;
      if (w > 1120) {
        w = 1120;
        h = Math.max(400, Math.round(1120 / r));
      }
    } else if (r >= 1.15) {
      // Классические мониторы и окна (4:3, 5:4) — полный фасад + высокое небо
      w = 640;
      h = Math.max(400, Math.round(640 / r));
    } else if (r > 0.66) {
      // Узкие окна и вертикальные планшеты
      w = Math.max(306, Math.min(640, Math.round((556 * r) / 2) * 2));
      h = Math.max(400, Math.round(w / r));
    } else {
      // Вертикальные экраны смартфонов (9:16, 9:19.5, 9:20 и др.)
      w = 306;
      h = Math.min(780, Math.max(480, Math.round(306 / r)));
      isMobile = true;
    }

    return { id: `auto_${w}x${h}`, w, h, isMobile, label: 'ЭКРАН: АВТО' };
  }

  _applyAspectGeometry() {
    const prevW = this.viewW;
    const prevPadY = this.padY;

    const baseMode = this.autoAspect
      ? this._computeAdaptiveMode()
      : (ASPECT_MODES[this.aspectIdx] || ASPECT_MODES[0]);

    const ratio = baseMode.w / baseMode.h;
    const zoom = Math.max(0.75, Math.min(1.40, (this.cameraZoom || 100) / 100));

    let targetW = baseMode.w / zoom;
    let targetH = baseMode.h / zoom;

    const minW = baseMode.isMobile ? 220 : 280;
    const maxW = 1180;
    const offsetPct = Math.max(0, Math.min(10, Math.round((Number(this.bottomOffsetPct) || 0) * 10) / 10));
    const minH = offsetPct > 0 ? Math.ceil(H / (1 - offsetPct / 100)) : H;
    const maxH = 920;

    if (targetW > maxW) {
      targetW = maxW;
      targetH = targetW / ratio;
    }
    if (targetH > maxH) {
      targetH = maxH;
      targetW = targetH * ratio;
    }
    if (targetH < minH) {
      targetH = minH;
      targetW = targetH * ratio;
    }
    if (targetW < minW) {
      targetW = minW;
      targetH = targetW / ratio;
    }

    this.viewW = Math.max(minW, Math.round(targetW / 2) * 2);
    this.viewH = Math.max(minH, Math.round(targetH));
    const maxPadBot = Math.max(0, this.viewH - H);
    this.padBot = Math.min(maxPadBot, Math.round(this.viewH * (offsetPct / 100)));
    this.padX = Math.round((this.viewW - W) / 2);
    this.padY = Math.max(0, this.viewH - H - this.padBot);

    this.canvas.width = this.viewW;
    this.canvas.height = this.viewH;
    this.ctx.imageSmoothingEnabled = false;

    if (this.screenFrame) {
      const lwSize = (typeof window !== 'undefined' && window.__mpeiLwSize && window.__mpeiLwSize.w > 0 && window.__mpeiLwSize.h > 0)
        ? window.__mpeiLwSize
        : null;
      const frameRatio = this.viewW / this.viewH;
      const winRatio = lwSize
        ? (lwSize.w / lwSize.h)
        : ((window.innerWidth || this.viewW) / (window.innerHeight || this.viewH));
      if (this.autoAspect && Math.abs(winRatio - frameRatio) < 0.03) {
        this.screenFrame.style.width = '100vw';
        this.screenFrame.style.height = '100vh';
        this.screenFrame.style.maxHeight = '100vh';
        this.screenFrame.style.maxWidth = '100vw';
      } else {
        this.screenFrame.style.width = '100vw';
        this.screenFrame.style.height = (100 / frameRatio).toFixed(4) + 'vw';
        this.screenFrame.style.maxHeight = '100vh';
        this.screenFrame.style.maxWidth = (100 * frameRatio).toFixed(4) + 'vh';
      }
    }

    if (typeof window !== 'undefined' && window.MpeiAndroidLwBridge && typeof window.MpeiAndroidLwBridge.syncCanvasSize === 'function') {
      try {
        window.MpeiAndroidLwBridge.syncCanvasSize(this.viewW, this.viewH);
      } catch (e) {}
    }

    if (this.clouds && (prevW !== this.viewW || prevPadY !== this.padY)) {
      this.clouds = this._createClouds();
    this.blizzardWindPos = 0;
    this.blizzardWindCurr = 1;
    this.blizzardWindTarget = 1;
    this.blizzardWindTimer = 50 + Math.random() * 30;
    }
  }

  setAspect(idx) {
    if (idx < 0) {
      this.autoAspect = true;
    } else {
      this.autoAspect = false;
      this.aspectIdx = ((idx % ASPECT_MODES.length) + ASPECT_MODES.length) % ASPECT_MODES.length;
    }
    this._applyAspectGeometry();
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setCameraZoom(val) {
    const clamped = Math.max(75, Math.min(140, Math.round(val)));
    if (this.cameraZoom === clamped) return;
    this.cameraZoom = clamped;
    this._applyAspectGeometry();
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setBottomOffsetPct(val) {
    const parsed = parseFloat(String(val).replace(',', '.'));
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(0, Math.min(10, Math.round(parsed * 10) / 10));
    if (this.bottomOffsetPct === clamped) return;
    this.bottomOffsetPct = clamped;
    this._applyAspectGeometry();
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setBgDimPct(val) {
    const parsed = parseFloat(String(val).replace(',', '.'));
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(0, Math.min(80, Math.round(parsed)));
    if (this.bgDimPct === clamped) return;
    this.bgDimPct = clamped;
    this._syncEnvUI();
    this._savePrefs();
  }

  get season() {
    return SEASONS[this.seasonIdx].id;
  }

  _getSkyCanvas() {
    const key = `${this.viewW}x${this.viewH}_p${this.padY}_${this.season}_${this.isNight ? 'night' : 'day'}_${this.weatherType}`;
    if (!this.skyCaches[key]) {
      const cacheKeys = Object.keys(this.skyCaches);
      if (cacheKeys.length >= 6) {
        delete this.skyCaches[cacheKeys[0]];
      }
      this.skyCaches[key] = this._createSkyBackdrop(this.season, this.isNight, this.weatherType);
    }
    return this.skyCaches[key];
  }

  _pruneDisallowedTransit() {
    const r = this.getLivingRhythm(true);
    if (!r.enabled) return;
    if (!r.allowBus && this.cars) {
      this.cars = this.cars.filter(c => !c.pal || !c.pal.isBus);
    }
    if (!r.allowTram) {
      if (this.tram && (!this.tram.isSweeper || !this.isSnow)) {
        this.tram = null;
      }
      this.tramSpawnTimer = Math.max(this.tramSpawnTimer || 0, 95 + Math.random() * 60);
    }
  }

  setLocationMode(mode) {
    const next = mode === 'custom' ? 'custom' : 'mpei';
    if (this.locationMode !== next) {
      this.locationMode = next;
      this.realTempC = null;
      this.realCloudCover = null;
      this.realIsDay = null;
      this.realUtcOffsetSec = null;
      this.realWeatherKey = '';
    }
    this._syncLegacyTimeMode();
    this._rhythmCacheKey = '';
    this._clockCacheKey = '';
    this._updateAutoTimeAndSeason(false);
    this._applyInitialWindowsForRhythm();
    this._pruneDisallowedTransit();
    if (this.needsOpenMeteo()) {
      this._fetchRealWeather(true);
    }
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setSeasonAuto(flag) {
    this.seasonAuto = Boolean(flag);
    this._syncLegacyTimeMode();
    this._updateAutoTimeAndSeason(false);
    if (this.needsOpenMeteo()) this._fetchRealWeather(false);
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setSeason(idx) {
    this.seasonAuto = false;
    this._syncLegacyTimeMode();
    this.seasonIdx = ((idx % SEASONS.length) + SEASONS.length) % SEASONS.length;
    if (this.season === 'winter') {
      this.people = this.people.filter(p => !p.isRider);
      if (this.cars) this.cars = this.cars.filter(c => c.pal.bodyType !== 'moto');
      if (this.sideCars) this.sideCars = this.sideCars.filter(sc => sc.pal.bodyType !== 'moto');
      if (this.distantCars) this.distantCars = this.distantCars.filter(dc => dc.pal.bodyType !== 'moto');
    } else if (!this.isSnow && this.tram && this.tram.isSweeper) {
      this.tram = null;
      this.tramSpawnTimer = 1.2;
    }
    if (this.dayTimeAuto) {
      this._updateAutoTimeAndSeason(false);
    }
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setDayTimeAuto(flag) {
    this.dayTimeAuto = Boolean(flag);
    this._syncLegacyTimeMode();
    this._rhythmCacheKey = '';
    this._updateAutoTimeAndSeason(false);
    this._applyInitialWindowsForRhythm();
    this._pruneDisallowedTransit();
    if (this.needsOpenMeteo()) this._fetchRealWeather(false);
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setNight(flag) {
    this.dayTimeAuto = false;
    this._syncLegacyTimeMode();
    this.isNight = Boolean(flag);
    this._rhythmCacheKey = '';
    this._applyInitialWindowsForRhythm();
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setTimeMode(mode) {
    const normalized = mode === 'realistic' ? 'realistic_mpei' : mode;
    if (normalized === 'realistic_mpei') {
      this.locationMode = 'mpei';
      this.seasonAuto = true;
      this.dayTimeAuto = true;
      this.weatherAuto = true;
    } else if (normalized === 'realistic_custom') {
      this.locationMode = 'custom';
      this.seasonAuto = true;
      this.dayTimeAuto = true;
      this.weatherAuto = true;
    } else if (normalized === 'auto') {
      this.dayTimeAuto = true;
    } else {
      this.seasonAuto = false;
      this.dayTimeAuto = false;
      this.weatherAuto = false;
    }
    this._syncLegacyTimeMode();
    this.realIsDay = null;
    this.realTempC = null;
    this.realWeatherType = null;
    this.realCloudCover = null;
    this.realUtcOffsetSec = null;
    this.realWeatherKey = '';
    this._rhythmCacheKey = '';
    this._updateAutoTimeAndSeason(false);
    this._applyInitialWindowsForRhythm();
    this._pruneDisallowedTransit();
    if (this.needsOpenMeteo()) {
      this._fetchRealWeather(false);
    }
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setCustomCoords(latVal, lonVal) {
    const lat = parseFloat(String(latVal).trim().replace(',', '.'));
    const lon = parseFloat(String(lonVal).trim().replace(',', '.'));
    let changed = false;
    if (Number.isFinite(lat)) {
      const cl = Math.max(-90, Math.min(90, Math.round(lat * 1000) / 1000));
      if (this.customLat !== cl) { this.customLat = cl; changed = true; }
    }
    if (Number.isFinite(lon)) {
      const cl = Math.max(-180, Math.min(180, Math.round(lon * 1000) / 1000));
      if (this.customLon !== cl) { this.customLon = cl; changed = true; }
    }
    if (changed) {
      this.realTempC = null;
      this.realWeatherType = null;
      this.realCloudCover = null;
      this.realIsDay = null;
      this.realUtcOffsetSec = null;
      this.realWeatherKey = '';
      if (this.locationMode === 'custom') {
        this._updateAutoTimeAndSeason(false);
        if (this.needsOpenMeteo()) this._fetchRealWeather(true);
        this.skyOverscan = this._getSkyCanvas();
      }
      this._syncEnvUI();
      this._savePrefs();
    }
  }

  setWeatherAuto(flag) {
    this.weatherAuto = Boolean(flag);
    this._syncLegacyTimeMode();
    if (this.weatherAuto) {
      this.realWeatherKey = '';
      this._fetchRealWeather(true);
    }
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setWeather(type) {
    if (type === 'auto') {
      this.setWeatherAuto(true);
      return;
    }
    if (!WEATHER_MODES.some(w => w.id === type)) return;
    this.weatherAuto = false;
    this._syncLegacyTimeMode();
    this.weatherType = type;
    if (type !== 'storm') this.lightningFlash = 0;
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this._savePrefs();
  }

  setPrecip(flag) {
    this.setWeather(flag ? (this.season === 'winter' ? 'snow' : 'rain') : 'clear');
  }

  setCrt(flag) {
    this.crtEnabled = Boolean(flag);
    this._syncEnvUI();
    this._savePrefs();
  }

  setUiScalePct(pct) {
    const clamped = Math.max(75, Math.min(160, Math.round(Number(pct) || 100)));
    if (clamped === this.uiScalePct) {
      this._syncEnvUI();
      return;
    }
    this.uiScalePct = clamped;
    this._syncEnvUI();
    this._savePrefs();
  }

  setShowClockTemp(flag) {
    this.showClockTemp = Boolean(flag);
    this._clockCacheKey = '';
    this._syncEnvUI();
    this._savePrefs();
  }

  setDynamicRhythm(flag) {
    this.dynamicRhythm = Boolean(flag);
    this._rhythmCacheKey = '';
    this._applyInitialWindowsForRhythm();
    this._pruneDisallowedTransit();
    this._syncEnvUI();
    this._savePrefs();
  }

  _setSettingsTab(tabId) {
    if (!tabId) return;
    this.activeSettingsTab = tabId;
    if (this.settingsTabBtns) {
      this.settingsTabBtns.forEach((btn) => {
        const active = btn.getAttribute('data-settings-tab') === tabId;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }
    if (this.settingsTabPanels) {
      this.settingsTabPanels.forEach((panel) => {
        const active = panel.getAttribute('data-tab-panel') === tabId;
        panel.classList.toggle('is-active', active);
      });
    }
    if (this.settingsSheet) {
      this.settingsSheet.scrollTop = 0;
    }
  }

  _armMenuClickGuard(ms = 500) {
    const until = performance.now() + ms;
    if (until > this.menuGuardUntil) {
      this.menuGuardUntil = until;
    }
  }

  toggleSettings(force = null) {
    const isHidden = this.settingsOverlay.classList.contains('is-hidden');
    const show = force !== null ? force : isHidden;
    const now = performance.now();
    // Кулдаун 500 мс после открытия меню — защищает на телефонах от случайного закрытия/нажатия тем же тапом
    if (!show && !isHidden && (now < this.menuGuardUntil || (now - this.settingsOpenedAt < 500))) {
      return;
    }
    if (show && isHidden) {
      this.settingsOpenedAt = now;
      this._armMenuClickGuard(500);
      if (this.isRealisticMode()) this._syncLiveWeatherStatus();
    }
    this.settingsOverlay.classList.toggle('is-hidden', !show);
  }

  _syncEnvUI() {
    const isWinter = this.season === 'winter';
    const isCustomLoc = this.locationMode === 'custom';
    const weatherMeta = WEATHER_MODES.find(w => w.id === this.weatherType) || WEATHER_MODES[0];
    const seasonShort = SEASONS[this.seasonIdx].label.replace(/^СЕЗОН:\s*/, '');

    this.seasonNameLabel.textContent = this.seasonAuto
      ? `СЕЗОН: АВТО (${seasonShort})`
      : SEASONS[this.seasonIdx].label;
    this.dayTimeNameLabel.textContent = this.dayTimeAuto
      ? ('СУТКИ: АВТО (' + (this.isNight ? 'НОЧЬ' : 'ДЕНЬ') + ')')
      : (this.isNight ? 'СУТКИ: НОЧЬ' : 'СУТКИ: ДЕНЬ');
    this.weatherNameLabel.textContent = this.weatherAuto
      ? `ПОГОДА: АВТО (${weatherMeta.label})`
      : ('ПОГОДА: ' + weatherMeta.label);

    const anyAuto = this.isRealisticMode();
    if (this.syncModeLabel) {
      if (!anyAuto) {
        this.syncModeLabel.textContent = 'ЛОКАЦИЯ: НЕ АКТИВНА';
      } else {
        this.syncModeLabel.textContent = isCustomLoc
          ? 'ЛОКАЦИЯ: КООРДИНАТЫ'
          : 'ЛОКАЦИЯ: МЭИ (МСК)';
      }
    }
    if (this.locationBar) {
      this.locationBar.style.opacity = anyAuto ? '1' : '0.54';
    }
    if (this.tempToggleBtn) {
      this.tempToggleBtn.style.opacity = anyAuto ? '1' : '0.54';
    }
    if (this.locModeBtns) {
      this.locModeBtns.forEach((b) => {
        b.classList.toggle('is-active', anyAuto && b.getAttribute('data-loc-mode') === this.locationMode);
      });
    }
    if (this.customCoordsRow) {
      this.customCoordsRow.style.display = isCustomLoc ? 'flex' : 'none';
    }
    if (this.latInput && document.activeElement !== this.latInput) {
      this.latInput.value = String(this.customLat);
    }
    if (this.lonInput && document.activeElement !== this.lonInput) {
      this.lonInput.value = String(this.customLon);
    }
    this._syncLiveWeatherStatus();

    this.crtOverlay.classList.toggle('is-off', !this.crtEnabled);
    this.crtStateLabel.textContent = this.crtEnabled ? 'ВКЛ' : 'ВЫКЛ';
    if (typeof window !== 'undefined' && window.MpeiAndroidLwBridge && typeof window.MpeiAndroidLwBridge.setCrtEnabled === 'function') {
      try { window.MpeiAndroidLwBridge.setCrtEnabled(Boolean(this.crtEnabled)); } catch (e) {}
    }
    if (this.tempStateLabel) {
      this.tempStateLabel.textContent = this.showClockTemp ? 'ВКЛ' : 'ВЫКЛ';
    }
    if (this.dynamicRhythmStateLabel) {
      this.dynamicRhythmStateLabel.textContent = this.dynamicRhythm ? 'ВКЛ' : 'ВЫКЛ';
    }

    this.seasonBtns.forEach((b) => {
      const attr = b.getAttribute('data-season');
      const active = attr === 'auto'
        ? this.seasonAuto
        : (!this.seasonAuto && parseInt(attr, 10) === this.seasonIdx);
      b.classList.toggle('is-active', active);
    });
    this.nightBtns.forEach((b) => {
      const v = parseInt(b.getAttribute('data-night'), 10);
      const active = this.dayTimeAuto ? (v === 2) : ((v === 1) === this.isNight && v !== 2);
      b.classList.toggle('is-active', active);
    });
    if (this.weatherBtns) {
      this.weatherBtns.forEach((b) => {
        const attr = b.getAttribute('data-weather');
        const active = attr === 'auto'
          ? this.weatherAuto
          : (!this.weatherAuto && attr === this.weatherType);
        b.classList.toggle('is-active', active);
      });
    }

    if (this.pedRange) this.pedRange.value = String(this.pedDensityPct);
    if (this.pedInput) this.pedInput.value = String(this.pedDensityPct);
    if (this.smokerRange) this.smokerRange.value = String(this.smokerDensityPct);
    if (this.smokerInput) this.smokerInput.value = String(this.smokerDensityPct);
    if (this.carRange) this.carRange.value = String(this.carDensityPct);
    if (this.carInput) this.carInput.value = String(this.carDensityPct);
    if (this.riderRange) this.riderRange.value = String(this.riderDensityPct);
    if (this.riderInput) this.riderInput.value = String(this.riderDensityPct);
    if (this.riderSliderBar) {
      this.riderSliderBar.style.opacity = isWinter ? '0.42' : '1';
      this.riderSliderBar.style.pointerEvents = isWinter ? 'none' : 'auto';
    }

    if (this.aspectNameLabel) {
      this.aspectNameLabel.textContent = this.autoAspect
        ? 'ЭКРАН: АВТО'
        : ASPECT_MODES[this.aspectIdx].label;
    }
    this.aspectBtns.forEach((b) => {
      const v = parseInt(b.getAttribute('data-aspect'), 10);
      const active = this.autoAspect ? (v === -1) : (v === this.aspectIdx);
      b.classList.toggle('is-active', active);
    });
    if (this.zoomRange) this.zoomRange.value = String(this.cameraZoom);
    if (this.zoomInput) this.zoomInput.value = String(this.cameraZoom);
    if (this.uiScaleRange) this.uiScaleRange.value = String(this.uiScalePct);
    if (this.uiScaleInput) this.uiScaleInput.value = String(this.uiScalePct);
    if (this.settingsSheet) {
      this.settingsSheet.style.setProperty('--ui-scale', String(this.uiScalePct / 100));
    }
    if (this.bottomOffsetRange) this.bottomOffsetRange.value = String(this.bottomOffsetPct);
    if (this.bottomOffsetInput) this.bottomOffsetInput.value = String(this.bottomOffsetPct);
    if (this.dimRange) this.dimRange.value = String(this.bgDimPct);
    if (this.dimInput) this.dimInput.value = String(this.bgDimPct);
    if (this.dimOverlay) {
      this.dimOverlay.style.opacity = String(this.bgDimPct / 100);
      this.dimOverlay.style.visibility = this.bgDimPct > 0 ? 'visible' : 'hidden';
    }
  }

  _syncLiveWeatherStatus() {
    if (!this.liveWeatherStatus) return;
    if (!this.isRealisticMode()) {
      this.liveWeatherStatus.style.display = 'none';
      return;
    }
    const isRealCustom = this.locationMode === 'custom';
    const realWId = this.realWeatherType || (this.weatherAuto ? this.weatherType : null);
    const weatherMeta = realWId ? WEATHER_MODES.find(w => w.id === realWId) : null;
    const d = this.getLocationDate();
    const timeStr =
      String(d.hours).padStart(2, '0') + ':' +
      String(d.minutes).padStart(2, '0') + ':' +
      String(d.seconds).padStart(2, '0');
    const locName = isRealCustom ? `${this.customLat}, ${this.customLon}` : 'МЭИ (Москва)';
    if (Number.isFinite(this.realTempC)) {
      const tInt = Math.round(this.realTempC);
      const sign = tInt > 0 ? '+' : (tInt < 0 ? '-' : '');
      const wSuffix = weatherMeta ? `, ${weatherMeta.label.toLowerCase()}` : '';
      this.liveWeatherStatus.textContent = `${locName}: ${sign}${Math.abs(tInt)}°C${wSuffix} · ${timeStr}`;
    } else {
      this.liveWeatherStatus.textContent = `${locName}: ${timeStr} (загрузка погоды...)`;
    }
    this.liveWeatherStatus.style.display = 'block';
  }

  _bindControls() {
    const toCanvasCoords = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        px: ((e.clientX - rect.left) / rect.width) * this.viewW - this.padX,
        py: ((e.clientY - rect.top) / rect.height) * this.viewH - this.padY
      };
    };

    const isInsideClock = (px, py) => (
      px >= CLOCK_HITBOX.x1 && px <= CLOCK_HITBOX.x2 &&
      py >= CLOCK_HITBOX.y1 && py <= CLOCK_HITBOX.y2
    );

    const isInsidePinkGirl = (px, py) => (
      this.pinkGirl.visible &&
      px >= this.pinkGirl.x - 7 && px <= this.pinkGirl.x + 7 &&
      py >= this.pinkGirl.y - 16 && py <= this.pinkGirl.y + 3
    );

    this.canvas.addEventListener('pointerdown', (e) => {
      const coords = toCanvasCoords(e);
      if (isInsidePinkGirl(coords.px, coords.py)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.pinkGirl.jumpVy = -46;
        this.pinkGirl.squeakTimer = 0.75;
        this.pinkGirl.heartY = this.pinkGirl.y - 14;
        if (this.audio) {
          this.audio.playCuteSqueak();
        }
        return;
      }
      if (this._isInsideCartGroup(coords.px, coords.py)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this._triggerCartDance();
        return;
      }
      if (isInsideClock(coords.px, coords.py)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (this.audio) {
          this.audio.playUiClick();
        }
        this.toggleSettings(true);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const coords = toCanvasCoords(e);
      const hoverSpecial = isInsidePinkGirl(coords.px, coords.py) ||
        this._isInsideCartGroup(coords.px, coords.py) ||
        isInsideClock(coords.px, coords.py);
      this.canvas.style.cursor = hoverSpecial ? 'pointer' : 'default';
    });

    // Единый звук взаимодействия для всех кнопок интерфейса
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn || btn.disabled) return;
      if (this.audio) {
        this.audio.playUiClick();
      }
    });

    // Блокируем любые нажатия/тапы по всему меню (включая все кнопки, ползунки и фон) в первые 500 мс после открытия
    const guardMenuEvent = (e) => {
      if (performance.now() < this.menuGuardUntil) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') {
          e.stopImmediatePropagation();
        }
      }
    };
    document.querySelectorAll('.doc-overlay').forEach((overlay) => {
      for (const evtName of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'input', 'change']) {
        overlay.addEventListener(evtName, guardMenuEvent, true);
      }
      for (const touchEvt of ['touchstart', 'touchend']) {
        overlay.addEventListener(touchEvt, guardMenuEvent, { capture: true, passive: false });
      }
    });

    document.getElementById('closeSettingsBtn').addEventListener('click', () => {
      this.toggleSettings(false);
    });
    this.settingsOverlay.addEventListener('pointerdown', (e) => {
      if (!this.settingsSheet.contains(e.target)) {
        if (performance.now() < this.menuGuardUntil || (performance.now() - this.settingsOpenedAt < 500)) return;
        if (this.audio) {
          this.audio.playUiClick();
        }
        this.toggleSettings(false);
      }
    });

    this.aspectBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = parseInt(btn.getAttribute('data-aspect'), 10);
        this.setAspect(Number.isNaN(v) ? -1 : v);
      });
    });

    bindRangeNumberPair(this.zoomRange, this.zoomInput, 75, 140, false, (v) => {
      this.setCameraZoom(v);
    });

    bindRangeNumberPair(this.uiScaleRange, this.uiScaleInput, 75, 160, false, (v) => {
      this.setUiScalePct(v);
    });

    bindRangeNumberPair(this.bottomOffsetRange, this.bottomOffsetInput, 0, 10, true, (v) => {
      this.setBottomOffsetPct(v);
    });

    bindRangeNumberPair(this.dimRange, this.dimInput, 0, 80, false, (v) => {
      this.setBgDimPct(v);
    });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (!this.autoAspect) return;
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const prevW = this.viewW;
      const prevH = this.viewH;
      this._applyAspectGeometry();
      if (this.viewW !== prevW || this.viewH !== prevH) {
        this.skyOverscan = this._getSkyCanvas();
        this._syncEnvUI();
      }
    }, 90);
  });
    this.seasonBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.getAttribute('data-season');
        if (raw === 'auto') this.setSeasonAuto(true);
        else this.setSeason(parseInt(raw, 10) || 0);
      });
    });
    this.nightBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = parseInt(btn.getAttribute('data-night'), 10);
        if (v === 2) {
          this.setDayTimeAuto(true);
        } else {
          this.setNight(v === 1);
        }
      });
    });
    if (this.locModeBtns) {
      this.locModeBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const m = btn.getAttribute('data-loc-mode');
          this.setLocationMode(m === 'custom' ? 'custom' : 'mpei');
        });
      });
    }
    if (this.latInput && this.lonInput) {
      const applyCoords = () => this.setCustomCoords(this.latInput.value, this.lonInput.value);
      this.latInput.addEventListener('change', applyCoords);
      this.lonInput.addEventListener('change', applyCoords);
    }
    if (this.coordPresetBtns) {
      this.coordPresetBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const raw = btn.getAttribute('data-coord') || '';
          const parts = raw.split(',');
          if (parts.length === 2) {
            this.setCustomCoords(parts[0], parts[1]);
          }
        });
      });
    }
    if (this.weatherBtns) {
      this.weatherBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const w = btn.getAttribute('data-weather');
          if (w) this.setWeather(w);
        });
      });
    }
    document.getElementById('crtToggleBtn').addEventListener('click', () => {
      this.setCrt(!this.crtEnabled);
    });
    if (this.tempToggleBtn) {
      this.tempToggleBtn.addEventListener('click', () => {
        this.setShowClockTemp(!this.showClockTemp);
      });
    }
    if (this.dynamicRhythmToggleBtn) {
      this.dynamicRhythmToggleBtn.addEventListener('click', () => {
        this.setDynamicRhythm(!this.dynamicRhythm);
      });
    }
    if (this.settingsTabBtns) {
      this.settingsTabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const tabId = btn.getAttribute('data-settings-tab');
          if (tabId) this._setSettingsTab(tabId);
        });
      });
    }

    bindRangeNumberPair(this.pedRange, this.pedInput, 0, 100, false, (v) => this.setPedDensityPct(v));
    bindRangeNumberPair(this.smokerRange, this.smokerInput, 0, 100, false, (v) => this.setSmokerDensityPct(v));
    bindRangeNumberPair(this.carRange, this.carInput, 0, 100, false, (v) => this.setCarDensityPct(v));
    bindRangeNumberPair(this.riderRange, this.riderInput, 0, 100, false, (v) => this.setRiderDensityPct(v));

    if (this.reloadSceneBtn) {
      this.reloadSceneBtn.addEventListener('click', () => {
        this.reloadScene();
        if (this.audio) this.audio.playUiClick();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      if (e.repeat) return;
      if (e.code === 'Escape') { this.toggleSettings(false); }
    });
  }

  _createClouds() {
    const leftX = -this.padX - 60;
    const spanW = this.viewW + 85;
    const topY = -this.padY + 6;
    const horizonY = 130; // Нижний край облаков ~145 (как у звёзд, не до конца неба 248)
    const bandH = Math.max(60, horizonY - topY);
    const count = Math.max(6, Math.round((spanW * bandH) / 9200));

    const list = [];
    const slotH = bandH / count;
    for (let i = 0; i < count; i++) {
      const layer = (i % 2 === 0) ? 0 : 1;
      const w = (layer === 1 ? 58 : 48) + Math.floor(Math.random() * 18);
      const h = layer === 1 ? (14 + Math.floor(Math.random() * 3)) : (12 + Math.floor(Math.random() * 3));
      const y = Math.round(topY + i * slotH + Math.random() * Math.max(2, slotH - 6));
      const x = Math.round(leftX + Math.random() * spanW);
      const speed = layer === 1 ? (4.6 + Math.random() * 1.4) : (2.6 + Math.random() * 0.9);
      list.push({ x, y: Math.min(horizonY, y), w, h, speed, layer, revealOrder: i });
    }

    // Перемешиваем порядок проявления, чтобы при частичной облачности оба слоя редели равномерно
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = list[i].revealOrder;
      list[i].revealOrder = list[j].revealOrder;
      list[j].revealOrder = tmp;
    }

    list.sort((a, b) => a.layer - b.layer);
    return list;
  }

  _createPorticoWindows() {
    const wins = [];
    const xs = [237, 275, 313, 351, 389];
    for (let fi = 0; fi < FLOOR_YS.length; fi++) {
      for (const x of xs) {
        wins.push({ x, y: FLOOR_YS[fi], w: 15, h: WIN_H, floor: fi, lit: true });
      }
    }
    return wins;
  }

  _createWingWindows() {
    this.sideRisalitLit = [true, true, true, false];
    const wins = [];
    // По фото главного корпуса МЭИ: в каждом крыле 1 одиночное (у павильона) + 8 пар + 1 одиночное (у центра)
    const leftBays = [
      { x: -11, single: true },
      { x: 3,   single: false },
      { x: 25,  single: false },
      { x: 47,  single: false },
      { x: 69,  single: false },
      { x: 91,  single: false },
      { x: 113, single: false },
      { x: 135, single: false },
      { x: 157, single: false },
      { x: 179, single: true }
    ];
    const rightBays = [
      { x: 454, single: true },
      { x: 468, single: false },
      { x: 490, single: false },
      { x: 512, single: false },
      { x: 534, single: false },
      { x: 556, single: false },
      { x: 578, single: false },
      { x: 600, single: false },
      { x: 622, single: false },
      { x: 644, single: true }
    ];
    const allBays = leftBays.concat(rightBays);
    const wingFloors = [
      { y: FLOOR_YS[0], h: WIN_H, isPair: true },
      { y: FLOOR_YS[1], h: WIN_H, isPair: true },
      { y: FLOOR_YS[2], h: WIN_H, isPair: true },
      { y: 228,         h: 18,    isPair: false }
    ];

    for (const bay of allBays) {
      for (const fl of wingFloors) {
        wins.push({
          x: bay.x,
          y: fl.y,
          w: bay.single ? 7 : 15,
          h: fl.h,
          isSingle: bay.single,
          isPair: !bay.single && fl.isPair,
          lit: Math.random() < 0.78,
          pendingOff: false,
          offDelay: 0,
          guest: null,
          nextGuestTimer: 14 + Math.random() * 45
        });
      }
    }
    return wins;
  }

  // Большие угловые аудитории: по 3 окна в ряд между колоннами и пилонами (загораются и гаснут синхронно)
  _createAuditoriumRows() {
    const rows = [];
    const pavSides = [
      [LEFT_PAV_X1 + 6, LEFT_PAV_X1 + 23, LEFT_PAV_X1 + 40],
      [RIGHT_PAV_X1 + 6, RIGHT_PAV_X1 + 23, RIGHT_PAV_X1 + 40]
    ];
    const levels = [
      { y: FLOOR_YS[0], w: 8, h: WIN_H, isLoggia: true },
      { y: FLOOR_YS[1], w: 8, h: WIN_H, isLoggia: true },
      { y: FLOOR_YS[2], w: 8, h: WIN_H, isLoggia: true },
      { y: 228,         w: 9, h: 18,    isLoggia: false }
    ];

    for (const xs of pavSides) {
      for (let li = 0; li < levels.length; li++) {
        const lv = levels[li];
        rows.push({
          xs,
          y: lv.y,
          w: lv.w,
          h: lv.h,
          isLoggia: lv.isLoggia,
          lit: li !== 1
        });
      }
    }
    return rows;
  }

  // Окна реальных соседних зданий по бокам от МЭИ:
  // Слева (за Энергетическим пр-дом) — башни ЖК «Лефортово Парк»; справа (за ул. Лапина) — дом № 19 по Красноказарменной
  _createDistantWhiteWindows() {
    const wins = [];
    const addGrid = (x1, x2, stepX, ys, w, h, litProb, kind = 'mid', stagger = false) => {
      let colIdx = 0;
      for (let x = x1; x <= x2; x += stepX, colIdx++) {
        for (let ri = 0; ri < ys.length; ri++) {
          const y = ys[ri];
          const isBalcony = stagger && (((colIdx + ri) % 3) === 0);
          wins.push({
            x, y, w, h, kind,
            isBalcony,
            lit: Math.random() < litProb,
            cool: Math.random() < 0.28
          });
        }
      }
    };

    // === ЛЕВАЯ СТОРОНА: ЖК «Лефортово Парк» (реальный 4-башенный двор: 2 ближние башни + 2 дальние в воздушной перспективе) ===
    // 1. Передняя правая терракотово-коричневая башня корп. 1.1 прямо у проезда (x = -212..-104, 26 этажей, 9 колонок окон 7x12)
    const creamYs = [];
    for (let f = 0; f < 25; f++) creamYs.push(220 - f * 18);
    addGrid(-205, -117, 11, creamYs, 7, 12, 0.42, 'jk_cream', true);

    // 2. Дальняя терракотовая башня в глубине двора левее (x = -298..-234, честная перспектива к Y_vp = 86, масштаб 0.87)
    const backCourtYs = [];
    for (let f = 0; f < 25; f++) {
      const wy = Math.round(86 + ((220 - f * 18) - 86) * 0.87);
      if (wy + 10 <= 233) backCourtYs.push(wy);
    }
    addGrid(-293, -243, 10, backCourtYs, 5, 10, 0.30, 'jk_distant', false);

    // 3. Передняя левая светло-кремовая башня с рыжими вставками (x = -412..-304, за реальным широким 1-этажным переходом x = -304..-212)
    addGrid(-405, -317, 11, creamYs, 7, 12, 0.44, 'jk_brick', true);

    // Витрины первого этажа (единый 1-этажный стилобат-переход с магазинами: x = -520..-108)
    addGrid(-512, -116, 16, [242], 11, 14, 0.85, 'shop', false);

    // Дальнее светлое здание в самом конце Энергетического проезда
    addGrid(-100, -92, 4, [229, 234], 2, 3, 0.45, 'far', false);

    // === ПРАВАЯ СТОРОНА: Дом № 19 по Красноказарменной ул. (сразу за ул. Лапина) ===
    // 9-этажная монументальная жёлто-охристая сталинка (x = 750..1090, y = 40..264)
    // Верхние 7 этажей (3–9 этажи: светлая жёлтая стена, белые рамы; 8–9 этажи разделены пилястрами)
    addGrid(756, 1076, 12, [52, 75, 98, 122, 145, 168, 191], 7, 12, 0.52, 'house19', false);
    // 2-й этаж (внутри коричнево-охристого рустованного цоколя)
    addGrid(756, 1076, 12, [217], 7, 12, 0.56, 'house19_base', false);
    // 1-й этаж (витрины, кафе с красным козырьком и светлые рольставни)
    addGrid(756, 1076, 14, [240], 9, 17, 0.72, 'house19_shop', false);

    // Створ ул. Лапина (смещён к центру под 1-точечную перспективу, x = 709..737): 12-этажная башня + д. 1 и д. 3
    addGrid(722, 728, 3, [207, 211, 215, 219, 223, 227, 231], 2, 2, 0.42, 'far', false);
    addGrid(711, 715, 3, [218, 222], 2, 2, 0.44, 'lapina_brick', false);
    addGrid(732, 735, 3, [217, 223, 227], 2, 2, 0.46, 'lapina_brick', false);

    return wins;
  }

  _createSkyBackdrop(season, isNight, weatherType = 'clear') {
    const c = document.createElement('canvas');
    const w = this.viewW;
    const h = 248 + this.padY;
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;

    const isStorm = weatherType === 'storm';
    const isBlizzard = weatherType === 'blizzard';
    const isFog = weatherType === 'fog';
    const isSnow = weatherType === 'snow' || isBlizzard;
    const isOver = weatherType === 'overcast' || isFog || weatherType === 'rain' || isSnow || isStorm;
    const isCloudy = weatherType === 'cloudy';

    let bands;
    if (isNight) {
      if (isStorm) {
        bands = ['#060811', '#0b0f1c', '#121829', '#192238', '#212c46', '#2a3754'];
      } else if (isFog) {
        bands = ['#161f2e', '#1f2b3e', '#29384f', '#344661', '#405574', '#4e6688'];
      } else if (isBlizzard) {
        bands = ['#131b2b', '#1b263b', '#25334d', '#304160', '#3d5174', '#4d648b'];
      } else if (isOver) {
        bands = ['#0c101b', '#131929', '#1b2438', '#232f47', '#2c3a56', '#364666'];
      } else {
        bands = ['#080d1a', '#0f172a', '#16223b', '#1e2e4f', '#273b63', '#314978'];
      }
    } else if (isStorm) {
      bands = ['#222e3d', '#2c3a4c', '#37475c', '#43556d', '#50647f', '#5f7490'];
    } else if (isFog) {
      bands = ['#8ca0b4', '#9ab0c4', '#aabed1', '#bbcde0', '#ccdce9', '#dfe9f2'];
    } else if (isBlizzard) {
      bands = ['#6c829c', '#7c93ad', '#8da4be', '#9fb5ce', '#b3c7de', '#c9daec'];
    } else if (isOver) {
      bands = (season === 'winter' || isSnow)
        ? ['#4b6584', '#597494', '#6884a4', '#7895b5', '#8aa7c7', '#9ebbd9']
        : ['#384c63', '#445b75', '#526b87', '#617b99', '#738dab', '#86a0bd'];
    } else if (isCloudy) {
      bands = ['#2d6cb3', '#3a7cc4', '#4b8ed5', '#60a2e3', '#79b7f0', '#96cbf8'];
    } else if (season === 'summer') {
      bands = ['#1b62b8', '#2774ce', '#3787e0', '#4d9bed', '#68b0f6', '#88c6fb'];
    } else if (season === 'spring') {
      bands = ['#226ec4', '#3080d6', '#4292e6', '#58a4f2', '#74b7fa', '#94ccff'];
    } else if (season === 'autumn') {
      bands = ['#285ea8', '#356eba', '#4580cc', '#5993dc', '#72a8ea', '#8ebdf4'];
    } else {
      bands = ['#236bc0', '#2b77cc', '#3584d7', '#4294e2', '#52a3ec', '#6db8f4'];
    }

    // Прямая запись пикселей в ImageData (Uint32Array) — в десятки раз быстрее попиксельных fillRect
    const isLE = new Uint8Array(new Uint32Array([0x11223344]).buffer)[0] === 0x44;
    const hexToU32 = (hex) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const gr = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return isLE
        ? ((255 << 24) | (b << 16) | (gr << 8) | r) >>> 0
        : ((r << 24) | (gr << 16) | (b << 8) | 255) >>> 0;
    };

    const bandCols = bands.map(hexToU32);
    const img = g.createImageData(w, h);
    const buf32 = new Uint32Array(img.data.buffer);

    const gradSpan = Math.max(1, h - 16);
    for (let y = 0; y < h; y++) {
      const t = Math.min(1, y / gradSpan);
      const sc = t * (bandCols.length - 1);
      const idx = Math.min(bandCols.length - 2, Math.floor(sc));
      const frac = sc - idx;
      const rowOff = y * w;
      const cCur = bandCols[idx];
      const cNext = bandCols[idx + 1];

      if (frac > 0.78) {
        buf32.fill(cNext, rowOff, rowOff + w);
      } else if (frac > 0.42) {
        const yBit = y & 1;
        for (let x = 0; x < w; x++) {
          buf32[rowOff + x] = (((x + yBit) & 1) === 0) ? cNext : cCur;
        }
      } else {
        buf32.fill(cCur, rowOff, rowOff + w);
      }
    }

    if (isNight && !isOver) {
      const starH = Math.min(h, 145 + this.padY);
      const starCount = Math.round((w * starH) / (isCloudy ? 3000 : 1500));
      const starBright = hexToU32('#f8fafc');
      const starMid = hexToU32('#cbd5e1');
      const starDim = hexToU32('#94a3b8');
      for (let i = 1; i <= starCount; i++) {
        let hx = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
        hx = Math.imul(hx ^ (hx >>> 13), 0xc2b2ae35);
        hx = (hx ^ (hx >>> 16)) >>> 0;

        let hy = Math.imul(i ^ 0x7f4a7c15, 0x27d4eb2d);
        hy = Math.imul(hy ^ (hy >>> 15), 0x165667b1);
        hy = (hy ^ (hy >>> 13)) >>> 0;

        buf32[(hy % starH) * w + (hx % w)] = (i % 5 === 0) ? starBright : (i % 2 === 0 ? starMid : starDim);
      }
    }

    g.putImageData(img, 0, 0);
    return c;
  }

  reloadScene() {
    this._rhythmCacheKey = '';
    this._clockCacheKey = '';
    this._facadeLayerDirty = true;
    this._spriteCacheEnv = '';
    this._actorCacheEnv = '';
    this._updateAutoTimeAndSeason(false);

    // Сбрасываем динамических актёров, эффекты и пасхалки без потери настроек и музыки
    this.people = [];
    this.cars = [];
    this.sideCars = [];
    this.distantCars = [];
    this.tram = null;
    this.puffs = [];
    this.droppedVehicles = [];
    this.silhouettes = [];
    this.pedLightGreen = false;
    this.pedLightTimer = 7.0;
    this.lightningFlash = 0;
    this.nextLightningTimer = 11 + Math.random() * 12;
    this.nextSmokerWaveTimer = 10 + Math.random() * 14;
    this.roofFall = { active: false, fallen: false, vy: 0, offsetY: 0, shakeTimer: 0 };
    if (this.pinkGirl) {
      this.pinkGirl.jumpY = 0;
      this.pinkGirl.jumpVy = 0;
      this.pinkGirl.squeakTimer = 0;
    }
    this.cartGroup = null;
    this.cartGroupTimer = 18 + Math.random() * 22;

    this.clouds = this._createClouds();
    this.blizzardWindPos = 0;
    this.blizzardWindCurr = 1;
    this.blizzardWindTarget = 1;
    this.blizzardWindTimer = 50 + Math.random() * 30;
    this._applyInitialWindowsForRhythm();
    this._seedInitialCrowd();
    this._seedInitialTraffic();

    if (this.needsOpenMeteo()) {
      this._fetchRealWeather(true);
    }
    this.skyOverscan = this._getSkyCanvas();
    this._syncEnvUI();
    this.render();
  }

  _seedInitialCrowd() {
    const rhythm = this.getLivingRhythm();
    this.tramSpawnTimer = rhythm.allowTram ? 1.4 : 45;
    const coats = ['#b91c1c', '#1e3a8a', '#166534', '#7c2d12', '#334155', '#6b21a8', '#0f766e', '#9a3412'];
    const effMaxPeds = this._getEffectiveMaxPeds();
    const startCount = Math.min(effMaxPeds, 20);
    const hasTransit = rhythm.allowBus || rhythm.allowTram;
    const topWaiters = hasTransit ? Math.min(3, Math.floor(startCount * 0.18)) : 0;
    const botWaiters = hasTransit ? Math.min(3, Math.floor(startCount * 0.18)) : 0;
    const archEnterProb = rhythm.mpeiOpen ? Math.min(0.75, 0.45 * rhythm.archEnterBias) : 0;

    for (let i = 0; i < startCount; i++) {
      if (i < topWaiters) {
        const spot = this._pickStopWaitSpot('top');
        this.people.push({
          kind: 'ped',
          mode: 'waitTransit',
          x: spot.stopX,
          y: spot.stopY,
          walkY: SIDEWALK_MAX_Y - 1,
          stopX: spot.stopX,
          stopY: spot.stopY,
          transitTarget: spot.transitTarget,
          waitTime: Math.random() * 4,
          enterArch: false,
          dir: Math.random() < 0.8 ? 1 : -1,
          speed: 19 + Math.random() * 10,
          coat: coats[i % coats.length],
          hat: Math.random() < 0.65 ? '#1f2937' : '#d97706',
          phase: Math.random() * 6
        });
        continue;
      }
      if (i < topWaiters + botWaiters) {
        const spot = this._pickStopWaitSpot('bot');
        this.people.push({
          kind: 'ped',
          mode: 'waitTransitBot',
          x: spot.stopX,
          y: spot.stopY,
          walkY: SIDEWALK_MAX_Y - 1,
          stopX: spot.stopX,
          stopY: spot.stopY,
          transitTarget: spot.transitTarget,
          waitTime: Math.random() * 4,
          enterArch: false,
          dir: Math.random() < 0.8 ? -1 : 1,
          speed: 19 + Math.random() * 10,
          coat: coats[i % coats.length],
          hat: Math.random() < 0.65 ? '#1f2937' : '#d97706',
          phase: Math.random() * 6
        });
        continue;
      }

      const onPlaza = i < 13;
      const x = onPlaza
        ? (212 + Math.random() * 214)
        : (Math.random() < 0.5
          ? (LEFT_LAWN_X1 + 6 + Math.random() * (175 - LEFT_LAWN_X1))
          : (465 + Math.random() * (RIGHT_LAWN_X2 - 471)));
      const willCross = i % 5 === 0;
      const enterArch = !willCross && Math.random() < archEnterProb;
      const walkY = enterArch
        ? (SIDEWALK_MIN_Y + Math.floor(Math.random() * (SIDEWALK_MAX_Y - SIDEWALK_MIN_Y)))
        : (287.2 + Math.random() * 3.3);
      const y = onPlaza ? walkY : NARROW_FRONT_WALK_Y;
      const exitDir = (!willCross && !enterArch) ? (Math.random() < 0.5 ? -1 : 1) : 0;
      const targetX = willCross
        ? (CROSSWALK_X1 + 3 + Math.random() * (CROSSWALK_X2 - CROSSWALK_X1 - 6))
        : (enterArch ? ARCH_XS[Math.floor(Math.random() * ARCH_XS.length)] : (exitDir < 0 ? -this.padX - 24 : W + this.padX + 24));
      this.people.push({
        kind: 'ped',
        mode: willCross ? 'toCrossTop' : 'walk',
        x, y, walkY, targetX, enterArch, exitDir,
        dir: targetX >= x ? 1 : -1,
        speed: 18 + Math.random() * 13,
        coat: coats[i % coats.length],
        hat: Math.random() < 0.65 ? '#1f2937' : '#d97706',
        phase: Math.random() * 6
      });
    }
    this.nextRoverTimer = 24 + Math.random() * 32;
  }

  _seedInitialTraffic() {
    const rhythm = this.getLivingRhythm();
    const effMaxCars = this._getEffectiveMaxCars();
    this.cars = [
      this._makeCar(-1, 515, 0, rhythm.allowBus), // Большой электробус только в часы работы автобусов
      this._makeCar(-1, 150, 0),
      (this.season !== 'winter' && Math.random() < 0.30)
        ? this._makeCar(-1, 370, 1, false, this._pickMotorcycleSpec())
        : this._makeCar(-1, 370, 1),
      this._makeCar(1,  95,  0),
      (rhythm.courierChance >= 0.04 && Math.random() < 0.25)
        ? this._makeCar(1, 280, 1, false, this._pickCourierSpec())
        : this._makeCar(1, 280, 1),
      this._makeCar(1,  490, 0)
    ];
    if (rhythm.isQuietNight) {
      const capTotal = effMaxCars > 0 ? Math.min(2, effMaxCars * 2) : 0;
      this.cars = capTotal > 0 ? [this._makeCar(-1, 460, 0), this._makeCar(1, 160, 1)].slice(0, capTotal) : [];
      this.sideCars = [];
      this.distantCars = [];
      return;
    }

    if (effMaxCars < 3) {
      this.cars = this.cars.filter(c => c.dir === -1).slice(0, effMaxCars)
        .concat(this.cars.filter(c => c.dir === 1).slice(0, effMaxCars));
    }

    this.sideCars = [];
    this.distantCars = [];
    if (effMaxCars > 0) {
      const sLeft = this._pickRandomCarSpec();
      this.sideCars.push({
        side: 'left',
        x: getSideRoadCenterX('left', 263) + 2.2,
        y: 263,
        dirY: 1,
        speed: 15,
        pal: sLeft.pal,
        origW: sLeft.w,
        origH: sLeft.h,
        mergeDir: Math.random() < 0.55 ? -1 : 1,
        committedMerge: false,
        waitTimer: 0
      });
      const sRight = this._pickRandomCarSpec();
      this.sideCars.push({
        side: 'right',
        x: getSideRoadCenterX('right', 274) - 2.6,
        y: 274,
        dirY: -1,
        speed: 16,
        pal: sRight.pal,
        origW: sRight.w,
        origH: sRight.h,
        crossingMain: false
      });
      const d1 = this._pickRandomCarSpec();
      this.distantCars.push({
        side: 'left', x: getSideRoadCenterX('left', 248) - 18, y: 248, dir: 1, speed: 16,
        pal: d1.pal, origW: d1.w, origH: d1.h, willTurnIntoLeftSide: true
      });
      const d2 = this._pickRandomCarSpec();
      this.distantCars.push({
        side: 'right', x: getSideRoadCenterX('right', 245) + 14, y: 245, dir: -1, speed: 15,
        pal: d2.pal, origW: d2.w, origH: d2.h, willTurnIntoLeftSide: false
      });
    }
  }

  _pickMotorcycleSpec() {
    const motoPalettes = [
      { body: '#dc2626', roof: '#f87171', dark: '#7f1d1d', helmet: '#f8fafc', jacket: '#1e293b' }, // Красный спортбайк
      { body: '#2563eb', roof: '#60a5fa', dark: '#1e3a8a', helmet: '#e2e8f0', jacket: '#0f172a' }, // Синий спорт
      { body: '#16a34a', roof: '#4ade80', dark: '#14532d', helmet: '#111827', jacket: '#1e293b' }, // Зелёный Kawasaki
      { body: '#ea580c', roof: '#fb923c', dark: '#9a3412', helmet: '#1f2937', jacket: '#1e293b' }, // Оранжевый нейкед
      { body: '#eab308', roof: '#fde047', dark: '#854d0e', helmet: '#0f172a', jacket: '#1e293b' }, // Жёлтый стрит
      { body: '#e2e8f0', roof: '#ffffff', dark: '#64748b', helmet: '#dc2626', jacket: '#1e293b' }, // Белый байк
      { body: '#334155', roof: '#94a3b8', dark: '#0f172a', helmet: '#f59e0b', jacket: '#111827' }  // Чёрный круизер
    ];
    const mp = motoPalettes[Math.floor(Math.random() * motoPalettes.length)];
    return {
      pal: {
        body: mp.body,
        roof: mp.roof,
        dark: mp.dark,
        helmet: mp.helmet,
        jacket: mp.jacket,
        bodyType: 'moto'
      },
      w: 18,
      h: 13
    };
  }

  _pickCourierSpec() {
    const courierBrands = [
      // === Популярные бренды (высокий вес — самые узнаваемые в Москве) ===
      // Яндекс Еда / Яндекс Доставка (ярко-жёлтый короб, жёлтый электровелосипед)
      { weight: 4.0, brand: 'yandex',     vehicleStyle: 'ebike', frame: '#eab308', jacket: '#facc15', helmet: '#1e293b', box: '#facc15', boxHi: '#fef08a', boxLogo: '#111827', boxDot: '#ef4444' },
      // Яндекс Лавка (бирюзово-голубой короб и форма)
      { weight: 2.8, brand: 'lavka',      vehicleStyle: 'ebike', frame: '#334155', jacket: '#0891b2', helmet: '#1e293b', box: '#06b6d4', boxHi: '#67e8f9', boxLogo: '#0f172a', boxDot: '#f8fafc' },
      // Самокат (розово-малиновый велосипед, форма и короб)
      { weight: 2.8, brand: 'samokat',    vehicleStyle: 'bike',  frame: '#fb7185', jacket: '#e11d48', helmet: '#1f2937', box: '#f43f5e', boxHi: '#fda4af', boxLogo: '#ffffff', boxDot: null },
      // ВкусВилл (насыщенно-зелёный короб и куртка)
      { weight: 2.8, brand: 'vkusvill',   vehicleStyle: 'ebike', frame: '#94a3b8', jacket: '#15803d', helmet: '#1e293b', box: '#16a34a', boxHi: '#4ade80', boxLogo: '#fef08a', boxDot: null },
      // Delivery Club / Купер (ярко-зелёный короб, тёмная куртка, серебристый электровелосипед)
      { weight: 2.8, brand: 'delivery',   vehicleStyle: 'ebike', frame: '#cbd5e1', jacket: '#1e293b', helmet: '#111827', box: '#22c55e', boxHi: '#86efac', boxLogo: '#ffffff', boxDot: null },
      // Пятёрочка Доставка (красный короб с белой полосой и зелёным акцентом)
      { weight: 2.5, brand: 'pyaterochka', vehicleStyle: 'ebike', frame: '#334155', jacket: '#b91c1c', helmet: '#111827', box: '#dc2626', boxHi: '#f87171', boxLogo: '#ffffff', boxDot: '#22c55e' },
      // Ozon Fresh (синий короб с малиново-розовым акцентом)
      { weight: 2.5, brand: 'ozon',       vehicleStyle: 'ebike', frame: '#475569', jacket: '#1d4ed8', helmet: '#0f172a', box: '#2563eb', boxHi: '#60a5fa', boxLogo: '#f43f5e', boxDot: '#ffffff' },
      // Додо Пицца (оранжевый термокороб и куртка на скутере/мопеде)
      { weight: 2.5, brand: 'dodo',       vehicleStyle: 'moped', frame: '#334155', jacket: '#ea580c', helmet: '#0f172a', box: '#f97316', boxHi: '#fdba74', boxLogo: '#111827', boxDot: '#ffffff' },
      // Перекрёсток / СДЭК (изумрудно-зелёный короб)
      { weight: 1.4, brand: 'perekrestok', vehicleStyle: 'ebike', frame: '#475569', jacket: '#065f46', helmet: '#1e293b', box: '#059669', boxHi: '#34d399', boxLogo: '#ffffff', boxDot: '#facc15' },
      // Магнит Доставка (красно-малиновый короб с белой полосой)
      { weight: 1.4, brand: 'magnit',     vehicleStyle: 'bike',  frame: '#64748b', jacket: '#9f1239', helmet: '#111827', box: '#e11d48', boxHi: '#fb7185', boxLogo: '#ffffff', boxDot: null },

      // === Курьеры со своими / разноцветными термосумками ===
      // Чёрная термосумка со светоотражающей полосой
      { weight: 1.6, brand: 'custom_black',  vehicleStyle: 'ebike', frame: '#1e293b', jacket: '#334155', helmet: '#0f172a', box: '#1e293b', boxHi: '#475569', boxLogo: '#cbd5e1', boxDot: null, custom: true },
      // Фиолетовая сумка (суши / WB / локальные сервисы)
      { weight: 1.1, brand: 'custom_purple', vehicleStyle: 'bike',  frame: '#64748b', jacket: '#312e81', helmet: '#1e293b', box: '#7c3aed', boxHi: '#a78bfa', boxLogo: '#f8fafc', boxDot: null, custom: true },
      // Бордовая термосумка (локальная пицца / вок)
      { weight: 1.0, brand: 'custom_wine',   vehicleStyle: 'moped', frame: '#475569', jacket: '#1f2937', helmet: '#0f172a', box: '#881337', boxHi: '#e11d48', boxLogo: '#fde68a', boxDot: null, custom: true },
      // Тёмно-синяя сумка (Достависта / частный курьер)
      { weight: 1.1, brand: 'custom_navy',   vehicleStyle: 'ebike', frame: '#94a3b8', jacket: '#1e3a8a', helmet: '#111827', box: '#1d4ed8', boxHi: '#93c5fd', boxLogo: '#e2e8f0', boxDot: null, custom: true },
      // Горчично-янтарная сумка
      { weight: 0.9, brand: 'custom_ochre',  vehicleStyle: 'bike',  frame: '#78716c', jacket: '#3f3f46', helmet: '#1e293b', box: '#ca8a04', boxHi: '#fde047', boxLogo: '#1f2937', boxDot: null, custom: true },
      // Серебристо-серая термосумка
      { weight: 1.0, brand: 'custom_silver', vehicleStyle: 'ebike', frame: '#334155', jacket: '#0f172a', helmet: '#1e293b', box: '#64748b', boxHi: '#cbd5e1', boxLogo: '#f8fafc', boxDot: null, custom: true },
      // Морская волна / тиловая сумка
      { weight: 0.9, brand: 'custom_teal',   vehicleStyle: 'bike',  frame: '#475569', jacket: '#1e293b', helmet: '#0f172a', box: '#0d9488', boxHi: '#5eead4', boxLogo: '#ffffff', boxDot: null, custom: true },
      // Оливково-хаки сумка
      { weight: 0.8, brand: 'custom_olive',  vehicleStyle: 'ebike', frame: '#57534e', jacket: '#292524', helmet: '#111827', box: '#4d7c0f', boxHi: '#a3e635', boxLogo: '#fef9c3', boxDot: null, custom: true },
      // Кофейно-коричневая сумка (пекарни / кофейни)
      { weight: 0.8, brand: 'custom_brown',  vehicleStyle: 'bike',  frame: '#94a3b8', jacket: '#451a03', helmet: '#1e293b', box: '#92400e', boxHi: '#f59e0b', boxLogo: '#fef3c7', boxDot: null, custom: true }
    ];
    let totalW = 0;
    for (const cb of courierBrands) totalW += cb.weight;
    let r = Math.random() * totalW;
    let pick = courierBrands[0];
    for (const cb of courierBrands) {
      r -= cb.weight;
      if (r <= 0) { pick = cb; break; }
    }
    // Многие курьеры (и часть брендовых, и почти все со своими сумками) ездят в своей повседневной куртке
    const civilianJackets = ['#1e293b', '#334155', '#1f2937', '#3f6212', '#1e3a8a', '#7f1d1d', '#57534e', '#4c1d95', '#0f766e'];
    const useCivilianJacket = pick.custom ? (Math.random() < 0.82) : (Math.random() < 0.38);
    const jacket = useCivilianJacket
      ? civilianJackets[Math.floor(Math.random() * civilianJackets.length)]
      : pick.jacket;
    return {
      pal: {
        body: pick.frame,
        roof: pick.boxHi,
        dark: '#0f172a',
        jacket,
        helmet: pick.helmet,
        box: pick.box,
        boxHi: pick.boxHi,
        boxLogo: pick.boxLogo,
        boxDot: pick.boxDot,
        brand: pick.brand,
        vehicleStyle: pick.vehicleStyle,
        bodyType: 'courier'
      },
      w: 15,
      h: 13
    };
  }

  _pickRandomCarSpec(allowCourier = false) {
    const palettes = [
      { body: '#dc2626', roof: '#f87171', dark: '#7f1d1d' }, // Красный
      { body: '#881337', roof: '#be123c', dark: '#4c0519' }, // Вишнёвый
      { body: '#2563eb', roof: '#60a5fa', dark: '#1e3a8a' }, // Синий
      { body: '#0284c7', roof: '#7dd3fc', dark: '#075985' }, // Голубой
      { body: '#eab308', roof: '#fde047', dark: '#854d0e', isTaxi: true }, // Такси
      { body: '#e2e8f0', roof: '#ffffff', dark: '#64748b' }, // Белый
      { body: '#94a3b8', roof: '#cbd5e1', dark: '#475569' }, // Серебристый
      { body: '#334155', roof: '#64748b', dark: '#0f172a' }, // Графитовый
      { body: '#0f766e', roof: '#2dd4bf', dark: '#115e59' }, // Бирюзовый
      { body: '#15803d', roof: '#4ade80', dark: '#14532d' }, // Изумрудный
      { body: '#4d7c0f', roof: '#a3e635', dark: '#365314' }, // Оливковый
      { body: '#ea580c', roof: '#fb923c', dark: '#9a3412' }, // Оранжевый
      { body: '#6d28d9', roof: '#a78bfa', dark: '#4c1d95' }, // Фиолетовый
      { body: '#78350f', roof: '#b45309', dark: '#451a03' }, // Бронзово-коричневый
      { body: '#d6c7b2', roof: '#f5efe6', dark: '#8c7a65' }  // Бежевый металлик
    ];

    const matizPalettes = [
      { body: '#facc15', roof: '#fef08a', dark: '#a16207' }, // Лимонно-жёлтый Матиз
      { body: '#be185d', roof: '#f472b6', dark: '#831843' }, // Вишнёво-малиновый Матиз
      { body: '#65a30d', roof: '#a3e635', dark: '#3f6212' }, // Салатовый Матиз
      { body: '#0284c7', roof: '#7dd3fc', dark: '#075985' }, // Васильковый Матиз
      { body: '#ea580c', roof: '#fdba74', dark: '#9a3412' }, // Рыжий Матиз
      { body: '#94a3b8', roof: '#e2e8f0', dark: '#475569' }  // Серебристый Матиз
    ];

    const roll = Math.random();
    let courierChance = 0;
    if (allowCourier) {
      const rhythm = this.getLivingRhythm();
      const baseCourier = rhythm.courierChance !== undefined ? rhythm.courierChance : 0.09;
      // В плохую погоду (дождь, снег, метель, гроза, туман) заказывают доставку заметно чаще
      const weatherBoost = (this.isBlizzard || this.isStorm)
        ? 1.45
        : ((this.isRain || this.isSnow || this.isFog) ? 1.32 : 1.0);
      courierChance = Math.min(0.24, baseCourier * weatherBoost);
    }
    const motoChance = this.season === 'winter' ? 0 : 0.05;
    let pal, w, h = 16;

    if (roll < 0.035) {
      pal = { body: '#f8fafc', roof: '#ffffff', dark: '#cbd5e1', isAmbulance: true };
      w = 54;
      h = 20;
    } else if (roll < 0.060) {
      pal = { body: '#dc2626', roof: '#ef4444', dark: '#991b1b', isFireTruck: true };
      w = 70;
      h = 24;
    } else if (roll < 0.075) {
      pal = { body: '#111827', roof: '#334155', dark: '#090d16', isSkSedan: true };
      w = 42;
    } else if (roll < 0.092) {
      pal = { body: '#172554', roof: '#1e3a8a', dark: '#1e293b', isSkVan: true };
      w = 45;
    } else if (roll < 0.092 + courierChance) {
      return this._pickCourierSpec();
    } else if (roll < 0.092 + courierChance + motoChance) {
      return this._pickMotorcycleSpec();
    } else if (roll < 0.092 + courierChance + motoChance + 0.10) {
      // Цельнометаллические ГАЗели / фургоны (чаще всего просто белые)
      const vanPals = [
        { body: '#f8fafc', roof: '#ffffff', dark: '#cbd5e1', stripe: null },
        { body: '#f8fafc', roof: '#ffffff', dark: '#cbd5e1', stripe: null },
        { body: '#f1f5f9', roof: '#ffffff', dark: '#94a3b8', stripe: null },
        { body: '#f8fafc', roof: '#ffffff', dark: '#cbd5e1', stripe: '#2563eb' },
        { body: '#f8fafc', roof: '#ffffff', dark: '#cbd5e1', stripe: '#f59e0b' },
        { body: '#e2e8f0', roof: '#f8fafc', dark: '#64748b', stripe: null },
        { body: '#cbd5e1', roof: '#e2e8f0', dark: '#64748b', stripe: null },
        { body: '#1d4ed8', roof: '#3b82f6', dark: '#1e3a8a', stripe: '#f8fafc' }
      ];
      const vp = vanPals[Math.floor(Math.random() * vanPals.length)];
      pal = { body: vp.body, roof: vp.roof, dark: vp.dark, stripe: vp.stripe, bodyType: 'van' };
      w = 54;
      h = 20;
    } else if (roll < 0.092 + courierChance + motoChance + 0.17) {
      // Портеры и ГАЗели с белой изотермической будкой
      const cabPals = [
        { cab: '#f8fafc', cabRoof: '#ffffff', cabDark: '#cbd5e1' },
        { cab: '#f8fafc', cabRoof: '#ffffff', cabDark: '#cbd5e1' },
        { cab: '#1d4ed8', cabRoof: '#3b82f6', cabDark: '#1e3a8a' },
        { cab: '#334155', cabRoof: '#64748b', cabDark: '#0f172a' },
        { cab: '#b91c1c', cabRoof: '#ef4444', cabDark: '#7f1d1d' },
        { cab: '#cbd5e1', cabRoof: '#f1f5f9', cabDark: '#64748b' }
      ];
      const cp = cabPals[Math.floor(Math.random() * cabPals.length)];
      const boxStripe = Math.random() < 0.30 ? ['#2563eb', '#16a34a', '#ea580c', '#dc2626'][Math.floor(Math.random() * 4)] : null;
      const isHeavyTruck = Math.random() < 0.45;
      pal = { body: '#f8fafc', roof: '#ffffff', dark: '#cbd5e1', cab: cp.cab, cabRoof: cp.cabRoof, cabDark: cp.cabDark, stripe: boxStripe, bodyType: 'boxtruck', isHeavy: isHeavyTruck };
      w = isHeavyTruck ? 68 : 58; // Грузовая ГАЗель/Портер (58), крупный городской грузовик-фургон (68)
      h = isHeavyTruck ? 25 : 23;
    } else if (roll < 0.092 + courierChance + motoChance + 0.23) {
      // Бортовые ГАЗели / Портеры с тентом
      const cabPals = [
        { cab: '#f8fafc', cabRoof: '#ffffff', cabDark: '#cbd5e1' },
        { cab: '#f8fafc', cabRoof: '#ffffff', cabDark: '#cbd5e1' },
        { cab: '#0284c7', cabRoof: '#38bdf8', cabDark: '#0369a1' },
        { cab: '#334155', cabRoof: '#64748b', cabDark: '#0f172a' },
        { cab: '#15803d', cabRoof: '#4ade80', cabDark: '#14532d' }
      ];
      const tentPals = [
        { body: '#94a3b8', roof: '#cbd5e1', dark: '#475569' }, // Серый тент
        { body: '#1d4ed8', roof: '#3b82f6', dark: '#1e3a8a' }, // Синий тент
        { body: '#d6c7b2', roof: '#efe7da', dark: '#8c7a65' }, // Светло-бежевый тент
        { body: '#3f6212', roof: '#65a30d', dark: '#1a2e05' }  // Хаки/зелёный тент
      ];
      const cp = cabPals[Math.floor(Math.random() * cabPals.length)];
      const tp = tentPals[Math.floor(Math.random() * tentPals.length)];
      const isHeavyTruck = Math.random() < 0.45;
      pal = { body: tp.body, roof: tp.roof, dark: tp.dark, cab: cp.cab, cabRoof: cp.cabRoof, cabDark: cp.cabDark, bodyType: 'tenttruck', isHeavy: isHeavyTruck };
      w = isHeavyTruck ? 68 : 58;
      h = isHeavyTruck ? 25 : 23;
    } else if (roll < 0.092 + courierChance + motoChance + 0.31) {
      const mp = matizPalettes[Math.floor(Math.random() * matizPalettes.length)];
      pal = { body: mp.body, roof: mp.roof, dark: mp.dark, bodyType: 'matiz' };
      w = 30;
      h = 15;
    } else {
      const base = palettes[Math.floor(Math.random() * palettes.length)];
      const types = base.isTaxi
        ? ['sedan', 'sedan', 'wagon']
        : ['sedan', 'hatchback', 'wagon', 'suv', 'coupe'];
      const bodyType = types[Math.floor(Math.random() * types.length)];
      pal = { body: base.body, roof: base.roof, dark: base.dark, isTaxi: !!base.isTaxi, bodyType };

      if (bodyType === 'hatchback') w = 36;
      else if (bodyType === 'wagon') w = 44;
      else if (bodyType === 'suv') { w = 45; h = 17; }
      else if (bodyType === 'coupe') w = 41;
      else w = 41 + (Math.random() < 0.5 ? 1 : 0);
    }
    return { pal, w, h };
  }

  _makeCar(dir, startX = null, lane = null, forceBus = false, forcedSpec = null) {
    if (forceBus) {
      const busLane = dir === -1 ? 0 : 1; // Самая верхняя (0) и самая нижняя (1) полосы
      const w = 76; // Односекционный кузов, увеличенный пропорционально высоте трамвая
      const x = startX !== null ? startX : (dir === 1 ? -this.padX - w / 2 - 30 : W + this.padX + w / 2 + 30);
      return {
        dir,
        lane: busLane,
        x,
        y: dir === -1 ? UPPER_LANE_YS[busLane] : LOWER_LANE_YS[busLane],
        w,
        h: 21,
        maxSpeed: 46 + Math.random() * 5,
        speed: 46,
        hasStoppedMid: startX !== null && ((TRAM_MID_STOP_X - x) * dir < 18),
        doorsOpen: false,
        stopTimer: 0,
        pal: { body: '#0284c7', roof: '#38bdf8', dark: '#0369a1', isBus: true }
      };
    }

    const outerLane = dir === -1 ? 0 : 1; // Крайние полосы у тротуаров (верхняя 0 и нижняя 1)
    let chosenLane = lane !== null ? lane : (Math.random() < 0.5 ? 0 : 1);
    const spec = forcedSpec || this._pickRandomCarSpec(chosenLane === outerLane);
    const { pal, w, h } = spec;
    const isCourier = pal.bodyType === 'courier';
    if (isCourier) {
      chosenLane = outerLane;
    }
    const isSpecial = pal.isAmbulance || pal.isFireTruck || pal.isSkSedan || pal.isSkVan;
    const isCommercial = pal.bodyType === 'van' || pal.bodyType === 'boxtruck' || pal.bodyType === 'tenttruck';
    const x = startX !== null ? startX : (dir === 1 ? -this.padX - w - 24 : W + this.padX + w + 24);

    // Машины на нужной полосе (верхняя полоса 0 направо на ул. Лапина, нижняя полоса 0 налево на ул. Лапина) могут повернуть на правую улицу
    // Курьеры на верхней крайней полосе (dir === -1, lane === 0) тоже могут сворачивать направо на ул. Лапина
    const canPlanTurn = (
      (chosenLane === 0 && dir === -1 && x > RIGHT_SIDE_ROAD_CX + 26) ||
      (!isCourier && chosenLane === 0 && dir === 1 && x < RIGHT_SIDE_ROAD_CX - 30)
    );
    const willTurnRightSide = canPlanTurn && Math.random() < (isCourier ? 0.30 : 0.24);
    const botDownX = BOT_SIDE_ROAD_CX - 11;
    const canPlanBotTurn = (
      (chosenLane === 1 && dir === 1 && x < botDownX - 24) ||
      (!isCourier && chosenLane === 1 && dir === -1 && x > botDownX + 28)
    );
    const willTurnBottomSide = canPlanBotTurn && Math.random() < (dir === 1 ? 0.24 : 0.16);

    return {
      dir,
      lane: chosenLane,
      x,
      y: dir === -1 ? UPPER_LANE_YS[chosenLane] : LOWER_LANE_YS[chosenLane],
      w,
      h,
      maxSpeed: (isSpecial ? 62 : (pal.bodyType === 'moto' ? 66 : (isCommercial ? 46 : (pal.bodyType === 'matiz' ? 48 : 52)))) + Math.random() * (isCommercial ? 12 : 18),
      speed: forcedSpec ? (startX !== null ? 54 : 18) : 50,
      willTurnRightSide,
      willTurnBottomSide,
      blinker: null,
      turnWaitTimer: 0,
      pal
    };
  }

  _makeTram(dir, forceSweeper = null) {
    const sweeperChance = (this.season === 'winter' || this.isSnow) ? 0.16 : 0;
    const isSweeper = forceSweeper !== null
      ? Boolean(forceSweeper)
      : (!this.lastTramWasSweeper && Math.random() < sweeperChance);
    this.lastTramWasSweeper = isSweeper;
    const w = isSweeper ? 70 : 136;
    return {
      dir,
      isSweeper,
      x: dir === 1 ? -this.padX - w / 2 - 30 : W + this.padX + w / 2 + 30,
      y: dir === -1 ? TRAM_UPPER_Y : TRAM_LOWER_Y,
      w,
      h: 20,
      maxSpeed: isSweeper ? 46 : 52,
      speed: isSweeper ? 44 : 50,
      hasStoppedMid: isSweeper, // Трамвай-снегоочиститель с щётками проезжает остановки без остановки
      doorsOpen: false,
      stopTimer: 0,
      brushPhase: 0,
      sprayTimer: 0
    };
  }

  /* ===================================================================
     ДВИЖЕНИЕ ДВУХПОЛОСНОГО ПОТОКА, ТРАМВАЯ И ПЕШЕХОДОВ
     =================================================================== */
  _hasPedestrianOnCrosswalkRoad() {
    for (const p of this.people) {
      if ((p.mode === 'crossingDown' || p.mode === 'crossingUp') && p.y >= 291 && p.y <= 359) {
        return true;
      }
    }
    return false;
  }

  // Зебра безопасна для входа, только если на ней нет движущихся машин/автобуса/трамвая
  _isVehicleOnCrosswalkSpan(v) {
    const left = v.x - v.w / 2 - (v.dir === -1 && v.speed > 1.5 ? 12 : 2);
    const right = v.x + v.w / 2 + (v.dir === 1 && v.speed > 1.5 ? 12 : 2);
    return right >= CROSSWALK_X1 - 2 && left <= CROSSWALK_X2 + 2;
  }

  _isVehicleMovingAcrossCrosswalk() {
    for (const c of this.cars) {
      if (this._isVehicleOnCrosswalkSpan(c)) return true;
    }
    if (this.tram && this._isVehicleOnCrosswalkSpan(this.tram)) {
      return true;
    }
    return false;
  }

  _isLaneOccupiedOnCrosswalk(px, curY, nextY) {
    const hitsHoriz = (v) => {
      if ((v.x + v.w / 2) < CROSSWALK_X1 - 10 || (v.x - v.w / 2) > CROSSWALK_X2 + 10) return false;
      const l = v.x - v.w / 2 - (v.dir === -1 && v.speed > 1.5 ? 14 : 5);
      const r = v.x + v.w / 2 + (v.dir === 1 && v.speed > 1.5 ? 14 : 5);
      return px >= l && px <= r;
    };

    const goingDown = nextY > curY;

    // 1. Трамвай (верхний 323 и нижний 338) — держим людей до рельсов сверху и ниже габарита головы снизу
    if (this.tram && hitsHoriz(this.tram)) {
      const tr = this.tram;
      if (goingDown) {
        if (curY <= 315.5 && nextY > 313.2) return true;
      } else {
        const safeBelowTram = tr.y + 11; // 349 для нижнего вагона, 334 для верхнего
        if (curY >= safeBelowTram - 2.5 && nextY < safeBelowTram) return true;
      }
    }

    // 2. Легковые машины и высокие электробусы на верхней и нижней дорогах
    for (const c of this.cars) {
      if (!hitsHoriz(c)) continue;
      if (c.dir === -1) {
        // Верхняя двухполосная дорога (302, 311)
        if (goingDown) {
          if (curY <= 293.5 && nextY > 291.2) return true;
        } else {
          const safeBelowUpper = c.y + 11; // 313 или 322
          if (curY >= safeBelowUpper - 2.5 && nextY < safeBelowUpper) return true;
        }
      } else {
        // Нижняя двухполосная дорога (349, 358)
        if (goingDown) {
          const safeAboveLower = c.y - 8; // 341 или 350
          if (curY <= safeAboveLower + 2.5 && nextY > safeAboveLower) return true;
        } else {
          if (curY >= 357.0 && nextY < 359.0) return true;
        }
      }
    }
    return false;
  }

  _getBottomOffscreenY() {
    // Ниже максимального возможного отступа снизу (10%) с запасом под полный рост спрайта пешехода
    const maxOffsetPx = Math.ceil(this.viewH * 0.10);
    return H + Math.max(this.padBot, maxOffsetPx) + 18;
  }

  _pickBotWalkY() {
    // Строго в створе нижней зебры (y = 363..370), чтобы и люди, и роверы, и самокаты шли по самой зебре
    return 364.8 + Math.random() * 3.0;
  }

  _getBadWeatherTaxiFactor() {
    if (this.isStorm || this.isBlizzard) return 1.0;
    if (this.isRain) return 0.75;
    if (this.isSnow || this.isFog) return 0.35;
    return 0.0;
  }

  _pickStopWaitSpot(side = 'top') {
    const zones = side === 'bot'
      ? [[265, 293], [304, 334], [341, 349]]
      : [[271, 292], [306, 334], [346, 353]];
    const waitModes = side === 'bot'
      ? ['waitTransitBot', 'toTransitStopBot', 'approachStopBot']
      : ['waitTransit', 'toTransitStop'];

    let bestX = 280;
    for (let attempt = 0; attempt < 8; attempt++) {
      const zn = zones[Math.floor(Math.random() * zones.length)];
      const candX = zn[0] + Math.random() * (zn[1] - zn[0]);
      const crowded = this.people.some(
        p => waitModes.includes(p.mode) && Math.abs((p.stopX || p.x) - candX) < 5
      );
      bestX = candX;
      if (!crowded) break;
    }
    const rhythm = this.getLivingRhythm();
    const badWeatherTaxi = this._getBadWeatherTaxiFactor();
    let transitTarget = 'any';
    if (rhythm.allowBus && rhythm.allowTram) {
      const taxiShare = 0.14 + 0.40 * badWeatherTaxi; // 14% в ясную погоду, до 54% в грозу/метель
      const r = Math.random();
      if (r < taxiShare) {
        transitTarget = 'taxi';
      } else {
        const rem = (r - taxiShare) / Math.max(0.01, 1 - taxiShare);
        transitTarget = rem < 0.42 ? 'tram' : (rem < 0.82 ? 'bus' : 'any');
      }
    } else if (rhythm.allowBus) {
      const taxiShare = 0.20 + 0.38 * badWeatherTaxi;
      transitTarget = Math.random() < taxiShare ? 'taxi' : 'bus';
    } else if (rhythm.allowTram) {
      const taxiShare = 0.20 + 0.38 * badWeatherTaxi;
      transitTarget = Math.random() < taxiShare ? 'taxi' : 'tram';
    } else {
      transitTarget = 'taxi';
    }
    const botStopY = this.padBot >= 4
      ? (363.2 + Math.random() * 1.4)
      : (359.2 + Math.random() * 0.6);
    return {
      stopX: bestX,
      stopY: side === 'bot' ? botStopY : (289.8 + Math.random() * 1.1),
      transitTarget
    };
  }

  _hasVehicleBoarders(veh) {
    for (const p of this.people) {
      if ((p.mode === 'boardBus' || p.mode === 'boardTram' || p.mode === 'boardTramBot') && p.boardVehicle === veh) {
        return true;
      }
    }
    return false;
  }

  _hasTramPassengerOnUpperRoad() {
    for (const p of this.people) {
      if ((p.mode === 'tramExitUp' || p.mode === 'boardTram') && p.y >= 289 && p.y <= 324) {
        return true;
      }
    }
    return false;
  }

  _hasTramPassengerOnLowerRoad() {
    for (const p of this.people) {
      if ((p.mode === 'tramExitDown' || p.mode === 'boardTramBot') && p.y >= 335 && p.y <= 362) {
        return true;
      }
    }
    return false;
  }

  _hasTramPassengerOnTracks() {
    for (const p of this.people) {
      if ((p.mode === 'tramExitUp' || p.mode === 'tramExitDown' || p.mode === 'boardTram' || p.mode === 'boardTramBot') && p.y >= 290 && p.y <= 359) {
        return true;
      }
    }
    return false;
  }

  _hasPedestrianOnSideZebra(roadCx) {
    // Строго внутри самой асфальтовой зебры (|x - roadCx| <= 12.2), строго меньше зоны ожидания на бордюре (>= 12.4)
    for (const p of this.people) {
      if (p.kind !== 'panic' && p.mode !== 'sideWalkIn' && p.mode !== 'sideWalkOut' &&
          Math.abs(p.x - roadCx) <= 12.2 && p.y >= 285 && p.y <= 295) {
        return true;
      }
    }
    // Проверяем также группу в халатах с тележкой, если она пересекает эту зебру
    const cg = this.cartGroup;
    if (cg && !(cg.smokeBreak && cg.smokeBreak.active)) {
      const pts = this._getCartWaypoints(cg.dir);
      const leadPos = this._evalCartPath(pts, Math.max(0, cg.soloCart ? cg.cartDist : cg.dist));
      const tailPos = this._evalCartPath(pts, Math.max(0, cg.dist - cg.maxLag));
      const minX = Math.min(leadPos.x, tailPos.x);
      const maxX = Math.max(leadPos.x, tailPos.x);
      if ((leadPos.y >= 285 && leadPos.y <= 295) || (tailPos.y >= 285 && tailPos.y <= 295)) {
        if (minX <= roadCx + 12.2 && maxX >= roadCx - 12.2) return true;
      }
    }
    return false;
  }

  _hasSideCarOnZebra(roadCx) {
    // Срабатывает сразу как машина начала выезд на зебру (committedMerge с y = 281 слева или въезд справа с y = 285..300)
    for (const sc of this.sideCars) {
      if (Math.abs(sc.x - roadCx) >= 14) continue;
      if (sc.side === 'left' && sc.committedMerge && sc.y >= 281 && sc.y <= 296) return true;
      if (sc.side === 'right' && sc.y >= 285 && sc.y <= 300) return true;
    }
    return false;
  }

  _shouldWaitSideZebra(x, dir) {
    // Пешеходы, роверы и быстрые велосипеды/самокаты останавливаются ДО края зебры (12.4..19.5 > 12.2 — без мёртвой зоны и без взаимной блокировки!)
    for (const roadCx of [LEFT_SIDE_ROAD_CX, RIGHT_SIDE_ROAD_CX]) {
      const distToEdge = (roadCx - x) * dir;
      if (distToEdge >= 12.4 && distToEdge <= 19.5 && this._hasSideCarOnZebra(roadCx)) {
        return true;
      }
    }
    return false;
  }

  _hasPedestrianOnBotSideZebra() {
    for (const p of this.people) {
      if ((p.mode === 'botWalk' || p.mode === 'botRide') && p.y >= 361 && p.y <= 373) {
        if (Math.abs(p.x - BOT_SIDE_ROAD_CX) <= BOT_ROAD_HALF_W + 1.0) return true;
      }
    }
    return false;
  }

  _hasCarOnBotSideZebra() {
    for (const sc of this.sideCars) {
      if (sc.side === 'bottomDown' && sc.y >= 352 && sc.y <= 376) return true;
      if (sc.side === 'bottomUp' && sc.committedMerge && sc.y >= 354 && sc.y <= 377) return true;
    }
    return false;
  }

  _shouldWaitBotSideZebra(x, y, dir) {
    const distToEdge = (BOT_SIDE_ROAD_CX - x) * dir;
    if (distToEdge >= BOT_ROAD_HALF_W + 1.4 && distToEdge <= BOT_ROAD_HALF_W + 9.5 && this._hasCarOnBotSideZebra()) {
      return true;
    }
    return false;
  }

  _isMergeSlotClear(dir, spawnX, lane, newW, ignoreStoppedRear = false) {
    const newHalf = newW / 2;
    const newLeft = spawnX - newHalf;
    const newRight = spawnX + newHalf;
    for (const c of this.cars) {
      if (c.dir !== dir || c.lane !== lane) continue;
      const cLeft = c.x - c.w / 2;
      const cRight = c.x + c.w / 2;
      // Асимметричный зазор: сзади достаточно 2px (уступающая машина стоит за стоп-линией), спереди — 10px до бампера
      if (dir === 1) {
        if (ignoreStoppedRear && c.speed < 2 && cRight <= newLeft + 4) continue;
        if (cRight > newLeft - 2 && cLeft < newRight + 10) return false;
      } else {
        if (ignoreStoppedRear && c.speed < 2 && cLeft >= newRight - 4) continue;
        if (cLeft < newRight + 2 && cRight > newLeft - 10) return false;
      }
    }
    return true;
  }

  _isMainRoadCrossingClear(roadCx, needUpper, needTram, needLower, mergeDir = 0, targetLane = 0) {
    const crossAll = needUpper && needLower;
    const farLookahead = crossAll ? 126 : 82;
    if (needTram && this.tram) {
      const tr = this.tram;
      const trHalf = tr.w / 2;
      // Направленный запас под скорость трамвая (52 px/s): пока машина доедет до рельсов, трамвай проходит ~90-120px
      if (tr.dir === -1) {
        if (tr.x + trHalf > roadCx - 24 && tr.x - trHalf < roadCx + 125) return false;
      } else {
        if (tr.x - trHalf < roadCx + 24 && tr.x + trHalf > roadCx - 125) return false;
      }
    }
    for (const c of this.cars) {
      const half = c.w / 2;
      if (needUpper && c.dir === -1) {
        // Пропускаем дальнюю полосу только если сливаемся в ближнюю (lane 0); если пересекаем к lane 1 — проверяем ОБЕ полосы
        if (mergeDir === -1 && targetLane === 0 && c.lane !== 0) continue;
        if (c.x + half > roadCx - 30 && c.x - half < roadCx + farLookahead) return false;
      }
      if (needLower && c.dir === 1) {
        // Курьеры сливаются в крайнюю нижнюю полосу (lane 1), поэтому ОБЯЗАТЕЛЬНО проверяем и внутреннюю нижнюю полосу (lane 0)!
        if (mergeDir === 1 && targetLane === 0 && c.lane !== 0) continue;
        if (c.x - half < roadCx + 30 && c.x + half > roadCx - farLookahead) return false;
      }
    }
    return true;
  }

  _updateSideAndDistantTraffic(dt) {
    // Дальняя двухсторонняя дорога видна строго в створах проездов: слева (-112..-69), справа (709..750)
    const leftCorridorL = -118;
    const leftCorridorR = LEFT_PAV_X1 + 4;
    const rightCorridorL = RIGHT_PAV_X2 - 4;
    const rightCorridorR = 756;

    // 1. Спавн машин на дальней двухсторонней улице (Энергетическая ул.) слева и справа
    const rhythmSide = this.getLivingRhythm();
    const effMaxCarsSide = this._getEffectiveMaxCars();
    if (effMaxCarsSide > 0 && !rhythmSide.isQuietNight) {
      const rateScale = 10 / Math.max(2, effMaxCarsSide);

      this.distantSpawnLeftTimer -= dt;
      if (this.distantSpawnLeftTimer <= 0) {
        const leftDist = this.distantCars.filter(dc => dc.side === 'left');
        if (leftDist.length < 3) {
          const goRight = Math.random() < 0.55;
          const sx = goRight ? leftCorridorL : leftCorridorR;
          const blocked = leftDist.some(dc => dc.dir === (goRight ? 1 : -1) && Math.abs(dc.x - sx) < 16);
          if (!blocked) {
            const spec = this._pickRandomCarSpec(Math.random() < 0.35);
            this.distantCars.push({
              side: 'left',
              x: sx,
              y: goRight ? 248 : 245,
              dir: goRight ? 1 : -1,
              speed: 14 + Math.random() * 5,
              pal: spec.pal,
              origW: spec.w,
              origH: spec.h,
              willTurnIntoLeftSide: Math.random() < 0.65
            });
          }
        }
        this.distantSpawnLeftTimer = Math.max(1.2, (2.2 + Math.random() * 2.4) * rateScale);
      }

      this.distantSpawnRightTimer -= dt;
      if (this.distantSpawnRightTimer <= 0) {
        const rightDist = this.distantCars.filter(dc => dc.side === 'right');
        if (rightDist.length < 3) {
          const goRight = Math.random() < 0.5;
          const sx = goRight ? rightCorridorL : rightCorridorR;
          const blocked = rightDist.some(dc => dc.dir === (goRight ? 1 : -1) && Math.abs(dc.x - sx) < 16);
          if (!blocked) {
            const spec = this._pickRandomCarSpec(Math.random() < 0.35);
            this.distantCars.push({
              side: 'right',
              x: sx,
              y: goRight ? 248 : 245,
              dir: goRight ? 1 : -1,
              speed: 14 + Math.random() * 5,
              pal: spec.pal,
              origW: spec.w,
              origH: spec.h,
              willTurnIntoLeftSide: false
            });
          }
        }
        this.distantSpawnRightTimer = Math.max(1.5, (2.8 + Math.random() * 2.8) * rateScale);
      }

      // 1б. Спавн машин снизу на 1-м Краснокурсантском пр-де (правая полоса вверх к Красноказарменной ул.)
      if (this.padBot >= 3) {
        this.botRoadSpawnTimer = (this.botRoadSpawnTimer ?? 2.2) - dt;
        if (this.botRoadSpawnTimer <= 0) {
          const botUpCars = this.sideCars.filter(sc => sc.side === 'bottomUp');
          const spawnY = this._getBottomOffscreenY() + 22;
          const busy = botUpCars.some(sc => sc.y > spawnY - 30);
          if (botUpCars.length < 3 && !busy) {
            const spec = this._pickRandomCarSpec(Math.random() < 0.25);
            this.sideCars.push({
              side: 'bottomUp',
              x: BOT_SIDE_ROAD_CX + 11,
              y: spawnY,
              dirY: -1,
              speed: 24,
              pal: spec.pal,
              origW: spec.w,
              origH: spec.h,
              mergeDir: Math.random() < 0.58 ? 1 : -1,
              committedMerge: false,
              waitTimer: 0
            });
          }
          this.botRoadSpawnTimer = Math.max(2.0, (4.0 + Math.random() * 3.8) * rateScale);
        }
      }
    }

    // 2. Движение машин по дальней двухсторонней улице и поворот на левый проезд (Энергетический пр-д)
    for (let i = this.distantCars.length - 1; i >= 0; i--) {
      const dc = this.distantCars[i];
      let moveSp = dc.speed;
      for (let j = 0; j < this.distantCars.length; j++) {
        const other = this.distantCars[j];
        if (other === dc || other.side !== dc.side || other.dir !== dc.dir) continue;
        const ahead = (other.x - dc.x) * dc.dir;
        if ((ahead > 0 && ahead < 13) || (ahead === 0 && j < i)) {
          moveSp = 0;
          break;
        } else if (ahead > 0 && ahead < 20) {
          const followSp = other.speed + (ahead - 15) * 1.8;
          moveSp = Math.min(moveSp, Math.max(0, followSp));
        }
      }
      if (moveSp > 0) {
        dc.x += dc.dir * moveSp * dt;
      }

      const leftTurnX = getSideRoadCenterX('left', 248) + 1.5;
      if (dc.side === 'left' && dc.willTurnIntoLeftSide && Math.abs(dc.x - leftTurnX) < 2.2) {
        const leftSideCount = this.sideCars.filter(sc => sc.side === 'left').length;
        const entranceBusy = this.sideCars.some(sc => sc.side === 'left' && sc.y < 260);
        // При левом повороте с верхней полосы (dir === -1) пропускаем встречные машины на нижней полосе (dir === 1)
        const oncomingBusy = dc.dir === -1 && this.distantCars.some(
          other => other !== dc && other.side === 'left' && other.dir === 1 &&
            other.x > leftTurnX - 15 && other.x < leftTurnX + 11
        );
        if (leftSideCount < 4 && !entranceBusy && !oncomingBusy) {
          this.sideCars.push({
            side: 'left',
            x: leftTurnX,
            y: 248,
            dirY: 1,
            speed: 11,
            pal: dc.pal,
            origW: dc.origW,
            origH: dc.origH,
            mergeDir: Math.random() < 0.55 ? -1 : 1,
            committedMerge: false,
            waitTimer: 0
          });
          this.distantCars.splice(i, 1);
          continue;
        }
        dc.willTurnIntoLeftSide = false;
      }

      if (dc.side === 'left') {
        if ((dc.dir === -1 && dc.x < leftCorridorL - 4) || (dc.dir === 1 && dc.x > leftCorridorR + 4)) {
          this.distantCars.splice(i, 1);
        }
      } else {
        if ((dc.dir === 1 && dc.x > rightCorridorR + 4) || (dc.dir === -1 && dc.x < rightCorridorL - 4)) {
          this.distantCars.splice(i, 1);
        }
      }
    }

    // 3. Движение машин по обеим второстепенным улицам (слева — в кадр, справа — из кадра)
    const leftZebraBusy = this._hasPedestrianOnSideZebra(LEFT_SIDE_ROAD_CX);
    const rightZebraBusy = this._hasPedestrianOnSideZebra(RIGHT_SIDE_ROAD_CX);

    for (let i = this.sideCars.length - 1; i >= 0; i--) {
      const sc = this.sideCars[i];
      const t = Math.max(0, Math.min(1, (sc.y - 246) / 46));
      const pScale = Math.pow(t, 1.35);
      let mustStop = false;

      // Плавная дистанция до впереди идущей машины на той же второстепенной улице (без рывков разгон/тормоз)
      let leadCapSp = Infinity;
      let nearestAhead = Infinity;
      let leadSc = null;
      for (const other of this.sideCars) {
        if (other === sc || other.side !== sc.side) continue;
        const ahead = (other.y - sc.y) * sc.dirY;
        if (ahead > 0 && ahead < nearestAhead) {
          nearestAhead = ahead;
          leadSc = other;
        }
      }
      if (leadSc) {
        const minGap = sc.y > 292 ? 26 : (7 + pScale * 15);
        if (nearestAhead < minGap * 0.85) {
          mustStop = true;
        } else if (nearestAhead < minGap * 1.75) {
          if (leadSc.speed <= 1) {
            if (nearestAhead < minGap) mustStop = true;
            else leadCapSp = Math.min(leadCapSp, ((nearestAhead - minGap * 0.9) / (minGap * 0.85)) * 28);
          } else {
            leadCapSp = Math.min(leadCapSp, Math.max(0, leadSc.speed + (nearestAhead - minGap) * 1.8));
          }
        }
      }

      if (sc.side === 'left') {
        sc.x = getSideRoadCenterX('left', sc.y) + 1.5 + t * 2.0;
        const isSideCourier = sc.pal && sc.pal.bodyType === 'courier';
        const targetLane = isSideCourier ? (sc.mergeDir === -1 ? 0 : 1) : 0;
        const mergeY = sc.mergeDir === -1 ? UPPER_LANE_YS[targetLane] : LOWER_LANE_YS[targetLane];
        const spawnX = sc.mergeDir === -1 ? (LEFT_SIDE_ROAD_CX - 6) : (LEFT_SIDE_ROAD_CX + 6);

        // Перед зеброй (y = 280..286.5) всегда пропускаем тех, кто уже ступил на зебру (<= 12.2), без взаимной блокировки с ожидающими (>= 12.4)
        if (sc.y >= 280 && sc.y <= 286.5 && leftZebraBusy) {
          mustStop = true;
          if (sc.y >= 283) sc.speed = 0;
        }
        if (!sc.committedMerge && sc.y >= 281) {
          sc.waitTimer += dt;
          const needCrossAll = sc.mergeDir === 1;
          const roadFree = this._isMainRoadCrossingClear(
            LEFT_SIDE_ROAD_CX, true, needCrossAll, needCrossAll, sc.mergeDir, targetLane
          );
          if (leftZebraBusy || !roadFree) {
            mustStop = true;
            if (sc.y >= 283.5) sc.speed = 0;
            if (sc.mergeDir === 1 && sc.waitTimer > 4.2) {
              sc.mergeDir = -1;
            }
          } else {
            sc.committedMerge = true;
          }
        }

        // Защита промежуточных полос и трамвайных путей при пересечении дороги (в т.ч. когда трамвай уже подъехал к перекрёстку)
        if (sc.committedMerge && sc.mergeDir === 1) {
          if (sc.y >= 293 && sc.y <= 303) {
            const upperHit = this.cars.some(c => c.dir === -1 && (c.x - c.w / 2) < sc.x + 14 && (c.x + c.w / 2) > sc.x - 14);
            if (upperHit) {
              mustStop = true;
              sc.speed = 0;
            }
          }
          if (this.tram && sc.y >= 306 && sc.y <= 313.5) {
            const tr = this.tram;
            const trHalf = tr.w / 2;
            const tramBlocks = tr.dir === -1
              ? ((tr.x + trHalf) > sc.x - 16 && (tr.x - trHalf) < sc.x + 34)
              : ((tr.x - trHalf) < sc.x + 16 && (tr.x + trHalf) > sc.x - 34);
            if (tramBlocks) {
              mustStop = true;
              sc.speed = 0;
              sc.y = Math.min(sc.y, 311.5);
            }
          }
          if (targetLane === 1 && sc.y >= LOWER_LANE_YS[0] - 8 && sc.y <= LOWER_LANE_YS[0] - 2) {
            const innerLowerHit = this.cars.some(c => c.dir === 1 && c.lane === 0 && (c.x + c.w / 2) > sc.x - 16 && (c.x - c.w / 2) < sc.x + 18);
            if (innerLowerHit) {
              mustStop = true;
              sc.speed = 0;
              sc.y = Math.min(sc.y, LOWER_LANE_YS[0] - 5);
            }
          }
        }

        // Перед самым вливанием в полосу проверяем, не занята ли точка поворота проезжающей машиной
        let chosenLane = targetLane;
        let chosenMergeY = mergeY;
        if (sc.committedMerge && sc.y >= mergeY - 6) {
          const ignoreRear = (sc.mergeWaitTimer || 0) > 1.0;
          let slotFree = this._isMergeSlotClear(sc.mergeDir, spawnX, targetLane, sc.origW, ignoreRear);
          if (!slotFree && !isSideCourier && (sc.mergeWaitTimer || 0) > 0.55) {
            const altLane = targetLane === 0 ? 1 : 0;
            if (this._isMergeSlotClear(sc.mergeDir, spawnX, altLane, sc.origW, ignoreRear)) {
              chosenLane = altLane;
              chosenMergeY = sc.mergeDir === -1 ? UPPER_LANE_YS[altLane] : LOWER_LANE_YS[altLane];
              slotFree = true;
            }
          }
          if (!slotFree && (sc.mergeWaitTimer || 0) < 2.2) {
            sc.mergeWaitTimer = (sc.mergeWaitTimer || 0) + dt;
            mustStop = true;
            sc.speed = 0;
            sc.y = Math.min(sc.y, mergeY - 3);
          }
        }

        const targetSp = Math.min(leadCapSp, sc.y > 291 ? 38 : (11 + t * 16));
        if (mustStop) sc.speed = Math.max(0, sc.speed - 140 * dt);
        else if (sc.speed > targetSp) sc.speed = Math.max(targetSp, sc.speed - 95 * dt);
        else sc.speed = Math.min(targetSp, sc.speed + 55 * dt);
        sc.y += sc.speed * dt;

        const forceLeftMerge = (sc.mergeWaitTimer || 0) >= 2.2;
        if (sc.committedMerge && sc.y >= chosenMergeY && (forceLeftMerge || this._isMergeSlotClear(sc.mergeDir, spawnX, chosenLane, sc.origW, (sc.mergeWaitTimer || 0) > 1.0))) {
          const merged = this._makeCar(sc.mergeDir, spawnX, chosenLane, false, {
            pal: sc.pal, w: sc.origW, h: sc.origH
          });
          merged.willTurnRightSide = !isSideCourier && (sc.mergeDir === 1) && (Math.random() < 0.20);
          this.cars.push(merged);
          this.sideCars.splice(i, 1);
        }
      } else if (sc.side === 'bottomDown') {
        // Левая полоса 1-го Краснокурсантского пр-да строго вертикально вниз (x = BOT_SIDE_ROAD_CX - 11)
        sc.x = BOT_SIDE_ROAD_CX - 11;
        if (sc.crossingMain && this.tram && sc.y >= 306 && sc.y <= 314) {
          const tr = this.tram;
          const trHalf = tr.w / 2;
          const tramBlocks = tr.dir === -1
            ? ((tr.x + trHalf) > sc.x - 16 && (tr.x - trHalf) < sc.x + 34)
            : ((tr.x - trHalf) < sc.x + 16 && (tr.x + trHalf) > sc.x - 34);
          if (tramBlocks) {
            mustStop = true;
            sc.speed = 0;
            sc.y = Math.min(sc.y, 311.5);
          }
        }
        if (sc.crossingMain && sc.y >= LOWER_LANE_YS[0] - 8 && sc.y <= LOWER_LANE_YS[1] - 2) {
          const lowerHit = this.cars.some(c => c.dir === 1 && (c.x + c.w / 2) > sc.x - 16 && (c.x - c.w / 2) < sc.x + 18);
          if (lowerHit) {
            mustStop = true;
            sc.speed = 0;
          }
        }
        if (sc.y >= 355 && sc.y <= 362.5 && this._hasPedestrianOnBotSideZebra()) {
          mustStop = true;
          if (sc.y >= 359) sc.speed = 0;
        }
        const targetSp = Math.min(leadCapSp, sc.y < H ? 36 : 30);
        if (mustStop) sc.speed = Math.max(0, sc.speed - 140 * dt);
        else if (sc.speed > targetSp) sc.speed = Math.max(targetSp, sc.speed - 95 * dt);
        else sc.speed = Math.min(targetSp, sc.speed + 55 * dt);
        sc.y += sc.speed * dt;
        if (sc.y >= H) sc.crossingMain = false;
        if (sc.y > this._getBottomOffscreenY() + 28) {
          this.sideCars.splice(i, 1);
        }
      } else if (sc.side === 'bottomUp') {
        // Правая полоса 1-го Краснокурсантского пр-да строго вертикально вверх с выездом на Красноказарменную ул.
        sc.x = BOT_SIDE_ROAD_CX + 11;
        const isSideCourier = sc.pal && sc.pal.bodyType === 'courier';
        const targetLane = sc.mergeDir === 1 ? 1 : (isSideCourier ? 0 : 1);
        const mergeY = sc.mergeDir === 1 ? LOWER_LANE_YS[targetLane] : UPPER_LANE_YS[targetLane];
        const spawnX = sc.mergeDir === 1 ? (sc.x + 6) : (sc.x - 6);
        const botZebraBusy = this._hasPedestrianOnBotSideZebra();

        // Пропускаем пешеходов/самокаты на нижней зебре и ждём свободного окна перед зеброй (y = 374), не перекрывая переход и автобусы
        if (sc.y >= 372 && sc.y <= 380 && botZebraBusy) {
          mustStop = true;
          if (sc.y <= 375.5) sc.speed = 0;
        }
        if (!sc.committedMerge && sc.y <= 376) {
          sc.waitTimer = (sc.waitTimer || 0) + dt;
          const needCrossAll = sc.mergeDir === -1;
          const roadFree = this._isMainRoadCrossingClear(
            sc.x, needCrossAll, needCrossAll, true, sc.mergeDir, targetLane
          );
          if (botZebraBusy || !roadFree) {
            mustStop = true;
            if (sc.y <= 375) {
              sc.speed = 0;
              sc.y = Math.max(sc.y, 374.0);
            }
            if (sc.mergeDir === -1 && sc.waitTimer > 4.2) {
              sc.mergeDir = 1;
            }
          } else {
            sc.committedMerge = true;
          }
        }
        // При левом повороте наверх защищаем трамвайные пути и нижнюю полосу
        if (sc.committedMerge && sc.mergeDir === -1) {
          if (this.tram && sc.y >= 341 && sc.y <= 348) {
            const tr = this.tram;
            const trHalf = tr.w / 2;
            const tramBlocks = tr.dir === -1
              ? ((tr.x + trHalf) > sc.x - 16 && (tr.x - trHalf) < sc.x + 34)
              : ((tr.x - trHalf) < sc.x + 16 && (tr.x + trHalf) > sc.x - 34);
            if (tramBlocks) {
              mustStop = true;
              sc.speed = 0;
              sc.y = Math.max(sc.y, 344);
            }
          }
        }
        // Перед самим вливанием проверяем свободный слот в целевой полосе (и не допускаем взаимного тупика с уступающими машинами)
        let chosenLane = targetLane;
        let chosenMergeY = mergeY;
        if (sc.committedMerge && sc.y <= mergeY + 6) {
          const ignoreRear = (sc.mergeWaitTimer || 0) > 1.0;
          let slotFree = this._isMergeSlotClear(sc.mergeDir, spawnX, targetLane, sc.origW, ignoreRear);
          if (!slotFree && !isSideCourier && (sc.mergeWaitTimer || 0) > 0.55) {
            const altLane = targetLane === 1 ? 0 : 1;
            if (this._isMergeSlotClear(sc.mergeDir, spawnX, altLane, sc.origW, ignoreRear)) {
              chosenLane = altLane;
              chosenMergeY = sc.mergeDir === 1 ? LOWER_LANE_YS[altLane] : UPPER_LANE_YS[altLane];
              slotFree = true;
            }
          }
          if (!slotFree && (sc.mergeWaitTimer || 0) < 2.2) {
            sc.mergeWaitTimer = (sc.mergeWaitTimer || 0) + dt;
            mustStop = true;
            sc.speed = 0;
            sc.y = Math.max(sc.y, mergeY + 3);
          }
        }

        const targetSp = Math.min(leadCapSp, sc.y < H ? 36 : 26);
        if (mustStop) sc.speed = Math.max(0, sc.speed - 140 * dt);
        else if (sc.speed > targetSp) sc.speed = Math.max(targetSp, sc.speed - 95 * dt);
        else sc.speed = Math.min(targetSp, sc.speed + 55 * dt);
        sc.y -= sc.speed * dt;

        const forceBotMerge = (sc.mergeWaitTimer || 0) >= 2.2;
        if (sc.committedMerge && sc.y <= chosenMergeY && (forceBotMerge || this._isMergeSlotClear(sc.mergeDir, spawnX, chosenLane, sc.origW, (sc.mergeWaitTimer || 0) > 1.0))) {
          const merged = this._makeCar(sc.mergeDir, spawnX, chosenLane, false, {
            pal: sc.pal, w: sc.origW, h: sc.origH
          });
          merged.willTurnBottomSide = false;
          this.cars.push(merged);
          this.sideCars.splice(i, 1);
        }
      } else {
        // Правая улица (ул. Лапина) — пропускает пешеходов на зебре (y = 292..299) и трамвай перед рельсами (y = 342..348)
        sc.x = getSideRoadCenterX('right', sc.y) - 1.5 - t * 2.0;
        if (sc.crossingMain && this.tram && sc.y >= 342 && sc.y <= 348) {
          const tr = this.tram;
          const trHalf = tr.w / 2;
          const tramBlocks = tr.dir === -1
            ? ((tr.x + trHalf) > sc.x - 16 && (tr.x - trHalf) < sc.x + 34)
            : ((tr.x - trHalf) < sc.x + 16 && (tr.x + trHalf) > sc.x - 34);
          if (tramBlocks) {
            mustStop = true;
            sc.speed = 0;
            sc.y = Math.max(sc.y, 344);
          }
        }
        if (sc.y >= 292 && sc.y <= 299 && rightZebraBusy) {
          mustStop = true;
          if (sc.y <= 296.5) sc.speed = 0;
        }

        // Выезд с ул. Лапина на дальнюю двухстороннюю улицу: уступаем проезжающим машинам, чтобы не ехать сквозь них
        const mergeX = getSideRoadCenterX('right', 246);
        if (!sc.distantTurnDir) {
          sc.distantTurnDir = Math.random() < 0.5 ? -1 : 1;
          sc.distantWaitTimer = 0;
        }
        const isDistantMergeClear = (tDir) => {
          for (const dc of this.distantCars) {
            if (dc.side !== 'right') continue;
            if (tDir === 1) {
              // Поворот направо в нижнюю полосу (y = 248, dir = 1)
              if (dc.dir === 1 && dc.x > mergeX - 20 && dc.x < mergeX + 14) return false;
            } else {
              // Поворот налево в верхнюю полосу (y = 245, dir = -1): пересекаем нижнюю и вливаемся в верхнюю
              if (dc.dir === 1 && dc.x > mergeX - 22 && dc.x < mergeX + 11) return false;
              if (dc.dir === -1 && dc.x > mergeX - 14 && dc.x < mergeX + 20) return false;
            }
          }
          return true;
        };

        if (sc.y <= 251.5) {
          if (!isDistantMergeClear(sc.distantTurnDir)) {
            sc.distantWaitTimer = (sc.distantWaitTimer || 0) + dt;
            if (sc.distantTurnDir === -1 && sc.distantWaitTimer > 3.2 && isDistantMergeClear(1)) {
              sc.distantTurnDir = 1;
            } else {
              mustStop = true;
              if (sc.y <= 250.5) {
                sc.speed = 0;
                sc.y = Math.max(sc.y, 249.5);
              }
            }
          }
        }

        const targetSp = Math.min(leadCapSp, sc.y > 291 ? 40 : (11 + t * 16));
        if (mustStop) sc.speed = Math.max(0, sc.speed - 140 * dt);
        else if (sc.speed > targetSp) sc.speed = Math.max(targetSp, sc.speed - 95 * dt);
        else sc.speed = Math.min(targetSp, sc.speed + 55 * dt);
        sc.y -= sc.speed * dt;
        if (sc.y <= 292) sc.crossingMain = false;

        if (sc.y <= 246.5 && isDistantMergeClear(sc.distantTurnDir)) {
          const turnDir = sc.distantTurnDir;
          this.distantCars.push({
            side: 'right',
            x: mergeX,
            y: turnDir === -1 ? 245 : 248,
            dir: turnDir,
            speed: 14 + Math.random() * 5,
            pal: sc.pal,
            origW: sc.origW,
            origH: sc.origH,
            willTurnIntoLeftSide: false
          });
          this.sideCars.splice(i, 1);
        }
      }
    }
  }

  _isAdjacentLaneSafeByPdd(car, targetLane) {
    if (targetLane !== 0 && targetLane !== 1) return false;
    const dir = car.dir;
    const carHalf = car.w / 2;
    const carFront = dir === 1 ? (car.x + carHalf) : (car.x - carHalf);
    const carBack = dir === 1 ? (car.x - carHalf) : (car.x + carHalf);

    // Не перестраиваемся вблизи пешеходного перехода и выездов со второстепенных улиц
    if (car.x > CROSSWALK_X1 - 36 && car.x < CROSSWALK_X2 + 36) return false;
    if (Math.abs(car.x - LEFT_SIDE_ROAD_CX) < 34 || Math.abs(car.x - RIGHT_SIDE_ROAD_CX) < 34) return false;
    if (this.padBot >= 3 && Math.abs(car.x - BOT_SIDE_ROAD_CX) < 34) return false;
    for (const sc of this.sideCars) {
      if (Math.abs(sc.x - car.x) < 62 && sc.y >= 285 && sc.y <= 372) return false;
    }

    for (const other of this.cars) {
      if (other === car || other.dir !== dir) continue;
      const occupiesTarget = other.lane === targetLane ||
        (other.laneChange && (other.laneChange.toLane === targetLane || other.laneChange.fromLane === targetLane));
      if (!occupiesTarget) continue;

      const oHalf = other.w / 2;
      const oFront = dir === 1 ? (other.x + oHalf) : (other.x - oHalf);
      const oBack = dir === 1 ? (other.x - oHalf) : (other.x + oHalf);

      const isAhead = dir === 1 ? (other.x >= car.x) : (other.x <= car.x);
      if (isAhead) {
        const frontGap = dir === 1 ? (oBack - carFront) : (carFront - oBack);
        const needFront = other.speed < car.speed ? 46 : 36;
        if (frontGap < needFront) return false;
      } else {
        // ПДД: транспорт, едущий прямо по соседней полосе, имеет приоритет!
        const rearGap = dir === 1 ? (carBack - oFront) : (oFront - carBack);
        const closingSp = Math.max(0, other.speed - car.speed);
        const isEmerg = other.pal && (other.pal.isAmbulance || other.pal.isFireTruck || other.pal.isSkSedan || other.pal.isSkVan);
        const needRear = isEmerg ? 110 : (48 + closingSp * 0.85);
        if (rearGap < needRear) return false;
      }
    }
    return true;
  }

  _makeTaxiSpec() {
    return {
      pal: { body: '#eab308', roof: '#fde047', dark: '#854d0e', isTaxi: true, bodyType: Math.random() < 0.72 ? 'sedan' : 'wagon' },
      w: 42,
      h: 16
    };
  }

  _updateTrafficAndLight(dt) {
    this._updateSideAndDistantTraffic(dt);
    this.pedLightTimer -= dt;
    if (this.pedLightTimer <= 0) {
      this.pedLightGreen = !this.pedLightGreen;
      this.pedLightTimer = this.pedLightGreen ? 6.0 : 9.5;
    }

    const crosswalkBlocks = this.pedLightGreen || this._hasPedestrianOnCrosswalkRoad();
    const tramStoppingUpper = this.tram && !this.tram.isSweeper && this.tram.dir === -1 && (
      this.tram.doorsOpen || (!this.tram.hasStoppedMid && (this.tram.x - TRAM_MID_STOP_X) < 52)
    );
    const tramStoppingLower = this.tram && !this.tram.isSweeper && this.tram.dir === 1 && (
      this.tram.doorsOpen || (!this.tram.hasStoppedMid && (TRAM_MID_STOP_X - this.tram.x) < 52)
    );

    const upperDisembarkBlocks = tramStoppingUpper || this._hasTramPassengerOnUpperRoad();
    const lowerDisembarkBlocks = tramStoppingLower || this._hasTramPassengerOnLowerRoad();

    const rhythm = this.getLivingRhythm();
    const effMaxCars = this._getEffectiveMaxCars();

    this.carSpawnUpperTimer -= dt;
    if (this.carSpawnUpperTimer <= 0) {
      const upperCars = this.cars.filter(c => c.dir === -1);
      const underNightTotal = !rhythm.isQuietNight || this.cars.length < 2;
      if (upperCars.length < effMaxCars && underNightTotal) {
        const freeLanes = [0, 1].filter(ln => {
          const rightmost = upperCars
            .filter(c => c.lane === ln)
            .reduce((mx, c) => Math.max(mx, c.x + c.w / 2), -999);
          return rightmost < W + this.padX - 28;
        });
        if (freeLanes.length > 0) {
          const taxiBoost = this._getBadWeatherTaxiFactor();
          const anyTaxiWait = taxiBoost > 0.5 ? 1.5 : (taxiBoost > 0 ? 2.8 : 4.0);
          const hasTopTaxiWaiter = this.people.some(p => p.mode === 'waitTransit' && (p.transitTarget === 'taxi' || (p.transitTarget === 'any' && (p.waitTime || 0) > anyTaxiWait)) && !p.claimedByTaxi);
          const canSpawnBus = rhythm.allowBus && freeLanes.includes(0) && !upperCars.some(c => c.pal.isBus) && Math.random() < 0.32;
          if (canSpawnBus) {
            this.cars.push(this._makeCar(-1, null, 0, true));
          } else if (hasTopTaxiWaiter && freeLanes.includes(0) && !upperCars.some(c => c.pal.isTaxi) && Math.random() < (0.48 + 0.24 * taxiBoost)) {
            this.cars.push(this._makeCar(-1, null, 0, false, this._makeTaxiSpec()));
          } else {
            const ln = freeLanes[Math.floor(Math.random() * freeLanes.length)];
            this.cars.push(this._makeCar(-1, null, ln));
          }
        }
      }
      this.carSpawnUpperTimer = rhythm.isQuietNight
        ? (4.8 + Math.random() * 5.2)
        : Math.max(0.45, (1.3 + Math.random() * 1.8) * (10 / Math.max(2, effMaxCars)));
    }

    this.carSpawnLowerTimer -= dt;
    if (this.carSpawnLowerTimer <= 0) {
      const lowerCars = this.cars.filter(c => c.dir === 1);
      const underNightTotal = !rhythm.isQuietNight || this.cars.length < 2;
      if (lowerCars.length < effMaxCars && underNightTotal) {
        const freeLanes = [0, 1].filter(ln => {
          const leftmost = lowerCars
            .filter(c => c.lane === ln)
            .reduce((mn, c) => Math.min(mn, c.x - c.w / 2), 999);
          return leftmost > -this.padX + 28;
        });
        if (freeLanes.length > 0) {
          const taxiBoost = this._getBadWeatherTaxiFactor();
          const anyTaxiWait = taxiBoost > 0.5 ? 1.5 : (taxiBoost > 0 ? 2.8 : 4.0);
          const hasBotTaxiWaiter = this.people.some(p => p.mode === 'waitTransitBot' && (p.transitTarget === 'taxi' || (p.transitTarget === 'any' && (p.waitTime || 0) > anyTaxiWait)) && !p.claimedByTaxi);
          const canSpawnBus = rhythm.allowBus && freeLanes.includes(1) && !lowerCars.some(c => c.pal.isBus) && Math.random() < 0.32;
          if (canSpawnBus) {
            this.cars.push(this._makeCar(1, null, 1, true));
          } else if (hasBotTaxiWaiter && freeLanes.includes(1) && !lowerCars.some(c => c.pal.isTaxi) && Math.random() < (0.48 + 0.24 * taxiBoost)) {
            this.cars.push(this._makeCar(1, null, 1, false, this._makeTaxiSpec()));
          } else {
            const ln = freeLanes[Math.floor(Math.random() * freeLanes.length)];
            this.cars.push(this._makeCar(1, null, ln));
          }
        }
      }
      this.carSpawnLowerTimer = rhythm.isQuietNight
        ? (5.2 + Math.random() * 5.6)
        : Math.max(0.45, (1.4 + Math.random() * 1.9) * (10 / Math.max(2, effMaxCars)));
    }

    const tramRightGuard = TRAM_MID_STOP_X + 68;
    const tramLeftGuard  = TRAM_MID_STOP_X - 68;

    for (let i = this.cars.length - 1; i >= 0; i--) {
      const car = this.cars[i];
      let mustStop = false;
      let targetSpeed = car.maxSpeed;
      let leadCarRef = null;
      let leadGapRef = Infinity;
      if (car.laneChangeCooldown > 0) car.laneChangeCooldown = Math.max(0, car.laneChangeCooldown - dt);

      const sharesLaneWith = (other, ln) => (
        other.lane === ln ||
        (other.laneChange && other.laneChange.phase === 'moving' &&
          (other.laneChange.fromLane === ln || other.laneChange.toLane === ln))
      );

      if (car.dir === -1) {
        const frontX = car.x - car.w / 2;
        // Уступаем машинам с второстепенных улиц, пересекающим верхнюю дорогу (зазор по ширине sc, чтобы не перекрывать слот вливания)
        for (const sc of this.sideCars) {
          const stopLine = sc.x + Math.max(26, Math.ceil((sc.origW || 44) / 2) + 4);
          if (sc.y >= 290 && sc.y <= 325 && frontX >= stopLine - 6 && frontX < stopLine + 34) {
            mustStop = true;
            if (frontX <= stopLine + 4) car.speed = 0;
            break;
          }
        }
        // Поворот налево с верхней внутренней полосы на левую полосу 1-го Краснокурсантского пр-да (вниз)
        if (car.willTurnBottomSide && !car.pal.isBus && this.padBot >= 3) {
          const botDownX = BOT_SIDE_ROAD_CX - 11;
          const distToBot = car.x - botDownX;
          if (distToBot > 0 && distToBot < 48) {
            car.blinker = 'left';
            car.speed = Math.min(car.speed, Math.max(15, (distToBot / 48) * car.maxSpeed));
          }
          if (distToBot <= 6 && distToBot >= -8) {
            car.turnWaitTimer = (car.turnWaitTimer || 0) + dt;
            const botBusy = this.sideCars.some(sc => sc.side === 'bottomDown' && sc.y < 386);
            const botZebraBusy = this._hasPedestrianOnBotSideZebra();
            const crossClear = this._isMainRoadCrossingClear(botDownX, false, true, true, 0);
            if (!botBusy && !botZebraBusy && crossClear) {
              this.sideCars.push({
                side: 'bottomDown',
                x: botDownX,
                y: car.y,
                dirY: 1,
                speed: 26,
                pal: car.pal,
                origW: car.w,
                origH: car.h,
                crossingMain: true
              });
              this.cars.splice(i, 1);
              continue;
            } else if (car.turnWaitTimer > 4.5) {
              car.willTurnBottomSide = false;
              car.blinker = null;
            } else {
              mustStop = true;
              car.speed = 0;
            }
          }
        }
        // Поворот направо с верхней дороги на правую улицу (ул. Лапина)
        if (car.willTurnRightSide && !car.pal.isBus) {
          const distToTurn = car.x - (RIGHT_SIDE_ROAD_CX - 1.5);
          if (distToTurn > 0 && distToTurn < 46) {
            car.blinker = 'right';
            car.speed = Math.min(car.speed, Math.max(16, (distToTurn / 46) * car.maxSpeed));
          }
          if (distToTurn <= 5 && distToTurn >= -8) {
            car.turnWaitTimer = (car.turnWaitTimer || 0) + dt;
            const entranceBusy = this.sideCars.some(sc => sc.side === 'right' && sc.y > 274);
            const zebraBusy = this._hasPedestrianOnSideZebra(RIGHT_SIDE_ROAD_CX);
            if (!entranceBusy && !zebraBusy) {
              this.sideCars.push({
                side: 'right',
                x: RIGHT_SIDE_ROAD_CX - 1.5,
                y: 294,
                dirY: -1,
                speed: 22,
                pal: car.pal,
                origW: car.w,
                origH: car.h,
                crossingMain: false
              });
              this.cars.splice(i, 1);
              continue;
            } else if (car.turnWaitTimer > 3.5) {
              car.willTurnRightSide = false;
              car.blinker = null;
            } else {
              mustStop = true;
              car.speed = 0;
            }
          }
        }
        if (crosswalkBlocks && frontX >= CROSSWALK_X2 + 4 && frontX <= CROSSWALK_X2 + 26) {
          mustStop = true;
          if (frontX <= CROSSWALK_X2 + 9) car.speed = 0;
        }
        if (upperDisembarkBlocks) {
          if (frontX >= tramRightGuard - 14 && frontX <= tramRightGuard + 22) {
            mustStop = true;
            if (frontX <= tramRightGuard - 2) car.speed = 0;
          } else if (frontX < tramRightGuard - 14) {
            for (const p of this.people) {
              if ((p.mode === 'tramExitUp' || p.mode === 'boardTram') && p.y >= 289 && p.y <= 325 && p.x <= frontX + 2 && frontX - p.x < 26) {
                mustStop = true;
                if (frontX - p.x < 12) car.speed = 0;
                break;
              }
            }
          }
        }
        let minGap = Infinity;
        let leadCar = null;
        const checkLanes = (car.laneChange && car.laneChange.phase === 'moving')
          ? [car.laneChange.fromLane, car.laneChange.toLane]
          : [car.lane];
        for (const other of this.cars) {
          if (other === car || other.dir !== -1 || other.x >= car.x) continue;
          if (!checkLanes.some(ln => sharesLaneWith(other, ln))) continue;
          const gap = frontX - (other.x + other.w / 2);
          if (gap < minGap) {
            minGap = gap;
            leadCar = other;
          }
        }
        leadCarRef = leadCar;
        leadGapRef = minGap;
        if (leadCar && minGap < 48) {
          if (minGap < 12) {
            mustStop = true;
            car.speed = 0;
          } else if (leadCar.speed <= 1) {
            if (minGap < 16) {
              mustStop = true;
            } else {
              targetSpeed = Math.min(targetSpeed, Math.max(0, ((minGap - 14) / 34) * car.maxSpeed));
            }
          } else {
            const followSp = leadCar.speed + (minGap - 20) * 2.2;
            targetSpeed = Math.min(targetSpeed, Math.max(0, followSp));
          }
        }
      } else {
        const frontX = car.x + car.w / 2;
        // Уступаем машинам со второстепенных улиц, выезжающим на нижнюю дорогу (зазор по ширине sc, чтобы не блокировать вливание)
        for (const sc of this.sideCars) {
          const stopLine = sc.x - Math.max(26, Math.ceil((sc.origW || 44) / 2) + 4);
          if (sc.y >= 326 && sc.y <= 364 && frontX <= stopLine + 6 && frontX > stopLine - 34) {
            mustStop = true;
            if (frontX >= stopLine - 4) car.speed = 0;
            break;
          }
        }
        // Поворот направо с нижней крайней полосы на левую полосу 1-го Краснокурсантского пр-да (вниз)
        if (car.willTurnBottomSide && !car.pal.isBus && this.padBot >= 3) {
          const botDownX = BOT_SIDE_ROAD_CX - 11;
          const distToBot = botDownX - car.x;
          if (distToBot > 0 && distToBot < 44) {
            car.blinker = 'right';
            car.speed = Math.min(car.speed, Math.max(15, (distToBot / 44) * car.maxSpeed));
          }
          if (distToBot <= 6 && distToBot >= -8) {
            car.turnWaitTimer = (car.turnWaitTimer || 0) + dt;
            const botBusy = this.sideCars.some(sc => sc.side === 'bottomDown' && sc.y < 386);
            const botZebraBusy = this._hasPedestrianOnBotSideZebra();
            if (!botBusy && !botZebraBusy) {
              this.sideCars.push({
                side: 'bottomDown',
                x: botDownX,
                y: car.y,
                dirY: 1,
                speed: 24,
                pal: car.pal,
                origW: car.w,
                origH: car.h,
                crossingMain: false
              });
              this.cars.splice(i, 1);
              continue;
            } else if (car.turnWaitTimer > 3.5) {
              car.willTurnBottomSide = false;
              car.blinker = null;
            } else {
              mustStop = true;
              car.speed = 0;
            }
          }
        }
        // Поворот налево с нижней дороги (через рельсы и встречку) на правую улицу (ул. Лапина)
        if (car.willTurnRightSide && !car.pal.isBus) {
          const distToTurn = (RIGHT_SIDE_ROAD_CX - 1.5) - car.x;
          if (distToTurn > 0 && distToTurn < 52) {
            car.blinker = 'left';
            car.speed = Math.min(car.speed, Math.max(15, (distToTurn / 52) * car.maxSpeed));
          }
          if (distToTurn <= 6 && distToTurn >= -8) {
            car.turnWaitTimer = (car.turnWaitTimer || 0) + dt;
            const entranceBusy = this.sideCars.some(sc => sc.side === 'right' && sc.y > 274);
            const zebraBusy = this._hasPedestrianOnSideZebra(RIGHT_SIDE_ROAD_CX);
            const crossClear = this._isMainRoadCrossingClear(RIGHT_SIDE_ROAD_CX, true, true, false, 0);
            if (!entranceBusy && !zebraBusy && crossClear) {
              this.sideCars.push({
                side: 'right',
                x: RIGHT_SIDE_ROAD_CX - 1.5,
                y: car.y,
                dirY: -1,
                speed: 26,
                pal: car.pal,
                origW: car.w,
                origH: car.h,
                crossingMain: true
              });
              this.cars.splice(i, 1);
              continue;
            } else if (car.turnWaitTimer > 5.0) {
              car.willTurnRightSide = false;
              car.blinker = null;
            } else {
              mustStop = true;
              car.speed = 0;
            }
          }
        }
        if (crosswalkBlocks && frontX <= CROSSWALK_X1 - 4 && frontX >= CROSSWALK_X1 - 26) {
          mustStop = true;
          if (frontX >= CROSSWALK_X1 - 9) car.speed = 0;
        }
        if (lowerDisembarkBlocks) {
          if (frontX >= tramLeftGuard - 22 && frontX <= tramLeftGuard + 14) {
            mustStop = true;
            if (frontX >= tramLeftGuard + 2) car.speed = 0;
          } else if (frontX > tramLeftGuard + 14) {
            for (const p of this.people) {
              if ((p.mode === 'tramExitDown' || p.mode === 'boardTramBot') && p.y >= 335 && p.y <= 362 && p.x >= frontX - 2 && p.x - frontX < 26) {
                mustStop = true;
                if (p.x - frontX < 12) car.speed = 0;
                break;
              }
            }
          }
        }
        let minGap = Infinity;
        let leadCar = null;
        const checkLanes = (car.laneChange && car.laneChange.phase === 'moving')
          ? [car.laneChange.fromLane, car.laneChange.toLane]
          : [car.lane];
        for (const other of this.cars) {
          if (other === car || other.dir !== 1 || other.x <= car.x) continue;
          if (!checkLanes.some(ln => sharesLaneWith(other, ln))) continue;
          const gap = (other.x - other.w / 2) - frontX;
          if (gap < minGap) {
            minGap = gap;
            leadCar = other;
          }
        }
        leadCarRef = leadCar;
        leadGapRef = minGap;
        if (leadCar && minGap < 48) {
          if (minGap < 12) {
            mustStop = true;
            car.speed = 0;
          } else if (leadCar.speed <= 1) {
            if (minGap < 16) {
              mustStop = true;
            } else {
              targetSpeed = Math.min(targetSpeed, Math.max(0, ((minGap - 14) / 34) * car.maxSpeed));
            }
          } else {
            const followSp = leadCar.speed + (minGap - 20) * 2.2;
            targetSpeed = Math.min(targetSpeed, Math.max(0, followSp));
          }
        }
      }

      // Посадка пассажира в жёлтое такси прямо на остановке (круглосуточно, днём и ночью!)
      const outerLaneForDir = car.dir === -1 ? 0 : 1;
      if (car.pal.isTaxi && !car.hasPickedUpTaxi && !car.willTurnRightSide && !car.willTurnBottomSide && !car.laneChange && car.lane === outerLaneForDir) {
        if (!car.taxiPassenger) {
          const waitMode = car.dir === -1 ? 'waitTransit' : 'waitTransitBot';
          const taxiBoost = this._getBadWeatherTaxiFactor();
          const anyTaxiWait = taxiBoost > 0.5 ? 1.5 : (taxiBoost > 0 ? 2.8 : 4.5);
          const anotherTaxiStopping = this.cars.some(c => c !== car && c.dir === car.dir && (c.taxiPassenger || c.taxiPickupTimer > 0));
          if (!anotherTaxiStopping) {
            for (const pax of this.people) {
              if (pax.mode !== waitMode || pax.claimedByTaxi) continue;
              if (pax.transitTarget !== 'taxi' && !(pax.transitTarget === 'any' && (pax.waitTime || 0) > anyTaxiWait)) continue;
              const distToPax = (pax.x - car.x) * car.dir;
              if (distToPax >= 8 && distToPax <= 68) {
                car.taxiPassenger = pax;
                pax.claimedByTaxi = car;
                break;
              }
            }
          }
        }
        if (car.taxiPassenger) {
          const pax = car.taxiPassenger;
          if (!this.people.includes(pax) && !(car.taxiPickupTimer > 0)) {
            car.taxiPassenger = null;
            car.hasPickedUpTaxi = true;
            car.blinker = null;
          } else if (car.taxiPickupTimer > 0) {
            car.taxiPickupTimer -= dt;
            car.blinker = 'right';
            mustStop = true;
            if (car.taxiPickupTimer <= 0 && !this._hasVehicleBoarders(car)) {
              car.taxiPassenger = null;
              car.hasPickedUpTaxi = true;
              car.blinker = null;
            }
          } else {
            const distToPax = (pax.x - car.x) * car.dir;
            car.blinker = 'right';
            if (distToPax <= 4 && distToPax >= -12) {
              car.speed = 0;
              mustStop = true;
              car.taxiPickupTimer = 2.4;
              if (pax.mode === 'waitTransit' || pax.mode === 'waitTransitBot') {
                pax.boardVehicle = car;
                pax.boardX = car.x;
                pax.boardY = car.dir === -1 ? (car.y - 4) : (car.y - 2);
                pax.boardDelay = 0.22;
                pax.mode = 'boardBus';
              }
            } else if (distToPax > 4 && distToPax < 58 && !mustStop) {
              targetSpeed = Math.min(targetSpeed, Math.max(12, (distToPax / 58) * car.maxSpeed));
            } else if (distToPax < -12) {
              pax.claimedByTaxi = null;
              car.taxiPassenger = null;
              car.blinker = null;
            }
          }
        }
      }

      // Перестроение между полосами с включением поворотника и строгой уступкой по ПДД
      const canConsiderLaneChange = !car.pal.isBus && !car.willTurnRightSide && !car.willTurnBottomSide &&
        !car.taxiPassenger && !(car.taxiPickupTimer > 0) && car.pal.bodyType !== 'courier';
      if (car.laneChange) {
        const lc = car.laneChange;
        const laneYs = car.dir === -1 ? UPPER_LANE_YS : LOWER_LANE_YS;
        car.blinker = lc.blinker;
        if (lc.phase === 'signal') {
          lc.timer += dt;
          if (lc.timer >= 0.42) {
            if (this._isAdjacentLaneSafeByPdd(car, lc.toLane)) {
              lc.phase = 'moving';
              lc.progress = 0;
            } else {
              // По ПДД соседняя полоса занята — отменяем перестроение и гасим поворотник
              car.laneChange = null;
              car.blinker = null;
              car.laneChangeCooldown = 2.0;
            }
          }
        } else if (lc.phase === 'moving') {
          const moveRate = car.speed > 10 ? 1.45 : 0.95;
          lc.progress = Math.min(1, lc.progress + dt * moveRate);
          const s = lc.progress * lc.progress * (3 - 2 * lc.progress);
          car.y = laneYs[lc.fromLane] + (laneYs[lc.toLane] - laneYs[lc.fromLane]) * s;
          if (lc.progress >= 1) {
            car.lane = lc.toLane;
            car.y = laneYs[lc.toLane];
            car.laneChange = null;
            car.blinker = null;
            car.laneChangeCooldown = 6.5 + Math.random() * 5.5;
          }
        }
      } else if (canConsiderLaneChange && !(car.laneChangeCooldown > 0) && car.x > -this.padX + 42 && car.x < W + this.padX - 42) {
        const blockedBySlowOrStopped = leadCarRef && leadGapRef < 44 && (
          leadCarRef.doorsOpen ||
          (leadCarRef.taxiPickupTimer > 0) ||
          leadCarRef.speed < car.maxSpeed * 0.66
        );
        const wantChange = blockedBySlowOrStopped || (car.speed > 26 && Math.random() < 0.10 * dt);
        if (wantChange) {
          const targetLane = 1 - car.lane;
          if (this._isAdjacentLaneSafeByPdd(car, targetLane)) {
            const toLeft = car.dir === -1 ? (targetLane === 1) : (targetLane === 0);
            car.laneChange = {
              fromLane: car.lane,
              toLane: targetLane,
              phase: 'signal',
              timer: 0,
              progress: 0,
              blinker: toLeft ? 'left' : 'right'
            };
            car.blinker = car.laneChange.blinker;
          } else if (blockedBySlowOrStopped) {
            car.laneChangeCooldown = 0.65;
          }
        }
      }

      if (car.pal.isBus) {
        if (!car.hasStoppedMid) {
          const distToStop = (TRAM_MID_STOP_X - car.x) * car.dir;
          if (distToStop <= 2.5 && distToStop >= -8) {
            car.x = TRAM_MID_STOP_X;
            car.speed = 0;
            car.hasStoppedMid = true;
            car.doorsOpen = true;
            car.stopTimer = 3.2;
            this._spawnBusPassengers(car);
          } else if (distToStop > 2.5 && distToStop < 44 && !mustStop) {
            const approachSp = Math.max(14, (distToStop / 44) * car.maxSpeed);
            car.speed = Math.min(car.speed, approachSp);
          }
        }
        if (car.doorsOpen) {
          car.stopTimer -= dt;
          mustStop = true;
          if (car.stopTimer <= 0 && !this._hasVehicleBoarders(car)) car.doorsOpen = false;
        }
      }

      if (mustStop) {
        car.speed = Math.max(0, car.speed - 190 * dt);
      } else if (car.speed > targetSpeed) {
        car.speed = Math.max(targetSpeed, car.speed - 115 * dt);
      } else {
        car.speed = Math.min(targetSpeed, car.speed + 85 * dt);
      }

      car.x += car.dir * car.speed * dt;

      if ((car.dir === -1 && car.x + car.w / 2 < -this.padX - 80) || (car.dir === 1 && car.x - car.w / 2 > W + this.padX + 80)) {
        this.cars.splice(i, 1);
      }
    }

    if (!this.tram) {
      const canNormalTram = rhythm.allowTram;
      // Ночью в нерабочие часы трамваев выходит только снегоочиститель ГС-4 и ТОЛЬКО если реально идёт снег/метель
      const canNightSweeper = !canNormalTram && rhythm.nightSweeperOnly && this.isSnow;
      if (canNormalTram || canNightSweeper) {
        this.tramSpawnTimer -= dt;
        if (this.tramSpawnTimer <= 0) {
          this.tram = this._makeTram(this.nextTramDir, canNightSweeper ? true : null);
          this.nextTramDir *= -1;
          if (canNightSweeper) {
            this.tramSpawnTimer = 110 + Math.random() * 70;
          }
        }
      }
    } else {
      const tr = this.tram;
      let tramHold = false;

      if (tr.dir === 1) {
        const frontX = tr.x + tr.w / 2;
        if (crosswalkBlocks && frontX <= CROSSWALK_X1 - 4 && frontX >= CROSSWALK_X1 - 28) {
          tramHold = true;
        }
        for (const sc of this.sideCars) {
          const onTracks = sc.side === 'left' ? (sc.y >= 315 && sc.y <= 345) : (sc.y >= 312 && sc.y <= 341);
          if (onTracks && frontX <= sc.x - 4 && sc.x - frontX < 40) {
            tramHold = true;
            break;
          }
        }
      } else {
        const frontX = tr.x - tr.w / 2;
        if (crosswalkBlocks && frontX >= CROSSWALK_X2 + 4 && frontX <= CROSSWALK_X2 + 28) {
          tramHold = true;
        }
        for (const sc of this.sideCars) {
          const onTracks = sc.side === 'left' ? (sc.y >= 315 && sc.y <= 345) : (sc.y >= 312 && sc.y <= 341);
          if (onTracks && frontX >= sc.x + 4 && frontX - sc.x < 40) {
            tramHold = true;
            break;
          }
        }
      }

      if (!tr.isSweeper && !tr.hasStoppedMid) {
        const distToMid = (TRAM_MID_STOP_X - tr.x) * tr.dir;
        if (distToMid <= 2.5) {
          tr.x = TRAM_MID_STOP_X;
          tr.speed = 0;
          tr.hasStoppedMid = true;
          tr.doorsOpen = true;
          tr.stopTimer = 3.4;
          this._spawnTramPassengers(tr);
        } else if (distToMid < 46 && !tramHold) {
          const approachSp = Math.max(14, (distToMid / 46) * tr.maxSpeed);
          tr.speed = Math.min(tr.speed, approachSp);
        }
      }

      if (tr.doorsOpen) {
        tr.stopTimer -= dt;
        tramHold = true;
        if (tr.stopTimer <= 0 && !this._hasTramPassengerOnTracks() && !this._hasVehicleBoarders(tr)) {
          tr.doorsOpen = false;
        }
      }

      if (tramHold) {
        tr.speed = Math.max(0, tr.speed - 160 * dt);
      } else {
        tr.speed = Math.min(tr.maxSpeed, tr.speed + 82 * dt);
      }

      tr.x += tr.dir * tr.speed * dt;

      if (tr.isSweeper && tr.speed > 4) {
        tr.brushPhase = (tr.brushPhase || 0) + dt * (tr.speed * 0.45);
        tr.sprayTimer = (tr.sprayTimer || 0) - dt;
        if (tr.sprayTimer <= 0 && this.puffs.length < 48 && tr.x > -this.padX - 10 && tr.x < W + this.padX + 10) {
          const frontBrushX = tr.x + tr.dir * (tr.w / 2 - 4);
          const puffCol = this.season === 'winter'
            ? (this.isNight ? '#cbd5e1' : '#f1f7fd')
            : '#94a3b8';
          this.puffs.push(new DustPuff(
            frontBrushX,
            tr.y - 2,
            -tr.dir * (10 + Math.random() * 14),
            -6 - Math.random() * 8,
            1.6,
            0.42 + Math.random() * 0.25,
            puffCol
          ));
          tr.sprayTimer = 0.09 + Math.random() * 0.07;
        }
      }

      if ((tr.dir === 1 && tr.x - tr.w / 2 > W + this.padX + 40) || (tr.dir === -1 && tr.x + tr.w / 2 < -this.padX - 40)) {
        this.tram = null;
        this.tramSpawnTimer = rhythm.allowTram ? (2.8 + Math.random() * 2.6) : (55 + Math.random() * 45);
      }
    }
  }

  _spawnTramPassengers(tr) {
    const coats = ['#b91c1c', '#1e3a8a', '#166534', '#7c2d12', '#334155', '#6b21a8', '#0f766e', '#9a3412'];
    const doorOffsets = tr.dir === 1 ? [-61, -47, -30, 26, 43, 57] : [-57, -43, -26, 30, 47, 61];
    const count = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const doorX = tr.x + doorOffsets[i % doorOffsets.length] + (Math.random() - 0.5) * 6;
      const coat = coats[Math.floor(Math.random() * coats.length)];
      const hat = Math.random() < 0.65 ? '#1f2937' : '#d97706';

      if (tr.dir === 1) {
        this.people.push({
          kind: 'ped',
          mode: 'tramExitDown',
          x: doorX,
          y: TRAM_LOWER_Y + 1,
          dir: 1,
          speed: 22 + Math.random() * 8,
          coat, hat,
          phase: Math.random() * 6
        });
      } else {
        const rhythm = this.getLivingRhythm();
        const enterArch = rhythm.mpeiOpen && Math.random() < 0.65;
        const walkY = enterArch
          ? (SIDEWALK_MIN_Y + 2 + Math.floor(Math.random() * 10))
          : (287.2 + Math.random() * 3.3);
        const exitDir = enterArch ? 0 : (Math.random() < 0.5 ? -1 : 1);
        const targetX = enterArch
          ? ARCH_XS[Math.floor(Math.random() * ARCH_XS.length)]
          : (exitDir < 0 ? -this.padX - 24 : W + this.padX + 24);
        this.people.push({
          kind: 'ped',
          mode: 'tramExitUp',
          x: doorX,
          y: TRAM_UPPER_Y - 10,
          walkY,
          targetX,
          enterArch,
          exitDir,
          dir: targetX >= doorX ? 1 : -1,
          speed: 22 + Math.random() * 8,
          coat, hat,
          phase: Math.random() * 6
        });
      }
    }
  }

  _spawnBusPassengers(bus) {
    const coats = ['#b91c1c', '#1e3a8a', '#166534', '#7c2d12', '#334155', '#6b21a8', '#0f766e', '#9a3412'];
    const doorOffsets = bus.dir === 1 ? [-32, -4, 25] : [-25, 4, 32];
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const doorX = bus.x + doorOffsets[i % doorOffsets.length] + (Math.random() - 0.5) * 4;
      const coat = coats[Math.floor(Math.random() * coats.length)];
      const hat = Math.random() < 0.65 ? '#1f2937' : '#d97706';

      if (bus.dir === 1) {
        this.people.push({
          kind: 'ped',
          mode: 'tramExitDown',
          x: doorX,
          y: bus.y + 1,
          dir: 1,
          speed: 21 + Math.random() * 7,
          coat, hat,
          phase: Math.random() * 6
        });
      } else {
        const rhythm = this.getLivingRhythm();
        const enterArch = rhythm.mpeiOpen && Math.random() < 0.65;
        const walkY = enterArch
          ? (SIDEWALK_MIN_Y + 2 + Math.floor(Math.random() * 10))
          : (287.2 + Math.random() * 3.3);
        const exitDir = enterArch ? 0 : (Math.random() < 0.5 ? -1 : 1);
        const targetX = enterArch
          ? ARCH_XS[Math.floor(Math.random() * ARCH_XS.length)]
          : (exitDir < 0 ? -this.padX - 24 : W + this.padX + 24);
        this.people.push({
          kind: 'ped',
          mode: 'tramExitUp',
          x: doorX,
          y: 291,
          walkY,
          targetX,
          enterArch,
          exitDir,
          dir: targetX >= doorX ? 1 : -1,
          speed: 21 + Math.random() * 7,
          coat, hat,
          phase: Math.random() * 6
        });
      }
    }
  }

  update(dt) {
    this.time += dt;

    this.realClockCheckTimer -= dt;
    if (this.realClockCheckTimer <= 0) {
      this.realClockCheckTimer = 1.0;
      this._updateAutoTimeAndSeason(true);
      if (this.isRealisticMode()) {
        if (this.settingsOverlay && !this.settingsOverlay.classList.contains('is-hidden')) {
          this._syncLiveWeatherStatus();
        }
        if (this.needsOpenMeteo() && (Date.now() - this.realWeatherFetchedAt) >= 20 * 60 * 1000) {
          this._fetchRealWeather(false);
        }
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
    }
    if (this.isStorm) {
      this.nextLightningTimer -= dt;
      if (this.nextLightningTimer <= 0) {
        this.lightningFlash = 0.85 + Math.random() * 0.25;
        this.nextLightningTimer = 10 + Math.random() * 14;
        if (this.audio) {
          this.audio.playThunder();
        }
      }
    }
    if (this._updateMusicSeekDisplay && !this.settingsOverlay.classList.contains('is-hidden')) {
      this._updateMusicSeekDisplay(false);
    }
    this._updatePinkGirl(dt);
    this._updateCartGroup(dt);

    // 1. Облака и плавный интегрированный ветер метели (направление держится 45–75 сек и мягко перестраивается без рывков)
    if (this.isBlizzard) {
      this.blizzardWindTimer = (this.blizzardWindTimer ?? 55) - dt;
      if (this.blizzardWindTimer <= 0) {
        this.blizzardWindTarget = -this.blizzardWindTarget;
        this.blizzardWindTimer = 45 + Math.random() * 35;
      }
      const easeRate = Math.min(1, dt * 0.42);
      this.blizzardWindCurr += (this.blizzardWindTarget - this.blizzardWindCurr) * easeRate;
      const slowGust = 0.86 + 0.14 * Math.sin(this.time * 0.22);
      this.blizzardWindPos = (this.blizzardWindPos || 0) + this.blizzardWindCurr * slowGust * dt;
    }
    const cloudWindMult = (this.isStorm || this.isBlizzard) ? 1.75 : (this.isFog ? 0.55 : 1.0);
    for (const cl of this.clouds) {
      cl.x += cl.speed * cloudWindMult * dt;
      if (cl.x > W + this.padX + 30) cl.x = -this.padX - cl.w - 20 - Math.random() * 40;
    }

    const rhythm = this.getLivingRhythm();

    // 2а. Переключение света и силуэты в окнах боковых крыльев МЭИ (плавно стремится к суточной норме)
    this.edgeLightTimer -= dt;
    if (this.edgeLightTimer <= 0) {
      const targetWingLit = Math.round(this.wingWindows.length * rhythm.mpeiWingLitRatio);
      const litWins = this.wingWindows.filter(w => w.lit && !w.pendingOff);
      const offWins = this.wingWindows.filter(w => !w.lit && !w.pendingOff);
      let pick = null;
      let turnOn = false;

      if (litWins.length > targetWingLit + 1 && litWins.length > 0) {
        pick = litWins[Math.floor(Math.random() * litWins.length)];
        turnOn = false;
      } else if (litWins.length < targetWingLit - 1 && offWins.length > 0) {
        pick = offWins[Math.floor(Math.random() * offWins.length)];
        turnOn = true;
      } else if (targetWingLit > 0) {
        const candidates = this.wingWindows.filter(w => !w.pendingOff);
        if (candidates.length > 0) {
          pick = candidates[Math.floor(Math.random() * candidates.length)];
          turnOn = !pick.lit;
        }
      } else if (litWins.length > 0) {
        pick = litWins[Math.floor(Math.random() * litWins.length)];
        turnOn = false;
      }

      if (pick) {
        if (!turnOn) {
          pick.pendingOff = true;
          pick.offDelay = 0.25;
          if (pick.guest && pick.guest.state !== 'leaving') {
            pick.guest.state = 'leaving';
          }
        } else {
          pick.lit = true;
          pick.pendingOff = false;
          pick.nextGuestTimer = 15 + Math.random() * 25;
        }
      }
      const gap = Math.abs(litWins.length - targetWingLit);
      this.edgeLightTimer = gap > 6 ? (1.2 + Math.random() * 1.8) : (4 + Math.random() * 7);
    }

    // 2а-bis. Симметричный дежурный и рабочий свет во всех 5 центральных окнах портика + боковые ризалиты
    this.porticoLightTimer -= dt;
    if (this.porticoLightTimer <= 0 && this.porticoWindows) {
      const wantAllOn = rhythm.mpeiPorticoLitRatio >= 0.99;
      for (let i = 0; i < this.porticoWindows.length; i++) {
        this.porticoWindows[i].lit = wantAllOn ? true : this.porticoWindows[i].lit;
      }
      if (this.sideRisalitLit) {
        const p = rhythm.mpeiWingLitRatio;
        let risChanged = false;
        if (p <= 0.05) {
          for (let i = 0; i < this.sideRisalitLit.length; i++) {
            if (this.sideRisalitLit[i]) { this.sideRisalitLit[i] = false; risChanged = true; }
          }
        } else {
          const idx = Math.floor(Math.random() * this.sideRisalitLit.length);
          const nextVal = Math.random() < Math.min(0.9, p + 0.18);
          if (this.sideRisalitLit[idx] !== nextVal) {
            this.sideRisalitLit[idx] = nextVal;
            risChanged = true;
          }
        }
        if (risChanged) this._facadeLayerDirty = true;
      }
      this.porticoLightTimer = 10 + Math.random() * 14;
    }

    // 2б. Синхронное переключение по 3 окна в ряд в угловых больших аудиториях
    this.auditoriumTimer -= dt;
    if (this.auditoriumTimer <= 0) {
      const targetAudLit = Math.round(this.auditoriumRows.length * rhythm.mpeiAudLitRatio);
      const offAud = this.auditoriumRows.filter(r => !r.lit);
      const onAud  = this.auditoriumRows.filter(r => r.lit);
      if (onAud.length > targetAudLit && onAud.length > 0) {
        onAud[Math.floor(Math.random() * onAud.length)].lit = false;
      } else if (onAud.length < targetAudLit && offAud.length > 0) {
        offAud[Math.floor(Math.random() * offAud.length)].lit = true;
      } else if (targetAudLit > 0) {
        const row = this.auditoriumRows[Math.floor(Math.random() * this.auditoriumRows.length)];
        row.lit = !row.lit;
      }
      this._facadeLayerDirty = true;
      this.auditoriumTimer = Math.abs(onAud.length - targetAudLit) > 2
        ? (4.5 + Math.random() * 4.5)
        : (16 + Math.random() * 20);
    }

    // 2в. Переключение окон в соседних жилых домах и витринах (плавно следует суточному ритму)
    this.distantWinTimer -= dt;
    if (this.distantWinTimer <= 0) {
      const isShopWin = (w) => w.kind === 'shop' || w.kind === 'house19_shop';
      const toggleGroup = (list, targetRatio) => {
        if (!list.length) return;
        const target = Math.round(list.length * targetRatio);
        const lit = list.filter(w => w.lit);
        const off = list.filter(w => !w.lit);
        if (lit.length > target + 2 && lit.length > 0) {
          lit[Math.floor(Math.random() * lit.length)].lit = false;
        } else if (lit.length < target - 2 && off.length > 0) {
          off[Math.floor(Math.random() * off.length)].lit = true;
        } else {
          const w = list[Math.floor(Math.random() * list.length)];
          w.lit = !w.lit;
        }
      };
      if (Math.random() < 0.25) {
        toggleGroup(this.distantWhiteWindows.filter(isShopWin), rhythm.shopLitRatio);
      } else {
        toggleGroup(this.distantWhiteWindows.filter(w => !isShopWin(w)), rhythm.resLitRatio);
      }
      this._facadeLayerDirty = true;
      this.distantWinTimer = 3.2 + Math.random() * 4.8;
    }

    let activeGuests = 0;
    for (let wi = 0; wi < this.wingWindows.length; wi++) {
      if (this.wingWindows[wi].guest !== null) activeGuests++;
    }

    for (const win of this.wingWindows) {
      const isLeft = win.x < W / 2;
      const doorX = isLeft ? (win.x + win.w + 3) : (win.x - 3);
      const standX = win.isSingle
        ? (win.x + 3)
        : (win.isPair ? (isLeft ? win.x + 11 : win.x + 3) : (win.x + 7));

      if (win.guest) {
        const g = win.guest;
        if (win.pendingOff && g.state !== 'leaving') {
          g.state = 'leaving';
        }

        if (g.state === 'entering') {
          g.phase += dt * 7;
          const dx = standX - g.x;
          if (Math.abs(dx) <= 0.5) {
            g.x = standX;
            g.state = 'standing';
          } else {
            g.x += Math.sign(dx) * g.speed * dt;
          }
        } else if (g.state === 'standing') {
          g.stayTimer -= dt;
          if (g.stayTimer <= 0) g.state = 'leaving';
        } else if (g.state === 'leaving') {
          g.phase += dt * 7;
          const dx = doorX - g.x;
          if (Math.abs(dx) <= 0.5) {
            win.guest = null;
            activeGuests = Math.max(0, activeGuests - 1);
            win.nextGuestTimer = 30 + Math.random() * 45;
          } else {
            g.x += Math.sign(dx) * (g.speed * 1.15) * dt;
          }
        }
      } else {
        if (win.pendingOff) {
          win.offDelay -= dt;
          if (win.offDelay <= 0) {
            win.lit = false;
            win.pendingOff = false;
          }
        } else if (win.lit && rhythm.wingSilMax > 0) {
          win.nextGuestTimer -= dt;
          if (win.nextGuestTimer <= 0 && activeGuests < rhythm.wingSilMax) {
            win.guest = {
              x: doorX,
              state: 'entering',
              speed: 11 + Math.random() * 4,
              stayTimer: 6 + Math.random() * 10,
              phase: Math.random() * 6
            };
            activeGuests++;
          } else if (win.nextGuestTimer <= 0) {
            win.nextGuestTimer = 14 + Math.random() * 20;
          }
        }
      }
    }

    // 3. Силуэты, проходящие сквозь центральный портик (ночью не появляются)
    if (rhythm.porticoSilMax > 0) {
      this.nextSilhouetteTimer -= dt;
      if (this.nextSilhouetteTimer <= 0 && this.silhouettes.length < rhythm.porticoSilMax) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        this.silhouettes.push({
          x: dir === 1 ? 231 : 409,
          dir,
          floor: Math.floor(Math.random() * 3),
          speed: 14 + Math.random() * 7,
          phase: Math.random() * 6
        });
        this.nextSilhouetteTimer = (3.5 + Math.random() * 4.5) * rhythm.porticoSilInterval;
      }
    }
    for (let i = this.silhouettes.length - 1; i >= 0; i--) {
      const s = this.silhouettes[i];
      s.x += s.dir * s.speed * dt;
      s.phase += dt * 7;
      if ((s.dir === 1 && s.x > 413) || (s.dir === -1 && s.x < 227)) {
        this.silhouettes.splice(i, 1);
      }
    }

    // 4. Транспорт и светофор
    this._updateTrafficAndLight(dt);

    // 5. Пешеходы, перекуры, роверы и вело/самокаты на площади (с плавным суточным ритмом)
    {
      const effMaxPeds = this._getEffectiveMaxPeds();
      this.nextPedTimer -= dt;
      const pedCount = this.people.filter(p => p.kind === 'ped').length;
      if (this.nextPedTimer <= 0 && pedCount < effMaxPeds) {
        this._spawnPasserby();
        const densityBoost = 30 / Math.max(6, effMaxPeds);
        this.nextPedTimer = Math.max(0.10, (pedCount < effMaxPeds * 0.65 ? 0.32 : 0.72) * densityBoost);
      }

      const effSmokers = this._getEffectiveSmokerCount();
      this.nextSmokeEventTimer -= dt;
      const smokersCount = this.people.filter(p => p.kind === 'smoker').length;
      if (this.nextSmokeEventTimer <= 0 && smokersCount < effSmokers && effSmokers > 0) {
        const missing = effSmokers - smokersCount;
        const spawned = this._spawnOneSmokingGroup(missing);
        const fillRatio = (smokersCount + spawned) / Math.max(1, effSmokers);
        this.nextSmokeEventTimer = fillRatio < 0.55
          ? (1.1 + Math.random() * 1.9)
          : (2.6 + Math.random() * 3.4);
      }

      const effMaxRiders = this._getEffectiveMaxRiders();
      if (effMaxRiders > 0) {
        this.nextRiderTimer = (this.nextRiderTimer ?? 1.0) - dt;
        const riderCount = this.people.filter(p => p.isRider).length;
        if (this.nextRiderTimer <= 0 && riderCount < effMaxRiders) {
          this._spawnSidewalkRider();
          const riderDensity = 6 / Math.max(1, effMaxRiders);
          this.nextRiderTimer = Math.max(0.28, (2.2 + Math.random() * 2.8) * riderDensity);
        }
      }

      // Роботы-доставщики Яндекса (ночью 0, в обед и ужин до 2 одновременно)
      if (this.maxPeds > 0 && rhythm.maxRovers > 0) {
        this.nextRoverTimer = (this.nextRoverTimer ?? (24 + Math.random() * 32)) - dt;
        const roverCount = this.people.filter(p => p.isRover).length;
        if (this.nextRoverTimer <= 0 && roverCount < rhythm.maxRovers) {
          this._spawnYandexRover();
          this.nextRoverTimer = (42 + Math.random() * 52) * rhythm.roverIntervalScale;
        }
      }
    }

    for (let i = this.people.length - 1; i >= 0; i--) {
      const p = this.people[i];

      if (p.kind === 'rider') {
        if (p.mode === 'sideWalkOut') {
          const depthT = Math.max(0, Math.min(1, (p.y - 246) / 43));
          const sp = (p.rideType === 'bike' ? 11.5 : 10.5) + depthT * (p.rideType === 'bike' ? 16.5 : 15.0);
          p.phase += dt * (p.rideType === 'bike' ? 14 : 6);
          p.y += sp * dt;
          const geom = this._getSideRoadGeom(p.y);
          const cx = getSideRoadCenterX(p.sideStreet, p.y);
          p.x = cx + p.sideEdge * (geom.intH + geom.sw * 0.55);
          if (p.y >= 289.9) {
            p.y = 289.9 + Math.random() * 1.1;
            const goTowardCenter = Math.random() < 0.74;
            p.dir = p.sideStreet === 'left' ? (goTowardCenter ? 1 : -1) : (goTowardCenter ? -1 : 1);
            p.mode = 'ride';
          }
          continue;
        }
        if (p.mode === 'sideWalkIn') {
          const depthT = Math.max(0, Math.min(1, (p.y - 246) / 43));
          const sp = (p.rideType === 'bike' ? 11.0 : 10.0) + depthT * (p.rideType === 'bike' ? 15.5 : 14.0);
          p.phase += dt * (p.rideType === 'bike' ? 14 : 6);
          p.y -= sp * dt;
          const geom = this._getSideRoadGeom(p.y);
          const cx = getSideRoadCenterX(p.sideStreet, p.y);
          p.x = cx + p.sideEdge * (geom.intH + geom.sw * 0.55);
          if (p.y <= 246.5) {
            this.people.splice(i, 1);
          }
          continue;
        }
        if (p.mode === 'botSideWalkOut') {
          p.phase += dt * (p.rideType === 'bike' ? 14 : 6);
          p.y -= p.speed * 0.62 * dt;
          p.x = BOT_SIDE_ROAD_CX + p.sideEdge * (BOT_ROAD_HALF_W + 4);
          if (p.y <= 366.5) {
            p.y = this._pickBotWalkY();
            p.dir = Math.random() < 0.5 ? -1 : 1;
            p.mode = 'botRide';
          }
          continue;
        }
        if (p.mode === 'botSideWalkIn') {
          p.phase += dt * (p.rideType === 'bike' ? 14 : 6);
          p.y += p.speed * 0.62 * dt;
          p.x = BOT_SIDE_ROAD_CX + p.sideEdge * (BOT_ROAD_HALF_W + 4);
          if (p.y > this._getBottomOffscreenY()) {
            this.people.splice(i, 1);
          }
          continue;
        }
        if (p.mode === 'botRide') {
          if (p.turnBotSideEdge) {
            const turnX = BOT_SIDE_ROAD_CX + p.turnBotSideEdge * (BOT_ROAD_HALF_W + 4);
            const snapDist = Math.max(3.2, p.speed * dt * 1.15);
            if (Math.abs(p.x - turnX) <= snapDist) {
              p.sideEdge = p.turnBotSideEdge;
              p.turnBotSideEdge = 0;
              p.x = turnX;
              p.mode = 'botSideWalkIn';
              continue;
            }
          }
          if (this._shouldWaitBotSideZebra(p.x, p.y, p.dir)) {
            p.crossPaused = true;
          } else {
            p.crossPaused = false;
            p.phase += dt * (p.rideType === 'bike' ? 14 : 6);
            p.x += p.dir * p.speed * dt;
          }
          const cullL = Math.min(-40, -this.padX - 40);
          const cullR = Math.max(W + 40, W + this.padX + 40);
          if (p.x < cullL || p.x > cullR) {
            this.people.splice(i, 1);
          }
          continue;
        }
        if (p.turnSideStreet) {
          const turnCx = getSideRoadCenterX(p.turnSideStreet, 289);
          const turnX = turnCx + p.turnSideEdge * 13;
          const snapDist = Math.max(3.2, p.speed * dt * 1.15);
          if (Math.abs(p.x - turnX) <= snapDist) {
            p.sideStreet = p.turnSideStreet;
            p.sideEdge = p.turnSideEdge;
            p.turnSideStreet = null;
            p.x = turnX;
            p.y = 289;
            p.mode = 'sideWalkIn';
            continue;
          }
        }
        if (this._shouldWaitSideZebra(p.x, p.dir)) {
          p.crossPaused = true;
        } else {
          p.crossPaused = false;
          p.phase += dt * (p.rideType === 'bike' ? 14 : 6);
          p.x += p.dir * p.speed * dt;
        }
        const cullL = Math.min(-45, -this.padX - 45);
        const cullR = Math.max(W + 45, W + this.padX + 45);
        if ((p.dir > 0 && p.x > cullR) || (p.dir < 0 && p.x < cullL)) {
          this.people.splice(i, 1);
        }
        continue;
      }

      if (p.kind === 'ped') {
        const pedPrevX = p.x;
        const pedPrevY = p.y;
        p.crossPaused = false;
        const isBoardHold = (p.mode === 'boardBus' || p.mode === 'boardTram' || p.mode === 'boardTramBot') && p.boardDelay > 0;
        const botWaitThreshold = this.padBot >= 4 ? 365.1 : 360.0;
        const isWaiting = p.mode === 'waitCrossTop' || (p.mode === 'waitCrossBot' && p.y <= botWaitThreshold) || p.mode === 'waitTransit' || p.mode === 'waitTransitBot' || isBoardHold;

        // Периодическое курение обычных прохожих (на ходу по тротуарам и в ожидании транспорта на остановке;
        // тушат сигарету сразу при приезде своего транспорта или перед входом в арки МЭИ)
        if (!p.isRover) {
          if (p.casualSmokerRoll === undefined) {
            p.casualSmokerRoll = Math.random();
            p.casualSmoking = false;
            p.casualSmokeDone = false;
            p.casualSmokeLeft = 10 + Math.random() * 14;
            p.puffTimer = 0.8 + Math.random() * 1.4;
            p.puffGlow = 0;
          }
          const isBoarding = p.mode === 'boardBus' || p.mode === 'boardTram' || p.mode === 'boardTramBot';
          const isTransitExit = p.mode === 'tramExitUp' || p.mode === 'tramExitDown' || p.mode === 'busExit';
          const isInDoorOrCross = p.mode === 'enterArch' || p.mode === 'exitArch' || p.y < 269 || p.mode === 'crossTop' || p.mode === 'crossBot';
          const isWaitingStop = p.mode === 'waitTransit' || p.mode === 'waitTransitBot';
          const canSmokeHere = this.smokerCount > 0 && !isBoarding && !isTransitExit && !isInDoorOrCross && !(this.isRain && p.hasUmbrella);

          if (!canSmokeHere) {
            if (p.casualSmoking) {
              p.casualSmoking = false;
              p.puffGlow = 0;
              if (isBoarding || p.mode === 'enterArch') {
                p.casualSmokeDone = true;
                this.puffs.push(new DustPuff(
                  p.x + p.dir * 3, p.y + (p.cigOffsetY || -8),
                  2.2 + Math.random() * 2.5, -7 - Math.random() * 4,
                  2, 0.75 + Math.random() * 0.3, '#b8c2cc'
                ));
              }
            }
          } else {
            if (!p.casualSmoking && !p.casualSmokeDone) {
              const onScreen = p.x > -this.padX + 12 && p.x < W + this.padX - 12 && p.y >= 269;
              const chance = isWaitingStop ? 0.22 : 0.14;
              if (onScreen && p.casualSmokerRoll < chance) {
                p.casualSmoking = true;
              }
            }
            if (p.casualSmoking) {
              p.casualSmokeLeft -= dt;
              p.puffTimer -= dt;
              if (p.puffTimer <= 0) {
                p.puffTimer = 0.95 + Math.random() * 1.25;
                p.puffGlow = 0.26;
                this.puffs.push(new DustPuff(
                  p.x + p.dir * 3, p.y + (p.cigOffsetY || -8),
                  2.8 + Math.random() * 3.0, -8.5 - Math.random() * 4.5,
                  2, 0.9 + Math.random() * 0.4, '#b8c2cc'
                ));
              }
              if (p.puffGlow > 0) p.puffGlow = Math.max(0, p.puffGlow - dt);
              if (p.casualSmokeLeft <= 0) {
                p.casualSmoking = false;
                p.casualSmokeDone = true;
                p.puffGlow = 0;
              }
            }
          }
        }

        if (p.mode === 'exitArch') {
          p.y += 22 * dt;
          if (p.y >= p.walkY) {
            p.y = p.walkY;
            p.mode = p.goTransitStop ? 'toTransitStop' : (p.goCrosswalk ? 'toCrossTop' : 'walk');
          }
        } else if (p.mode === 'toTransitStop') {
          if (p.x < 185) {
            p.dir = 1;
            if (this._shouldWaitSideZebra(p.x, 1)) p.crossPaused = true;
            else p.x += p.speed * dt;
            p.y = NARROW_FRONT_WALK_Y;
          } else if (p.x > 455) {
            p.dir = -1;
            if (this._shouldWaitSideZebra(p.x, -1)) p.crossPaused = true;
            else p.x -= p.speed * dt;
            p.y = NARROW_FRONT_WALK_Y;
          } else {
            const dx = p.stopX - p.x;
            const dy = p.stopY - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 2.0) {
              p.x = p.stopX;
              p.y = p.stopY;
              p.mode = 'waitTransit';
              p.waitTime = 0;
              p.dir = Math.random() < 0.8 ? 1 : -1;
            } else {
              p.dir = dx >= 0 ? 1 : -1;
              p.x += (dx / dist) * p.speed * dt;
              p.y += (dy / dist) * p.speed * dt;
            }
          }
        } else if (p.mode === 'waitTransit') {
          p.waitTime = (p.waitTime || 0) + dt;
          const hasAnyTransit = rhythm.allowBus || rhythm.allowTram;
          if (!hasAnyTransit && p.transitTarget !== 'taxi') {
            // Общественный транспорт ночью не ходит — пробуем поймать такси или уходим пешком
            const otherTaxiWaiter = this.people.some(op => op !== p && (op.mode === 'waitTransit' || op.mode === 'waitTransitBot') && op.transitTarget === 'taxi');
            if (!otherTaxiWaiter && this.maxCarsPerDir > 0) {
              p.transitTarget = 'taxi';
              p.waitTime = 0;
            } else {
              const walkDir = Math.random() < 0.5 ? -1 : 1;
              p.mode = 'walk';
              p.enterArch = false;
              p.exitDir = walkDir;
              p.dir = walkDir;
              p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
              continue;
            }
          }
          if (p.transitTarget === 'taxi' && !p.claimedByTaxi && p.waitTime > 24) {
            const walkDir = Math.random() < 0.5 ? -1 : 1;
            p.mode = 'walk';
            p.enterArch = false;
            p.exitDir = walkDir;
            p.dir = walkDir;
            p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
            continue;
          }
          if (hasAnyTransit && p.transitTarget !== 'taxi' && p.waitTime > 8) p.transitTarget = 'any';

          if (rhythm.allowBus && (p.transitTarget === 'bus' || p.transitTarget === 'any')) {
            const bus = this.cars.find(c => c.pal.isBus && c.dir === -1 && c.doorsOpen && c.stopTimer > 0.15);
            if (bus) {
              const doors = [bus.x - 25, bus.x + 4, bus.x + 32];
              let bestDoor = doors[0];
              for (const dx of doors) {
                if (Math.abs(dx - p.x) < Math.abs(bestDoor - p.x)) bestDoor = dx;
              }
              p.boardVehicle = bus;
              p.boardX = bestDoor + (Math.random() - 0.5) * 3;
              p.boardY = bus.y - 5;
              p.boardDelay = 0.1 + Math.random() * 0.35;
              p.mode = 'boardBus';
            }
          }

          if (p.mode === 'waitTransit' && (p.transitTarget === 'tram' || p.transitTarget === 'any')) {
            const tr = this.tram;
            if (tr && tr.dir === -1 && tr.doorsOpen && tr.stopTimer > 0.15) {
              const doors = [tr.x - 57, tr.x - 43, tr.x - 26, tr.x + 30, tr.x + 47, tr.x + 61];
              let bestDoor = doors[0];
              for (const dx of doors) {
                if (Math.abs(dx - p.x) < Math.abs(bestDoor - p.x)) bestDoor = dx;
              }
              p.boardVehicle = tr;
              p.boardX = bestDoor + (Math.random() - 0.5) * 4;
              p.boardY = TRAM_UPPER_Y - 8;
              p.boardDelay = 0.1 + Math.random() * 0.35;
              p.mode = 'boardTram';
            }
          }
        } else if (p.mode === 'approachStopBot') {
          const curStopY = this.padBot >= 4 ? Math.max(363.2, p.stopY) : p.stopY;
          if (p.y > curStopY) {
            p.y = Math.max(curStopY, p.y - p.speed * dt);
          } else {
            p.y = curStopY;
            p.stopY = curStopY;
            p.mode = 'waitTransitBot';
            p.waitTime = 0;
            p.dir = Math.random() < 0.8 ? -1 : 1;
          }
        } else if (p.mode === 'toTransitStopBot') {
          const curStopY = this.padBot >= 4 ? Math.max(363.2, p.stopY) : p.stopY;
          p.stopY = curStopY;
          const dx = p.stopX - p.x;
          if (Math.abs(dx) < 2.0) {
            p.x = p.stopX;
            p.y = curStopY;
            p.mode = 'waitTransitBot';
            p.waitTime = 0;
            p.dir = Math.random() < 0.8 ? -1 : 1;
          } else {
            p.dir = dx >= 0 ? 1 : -1;
            p.x += p.dir * p.speed * dt;
            p.y = curStopY;
          }
        } else if (p.mode === 'waitTransitBot') {
          p.waitTime = (p.waitTime || 0) + dt;
          const hasAnyTransit = rhythm.allowBus || rhythm.allowTram;
          if (!hasAnyTransit && p.transitTarget !== 'taxi') {
            const otherTaxiWaiter = this.people.some(op => op !== p && (op.mode === 'waitTransit' || op.mode === 'waitTransitBot') && op.transitTarget === 'taxi');
            if (!otherTaxiWaiter && this.maxCarsPerDir > 0) {
              p.transitTarget = 'taxi';
              p.waitTime = 0;
            } else {
              const walkDir = Math.random() < 0.5 ? -1 : 1;
              p.mode = this.padBot >= 4 ? 'botWalk' : 'waitCrossBot';
              p.dir = walkDir;
              p.exitDir = walkDir;
              p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
              continue;
            }
          }
          if (p.transitTarget === 'taxi' && !p.claimedByTaxi && p.waitTime > 24) {
            const walkDir = Math.random() < 0.5 ? -1 : 1;
            p.mode = this.padBot >= 4 ? 'botWalk' : 'waitCrossBot';
            p.dir = walkDir;
            p.exitDir = walkDir;
            p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
            continue;
          }
          if (hasAnyTransit && p.transitTarget !== 'taxi' && p.waitTime > 8) p.transitTarget = 'any';

          if (rhythm.allowBus && (p.transitTarget === 'bus' || p.transitTarget === 'any')) {
            const bus = this.cars.find(c => c.pal.isBus && c.dir === 1 && c.doorsOpen && c.stopTimer > 0.15);
            if (bus) {
              const doors = [bus.x - 32, bus.x - 4, bus.x + 25];
              let bestDoor = doors[0];
              for (const dx of doors) {
                if (Math.abs(dx - p.x) < Math.abs(bestDoor - p.x)) bestDoor = dx;
              }
              p.boardVehicle = bus;
              p.boardX = bestDoor + (Math.random() - 0.5) * 3;
              p.boardY = bus.y - 3;
              p.boardDelay = 0.1 + Math.random() * 0.3;
              p.mode = 'boardBus';
            }
          }

          if (p.mode === 'waitTransitBot' && (p.transitTarget === 'tram' || p.transitTarget === 'any')) {
            const tr = this.tram;
            if (tr && tr.dir === 1 && tr.doorsOpen && tr.stopTimer > 0.15) {
              const doors = [tr.x - 61, tr.x - 47, tr.x - 30, tr.x + 26, tr.x + 43, tr.x + 57];
              let bestDoor = doors[0];
              for (const dx of doors) {
                if (Math.abs(dx - p.x) < Math.abs(bestDoor - p.x)) bestDoor = dx;
              }
              p.boardVehicle = tr;
              p.boardX = bestDoor + (Math.random() - 0.5) * 4;
              p.boardY = TRAM_LOWER_Y - 2;
              p.boardDelay = 0.1 + Math.random() * 0.35;
              p.mode = 'boardTramBot';
            }
          }
        } else if (p.mode === 'boardBus') {
          if (!p.boardVehicle || !this.cars.includes(p.boardVehicle)) {
            p.mode = p.y > 330 ? 'toTransitStopBot' : 'toTransitStop';
          } else if (p.boardDelay > 0) {
            p.boardDelay -= dt;
          } else {
            const dx = p.boardX - p.x;
            const dy = p.boardY - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 2.2) {
              this.people.splice(i, 1);
              continue;
            }
            if (Math.abs(dx) > 0.5) p.dir = dx >= 0 ? 1 : -1;
            const sp = p.speed + 5;
            p.x += (dx / dist) * sp * dt;
            p.y += (dy / dist) * sp * dt;
          }
        } else if (p.mode === 'boardTram') {
          if (!p.boardVehicle || this.tram !== p.boardVehicle) {
            p.walkY = SIDEWALK_MAX_Y - 2;
            p.enterArch = true;
            p.targetX = ARCH_XS[2];
            p.mode = 'tramExitUp';
          } else if (p.boardDelay > 0) {
            p.boardDelay -= dt;
          } else {
            const dx = p.boardX - p.x;
            const dy = p.boardY - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 2.2) {
              this.people.splice(i, 1);
              continue;
            }
            if (Math.abs(dx) > 0.5) p.dir = dx >= 0 ? 1 : -1;
            const sp = p.speed + 6;
            p.x += (dx / dist) * sp * dt;
            p.y += (dy / dist) * sp * dt;
          }
        } else if (p.mode === 'boardTramBot') {
          if (!p.boardVehicle || this.tram !== p.boardVehicle) {
            p.mode = 'tramExitDown';
          } else if (p.boardDelay > 0) {
            p.boardDelay -= dt;
          } else {
            const dx = p.boardX - p.x;
            const dy = p.boardY - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 2.2) {
              this.people.splice(i, 1);
              continue;
            }
            if (Math.abs(dx) > 0.5) p.dir = dx >= 0 ? 1 : -1;
            const sp = p.speed + 6;
            p.x += (dx / dist) * sp * dt;
            p.y += (dy / dist) * sp * dt;
          }
        } else if (p.mode === 'sideWalkOut') {
          const depthT = Math.max(0, Math.min(1, (p.y - 246) / 43));
          const sp = (p.isRover ? 5.5 : 4.5) + depthT * (p.isRover ? 7.5 : 6.5);
          p.y += sp * dt;
          const geom = this._getSideRoadGeom(p.y);
          const cx = getSideRoadCenterX(p.sideStreet, p.y);
          p.x = cx + p.sideEdge * (geom.intH + geom.sw * 0.55);
          p.dir = p.sideEdge >= 0 ? 1 : -1;
          if (p.y >= NARROW_FRONT_WALK_Y) {
            p.y = NARROW_FRONT_WALK_Y;
            const goTowardCenter = Math.random() < 0.72;
            const walkDir = p.sideStreet === 'left' ? (goTowardCenter ? 1 : -1) : (goTowardCenter ? -1 : 1);
            if (!p.isRover && rhythm.mpeiOpen && goTowardCenter && Math.random() < 0.35) {
              p.enterArch = true;
              p.exitDir = 0;
              p.targetX = ARCH_XS[Math.floor(Math.random() * ARCH_XS.length)];
              p.mode = 'walk';
            } else if (goTowardCenter && Math.random() < 0.28) {
              p.enterArch = false;
              p.exitDir = 0;
              p.targetX = CROSSWALK_X1 + 3 + Math.random() * (CROSSWALK_X2 - CROSSWALK_X1 - 6);
              p.mode = 'toCrossTop';
            } else {
              p.enterArch = false;
              p.exitDir = walkDir;
              p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
              p.mode = 'walk';
            }
          }
        } else if (p.mode === 'sideWalkIn') {
          const depthT = Math.max(0, Math.min(1, (p.y - 246) / 43));
          const sp = (p.isRover ? 5.2 : 4.2) + depthT * (p.isRover ? 7.0 : 6.2);
          p.y -= sp * dt;
          const geom = this._getSideRoadGeom(p.y);
          const cx = getSideRoadCenterX(p.sideStreet, p.y);
          p.x = cx + p.sideEdge * (geom.intH + geom.sw * 0.55);
          p.dir = p.sideEdge >= 0 ? -1 : 1;
          if (p.y <= 246.5) {
            this.people.splice(i, 1);
            continue;
          }
        } else if (p.mode === 'walk') {
          if (!p.enterArch && p.exitDir) {
            p.targetX = p.exitDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
          }
          // Поворот с основного тротуара на тротуар боковой улицы (вглубь кадра)
          if (p.turnSideStreet && !p.enterArch) {
            const turnCx = getSideRoadCenterX(p.turnSideStreet, 289);
            const turnX = turnCx + p.turnSideEdge * 13;
            if (Math.abs(p.x - turnX) < 3.0 && Math.abs(p.y - NARROW_FRONT_WALK_Y) < 3.0) {
              p.sideStreet = p.turnSideStreet;
              p.sideEdge = p.turnSideEdge;
              p.turnSideStreet = null;
              p.y = 289;
              p.x = turnX;
              p.mode = 'sideWalkIn';
              continue;
            }
          }
          const dx = p.targetX - p.x;
          if (Math.abs(dx) < 2) {
            if (p.enterArch && rhythm.mpeiOpen) p.mode = 'enterArch';
            else if (p.enterArch && !rhythm.mpeiOpen) {
              // МЭИ уже закрыт — прохожий не заходит внутрь, а идёт дальше вдоль тротуара
              p.enterArch = false;
              p.exitDir = Math.random() < 0.5 ? -1 : 1;
              p.targetX = p.exitDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
            } else {
              this.people.splice(i, 1);
              continue;
            }
          } else {
            p.dir = Math.sign(dx);
            // Перед зебрами боковых улиц пешеход/ровер ждёт, если машина уже едет через переход
            if (this._shouldWaitSideZebra(p.x, p.dir)) {
              p.crossPaused = true;
            } else {
              const sideY = p.isRover ? NARROW_FRONT_WALK_Y : (290.5 + ((p.speed * 7) % 0.35));
              if (p.isRover) {
                // Робот-доставщик едет строго прямо по тротуару без лишнего объезда площади
                p.x += p.dir * p.speed * dt;
                p.y = sideY;
              } else {
                const approachingLeftLawn  = (p.dir < 0 && p.targetX < 184 && p.x <= 190);
                const approachingRightLawn = (p.dir > 0 && p.targetX > 456 && p.x >= 450);
                const onSideStrip          = (p.x < 185 || p.x > 455);
                // Прохожие, которые НЕ идут в МЭИ, идут ровно вдоль тротуара у дороги, без лишнего крюка к стене здания
                const frontRoadWalkY = 287.2 + ((p.speed * 13) % 3.4);
                const desiredPlazaY = (p.enterArch && rhythm.mpeiOpen) ? p.walkY : frontRoadWalkY;

                if ((approachingLeftLawn || approachingRightLawn) && p.y < sideY - 0.25) {
                  p.y = Math.min(sideY, p.y + p.speed * dt);
                  if ((approachingLeftLawn && p.x > 185) || (approachingRightLawn && p.x < 455)) {
                    p.x += p.dir * p.speed * 0.35 * dt;
                  }
                } else {
                  p.x += p.dir * p.speed * dt;
                  if (onSideStrip || approachingLeftLawn || approachingRightLawn) {
                    p.y = sideY;
                  } else if (Math.abs(p.y - desiredPlazaY) > 0.4) {
                    const dy = desiredPlazaY - p.y;
                    p.y += Math.sign(dy) * Math.min(Math.abs(dy), p.speed * 0.65 * dt);
                  }
                }
              }
            }
          }
        } else if (p.mode === 'toCrossTop') {
          if (p.x < 185) {
            p.dir = 1;
            if (this._shouldWaitSideZebra(p.x, 1)) p.crossPaused = true;
            else p.x += p.speed * dt;
            p.y = NARROW_FRONT_WALK_Y;
          } else if (p.x > 455) {
            p.dir = -1;
            if (this._shouldWaitSideZebra(p.x, -1)) p.crossPaused = true;
            else p.x -= p.speed * dt;
            p.y = NARROW_FRONT_WALK_Y;
          } else {
            const dx = p.targetX - p.x;
            const dy = 290 - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 2.2) {
              p.x = p.targetX;
              p.y = 290;
              p.mode = (this.pedLightGreen && !this._isVehicleMovingAcrossCrosswalk()) ? 'crossingDown' : 'waitCrossTop';
            } else {
              p.dir = dx >= 0 ? 1 : -1;
              p.x += (dx / dist) * p.speed * dt;
              p.y += (dy / dist) * p.speed * dt;
            }
          }
        } else if (p.mode === 'waitCrossTop') {
          if (this.pedLightGreen && !this._isVehicleMovingAcrossCrosswalk()) {
            p.mode = 'crossingDown';
          }
        } else if (p.mode === 'crossingDown') {
          const nextY = p.y + (p.speed + 5) * dt;
          if (this._isLaneOccupiedOnCrosswalk(p.x, p.y, nextY)) {
            p.crossPaused = true;
          } else {
            p.y = nextY;
            const curBotStopY = this.padBot >= 4 ? Math.max(364.8, p.stopY || 364.8) : (p.stopY || 359.5);
            if (p.goBotStop && p.y >= curBotStopY) {
              p.y = curBotStopY;
              p.stopY = curBotStopY;
              p.mode = 'toTransitStopBot';
            } else if (this.padBot >= 4 && p.y >= 365.2) {
              // Снизу сплошная стена здания: 100% перешедших уходят влево или вправо по нижнему тротуару (вдоль зебры)
              const walkDir = Math.random() < 0.5 ? -1 : 1;
              p.mode = 'botWalk';
              p.dir = walkDir;
              p.exitDir = walkDir;
              p.botWalkY = p.isRover ? 366.0 : this._pickBotWalkY();
              p.y = p.botWalkY;
              p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
              p.turnToCrossUp = false;
              p.turnBotSideEdge = (walkDir < 0 && Math.random() < 0.35) ? (Math.random() < 0.5 ? -1 : 1) : 0;
            } else if (this.padBot < 4 && p.y > this._getBottomOffscreenY()) {
              this.people.splice(i, 1);
              continue;
            }
          }
        } else if (p.mode === 'botSideWalkOut') {
          // Пешеход или ровер поднимается вдоль тротуара 1-го Краснокурсантского пр-да и выходит на нижний тротуар
          p.y -= p.speed * 0.72 * dt;
          p.x = BOT_SIDE_ROAD_CX + p.sideEdge * (BOT_ROAD_HALF_W + 4);
          const targetWalkY = p.isRover ? 366.0 : (p.botWalkY || this._pickBotWalkY());
          if (p.y <= targetWalkY) {
            p.y = targetWalkY;
            p.botWalkY = targetWalkY;
            const walkDir = p.exitDir || (Math.random() < 0.65 ? 1 : -1);
            p.dir = walkDir;
            p.exitDir = walkDir;
            p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
            p.mode = 'botWalk';
          }
        } else if (p.mode === 'botSideWalkIn') {
          // Пешеход или ровер поворачивает с нижнего тротуара и уходит вниз вдоль 1-го Краснокурсантского пр-да
          p.y += p.speed * 0.72 * dt;
          p.x = BOT_SIDE_ROAD_CX + p.sideEdge * (BOT_ROAD_HALF_W + 4);
          if (p.y > this._getBottomOffscreenY()) {
            this.people.splice(i, 1);
            continue;
          }
        } else if (p.mode === 'botWalk') {
          const laneY = p.isRover ? 366.0 : Math.max(364.8, Math.min(368.0, p.botWalkY || 366.0));
          p.y = laneY;
          if (p.exitDir) {
            p.targetX = p.exitDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
          }
          // Поворот с нижнего тротуара вниз вдоль тротуара 1-го Краснокурсантского пр-да
          if (p.turnBotSideEdge && !p.turnToCrossUp && !p.goBotStop) {
            const turnX = BOT_SIDE_ROAD_CX + p.turnBotSideEdge * (BOT_ROAD_HALF_W + 4);
            if (Math.abs(p.x - turnX) < 2.6) {
              p.sideEdge = p.turnBotSideEdge;
              p.turnBotSideEdge = 0;
              p.x = turnX;
              p.mode = 'botSideWalkIn';
              continue;
            }
          }
          // Поворот с нижнего тротуара на пешеходный переход вверх к МЭИ
          if (p.turnToCrossUp && Math.abs(p.x - p.crossX) < 2.2) {
            p.x = p.crossX;
            p.turnToCrossUp = false;
            p.mode = 'waitCrossBot';
            continue;
          }
          // Подход с нижнего тротуара к нижней остановке
          if (p.goBotStop && Math.abs(p.x - p.stopX) < 2.5) {
            p.goBotStop = false;
            p.stopY = 364.8 + Math.random() * 1.4;
            p.mode = 'toTransitStopBot';
            continue;
          }
          const dx = p.targetX - p.x;
          if (Math.abs(dx) < 2.2) {
            this.people.splice(i, 1);
            continue;
          }
          p.dir = Math.sign(dx);
          if (this._shouldWaitBotSideZebra(p.x, p.y, p.dir)) {
            p.crossPaused = true;
          } else {
            p.x += p.dir * p.speed * dt;
          }
        } else if (p.mode === 'waitCrossBot') {
          const botWaitY = this.padBot >= 4 ? 364.8 : 359.5;
          if (p.y > botWaitY) {
            p.y = Math.max(botWaitY, p.y - p.speed * dt);
          } else if (this.pedLightGreen && !this._isVehicleMovingAcrossCrosswalk()) {
            p.mode = 'crossingUp';
          }
        } else if (p.mode === 'crossingUp') {
          if (!p.enterArch && p.exitDir) {
            p.targetX = p.exitDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
          }
          const roadSideY = 287.2 + ((p.speed * 11) % 3.4);
          const destY = (!p.enterArch && p.targetX > 456)
            ? NARROW_FRONT_WALK_Y
            : ((p.enterArch && rhythm.mpeiOpen) ? p.walkY : roadSideY);
          const nextY = p.y - (p.speed + 5) * dt;
          if (this._isLaneOccupiedOnCrosswalk(p.x, p.y, nextY)) {
            p.crossPaused = true;
          } else {
            p.y = nextY;
            if (p.y <= destY) {
              p.y = destY;
              p.mode = p.goTransitStop ? 'toTransitStop' : 'walk';
            }
          }
        } else if (p.mode === 'tramExitDown') {
          p.y += (p.speed + 4) * dt;
          if (this.padBot >= 4 && p.y >= 365.2) {
            // Пассажиры, вышедшие с транспорта вниз, уходят влево или вправо по нижнему тротуару (вдоль стены здания)
            const walkDir = Math.random() < 0.5 ? -1 : 1;
            p.mode = 'botWalk';
            p.dir = walkDir;
            p.exitDir = walkDir;
            p.botWalkY = this._pickBotWalkY();
            p.y = p.botWalkY;
            p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
            p.turnToCrossUp = false;
            p.turnBotSideEdge = (walkDir < 0 && Math.random() < 0.35) ? (Math.random() < 0.5 ? -1 : 1) : 0;
          } else if (this.padBot < 4 && p.y > this._getBottomOffscreenY()) {
            this.people.splice(i, 1);
            continue;
          }
        } else if (p.mode === 'tramExitUp') {
          const roadSideY = 287.2 + ((p.speed * 11) % 3.4);
          const destY = (p.x < 185 || p.x > 455)
            ? NARROW_FRONT_WALK_Y
            : ((p.enterArch && rhythm.mpeiOpen) ? p.walkY : roadSideY);
          p.y -= (p.speed + 4) * dt;
          if (p.y <= destY) {
            p.y = destY;
            p.mode = 'walk';
          }
        } else if (p.mode === 'enterArch') {
          p.y -= 21 * dt;
          if (p.y <= ARCH_EXIT_Y - 9) {
            this.people.splice(i, 1);
            continue;
          }
        }

        // В зимнем режиме пешеходы аккуратно обходят новогоднюю ёлку и не проходят сквозь неё
        if (this.season === 'winter' && p.mode !== 'fleeing' && p.mode !== 'crossingDown' && p.mode !== 'crossingUp' &&
            p.mode !== 'sideWalkIn' && p.mode !== 'sideWalkOut') {
          const ex = p.x - WINTER_ELKA_X;
          const ey = p.y - (WINTER_ELKA_BASE_Y - 1);
          const rx = 14;
          const ry = 6.5;
          if ((ex * ex) / (rx * rx) + (ey * ey) / (ry * ry) < 1) {
            const pushDown = ey >= -1.2 || p.mode === 'toCrossTop' || p.y >= WINTER_ELKA_BASE_Y - 1;
            const targetY = pushDown ? (WINTER_ELKA_BASE_Y + 6.5) : (WINTER_ELKA_BASE_Y - 7.5);
            p.y += Math.sign(targetY - p.y) * Math.min(Math.abs(targetY - p.y), Math.max(26, p.speed) * dt * 1.4);
          }
        }

        if (dt > 0) {
          const pedMoved = Math.abs(p.x - pedPrevX) > 0.001 || Math.abs(p.y - pedPrevY) > 0.001;
          p.isStandingStill = !pedMoved || p.crossPaused;
          if (!p.isStandingStill && !isWaiting) {
            p.phase += dt * 8.5;
          }
        }

        const cullL = Math.min(-40, -this.padX - 40);
        const cullR = Math.max(W + 40, W + this.padX + 40);
        const cullB = this._getBottomOffscreenY() + 12;
        if (p.x < cullL || p.x > cullR || p.y > cullB) {
          this.people.splice(i, 1);
        }
      } else if (p.kind === 'smoker') {
        p.phase += dt * (p.mode === 'smoking' ? 2.6 : 13.5);
        if (p.mode === 'exitArchSmoke') {
          p.y += 30 * dt;
          if (p.y >= 267) {
            p.y = 267;
            p.mode = 'runningOut';
          }
        } else if (p.mode === 'runningOut') {
          const dx = p.spotX - p.x;
          const dy = p.spotY - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 2.2) {
            p.x = p.spotX;
            p.y = p.spotY;
            p.mode = 'smoking';
            p.dir = p.faceDir !== undefined ? p.faceDir : (p.groupCenterX >= p.x ? 1 : -1);
          } else {
            const sp = 50 + p.speedOffset;
            p.x += (dx / dist) * sp * dt;
            p.y += (dy / dist) * sp * dt;
            p.dir = dx >= 0 ? 1 : -1;
          }
        } else if (p.mode === 'smoking') {
          p.smokeTime -= dt;
          if (!rhythm.mpeiOpen) {
            p.smokeTime = Math.min(p.smokeTime, 1.2);
          }
          p.puffTimer -= dt;
          if (p.puffTimer <= 0) {
            p.puffTimer = 0.75 + Math.random() * 1.15;
            p.puffGlow = 0.28;
            this.puffs.push(new DustPuff(
              p.x + p.dir * 3, p.y + (p.cigOffsetY || -8),
              3.2 + Math.random() * 3.5, -9 - Math.random() * 5,
              2, 1.0 + Math.random() * 0.45, '#b8c2cc'
            ));
          }
          if (p.puffGlow > 0) p.puffGlow = Math.max(0, p.puffGlow - dt);
          if (p.smokeTime <= 0) {
            if (!rhythm.mpeiOpen) {
              // После закрытия МЭИ (или переключения координат на ночь) курильщик уходит вдоль тротуара, а не в закрытые двери
              const walkDir = Math.random() < 0.5 ? -1 : 1;
              p.kind = 'ped';
              p.mode = 'walk';
              p.enterArch = false;
              p.exitDir = walkDir;
              p.dir = walkDir;
              p.speed = 22 + Math.random() * 8;
              p.walkY = 288.5;
              p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
              p.casualSmoking = false;
              p.casualSmokeDone = true;
            } else {
              p.mode = 'returning';
            }
          }
        } else if (p.mode === 'returning') {
          if (!rhythm.mpeiOpen) {
            const walkDir = Math.random() < 0.5 ? -1 : 1;
            p.kind = 'ped';
            p.mode = 'walk';
            p.enterArch = false;
            p.exitDir = walkDir;
            p.dir = walkDir;
            p.speed = 22 + Math.random() * 8;
            p.walkY = 288.5;
            p.targetX = walkDir < 0 ? (-this.padX - 24) : (W + this.padX + 24);
            p.casualSmoking = false;
            p.casualSmokeDone = true;
            continue;
          }
          const dx = p.archX - p.x;
          const dy = 267 - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 2.5) {
            p.x = p.archX;
            p.y = 267;
            p.mode = 'enterArchSmoke';
          } else {
            const sp = 52 + p.speedOffset;
            p.x += (dx / dist) * sp * dt;
            p.y += (dy / dist) * sp * dt;
            p.dir = dx >= 0 ? 1 : -1;
          }
        } else if (p.mode === 'enterArchSmoke') {
          p.y -= 30 * dt;
          if (p.y <= 258) {
            this.people.splice(i, 1);
          }
        }
      }
    }

    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const pf = this.puffs[i];
      pf.update(dt);
      if (pf.life <= 0 || pf.x < -200 || pf.x > W + 200 || pf.y < -24 || pf.y > H + 24) {
        this.puffs.splice(i, 1);
      }
    }
  }

  _spawnPasserby() {
    const rhythm = this.getLivingRhythm();
    const effMaxPeds = this._getEffectiveMaxPeds();
    const hasTransit = rhythm.allowBus || rhythm.allowTram;
    const spBoost = rhythm.pedSpeedBoost || 1.0;
    const pickArchX = () => {
      // В воскресенье сотрудники преимущественно заходят/выходят через центральные арки
      if (rhythm.isSunday) {
        const centralArches = [ARCH_XS[1], ARCH_XS[2], ARCH_XS[3]];
        return centralArches[Math.floor(Math.random() * centralArches.length)];
      }
      return ARCH_XS[Math.floor(Math.random() * ARCH_XS.length)];
    };

    const coats = ['#b91c1c', '#1e3a8a', '#166534', '#7c2d12', '#334155', '#6b21a8', '#0f766e', '#9a3412'];
    const walkY = SIDEWALK_MIN_Y + Math.floor(Math.random() * (SIDEWALK_MAX_Y - SIDEWALK_MIN_Y));
    const coat = coats[Math.floor(Math.random() * coats.length)];
    const hat = Math.random() < 0.65 ? '#1f2937' : '#d97706';

    const topWaiters = this.people.filter(p => p.mode === 'toTransitStop' || p.mode === 'waitTransit').length;
    const botWaiters = this.people.filter(p => p.mode === 'toTransitStopBot' || p.mode === 'waitTransitBot' || p.mode === 'approachStopBot').length;
    const taxiBoost = this._getBadWeatherTaxiFactor();
    const hasNightTaxi = !hasTransit && this._getEffectiveMaxCars() > 0;
    const desiredPerSide = hasTransit ? Math.min(6, Math.ceil(effMaxPeds * (0.16 + 0.08 * taxiBoost))) : 0;
    const nightTaxiChance = 0.24 + 0.22 * taxiBoost;
    const wantTopStop = (hasTransit && topWaiters < desiredPerSide && Math.random() < (0.45 + 0.18 * taxiBoost)) ||
      (hasNightTaxi && topWaiters === 0 && (botWaiters === 0 || taxiBoost > 0.5) && Math.random() < nightTaxiChance);
    const wantBotStop = (hasTransit && botWaiters < desiredPerSide && Math.random() < (0.55 + 0.18 * taxiBoost)) ||
      (hasNightTaxi && botWaiters === 0 && (topWaiters === 0 || taxiBoost > 0.5) && !wantTopStop && Math.random() < nightTaxiChance);
    const roll = Math.random();
    const archExitUpperRoll = rhythm.mpeiOpen ? Math.min(0.88, 0.46 + 0.32 * rhythm.archExitBias) : 0;
    const archEnterProbBot = rhythm.mpeiOpen ? Math.min(0.82, 0.55 * rhythm.archEnterBias) : 0;
    const archEnterProbWalk = rhythm.mpeiOpen ? Math.min(0.82, 0.45 * rhythm.archEnterBias) : 0;

    const botOffY = this._getBottomOffscreenY();

    // 0. Выход пешехода из глубины боковой улицы (Энергетический пр-д слева или ул. Лапина справа)
    if (roll < 0.16) {
      const sideStreet = Math.random() < 0.5 ? 'left' : 'right';
      const sideEdge = Math.random() < 0.5 ? -1 : 1;
      const startY = 247.5;
      const geom = this._getSideRoadGeom(startY);
      const startX = getSideRoadCenterX(sideStreet, startY) + sideEdge * (geom.intH + geom.sw * 0.55);
      this.people.push({
        kind: 'ped',
        mode: 'sideWalkOut',
        sideStreet,
        sideEdge,
        x: startX,
        y: startY,
        walkY,
        targetX: startX,
        enterArch: false,
        exitDir: 0,
        dir: sideEdge >= 0 ? 1 : -1,
        speed: 18 + Math.random() * 11,
        coat, hat,
        phase: Math.random() * 6
      });
      return;
    }

    // 0.5. Прохожие на нижнем тротуаре (от краёв экрана ИЛИ выходящие снизу вдоль 1-го Краснокурсантского пр-да)
    // Снизу сплошная стена здания, поэтому к зебре и к нижней остановке люди подходят по тротуару слева/справа или по нижней дороге!
    if (this.padBot >= 4 && roll < 0.46) {
      const fromBotRoad = Math.random() < 0.28;
      const botWalkY = this._pickBotWalkY();
      const fromLeft = fromBotRoad ? (Math.random() < 0.72) : (Math.random() < 0.5);
      const walkDir = fromLeft ? 1 : -1;
      const sideEdge = Math.random() < 0.5 ? -1 : 1;
      const startX = fromBotRoad
        ? (BOT_SIDE_ROAD_CX + sideEdge * (BOT_ROAD_HALF_W + 4))
        : (fromLeft ? (-this.padX - 18) : (W + this.padX + 18));
      const startY = fromBotRoad ? botOffY : botWalkY;

      const canReachCross = (walkDir > 0 && startX < CROSSWALK_X1) || (walkDir < 0 && startX > CROSSWALK_X2);
      const turnToCrossUp = canReachCross && Math.random() < 0.34;
      const crossX = CROSSWALK_X1 + 3 + Math.random() * (CROSSWALK_X2 - CROSSWALK_X1 - 6);
      const canReachStop = (walkDir > 0 && startX < 270) || (walkDir < 0 && startX > 350);
      const goBotStop = !turnToCrossUp && wantBotStop && canReachStop && Math.random() < 0.42;
      const botSpot = goBotStop ? this._pickStopWaitSpot('bot') : null;
      const turnBotSideEdge = (!fromBotRoad && !turnToCrossUp && !goBotStop && Math.random() < 0.32)
        ? (Math.random() < 0.5 ? -1 : 1)
        : 0;

      const goTransitStop = turnToCrossUp && wantTopStop && Math.random() < 0.45;
      const topSpot = goTransitStop ? this._pickStopWaitSpot('top') : null;
      const enterArch = turnToCrossUp && !goTransitStop && Math.random() < archEnterProbBot;
      const upExitDir = (turnToCrossUp && !goTransitStop && !enterArch) ? (Math.random() < 0.5 ? -1 : 1) : walkDir;
      const upTargetX = goTransitStop
        ? topSpot.stopX
        : (enterArch ? pickArchX() : (upExitDir < 0 ? -this.padX - 24 : W + this.padX + 24));

      this.people.push({
        kind: 'ped',
        mode: fromBotRoad ? 'botSideWalkOut' : 'botWalk',
        sideEdge,
        x: startX,
        y: startY,
        botWalkY,
        walkY,
        dir: walkDir,
        exitDir: turnToCrossUp ? upExitDir : walkDir,
        targetX: turnToCrossUp ? upTargetX : (walkDir < 0 ? -this.padX - 24 : W + this.padX + 24),
        turnToCrossUp,
        turnBotSideEdge,
        crossX,
        goTransitStop,
        goBotStop,
        stopX: goTransitStop ? topSpot.stopX : (botSpot ? botSpot.stopX : 0),
        stopY: goTransitStop ? topSpot.stopY : (botSpot ? botSpot.stopY : 0),
        transitTarget: goTransitStop ? topSpot.transitTarget : (botSpot ? botSpot.transitTarget : 'any'),
        enterArch,
        speed: 17 + Math.random() * 11,
        coat, hat,
        phase: Math.random() * 6
      });
      return;
    }

    // 1. Запасной спаун снизу (только когда нижний тротуар скрыт, padBot < 4)
    if (this.padBot < 4 && roll < 0.28 && wantBotStop) {
      const spot = this._pickStopWaitSpot('bot');
      this.people.push({
        kind: 'ped',
        mode: 'approachStopBot',
        stopX: spot.stopX,
        stopY: spot.stopY,
        transitTarget: spot.transitTarget,
        x: spot.stopX,
        y: botOffY,
        walkY,
        targetX: spot.stopX,
        enterArch: false,
        exitDir: 0,
        dir: Math.random() < 0.8 ? -1 : 1,
        speed: 19 + Math.random() * 9,
        coat, hat,
        phase: Math.random() * 6
      });
    } else if (this.padBot < 4 && roll < 0.44) {
      const crossX = CROSSWALK_X1 + 3 + Math.random() * (CROSSWALK_X2 - CROSSWALK_X1 - 6);
      const goTransitStop = wantTopStop && Math.random() < 0.5;
      const spot = goTransitStop ? this._pickStopWaitSpot('top') : null;
      const enterArch = rhythm.mpeiOpen && !goTransitStop && Math.random() < 0.6;
      const exitDir = (!goTransitStop && !enterArch) ? (Math.random() < 0.65 ? -1 : 1) : 0;
      const targetX = goTransitStop
        ? spot.stopX
        : (enterArch ? ARCH_XS[Math.floor(Math.random() * ARCH_XS.length)] : (exitDir < 0 ? -this.padX - 24 : W + this.padX + 24));
      this.people.push({
        kind: 'ped',
        mode: 'waitCrossBot',
        goTransitStop,
        stopX: spot ? spot.stopX : 0,
        stopY: spot ? spot.stopY : 0,
        transitTarget: spot ? spot.transitTarget : 'any',
        x: crossX,
        y: botOffY,
        walkY,
        targetX,
        enterArch,
        exitDir,
        dir: targetX >= crossX ? 1 : -1,
        speed: 19 + Math.random() * 11,
        coat, hat,
        phase: Math.random() * 6
      });
    } else if (rhythm.mpeiOpen && roll < archExitUpperRoll) {
      const ax = pickArchX();
      const goTransitStop = wantTopStop;
      const topSpot = goTransitStop ? this._pickStopWaitSpot('top') : null;
      const goCrosswalk = !goTransitStop && Math.random() < 0.38;
      const goBotStop = goCrosswalk && wantBotStop && Math.random() < 0.55;
      const botSpot = goBotStop ? this._pickStopWaitSpot('bot') : null;
      const goArch = !goTransitStop && !goCrosswalk && Math.random() < (0.26 * Math.min(1, rhythm.archEnterBias));
      const exitDir = (!goTransitStop && !goCrosswalk && !goArch) ? (Math.random() < 0.5 ? -1 : 1) : 0;
      const targetX = goTransitStop
        ? topSpot.stopX
        : (goCrosswalk
          ? (CROSSWALK_X1 + 3 + Math.random() * (CROSSWALK_X2 - CROSSWALK_X1 - 6))
          : (goArch ? ARCH_XS.filter(v => v !== ax)[Math.floor(Math.random() * 4)] : (exitDir < 0 ? -this.padX - 24 : W + this.padX + 24)));
      this.people.push({
        kind: 'ped',
        mode: 'exitArch',
        goTransitStop,
        goBotStop,
        stopX: topSpot ? topSpot.stopX : (botSpot ? botSpot.stopX : 0),
        stopY: topSpot ? topSpot.stopY : (botSpot ? botSpot.stopY : 0),
        transitTarget: topSpot ? topSpot.transitTarget : (botSpot ? botSpot.transitTarget : 'any'),
        goCrosswalk,
        x: ax + (Math.random() - 0.5) * 6,
        y: 259,
        walkY,
        targetX,
        enterArch: goArch,
        exitDir,
        dir: targetX >= ax ? 1 : -1,
        speed: (18 + Math.random() * 12) * spBoost,
        coat, hat,
        phase: Math.random() * 6
      });
    } else {
      const fromLeft = Math.random() < 0.52;
      const goTransitStop = wantTopStop;
      const topSpot = goTransitStop ? this._pickStopWaitSpot('top') : null;
      const goCrosswalk = !goTransitStop && Math.random() < 0.32;
      const goBotStop = goCrosswalk && wantBotStop && Math.random() < 0.5;
      const botSpot = goBotStop ? this._pickStopWaitSpot('bot') : null;
      const enterArch = !goTransitStop && !goCrosswalk && Math.random() < archEnterProbWalk;
      const exitDir = (!goTransitStop && !goCrosswalk && !enterArch) ? (fromLeft ? 1 : -1) : 0;
      const targetX = goTransitStop
        ? topSpot.stopX
        : (goCrosswalk
          ? (CROSSWALK_X1 + 3 + Math.random() * (CROSSWALK_X2 - CROSSWALK_X1 - 6))
          : (enterArch ? pickArchX() : (exitDir < 0 ? -this.padX - 24 : W + this.padX + 24)));
      const turnSideStreet = (!goTransitStop && !goCrosswalk && !enterArch && Math.random() < 0.42)
        ? (exitDir < 0 ? 'left' : 'right')
        : null;
      const turnSideEdge = Math.random() < 0.5 ? -1 : 1;
      this.people.push({
        kind: 'ped',
        mode: goTransitStop ? 'toTransitStop' : (goCrosswalk ? 'toCrossTop' : 'walk'),
        goTransitStop,
        goBotStop,
        stopX: topSpot ? topSpot.stopX : (botSpot ? botSpot.stopX : 0),
        stopY: topSpot ? topSpot.stopY : (botSpot ? botSpot.stopY : 0),
        transitTarget: topSpot ? topSpot.transitTarget : (botSpot ? botSpot.transitTarget : 'any'),
        x: fromLeft ? -this.padX - 18 : W + this.padX + 18,
        y: NARROW_FRONT_WALK_Y,
        walkY,
        targetX,
        enterArch,
        exitDir,
        turnSideStreet,
        turnSideEdge,
        dir: fromLeft ? 1 : -1,
        speed: (18 + Math.random() * 13) * spBoost,
        coat, hat,
        phase: Math.random() * 6
      });
    }
  }

  _spawnYandexRover(initialX = null) {
    const walkY = NARROW_FRONT_WALK_Y;
    const spawnRoll = initialX !== null ? 0.5 : Math.random();
    if (initialX === null && this.padBot >= 6 && spawnRoll < 0.34) {
      const fromBotRoad = Math.random() < 0.35;
      const sideEdge = Math.random() < 0.5 ? -1 : 1;
      const fromLeft = Math.random() < 0.5;
      const walkDir = fromLeft ? 1 : -1;
      const startX = fromBotRoad
        ? (BOT_SIDE_ROAD_CX + sideEdge * (BOT_ROAD_HALF_W + 4))
        : (fromLeft ? -this.padX - 18 : W + this.padX + 18);
      this.people.push({
        kind: 'ped',
        isRover: true,
        mode: fromBotRoad ? 'botSideWalkOut' : 'botWalk',
        sideEdge,
        x: startX,
        y: fromBotRoad ? this._getBottomOffscreenY() : 366.0,
        botWalkY: 366.0,
        walkY,
        targetX: walkDir < 0 ? -this.padX - 24 : W + this.padX + 24,
        enterArch: false,
        exitDir: walkDir,
        turnBotSideEdge: (!fromBotRoad && Math.random() < 0.35) ? (Math.random() < 0.5 ? -1 : 1) : 0,
        turnToCrossUp: false,
        goBotStop: false,
        dir: walkDir,
        speed: 22 + Math.random() * 7,
        coat: '#f8fafc',
        hat: '#ef4444',
        phase: Math.random() * 6,
        ledSeed: Math.random() * 10
      });
      return;
    }
    if (spawnRoll < 0.56 && initialX === null) {
      const sideStreet = Math.random() < 0.5 ? 'left' : 'right';
      const sideEdge = Math.random() < 0.5 ? -1 : 1;
      const startY = 248;
      const geom = this._getSideRoadGeom(startY);
      const startX = getSideRoadCenterX(sideStreet, startY) + sideEdge * (geom.intH + geom.sw * 0.55);
      this.people.push({
        kind: 'ped',
        isRover: true,
        mode: 'sideWalkOut',
        sideStreet,
        sideEdge,
        x: startX,
        y: startY,
        walkY,
        targetX: startX,
        enterArch: false,
        exitDir: 0,
        dir: sideEdge >= 0 ? 1 : -1,
        speed: 22 + Math.random() * 7,
        coat: '#f8fafc',
        hat: '#ef4444',
        phase: Math.random() * 6,
        ledSeed: Math.random() * 10
      });
      return;
    }

    const fromLeft = Math.random() < 0.5;
    const goCrosswalk = initialX === null && Math.random() < 0.25;
    const exitDir = goCrosswalk ? 0 : (fromLeft ? 1 : -1);
    const targetX = goCrosswalk
      ? (CROSSWALK_X1 + 4 + Math.random() * (CROSSWALK_X2 - CROSSWALK_X1 - 8))
      : (exitDir < 0 ? -this.padX - 24 : W + this.padX + 24);
    const turnSideStreet = (!goCrosswalk && Math.random() < 0.45)
      ? (exitDir < 0 ? 'left' : 'right')
      : null;
    this.people.push({
      kind: 'ped',
      isRover: true,
      mode: goCrosswalk ? 'toCrossTop' : 'walk',
      x: initialX !== null ? initialX : (fromLeft ? -this.padX - 18 : W + this.padX + 18),
      y: initialX !== null ? walkY : NARROW_FRONT_WALK_Y,
      walkY,
      targetX,
      enterArch: false,
      exitDir,
      turnSideStreet,
      turnSideEdge: Math.random() < 0.5 ? -1 : 1,
      dir: exitDir || (fromLeft ? 1 : -1),
      speed: 22 + Math.random() * 7,
      coat: '#f8fafc',
      hat: '#ef4444',
      phase: Math.random() * 6,
      ledSeed: Math.random() * 10
    });
  }

  _spawnOneSmokingGroup(maxToAdd = 1) {
    if (maxToAdd <= 0) return 0;
    const coats = ['#334155', '#1e3a8a', '#7f1d1d', '#3f6212', '#4c1d95', '#78350f', '#0f766e', '#9a3412'];

    const largePools = [
      { cx: 236, cy: 279, rx: 10, ry: 3.8 },
      { cx: 278, cy: 280, rx: 10, ry: 3.8 },
      { cx: 320, cy: 279, rx: 11, ry: 3.8 },
      { cx: 362, cy: 280, rx: 10, ry: 3.8 },
      { cx: 410, cy: 279, rx: 10, ry: 3.8 },
      { cx: 210, cy: 281, rx: 8,  ry: 3.2 },
      { cx: 434, cy: 281, rx: 8,  ry: 3.2 }
    ];
    const smallPools = [
      { cx: 192, cy: 283, rx: 4.5, ry: 2.5 }, // у левых лавочек
      { cx: 448, cy: 283, rx: 4.5, ry: 2.5 }, // у правых лавочек
      { cx: 194, cy: 276, rx: 4,   ry: 2.2 }, // верхняя левая лавочка
      { cx: 446, cy: 276, rx: 4,   ry: 2.2 }, // верхняя правая лавочка
      { cx: 256, cy: 275, rx: 5,   ry: 2.2 },
      { cx: 388, cy: 276, rx: 5,   ry: 2.2 },
      { cx: 298, cy: 274, rx: 4.5, ry: 2.0 },
      { cx: 342, cy: 274, rx: 4.5, ry: 2.0 }
    ];
    const soloPools = [
      { x: 187, y: 287, dir: 1 },
      { x: 453, y: 287, dir: -1 },
      { x: 214, y: 273, dir: 1 },
      { x: 432, y: 273, dir: -1 },
      { x: 308, y: 273, dir: -1 },
      { x: 348, y: 273, dir: 1 },
      { x: 179, y: 289, dir: 1 },
      { x: 461, y: 289, dir: -1 }
    ];

    const activeSmokers = this.people.filter(p => p.kind === 'smoker' && p.mode !== 'returning');
    const isSpotBusy = (x, y, rad) => activeSmokers.some(s => Math.hypot((s.spotX || s.x) - x, ((s.spotY || s.y) - y) * 2.2) < rad);
    const pickFree = (list, getXY, rad) => {
      const free = list.filter((item) => {
        const [x, y] = getXY(item);
        return !isSpotBusy(x, y, rad);
      });
      const pool = free.length > 0 ? free : list;
      return pool[Math.floor(Math.random() * pool.length)];
    };

    const placements = [];
    const roll = Math.random();

    if (maxToAdd === 1 || roll < 0.22) {
      const sp = pickFree(soloPools, (s) => [s.x, s.y], 10);
      placements.push({ spotX: sp.x, spotY: sp.y, centerX: sp.x + sp.dir * 4, faceDir: sp.dir });
    } else {
      const makeLarge = maxToAdd >= 4 && roll > 0.62;
      const gSize = makeLarge
        ? Math.min(maxToAdd, 4 + Math.floor(Math.random() * 4))
        : Math.min(maxToAdd, 2 + Math.floor(Math.random() * 2));
      const hub = makeLarge
        ? pickFree(largePools, (h) => [h.cx, h.cy], 18)
        : pickFree(smallPools, (h) => [h.cx, h.cy], 13);

      for (let k = 0; k < gSize; k++) {
        const ang = (k / Math.max(1, gSize)) * Math.PI * 2 + Math.random() * 0.45;
        const rScale = gSize <= 3 ? (0.55 + Math.random() * 0.35) : (0.65 + Math.random() * 0.45);
        let sx = hub.cx + Math.cos(ang) * hub.rx * rScale;
        let sy = hub.cy + Math.sin(ang) * hub.ry * rScale;
        sx = Math.max(185, Math.min(455, sx));
        sy = Math.max(SIDEWALK_MIN_Y + 2, Math.min(286, sy));

        for (const tx of WINTER_TREE_XS) {
          if (Math.abs(sx - tx) < 9 && sy > 281) sy = 280;
        }
        if (this.season === 'winter' && Math.abs(sx - WINTER_ELKA_X) < 13 && sy >= WINTER_ELKA_BASE_Y - 6 && sy <= WINTER_ELKA_BASE_Y + 3) {
          sx = sx < WINTER_ELKA_X ? WINTER_ELKA_X - 14 : WINTER_ELKA_X + 14;
        }
        if (Math.abs(sx - 199) < 6 && Math.abs(sy - 272) < 4) sy = 277;

        placements.push({
          spotX: sx,
          spotY: sy,
          centerX: hub.cx,
          faceDir: hub.cx >= sx ? 1 : -1
        });
      }
    }

    const groupSmokeTime = 12.0 + Math.random() * 14.0;
    for (let i = 0; i < placements.length; i++) {
      const pl = placements[i];
      let bestArch = ARCH_XS[0];
      for (const ax of ARCH_XS) {
        if (Math.abs(ax - pl.spotX) < Math.abs(bestArch - pl.spotX)) bestArch = ax;
      }
      this.people.push({
        kind: 'smoker',
        mode: 'exitArchSmoke',
        x: bestArch + (Math.random() - 0.5) * 3,
        y: 259,
        archX: bestArch,
        spotX: pl.spotX,
        spotY: pl.spotY,
        groupCenterX: pl.centerX,
        faceDir: pl.faceDir,
        smokeTime: Math.max(8, groupSmokeTime + (Math.random() - 0.5) * 2.4),
        puffTimer: 0.25 + Math.random() * 0.9,
        puffGlow: 0,
        coat: coats[Math.floor(Math.random() * coats.length)],
        hat: Math.random() < 0.7 ? '#1f2937' : '#b45309',
        dir: pl.faceDir,
        speedOffset: (Math.random() - 0.5) * 12,
        phase: Math.random() * 6
      });
    }
    return placements.length;
  }

  _spawnSmokingCrowd(customCount = null) {
    let rem = customCount !== null ? customCount : this.smokerCount;
    while (rem > 0) {
      const added = this._spawnOneSmokingGroup(rem);
      if (added <= 0) break;
      rem -= added;
    }
  }
}
