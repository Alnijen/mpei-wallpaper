'use strict';

/* Отрисовка панорамы МЭИ, фасада, освещения, погоды, машин и трамваев */
// Потолок кеша спрайтов актёров (пешеходы, машины, трамваи). Рабочий набор при полной
// толпе — сотни спрайтов, поэтому 240 записей приводили к постоянному пересозданию канвасов.
const ACTOR_SPRITE_CACHE_LIMIT = 1024;
extendClass(MpeiDesktopWallpaper, class {
/* ===================================================================
     ОТРИСОВКА ПАНОРАМЫ 640x360
     =================================================================== */
  _ensureOffscreenLayer(prop, w, h) {
    let layer = this[prop];
    if (!layer) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      layer = { canvas, ctx, key: '' };
      this[prop] = layer;
    } else if (layer.canvas.width !== w || layer.canvas.height !== h) {
      layer.canvas.width = w;
      layer.canvas.height = h;
      layer.ctx.imageSmoothingEnabled = false;
      layer.key = '';
    }
    return layer;
  }

  _drawFacadeStaticLayer(ctx) {
    const M = 8;
    const Y0 = -226;
    const cw = this.viewW + M * 2;
    const ch = 268 - Y0;
    const key = `${this.viewW}_${this.padX}_${this.season}_${this.isNight ? 1 : 0}_${this.isRain ? 1 : 0}`;
    const layer = this._ensureOffscreenLayer('_facadeCache', cw, ch);

    if (layer.key !== key || this._facadeLayerDirty) {
      const octx = layer.ctx;
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, cw, ch);
      octx.save();
      octx.translate(this.padX + M, -Y0);
      this._drawSideStreetsBackdrop(octx);
      this._drawLongWingsAndPavilionsStatic(octx);
      this._drawMainFacadeAndUpperAttic(octx);
      octx.restore();
      layer.key = key;
      this._facadeLayerDirty = false;
    }
    ctx.drawImage(layer.canvas, -this.padX - M, Y0);
  }

  _drawPlazaStaticLayer(ctx) {
    const M = 8;
    const Y0 = 196;
    const cw = this.viewW + M * 2;
    const ch = H + this.padBot - Y0;
    const key = `${this.viewW}_${this.padX}_b${this.padBot}_${this.season}_${this.isNight ? 1 : 0}_${this.isRain ? 1 : 0}`;
    const layer = this._ensureOffscreenLayer('_plazaCache', cw, ch);

    if (layer.key !== key) {
      const octx = layer.ctx;
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, cw, ch);
      octx.save();
      octx.translate(this.padX + M, -Y0);
      this._drawPedestalAndPlaza(octx);
      this._drawSideStreetsForeground(octx);
      octx.restore();
      layer.key = key;
    }
    ctx.drawImage(layer.canvas, -this.padX - M, Y0);
  }

  _drawPedimentCached(ctx) {
    const X0 = 208;
    const Y0 = 50;
    const cw = 224;
    const ch = 62;
    const key = `${this.season}_${this.isNight ? 1 : 0}`;
    const layer = this._ensureOffscreenLayer('_pedimentCache', cw, ch);

    if (layer.key !== key) {
      const octx = layer.ctx;
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, cw, ch);
      octx.save();
      octx.translate(-X0, -Y0);
      this._drawPedimentRoofAndFrieze(octx);
      octx.restore();
      layer.key = key;
    }
    ctx.drawImage(layer.canvas, X0, Y0);
  }

  _drawLightingCached(ctx) {
    const X0 = LEFT_PAV_X1 - 8;
    const Y0 = 44;
    const cw = (RIGHT_PAV_X2 - LEFT_PAV_X1) + 16;
    const ch = 270;
    const key = `${this.season}_${this.isNight ? 1 : 0}_${this.isRain ? 1 : 0}`;
    const layer = this._ensureOffscreenLayer('_lightingCache', cw, ch);

    if (layer.key !== key) {
      const octx = layer.ctx;
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, cw, ch);
      octx.save();
      octx.translate(-X0, -Y0);
      this._drawLightFixtures(octx);
      if (this.isNight) {
        this._drawNightIllumination(octx);
      } else {
        this._drawDaytimeFacadeShadows(octx, false);
      }
      octx.restore();
      layer.key = key;
    }
    ctx.drawImage(layer.canvas, X0, Y0);
  }

  _getSpriteCached(key, w, h, anchorX, anchorY, drawFn) {
    const envKey = `${this.season}_${this.isNight ? 1 : 0}`;
    if (this._spriteCacheEnv !== envKey) {
      this._spriteCache = Object.create(null);
      this._spriteCacheEnv = envKey;
    }
    let entry = this._spriteCache[key];
    if (!entry) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const octx = canvas.getContext('2d');
      octx.imageSmoothingEnabled = false;
      drawFn(octx, anchorX, anchorY);
      entry = { canvas, anchorX, anchorY };
      this._spriteCache[key] = entry;
    }
    return entry;
  }

  _getActorSpriteCached(key, w, h, anchorX, anchorY, drawFn) {
    const envKey = `${this.season}_${this.isNight ? 1 : 0}`;
    if (this._actorCacheEnv !== envKey) {
      this._actorCache = new Map();
      this._actorCacheEnv = envKey;
      this._actorCacheHits = 0;
      this._actorCacheMisses = 0;
      this._actorCacheEvictions = 0;
    }
    let entry = this._actorCache.get(key);
    if (entry) {
      // LRU: недавно использованный спрайт переносим в конец очереди вытеснения
      this._actorCache.delete(key);
      this._actorCache.set(key, entry);
      this._actorCacheHits++;
      return entry;
    }
    while (this._actorCache.size >= ACTOR_SPRITE_CACHE_LIMIT) {
      const oldestKey = this._actorCache.keys().next().value;
      this._actorCache.delete(oldestKey);
      this._actorCacheEvictions++;
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const octx = canvas.getContext('2d');
    octx.imageSmoothingEnabled = false;
    drawFn(octx, anchorX, anchorY);
    entry = { canvas, anchorX, anchorY };
    this._actorCache.set(key, entry);
    this._actorCacheMisses++;
    return entry;
  }

  _drawColumnsCached(ctx) {
    const X0 = 212;
    const Y0 = 104;
    const cw = 218;
    const ch = 110;
    const key = `${this.isNight ? 1 : 0}`;
    const layer = this._ensureOffscreenLayer('_columnsCache', cw, ch);
    if (layer.key !== key) {
      const octx = layer.ctx;
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, cw, ch);
      octx.save();
      octx.translate(-X0, -Y0);
      for (const cx of COLUMN_XS) {
        this._drawColumnPair(octx, cx);
      }
      octx.restore();
      layer.key = key;
    }
    ctx.drawImage(layer.canvas, X0, Y0);
  }

  render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    ctx.drawImage(this.skyOverscan, 0, 0);

    ctx.save();
    ctx.translate(this.padX, this.padY);

    this._drawClouds(ctx);
    this._drawFacadeStaticLayer(ctx);
    this._drawDistantCars(ctx);
    this._drawWingWindows(ctx);
    this._drawPorticoWindowsAndSilhouettes(ctx);
    this._drawColumnsCached(ctx);

    this._drawPlazaStaticLayer(ctx);
    this._drawTerraceClock(ctx);
    if (this.season === 'winter') {
      this._drawWinterGarlandFloorGlow(ctx);
    }

    this._drawPedimentCached(ctx);
    this._drawLightingCached(ctx);
    this._drawPlazaTreesAndPeople(ctx);

    for (const pf of this.puffs) pf.draw(ctx);

    ctx.restore();

    if (this.isFog) {
      this._drawFog(ctx);
    }
    if (this.isPrecip || this.lightningFlash > 0) {
      this._drawPrecipitation(ctx);
    }
  }

  _getSideRoadGeom(y) {
    const t = Math.max(0, Math.min(1, (y - 245) / 43));
    const roadHalf = 4.6 + Math.pow(t, 1.15) * 6.9; // Плавно расширяется с ~9px вдали до 23px у проспекта
    const intH = Math.floor(roadHalf);
    const frac = roadHalf - intH;
    const sw = y < 258 ? 2 : 3;
    return { intH, frac, sw };
  }

  _drawSideStreetsBackdrop(ctx) {
    const isNight = this.isNight;
    const isWinter = this.season === 'winter';
    const isSummer = this.season === 'summer';
    const isSpring = this.season === 'spring';
    const isWet = this.isRain;

    let lawnCol;
    if (isWinter) lawnCol = isNight ? '#75869c' : '#eef5fc';
    else if (isSpring) lawnCol = isNight ? '#2e6334' : '#56a84b';
    else if (isSummer) lawnCol = isNight ? '#245229' : '#3f8542';
    else lawnCol = isNight ? '#475227' : '#6e803b';

    const sideWalkCol = isWinter
      ? (isNight ? '#5c6675' : '#cfdbe8')
      : (isWet ? (isNight ? '#3d4450' : '#7c8592') : (isNight ? '#4b525e' : '#949da9'));
    const sideRoadCol = isWet ? '#1b2029' : (isNight ? '#1e2430' : '#2b313d');
    const edgeBlendCol = isWet ? '#2c3340' : (isNight ? '#333b48' : '#586170');
    const curbSideCol = isNight ? '#525c6b' : '#949ca8';

    const extX = Math.max(0, this.padX) + 8;
    const leftDistW = LEFT_PAV_X1 + extX;
    const rightDistW = (W + extX) - RIGHT_PAV_X2;

    // Границы открытых створов улиц (слева Энергетический пр-д: -104..-69; справа ул. Лапина: 709..750)
    const leftCorridorX1 = -104;
    const rightCorridorX2 = 750;

    // 1. Открытые створы обеих улиц на горизонте + реальные соседние здания по бокам от МЭИ
    if (leftDistW > 0 || rightDistW > 0) {
      ctx.save();
      ctx.beginPath();
      if (leftDistW > 0) ctx.rect(-extX, -226, leftDistW, 492);
      if (rightDistW > 0) ctx.rect(RIGHT_PAV_X2, -226, rightDistW, 492);
      ctx.clip();

      const roofSnow = isNight ? '#cbd5e1' : '#f4f9ff';

      let backTreeDark, backTreeMid;
      if (isWinter) {
        backTreeDark = isNight ? '#334155' : '#8596a8';
        backTreeMid  = isNight ? '#475569' : '#cbd5e1';
      } else if (this.season === 'autumn') {
        backTreeDark = isNight ? '#4a2c12' : '#9a5b1e';
        backTreeMid  = isNight ? '#6e4219' : '#d48d2a';
      } else if (isSpring) {
        backTreeDark = isNight ? '#1e4624' : '#3d7d39';
        backTreeMid  = isNight ? '#2d6332' : '#65a84e';
      } else {
        backTreeDark = isNight ? '#163820' : '#265c32';
        backTreeMid  = isNight ? '#224f2d' : '#3a7d44';
      }

      // === 1А. ДАЛЬНИЙ ГОРИЗОНТ В СТВОРЕ ЭНЕРГЕТИЧЕСКОГО ПРОЕЗДА (x = -112..-69, открытое небо!) ===
      // Маленькое светлое 5-этажное здание 14к6 слева на горизонте и низкий кирпичный корпус 15с3
      ctx.fillStyle = isNight ? '#4c5461' : '#cbd2db';
      ctx.fillRect(-108, 226, 15, 15);
      ctx.fillStyle = isNight ? '#4a2b24' : '#a85a44';
      ctx.fillRect(-108, 226, 15, 1);
      ctx.fillRect(-108, 232, 15, 1);
      // Далёкие красно-кирпичные дома на самом правом краю створа за деревьями
      ctx.fillStyle = isNight ? '#4d3129' : '#9e6250';
      ctx.fillRect(-80, 229, 11, 12);
      // Кроны деревьев вдоль Энергетической ул. в конце проезда
      for (let tx = -112; tx < -69; tx += 7) {
        const hv = (Math.abs(tx) * 5) % 5;
        ctx.fillStyle = backTreeDark;
        ctx.fillRect(tx, 231 - hv, 8, 10 + hv);
        ctx.fillStyle = backTreeMid;
        ctx.fillRect(tx + 1, 229 - hv, 5, 4);
      }
      // Характерная невысокая рыже-кирпичная ограда в конце Энергетического проезда (фото 9)
      ctx.fillStyle = isNight ? '#69472b' : '#b87d46';
      ctx.fillRect(-112, 237, 43, 4);
      ctx.fillStyle = isNight ? '#4f3520' : '#946234';
      ctx.fillRect(-112, 237, 43, 1);
      ctx.fillStyle = isNight ? '#1e293b' : '#334155';
      ctx.fillRect(-93, 238, 6, 3); // чёрные ворота в заборе

      // === 1Б. ДАЛЬНИЙ ГОРИЗОНТ В СТВОРЕ УЛ. ЛАПИНА (x = 709..737, смещён к центру под 1-точечную перспективу!) ===
      // 1) Далёкий жёлтый 6-этажный угловой дом слева за перекрёстком и дальний красно-кирпичный дом
      ctx.fillStyle = isNight ? '#75663a' : '#dfc87d';
      ctx.fillRect(712, 221, 6, 20);
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#8c7a49' : '#f2df9f');
      ctx.fillRect(712, 220, 6, 1);

      ctx.fillStyle = isNight ? '#592e25' : '#a84f3b';
      ctx.fillRect(718, 229, 4, 12);
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#7c6f64' : '#d6cfc7');
      ctx.fillRect(718, 228, 4, 1);

      // 2) Высокая светлая 12-этажная панельная башня строго в створе ул. Лапина (за Энергетической ул.)
      ctx.fillStyle = isNight ? '#647080' : '#dde3ea';
      ctx.fillRect(720, 204, 10, 37);
      // Тёплая полоска угловых балконов слева и светлая грань справа
      ctx.fillStyle = isNight ? '#7a6539' : '#d4b36a';
      ctx.fillRect(720, 207, 1, 28);
      ctx.fillStyle = isNight ? '#768496' : '#edf2f7';
      ctx.fillRect(729, 204, 1, 37);
      // Парапет крыши и техэтаж
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#334155' : '#7b8794');
      ctx.fillRect(720, 203, 10, 1);
      ctx.fillRect(723, 202, 3, 1);

      // Высокий стройный тополь прямо слева от белой башни (узнаваемый ориентир в конце ул. Лапина)
      ctx.fillStyle = isNight ? '#2b241d' : '#4a3c30';
      ctx.fillRect(717, 227, 1, 14);
      ctx.fillStyle = backTreeDark;
      ctx.fillRect(716, 212, 3, 17);
      ctx.fillRect(715, 217, 5, 11);
      ctx.fillStyle = backTreeMid;
      ctx.fillRect(716, 213, 2, 10);
      ctx.fillRect(715, 218, 3, 5);

      // 1-й этаж прямо по оси ул. Лапина: тёмная вывеска «ВСЁ ДЛЯ ДОМА» с витринами и синий козырёк «Почта № 111116»
      ctx.fillStyle = isNight ? '#0f172a' : '#1e293b';
      ctx.fillRect(716, 236, 11, 2);
      ctx.fillStyle = isNight ? '#e2e8f0' : '#f8fafc';
      for (let lx = 717; lx <= 725; lx += 2) {
        ctx.fillRect(lx, 236, 1, 1);
      }
      ctx.fillStyle = isNight ? '#f6d586' : '#94b8d4';
      ctx.fillRect(716, 238, 11, 3);
      ctx.fillStyle = isNight ? '#1e293b' : '#334155';
      ctx.fillRect(719, 238, 1, 3);
      ctx.fillRect(723, 238, 1, 3);
      // Синий козырёк почты справа от витрины
      ctx.fillStyle = isNight ? '#1d4ed8' : '#2563eb';
      ctx.fillRect(727, 236, 4, 2);
      ctx.fillStyle = isNight ? '#bae6fd' : '#dbeafe';
      ctx.fillRect(727, 238, 4, 3);

      // 3) Фланкирующие 5-этажные красно-кирпичные сталинки по обе стороны ул. Лапина:
      // Слева — д. 1 (ВкусВилл, x = 709..717) и ближний край корпуса 17Б
      ctx.fillStyle = isNight ? '#633227' : '#b3533d';
      ctx.fillRect(709, 216, 8, 25);
      ctx.fillStyle = isNight ? '#4d261d' : '#94412e';
      ctx.fillRect(715, 217, 2, 24);
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#948674' : '#e5dccb');
      ctx.fillRect(709, 215, 8, 1);
      ctx.fillStyle = isNight ? '#854d0e' : '#eab308';
      ctx.fillRect(711, 236, 6, 1);
      ctx.fillStyle = isNight ? '#15803d' : '#22c55e';
      ctx.fillRect(715, 237, 2, 1);

      // Ближний 3-этажный корпус 17Б со светло-коричневым кирпичом
      ctx.fillStyle = isNight ? '#5c4938' : '#a88c6c';
      ctx.fillRect(709, 224, 4, 17);
      ctx.fillStyle = isNight ? '#1e293b' : '#334155';
      ctx.fillRect(709, 227, 3, 4);
      ctx.fillRect(709, 233, 3, 5);

      // Справа — 5-этажный красно-кирпичный д. 3 с белым карнизом (x = 730..739, уходит за боковую стену дома № 19)
      ctx.fillStyle = isNight ? '#663428' : '#b8563f';
      ctx.fillRect(730, 215, 9, 26);
      ctx.fillStyle = isNight ? '#4f271e' : '#964230';
      ctx.fillRect(730, 216, 2, 25);
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#9ca3af' : '#f1f5f9');
      ctx.fillRect(730, 214, 9, 1);
      ctx.fillStyle = isNight ? '#8a7f78' : '#e2d9d3';
      ctx.fillRect(730, 221, 9, 1);

      // Высокая тонкая мачта / линия фонарных столбов вдоль левого края ул. Лапина
      ctx.fillStyle = isNight ? '#475569' : '#94a3b8';
      ctx.fillRect(714, 196, 1, 45);

      // Кроны деревьев вдоль обеих сторон ул. Лапина (оставляем открытым центральный просвет к башне и витринам)
      for (const tx of [709, 712, 730, 734]) {
        const hv = (tx * 3) % 4;
        ctx.fillStyle = backTreeDark;
        ctx.fillRect(tx, 231 - hv, 5, 10 + hv);
        ctx.fillStyle = backTreeMid;
        ctx.fillRect(tx + 1, 229 - hv, 3, 4);
      }

      // === 1В. СЛЕВА ОТ ЭНЕРГЕТИЧЕСКОГО ПРОЕЗДА: ЖК «ЛЕФОРТОВО ПАРК» (единая 1-точечная перспектива к фронтону МЭИ: X = 320, Y = 86) ===
      // 0) Дальняя терракотовая башня в глубине двора левее (x = -298..-234 + боковая стена -234..-228; масштаб 0.87 к Y_vp = 86)
      ctx.fillStyle = isNight ? '#44261c' : '#9c6f60';
      ctx.fillRect(-298, -178, 64, 412);
      ctx.fillStyle = isNight ? '#381e16' : '#8c6356';
      ctx.fillRect(-298, -178, 4, 412);
      // Приглушённые светлые кирпичные вставки в воздушной дымке
      ctx.fillStyle = isNight ? '#524b43' : '#bab8b2';
      for (let f = 0; f < 25; f++) {
        const py = Math.round(86 + ((220 - f * 18) - 86) * 0.87);
        if (py + 10 > 233) continue;
        for (let ci = 0; ci < 5; ci++) {
          if (((ci + f) % 2) === 0) {
            ctx.fillRect(-288 + ci * 10, py, 3, 10);
          }
        }
      }
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#3b4454' : '#8595a8');
      ctx.fillRect(-298, -180, 64, 2);
      ctx.fillStyle = isNight ? 'rgba(0,0,0,0.10)' : 'rgba(55,65,85,0.08)';
      for (let f = 0; f < 25; f++) {
        const ly = Math.round(86 + ((217 - f * 18) - 86) * 0.87);
        if (ly < 233) ctx.fillRect(-298, ly, 64, 1);
      }
      // Боковая правая 3D-стена дальней терракотовой башни (x = -234..-228), строгий луч к (320, 86) — плавный наклон 3px!
      for (let dx = 0; dx < 6; dx++) {
        const k = dx / (320 - (-234));
        const px = -234 + dx;
        const yTop = Math.round(-178 + (86 - (-178)) * k);
        ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#333b4a' : '#7a8a9e');
        ctx.fillRect(px, yTop - 2, 1, 2);
        ctx.fillStyle = isNight
          ? (dx > 2 ? '#2f1a13' : '#381f17')
          : (dx > 2 ? '#805c51' : '#8c6457');
        ctx.fillRect(px, yTop, 1, 234 - yTop);
      }
      for (let fi = 0; fi < 25; fi++) {
        const yFront = Math.round(86 + ((220 - fi * 18) - 86) * 0.87);
        const wy = Math.round(yFront + (86 - yFront) * (2 / 554));
        if (wy + 9 > 233) continue;
        const h = ((fi * 47 + 13) * 2654435761) >>> 24;
        const lit = isNight && (h < 76);
        ctx.fillStyle = lit ? ((h % 5 === 0) ? '#7ea8cf' : '#bfa05e') : (isNight ? '#1e2836' : '#556d88');
        ctx.fillRect(-232, wy, 2, 9);
      }

      // 1) Передняя правая терракотово-коричневая башня корп. 1.1 прямо у проезда (x = -212..-104, ширина 108px, 26 этажей, y = -218..234)
      ctx.fillStyle = isNight ? '#63311e' : '#a64d2b';
      ctx.fillRect(-212, -218, 108, 452);
      ctx.fillStyle = isNight ? '#4d2415' : '#853a1d';
      ctx.fillRect(-212, -218, 5, 452);
      ctx.fillStyle = isNight ? '#7a3f28' : '#bf623d';
      ctx.fillRect(-106, -218, 2, 452);
      // Светло-бежевые кирпичные вставки ПИК рядом с окнами в шахматном ритме (как на фото 4: ЦЕХ 85 / Ригла)
      ctx.fillStyle = isNight ? '#6e6559' : '#d1c4ae';
      for (let f = 0; f < 25; f++) {
        const py = 220 - f * 18;
        for (let ci = 0; ci < 8; ci++) {
          if (((ci + f) % 2) === 0) {
            ctx.fillRect(-198 + ci * 11, py, 3, 12);
          }
        }
      }
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#3f4654' : '#78716c');
      ctx.fillRect(-212, -220, 108, 2);
      ctx.fillStyle = isNight ? 'rgba(0,0,0,0.14)' : 'rgba(60,20,10,0.13)';
      for (let f = 0; f < 25; f++) {
        ctx.fillRect(-212, 217 - f * 18, 108, 1);
      }

      // 2) Передняя левая светло-кремовая башня с рыжими вставками (x = -412..-304, за реальным широким разрывом x = -304..-212 над 1-этажным переходом)
      {
        const tx = -412;
        const sideX = tx + 108; // -304
        for (let dx = 0; dx < 6; dx++) {
          const u = dx / 5;
          const px = sideX + dx;
          const yTop = Math.round(244 + (-218 - 244) * (1 - 0.10 * u));
          ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#334155' : '#64748b');
          ctx.fillRect(px, yTop - 2, 1, 2);
          ctx.fillStyle = isNight
            ? (u > 0.55 ? '#524b3f' : '#635b4d')
            : (u > 0.55 ? '#baa98b' : '#cfc0a3');
          ctx.fillRect(px, yTop, 1, 235 - yTop);
        }
        ctx.fillStyle = isNight ? '#736a58' : '#e3d4b4';
        ctx.fillRect(tx, -218, 108, 452);
        // Крупные тёплые терракотово-рыжие вставки у окон (как на фото с ВкусВилл / ВсеИнструменты)
        ctx.fillStyle = isNight ? '#6e381c' : '#c96a28';
        for (let f = 0; f < 25; f++) {
          const py = 220 - f * 18;
          for (let ci = 0; ci < 9; ci++) {
            const ox = tx + 7 + ci * 11;
            const sideShift = ((ci + f) % 2 === 0) ? -3 : 7;
            ctx.fillRect(Math.max(tx + 1, Math.min(tx + 103, ox + sideShift)), py, 4, 12);
          }
        }
        ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#334155' : '#64748b');
        ctx.fillRect(tx, -220, 108, 2);
        ctx.fillStyle = isNight ? 'rgba(0,0,0,0.10)' : 'rgba(90,65,45,0.08)';
        for (let f = 0; f < 25; f++) {
          ctx.fillRect(tx, 217 - f * 18, 108, 1);
        }
      }

      // 3) 1-этажный стилобат-переход в разрывах между башнями (крыша только в разрывах, НЕ по фасадам самих башен!)
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#475569' : '#94a3b8');
      ctx.fillRect(-520, 233, 108, 2); // крыша перехода слева от бежевой башни (-520..-412)
      ctx.fillRect(-304, 233, 92, 2);  // крыша перехода между бежевой и коричневой башнями (-304..-212)
      ctx.fillStyle = isNight ? '#666054' : '#ded4c0';
      ctx.fillRect(-520, 235, 308, 30);
      // 1-й этаж ближайшей коричневой башни корп. 1.1 строго в одной вертикали со стеной выше (без выступающей крыши)
      ctx.fillStyle = isNight ? '#63311e' : '#a64d2b';
      ctx.fillRect(-212, 234, 108, 27);
      ctx.fillStyle = isNight ? '#4d2415' : '#853a1d';
      ctx.fillRect(-212, 234, 5, 27);
      ctx.fillStyle = isNight ? '#7a3f28' : '#bf623d';
      ctx.fillRect(-106, 234, 2, 27);
      // Тонкий стык между коричневым цоколем корп. 1.1 и светлым переходом на x = -212
      ctx.fillStyle = isNight ? 'rgba(0,0,0,0.25)' : 'rgba(40,30,20,0.18)';
      ctx.fillRect(-213, 235, 1, 30);
      // Вывески на коричневой части (Аптека Ригла / Subway / Пекарня / ЦЕХ 85)
      ctx.fillStyle = isNight ? '#1e293b' : '#292524';
      ctx.fillRect(-212, 237, 108, 4);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-204, 238, 13, 2); // Аптека Ригла
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-162, 238, 11, 2); // Subway
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-144, 238, 10, 2); // Пекарня
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-124, 238, 12, 2); // ЦЕХ 85
      // Вывески на широком 1-этажном светло-бежевом переходе (x = -304..-212: Ozon / Студия красоты / Чёрная кость / Детский бассейн)
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(-228, 238, 10, 2); // Ozon
      ctx.fillStyle = '#475569';
      ctx.fillRect(-246, 238, 12, 2); // Студия красоты
      ctx.fillStyle = '#334155';
      ctx.fillRect(-270, 238, 16, 2); // Чёрная кость
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(-296, 238, 16, 2); // Детский бассейн
      // Вывески под передней левой бежевой башней (x = -412..-304: ВсеИнструменты / ВкусВилл)
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-330, 238, 16, 2); // ВсеИнструменты
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-356, 238, 12, 2); // ВкусВилл
      ctx.fillStyle = isNight ? '#3f3d39' : '#78716c';
      ctx.fillRect(-520, 261, 416, 4);

      // === 1Г. СПРАВА ОТ УЛ. ЛАПИНА: ДОМ № 19 ПО КРАСНОКАЗАРМЕННОЙ УЛ. (9 этажей; карниз y=39..45, плавный вальмовый скат y=36..38) ===
      const h19X = 750;
      const h19W = 340;
      // Плавный вальмовый скат крыши (без провала на углу x = 750 — ровно стыкуется с боковым карнизом на y = 38)
      const roofSteps = [
        { ry: 0, inset: 5 },
        { ry: 1, inset: 2 },
        { ry: 2, inset: 0 }
      ];
      for (const st of roofSteps) {
        ctx.fillStyle = isWinter
          ? (st.ry < 1 ? roofSnow : (isNight ? '#b6c5d6' : '#e4eef8'))
          : (st.ry < 1 ? (isNight ? '#64748b' : '#b2becd') : (isNight ? '#475569' : '#8c9bae'));
        ctx.fillRect(h19X + st.inset, 36 + st.ry, Math.max(10, h19W - st.inset), 1);
      }
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#64748b' : '#a8b5c4');
      ctx.fillRect(h19X + 22, 34, 14, 3);
      ctx.fillStyle = isNight ? '#334155' : '#64748b';
      ctx.fillRect(h19X + 24, 35, 10, 1);

      // Карниз крыши (выступающий классический, с зимним снегом)
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#475569' : '#8592a3');
      ctx.fillRect(h19X, 39, h19W + 1, 2);
      ctx.fillStyle = isNight ? '#9e8f65' : '#f2e0a6';
      ctx.fillRect(h19X, 41, h19W + 1, 3);
      ctx.fillStyle = isNight ? '#6e6142' : '#bda566';
      ctx.fillRect(h19X, 44, h19W, 2);

      // Основная стена верхних 7 этажей (3–9 этажи, тёплый жёлто-песочный кирпич, y = 46..212)
      ctx.fillStyle = isNight ? '#82734b' : '#e6cf8b';
      ctx.fillRect(h19X, 46, h19W, 166);
      // Тень на ближнем углу со стороны ул. Лапина
      ctx.fillStyle = 'rgba(20, 24, 34, 0.16)';
      ctx.fillRect(h19X, 46, 4, 166);

      // Характерные вертикальные пилястры на 8–9 этажах (y = 46..93, как на фото 3!)
      for (let px = h19X + 14; px < h19X + h19W; px += 12) {
        ctx.fillStyle = isNight ? '#968659' : '#f2df9f';
        ctx.fillRect(px, 46, 3, 46);
        ctx.fillStyle = isNight ? '#6e603d' : '#c9b271';
        ctx.fillRect(px + 2, 46, 1, 46);
        // Капитель пилястры под карнизом 9-го этажа
        ctx.fillStyle = isNight ? '#a89664' : '#f7e7b2';
        ctx.fillRect(px - 1, 46, 5, 3);
      }

      // Межэтажные карнизы: под 8-м этажом (y = 92), под 7-м этажом (y = 115) и над цоколем (y = 211)
      ctx.fillStyle = isNight ? '#9e8f65' : '#f5e6b3';
      ctx.fillRect(h19X, 92, h19W, 2);
      ctx.fillRect(h19X, 115, h19W, 2);
      ctx.fillRect(h19X, 211, h19W, 3);
      ctx.fillStyle = isNight ? '#6b5e3e' : '#b8a060';
      ctx.fillRect(h19X, 94, h19W, 1);
      ctx.fillRect(h19X, 117, h19W, 1);
      ctx.fillRect(h19X, 214, h19W, 1);

      // 2 нижних этажа — насыщенный коричнево-охристый рустованный камень (y = 215..265)
      ctx.fillStyle = isNight ? '#5c4629' : '#a87d40';
      ctx.fillRect(h19X, 215, h19W, 50);
      ctx.fillStyle = isNight ? '#47361f' : '#8a642e';
      for (let ry = 221; ry < 264; ry += 6) {
        ctx.fillRect(h19X, ry, h19W, 1);
      }
      ctx.fillStyle = isNight ? '#362a1b' : '#634924';
      ctx.fillRect(h19X, 261, h19W, 4);

      // Жёлтая газовая труба вдоль 1-го этажа дома 19
      ctx.fillStyle = isNight ? '#a16207' : '#eab308';
      ctx.fillRect(h19X, 236, h19W, 1);

      // === 1Д. ОКНА, БАЛКОНЫ И ВИТРИНЫ СОСЕДНИХ ЗДАНИЙ ===
      for (const win of this.distantWhiteWindows) {
        if (win.x < -extX + 1 || win.x + win.w > W + extX - 1) continue;

        if (win.kind === 'far') {
          if (isNight) {
            if (!win.lit) continue;
            ctx.fillStyle = win.cool ? 'rgba(186, 230, 253, 0.72)' : 'rgba(246, 207, 120, 0.78)';
            ctx.fillRect(win.x, win.y, win.w, win.h);
          } else {
            ctx.fillStyle = 'rgba(30, 41, 59, 0.34)';
            ctx.fillRect(win.x, win.y, win.w, win.h);
          }
          continue;
        }

        if (win.kind === 'lapina_brick') {
          // Белые переплёты окон на красно-кирпичных 5-этажках ул. Лапина (д. 1 и д. 3)
          ctx.fillStyle = isNight ? '#9ca3af' : '#f1f5f9';
          ctx.fillRect(win.x, win.y, win.w, win.h);
          if (isNight && win.lit) {
            ctx.fillStyle = win.cool ? '#bae6fd' : '#f6cf78';
            ctx.fillRect(win.x, win.y, Math.max(1, win.w - 1), Math.max(1, win.h - 1));
          } else {
            ctx.fillStyle = isNight ? '#1e293b' : '#334155';
            ctx.fillRect(win.x, win.y, Math.max(1, win.w - 1), Math.max(1, win.h - 1));
          }
          continue;
        }

        if (win.kind === 'jk_distant') {
          // Мягкие приглушённые окна дальней башни в глубине двора (воздушная перспектива — без жёсткой чёрной обводки)
          ctx.fillStyle = isNight ? '#212b3b' : '#526882';
          ctx.fillRect(win.x, win.y, win.w, win.h);
          if (isNight && win.lit) {
            ctx.fillStyle = win.cool ? '#85b3db' : '#c9a661';
            ctx.fillRect(win.x + 1, win.y + 1, Math.max(1, win.w - 2), Math.max(1, win.h - 2));
          } else {
            ctx.fillStyle = isNight ? '#1a2332' : '#657e9b';
            ctx.fillRect(win.x + 1, win.y + 1, Math.max(1, win.w - 2), Math.max(1, win.h - 2));
            ctx.fillStyle = isNight ? '#273447' : '#7b95b3';
            ctx.fillRect(win.x + 1, win.y + 1, 1, Math.max(1, win.h - 3));
          }
          continue;
        }

        if (win.kind === 'jk_cream' || win.kind === 'jk_brick' || win.kind === 'jk_mid') {
          const isMid = win.kind === 'jk_mid';
          // Современное высокое окно ПИК (7x12 на ближних башнях, 5x10 на дальней) с тёмной антрацитовой рамой
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(win.x, win.y, win.w, win.h);
          if (win.lit) {
            ctx.fillStyle = win.cool ? (isMid ? '#93c5fd' : '#bae6fd') : (isMid ? '#e0b868' : '#f6cf78');
            ctx.fillRect(win.x + 1, win.y + 1, win.w - 2, win.h - 2);
            if (!isMid) {
              ctx.fillStyle = win.cool ? '#e0f2fe' : '#fff3bd';
              ctx.fillRect(win.x + 1, win.y + 1, 2, 4);
            }
          } else {
            ctx.fillStyle = isNight ? '#16202e' : (isMid ? '#3b4d63' : '#334155');
            ctx.fillRect(win.x + 1, win.y + 1, win.w - 2, win.h - 2);
            ctx.fillStyle = isNight ? '#243447' : '#4b637d';
            ctx.fillRect(win.x + 1, win.y + 1, isMid ? 1 : 2, Math.max(1, win.h - 4));
          }
          // Центральный вертикальный импост двустворчатого окна ПИК
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(win.x + Math.floor(win.w / 2), win.y + 1, 1, win.h - 2);
          // Чёрный французский балкончик / решётка в нижней части окна (в шахматном ритме)
          if (win.isBalcony) {
            ctx.fillStyle = '#111827';
            ctx.fillRect(win.x - 1, win.y + win.h - (isMid ? 3 : 4), win.w + 2, 1);
            ctx.fillRect(win.x - 1, win.y + win.h - 1, win.w + 2, 1);
            for (let rx = win.x; rx < win.x + win.w; rx += 2) {
              ctx.fillRect(rx, win.y + win.h - (isMid ? 2 : 3), 1, isMid ? 1 : 2);
            }
          }
          continue;
        }

        if (win.kind === 'shop') {
          // Витрины кофеен в стилобате ЖК «Лефортово Парк» (ночью магазины закрыты и не горят)
          const shopOn = !isNight && win.lit;
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(win.x, win.y, win.w, win.h);
          ctx.fillStyle = shopOn ? '#f6d586' : (isNight ? '#16202e' : '#263244');
          ctx.fillRect(win.x + 1, win.y + 1, win.w - 2, win.h - 2);
          if (shopOn) {
            ctx.fillStyle = '#fff7d6';
            ctx.fillRect(win.x + 2, win.y + 2, 3, 4);
          }
          ctx.fillStyle = '#334155';
          ctx.fillRect(win.x + Math.floor(win.w / 2), win.y + 1, 1, win.h - 2);
          continue;
        }

        if (win.kind === 'house19' || win.kind === 'house19_base') {
          // Классические окна дома 19 с белыми рамами и переплётом (как на фото 10)
          ctx.fillStyle = isNight ? '#9ca3af' : '#f1f5f9';
          ctx.fillRect(win.x, win.y, win.w, win.h);
          if (win.lit) {
            ctx.fillStyle = win.cool ? '#dbeafe' : '#f6cf78';
            ctx.fillRect(win.x + 1, win.y + 1, win.w - 2, win.h - 2);
            ctx.fillStyle = win.cool ? '#ffffff' : '#fff5c2';
            ctx.fillRect(win.x + 1, win.y + 1, 2, 3);
          } else {
            ctx.fillStyle = isNight ? '#1b2433' : '#2b3b52';
            ctx.fillRect(win.x + 1, win.y + 1, win.w - 2, win.h - 2);
            ctx.fillStyle = isNight ? '#2a394f' : '#4a6585';
            ctx.fillRect(win.x + 1, win.y + 1, 2, win.h - 4);
          }
          // Белый переплёт рамы
          ctx.fillStyle = isNight ? '#9ca3af' : '#e2e8f0';
          ctx.fillRect(win.x + 3, win.y + 1, 1, win.h - 2);
          ctx.fillRect(win.x + 1, win.y + 4, win.w - 2, 1);
          // Подоконник
          ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#6e6346' : '#c7b580');
          ctx.fillRect(win.x - 1, win.y + win.h, win.w + 2, 2);
          continue;
        }

        if (win.kind === 'house19_shop') {
          // 1-й этаж дома 19: днём витрины и кафе, ночью магазины закрыты и не горят
          const isCafe = (win.x >= 780 && win.x <= 828);
          const shopOn = !isNight && win.lit;
          ctx.fillStyle = '#3b2f24';
          ctx.fillRect(win.x, win.y, win.w, win.h);
          if (isCafe) {
            ctx.fillStyle = isNight ? '#1b2433' : '#f6d586';
            ctx.fillRect(win.x + 1, win.y + 3, win.w - 2, win.h - 4);
            if (!isNight) {
              ctx.fillStyle = '#fff7d6';
              ctx.fillRect(win.x + 2, win.y + 4, 2, 4);
            }
            ctx.fillStyle = isNight ? '#6e1919' : '#dc2626';
            ctx.fillRect(win.x - 1, win.y, win.w + 2, 3);
          } else if (shopOn) {
            ctx.fillStyle = '#f6cf78';
            ctx.fillRect(win.x + 1, win.y + 1, win.w - 2, win.h - 2);
          } else {
            // Закрытые рольставни на 1-м этаже
            ctx.fillStyle = isNight ? '#2a3444' : '#e2e8f0';
            ctx.fillRect(win.x + 1, win.y + 1, win.w - 2, win.h - 2);
            ctx.fillStyle = isNight ? '#1e2633' : '#cbd5e1';
            for (let sy = win.y + 3; sy < win.y + win.h - 1; sy += 3) {
              ctx.fillRect(win.x + 1, sy, win.w - 2, 1);
            }
          }
          continue;
        }
      }

      // Выступающие жёлто-бежевые балконы дома № 19 на 3–6 этажах (как на фото 10–12)
      for (const [bx, by] of [
        [766, 152], [790, 129], [790, 175], [814, 152], [838, 129], [838, 175], [862, 152], [886, 175], [910, 129]
      ]) {
        ctx.fillStyle = isNight ? '#5c4e32' : '#a89258';
        ctx.fillRect(bx, by + 3, 11, 2);
        ctx.fillStyle = isNight ? '#8c7a4e' : '#e8cf86';
        ctx.fillRect(bx, by - 1, 11, 4);
        ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#a39162' : '#f7e7b2');
        ctx.fillRect(bx, by - 2, 11, 1);
      }

      ctx.restore();
    }

    // Дальняя двухсторонняя улица (Энергетическая ул.) видна строго в створах проездов (-112..-69 и 709..750)
    const drawDistantTwoWayRoad = (rx, rw) => {
      if (rw <= 0) return;
      ctx.fillStyle = sideWalkCol;
      ctx.fillRect(rx, 241, rw, 1);
      ctx.fillStyle = sideRoadCol;
      ctx.fillRect(rx, 242, rw, 7);
      ctx.fillStyle = isNight ? '#64748b' : '#94a3b8';
      for (let dx = Math.floor(rx / 8) * 8; dx < rx + rw; dx += 8) {
        if (dx >= rx && dx + 4 <= rx + rw) {
          ctx.fillRect(dx, 245, 4, 1);
        }
      }
      ctx.fillStyle = curbSideCol;
      ctx.fillRect(rx, 249, rw, 1);
    };
    if (leftDistW > 0) drawDistantTwoWayRoad(leftCorridorX1, LEFT_PAV_X1 - leftCorridorX1);
    if (rightDistW > 0) drawDistantTwoWayRoad(RIGHT_PAV_X2, rightCorridorX2 - RIGHT_PAV_X2);

    ctx.fillStyle = lawnCol;
    if (leftDistW > 0) ctx.fillRect(leftCorridorX1, 250, LEFT_PAV_X1 - leftCorridorX1, 15);
    if (rightDistW > 0) ctx.fillRect(RIGHT_PAV_X2, 250, rightCorridorX2 - RIGHT_PAV_X2, 15);

    const roofSnow = isNight ? '#cbd5e1' : '#f4f9ff';

    // Дальняя светло-бежевая башня 15к2 (Dentistiko) вдоль Энергетического проезда:
    // единая 1-точечная перспектива к фронтону МЭИ (X = 320, Y = 86), масштаб ~0.89 (впереди дальнего горизонта, вплотную к корп. 1.1)
    if (leftDistW > 0) {
      const yTopStart = Math.round(86 + (-218 - 86) * 0.89); // -185
      for (let dx = 0; dx < 12; dx++) {
        const u = dx / 11;
        const px = -94 + dx;
        const k = dx / (320 - (-94));
        const yTop = Math.round(yTopStart + (86 - yTopStart) * k); // -185..-178 (плавный честный луч к фронтону!)
        const yStylo = Math.round(234 - dx * 0.35);
        const yBot = Math.round(258 - u * 9);
        ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#3b4454' : '#8d9cb0');
        ctx.fillRect(px, yTop - 2, 1, 2);
        ctx.fillStyle = isNight
          ? (u > 0.5 ? '#403e39' : '#4a4741')
          : (u > 0.5 ? '#acb0b3' : '#babcb8');
        ctx.fillRect(px, yTop, 1, yStylo - yTop);
        ctx.fillStyle = isNight ? '#33312d' : '#94989c';
        ctx.fillRect(px, yStylo, 1, Math.max(2, yBot - yStylo));
      }
      // Мягкие окна дальней башни 15к2 в воздушной дымке (синхронно с Y_vp = 86)
      for (const scol of [{ dx: 2, w: 2, u: 0.2 }, { dx: 6, w: 2, u: 0.58 }]) {
        const wx = -94 + scol.dx;
        const k = scol.dx / (320 - (-94));
        const scaleAtU = 0.89 * (1 - k);
        for (let fi = 0; fi < 25; fi++) {
          const y0 = 220 - fi * 18;
          const wy = Math.round(86 + (y0 - 86) * scaleAtU);
          const wh = Math.max(6, Math.round(12 * scaleAtU));
          if (wy + wh > 233) continue;
          const h = ((fi * 53 + scol.dx * 23 + 9) * 2654435761) >>> 24;
          const lit = isNight && (h < 27);
          ctx.fillStyle = lit
            ? ((h % 5 === 0) ? '#7ea8cf' : '#bfa05e')
            : (isNight ? '#212b3a' : '#58718d');
          ctx.fillRect(wx, wy, scol.w, wh);
        }
        const sy = Math.round(237 - scol.dx * 0.25);
        const sh = Math.max(4, Math.round(11 - scol.u * 3));
        ctx.fillStyle = isNight ? '#1b2433' : '#4a6078';
        ctx.fillRect(wx, sy, scol.w, sh);
      }
    }

    for (let y = 248; y < 266; y++) {
      const { intH, frac, sw } = this._getSideRoadGeom(y);
      for (const side of ['left', 'right']) {
        const cx = Math.round(getSideRoadCenterX(side, y));
        const x1 = cx - intH;
        const x2 = cx + intH;

        if (y >= 250) {
          ctx.fillStyle = curbSideCol;
          ctx.fillRect(x1 - sw - 1, y, 1, 1);
          ctx.fillRect(x2 + sw, y, 1, 1);

          ctx.fillStyle = sideWalkCol;
          ctx.fillRect(x1 - sw, y, sw, 1);
          ctx.fillRect(x2, y, sw, 1);
        }

        if (frac > 0.32) {
          ctx.fillStyle = frac > 0.68 ? sideRoadCol : edgeBlendCol;
          ctx.fillRect(x1 - 1, y, 1, 1);
          ctx.fillRect(x2, y, 1, 1);
        }

        ctx.fillStyle = sideRoadCol;
        ctx.fillRect(x1, y, x2 - x1, 1);
      }
    }

    // === 2. ЧЕСТНЫЕ БОКОВЫЕ СТЕНЫ (1-ТОЧЕЧНАЯ ПЕРСПЕКТИВА К ЦЕНТРУ X = 320) ===
    // Видны только грани, обращённые к центру кадра: правая стена ЖК слева и левая стена дома № 19 справа
    if (leftDistW > 0) {
      this._drawLeftTowerSideWall(ctx, isNight, isWinter, roofSnow);
    }
    if (rightDistW > 0) {
      this._drawHouse19SideWall(ctx, isNight, isWinter, roofSnow);
    }
  }

  _drawLeftTowerSideWall(ctx, isNight, isWinter, roofSnow) {
    // Правая боковая стена высотной коричневой башни корп. 1.1 (x = -104..-94): честная 1-точечная перспектива к фронтону МЭИ (X = 320, Y = 86)!
    const x0 = -104;
    const wallW = 11;
    const hy = 86;
    const distVP = 320 - x0; // 424 px
    const perspY = (yFront, dxVal) => Math.round(yFront + (hy - yFront) * (dxVal / distVP));

    for (let dx = 0; dx < wallW; dx++) {
      const u = dx / (wallW - 1);
      const px = x0 + dx;
      const yTop = perspY(-218, dx);   // -218..-211 (ровный наклон 7px, строго по лучу к фронтону!)
      const yStylo = perspY(235, dx);  // 235..231
      const yBot = perspY(265, dx);    // 265..261

      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#334155' : '#64748b');
      ctx.fillRect(px, yTop - 2, 1, 2);

      ctx.fillStyle = isNight
        ? (u > 0.55 ? '#36190f' : '#442014')
        : (u > 0.55 ? '#6b2e18' : '#7d381e');
      // Боковая стена коричневой башни идёт строго вертикально вниз до цоколя (без выступающей крыши 1-го этажа)
      ctx.fillRect(px, yTop, 1, (yBot - 3) - yTop);
      const ySign = perspY(238, dx);
      ctx.fillStyle = isNight ? '#111827' : '#1c1917';
      ctx.fillRect(px, ySign, 1, 3);
      ctx.fillStyle = isNight ? '#292524' : '#57534e';
      ctx.fillRect(px, yBot - 3, 1, 3);
    }

    ctx.fillStyle = 'rgba(10, 12, 18, 0.30)';
    ctx.fillRect(x0, -218, 1, 483);

    // 25 жилых этажей (этажи 2–26, шаг 18px, высота окон 12px) синхронно с передним фасадом
    const brickFloorYs = [];
    for (let f = 0; f < 25; f++) brickFloorYs.push(220 - f * 18);

    const cols = [
      { dx: 2, w: 3 },
      { dx: 7, w: 3 }
    ];
    for (let ci = 0; ci < cols.length; ci++) {
      const col = cols[ci];
      const wx = x0 + col.dx;
      for (let fi = 0; fi < brickFloorYs.length; fi++) {
        const y0 = brickFloorYs[fi];
        const wy = perspY(y0, col.dx + 1);
        const wh = Math.max(10, perspY(y0 + 12, col.dx + 1) - wy);
        if ((ci + fi) % 3 === 1 && col.dx + col.w < wallW) {
          ctx.fillStyle = isNight ? '#4a453e' : '#968b7d';
          ctx.fillRect(wx + col.w, wy, 1, wh);
        }
        const h = ((fi * 37 + ci * 19 + 11) * 2654435761) >>> 24;
        const lit = isNight ? (h < 35) : false;
        const cool = (h % 5) === 0;
        ctx.fillStyle = '#111827';
        ctx.fillRect(wx, wy, col.w, wh);
        if (lit) {
          ctx.fillStyle = cool ? '#93c5fd' : '#e0b760';
          ctx.fillRect(wx + 1, wy + 1, Math.max(1, col.w - 2), Math.max(1, wh - 2));
        } else {
          ctx.fillStyle = isNight ? '#16202e' : '#263547';
          ctx.fillRect(wx + 1, wy + 1, Math.max(1, col.w - 2), Math.max(1, wh - 2));
        }
      }
      const sy = perspY(243, col.dx + 1);
      const sh = Math.max(10, perspY(257, col.dx + 1) - sy);
      ctx.fillStyle = '#111827';
      ctx.fillRect(wx, sy, col.w, sh);
      ctx.fillStyle = isNight ? '#16202e' : (ci !== 1 ? '#d9b56c' : '#263244');
      ctx.fillRect(wx, sy + 1, col.w - 1, Math.max(2, sh - 2));
    }
  }

  _drawHouse19SideWall(ctx, isNight, isWinter, roofSnow) {
    // Левая боковая стена 9-этажного дома № 19 (x = 737..750): честная 1-точечная перспектива к фронтону МЭИ (X = 320, Y = 86)!
    const xFront = 750;
    const wallW = 13;
    const hy = 86;
    const distVP = xFront - 320; // 430 px
    const perspY = (yFront, dxVal) => Math.round(yFront + (hy - yFront) * (dxVal / distVP));

    for (let dx = 0; dx < wallW; dx++) {
      const u = dx / (wallW - 1);
      const px = xFront - 1 - dx;
      const yRoof = perspY(39, dx);    // 39..40: плавно опускается к линии горизонта y = 86, ровно стыкуясь с главным карнизом y = 39!
      const yC8 = perspY(92, dx);
      const yC7 = perspY(115, dx);
      const yBase = perspY(215, dx);   // 215..211
      const yBot = perspY(265, dx);    // 265..260

      // Непрерывная боковая кромка крыши и карниза (строго по 1-точечной перспективе, без провала и выступа вверх!)
      ctx.fillStyle = isWinter ? (isNight ? '#b6c5d6' : '#e4eef8') : (isNight ? '#3b4757' : '#7b8b9e');
      ctx.fillRect(px, yRoof - 1, 1, 1);
      ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#334155' : '#64748b');
      ctx.fillRect(px, yRoof, 1, 2);
      ctx.fillStyle = isNight ? '#7d704d' : '#d4be81';
      ctx.fillRect(px, yRoof + 2, 1, 3);
      ctx.fillStyle = isNight ? '#5c5238' : '#a8935c';
      ctx.fillRect(px, yRoof + 5, 1, 1);

      // Затенённые верхние 7 этажей (3–9 этажи)
      ctx.fillStyle = isNight
        ? (u > 0.55 ? '#52472d' : '#615536')
        : (u > 0.55 ? '#ad975d' : '#bfa86b');
      ctx.fillRect(px, yRoof + 6, 1, yBase - (yRoof + 6));

      // Межэтажные карнизы под 8-м, 7-м и над 2-м этажом
      ctx.fillStyle = isNight ? '#7a6d4b' : '#d9c68d';
      ctx.fillRect(px, yC8, 1, 2);
      ctx.fillRect(px, yC7, 1, 2);
      ctx.fillRect(px, yBase - 2, 1, 3);

      // Затенённые 2 нижних рустованных этажа
      ctx.fillStyle = isNight
        ? (u > 0.55 ? '#382a18' : '#45341e')
        : (u > 0.55 ? '#755326' : '#85602d');
      ctx.fillRect(px, yBase + 1, 1, yBot - (yBase + 1));

      // Жёлтая газовая труба огибает угол и уходит вдоль ул. Лапина
      const yPipe = perspY(236, dx);
      ctx.fillStyle = isNight ? '#854d0e' : '#ca8a04';
      ctx.fillRect(px, yPipe, 1, 1);

      ctx.fillStyle = isNight ? '#261d13' : '#4f3a1c';
      ctx.fillRect(px, yBot - 3, 1, 3);
    }

    ctx.fillStyle = 'rgba(10, 12, 18, 0.26)';
    ctx.fillRect(xFront - 1, 41, 1, 224);

    // 2 вертикальных ряда классических окон на боковом фасаде (все 9 этажей!)
    const floorYs = [52, 75, 98, 122, 145, 168, 191, 217];
    const cols = [
      { dx: 3, w: 3 },
      { dx: 8, w: 2 }
    ];
    for (let ci = 0; ci < cols.length; ci++) {
      const col = cols[ci];
      const wx = xFront - 1 - col.dx - (col.w - 1);
      for (let fi = 0; fi < floorYs.length; fi++) {
        const y0 = floorYs[fi];
        const wy = perspY(y0, col.dx);
        const wh = Math.max(9, perspY(y0 + 12, col.dx) - wy);
        const h = ((fi * 43 + ci * 29 + 7) * 2654435761) >>> 24;
        const lit = isNight ? (h < 40) : false;

        ctx.fillStyle = isNight ? '#808894' : '#d8dee6';
        ctx.fillRect(wx, wy, col.w, wh);
        ctx.fillStyle = lit ? '#e3be68' : (isNight ? '#161e2b' : '#253347');
        ctx.fillRect(wx + (col.w > 2 ? 1 : 0), wy + 1, Math.max(1, col.w - 1), Math.max(2, wh - 2));
        ctx.fillStyle = isWinter ? roofSnow : (isNight ? '#5c5239' : '#b3a06d');
        ctx.fillRect(wx, wy + wh, col.w, 1);
      }
      const sy = perspY(241, col.dx);
      const sh = Math.max(12, perspY(256, col.dx) - sy);
      ctx.fillStyle = '#2b221a';
      ctx.fillRect(wx, sy, col.w, sh);
      ctx.fillStyle = isNight ? '#1b2433' : '#cbd5e1';
      ctx.fillRect(wx, sy + 1, Math.max(1, col.w - 1), Math.max(3, sh - 2));
    }
  }

  _drawSideStreetsForeground(ctx) {
    const isNight = this.isNight;
    const isWinter = this.season === 'winter';
    const isSummer = this.season === 'summer';
    const isSpring = this.season === 'spring';
    const isWet = this.isRain;

    let lawnCol;
    if (isWinter) lawnCol = isNight ? '#75869c' : '#eef5fc';
    else if (isSpring) lawnCol = isNight ? '#2e6334' : '#56a84b';
    else if (isSummer) lawnCol = isNight ? '#245229' : '#3f8542';
    else lawnCol = isNight ? '#475227' : '#6e803b';

    const sideWalkCol = isWinter
      ? (isNight ? '#5c6675' : '#cfdbe8')
      : (isWet ? (isNight ? '#3d4450' : '#7c8592') : (isNight ? '#4b525e' : '#949da9'));
    const sideRoadCol = isWet ? '#1b2029' : (isNight ? '#1e2430' : '#2b313d');
    const edgeBlendCol = isWet ? '#2c3340' : (isNight ? '#333b48' : '#586170');
    const curbSideCol = isNight ? '#525c6b' : '#949ca8';

    for (let y = 265; y <= 293; y++) {
      const { intH, frac, sw } = this._getSideRoadGeom(y);

      // Левый проезд: подтягиваем газоны и серый бордюр вплотную к уходящему в перспективу тротуару
      const lcx = Math.round(getSideRoadCenterX('left', y));
      const lx1 = lcx - intH;
      const lx2 = lcx + intH;
      if (y < 288) {
        const lOutEnd = lx1 - sw - 1;
        const lInStart = lx2 + sw + 1;
        if (lOutEnd > OUTER_LEFT_LAWN_X2) {
          ctx.fillStyle = (y <= 277 || y >= 285) ? sideWalkCol : lawnCol;
          ctx.fillRect(OUTER_LEFT_LAWN_X2, y, lOutEnd - OUTER_LEFT_LAWN_X2, 1);
        }
        if (lInStart < LEFT_LAWN_X1) {
          ctx.fillStyle = y < 272 ? sideWalkCol : lawnCol;
          ctx.fillRect(lInStart, y, LEFT_LAWN_X1 - lInStart, 1);
        }
        ctx.fillStyle = curbSideCol;
        ctx.fillRect(lOutEnd, y, 1, 1);
        ctx.fillRect(lInStart - 1, y, 1, 1);
      }
      if (y < 290) {
        ctx.fillStyle = sideWalkCol;
        ctx.fillRect(lx1 - sw, y, sw, 1);
        ctx.fillRect(lx2, y, sw, 1);
      }
      if (y < 288 && frac > 0.32) {
        ctx.fillStyle = frac > 0.68 ? sideRoadCol : edgeBlendCol;
        ctx.fillRect(lx1 - 1, y, 1, 1);
        ctx.fillRect(lx2, y, 1, 1);
      }
      ctx.fillStyle = sideRoadCol;
      ctx.fillRect(lx1, y, lx2 - lx1, 1);

      // Правый проезд (зеркально симметрично к центру X = 320)
      const rcx = Math.round(getSideRoadCenterX('right', y));
      const rx1 = rcx - intH;
      const rx2 = rcx + intH;
      if (y < 288) {
        const rInEnd = rx1 - sw - 1;
        const rOutStart = rx2 + sw + 1;
        if (rInEnd > RIGHT_LAWN_X2) {
          ctx.fillStyle = y < 272 ? sideWalkCol : lawnCol;
          ctx.fillRect(RIGHT_LAWN_X2, y, rInEnd - RIGHT_LAWN_X2, 1);
        }
        ctx.fillStyle = curbSideCol;
        ctx.fillRect(rInEnd, y, 1, 1);
      }
      if (y < 290) {
        ctx.fillStyle = sideWalkCol;
        ctx.fillRect(rx1 - sw, y, sw, 1);
      }
      if (y < 288 && frac > 0.32) {
        ctx.fillStyle = frac > 0.68 ? sideRoadCol : edgeBlendCol;
        ctx.fillRect(rx1 - 1, y, 1, 1);
        ctx.fillRect(rx2, y, 1, 1);
      }
      ctx.fillStyle = sideRoadCol;
      ctx.fillRect(rx1, y, rx2 - rx1, 1);
      // Синяя пунктирная парковочная разметка вдоль левого края ул. Лапина
      if (y >= 256 && y <= 284 && (y % 4 === 0 || y % 4 === 1)) {
        ctx.fillStyle = isNight ? '#1d4ed8' : '#3b82f6';
        ctx.fillRect(rx1 + 1, y, 1, 1);
      }
    }

    // Пешеходные «зебры» через левую и правую второстепенные дороги
    ctx.fillStyle = isNight ? '#cbd5e1' : '#f8fafc';
    for (let zx = LEFT_SIDE_ROAD_CX - 10; zx <= LEFT_SIDE_ROAD_CX + 9; zx += 4) {
      ctx.fillRect(zx, 288, 2, 4);
    }
    for (let zx = RIGHT_SIDE_ROAD_CX - 10; zx <= RIGHT_SIDE_ROAD_CX + 9; zx += 4) {
      ctx.fillRect(zx, 288, 2, 4);
    }
    // Деревья, припаркованные машины и знаки боковых улиц теперь рисуются в _drawPlazaTreesAndPeople с честной Z-сортировкой
  }

  _drawRoadSign(ctx, x, baseY, type) {
    if (type === 'parking') {
      // Компактный синий знак платной парковки «P» вдоль ул. Лапина
      ctx.fillStyle = '#475569';
      ctx.fillRect(x, baseY - 14, 1, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 1, baseY - 14, 1, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, baseY - 18, 4, 5);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(x - 1, baseY - 18, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, baseY - 17, 1, 2);
      ctx.fillRect(x + 1, baseY - 17, 1, 1);
      return;
    }

    ctx.fillStyle = '#475569';
    ctx.fillRect(x, baseY - 19, 1, 19);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 1, baseY - 19, 1, 19);

    if (type === 'noEntry') {
      // Знак «Въезд запрещён» (кирпич) при въезде на Энергетический проезд
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 2, baseY - 23, 6, 6);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x - 1, baseY - 22, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, baseY - 21, 4, 2);
    } else {
      // Знак «Пешеходный переход» с жёлтой светоотражающей рамкой
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x - 2, baseY - 23, 6, 6);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(x - 1, baseY - 22, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, baseY - 21, 2, 2);
    }
  }

  _drawDistantCars(ctx) {
    if (!this.distantCars || this.distantCars.length === 0) return;
    const extX = Math.max(0, this.padX) + 8;
    const leftW = LEFT_PAV_X1 + extX;
    const rightW = (W + extX) - RIGHT_PAV_X2;
    if (leftW <= 0 && rightW <= 0) return;

    // Клип строго по открытым створам проездов за боковыми стенами ЖК (включая 15к2 до -82) и дома № 19 (-82..-69 и 709..737)
    ctx.save();
    ctx.beginPath();
    if (leftW > 0) ctx.rect(-82, 236, LEFT_PAV_X1 - (-82), 18);
    if (rightW > 0) ctx.rect(RIGHT_PAV_X2, 236, 737 - RIGHT_PAV_X2, 18);
    ctx.clip();

    // Двухпроходная отрисовка: сначала дальняя полоса (y <= 246), затем ближняя (y > 246) для верного перекрытия
    for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < this.distantCars.length; i++) {
      const dc = this.distantCars[i];
      if ((pass === 0 && dc.y > 246) || (pass === 1 && dc.y <= 246)) continue;
      const x = Math.round(dc.x - 3);
      const y = Math.round(dc.y);
      const pal = dc.pal;

      if (pal.bodyType === 'moto' || pal.bodyType === 'courier') {
        const mx = Math.round(dc.x - 2);
        ctx.fillStyle = 'rgba(10, 14, 22, 0.38)';
        ctx.fillRect(mx, y, 4, 1);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(mx, y - 1, 1, 1);
        ctx.fillRect(mx + 3, y - 1, 1, 1);
        ctx.fillStyle = pal.bodyType === 'courier' ? (pal.box || pal.body) : pal.body;
        ctx.fillRect(mx + 1, y - 2, 2, 1);
        ctx.fillStyle = pal.bodyType === 'courier' ? (pal.jacket || pal.box) : (pal.helmet || '#f8fafc');
        ctx.fillRect(mx + 1, y - 3, 2, 1);
        ctx.fillStyle = this.isNight ? '#fef08a' : '#ffffff';
        ctx.fillRect(dc.dir === 1 ? mx + 3 : mx, y - 2, 1, 1);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(dc.dir === 1 ? mx : mx + 3, y - 2, 1, 1);
        continue;
      }

      ctx.fillStyle = 'rgba(10, 14, 22, 0.42)';
      ctx.fillRect(x, y, 7, 1);

      ctx.fillStyle = pal.body;
      ctx.fillRect(x, y - 2, 7, 2);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(x + 1, y - 3, 5, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(dc.dir === 1 ? x + 4 : x + 2, y - 3, 1, 1);

      // Фара спереди и габарит сзади
      ctx.fillStyle = this.isNight ? '#fef08a' : '#ffffff';
      ctx.fillRect(dc.dir === 1 ? x + 6 : x, y - 2, 1, 1);
      if (this.isNight) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
        ctx.fillRect(dc.dir === 1 ? x + 7 : x - 3, y - 2, 3, 2);
      }
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(dc.dir === 1 ? x : x + 6, y - 2, 1, 1);

      if (pal.isAmbulance || pal.isFireTruck || pal.isSkSedan || pal.isSkVan) {
        const flash = Math.floor(this.time * 10) % 2 === 0;
        ctx.fillStyle = flash ? '#3b82f6' : (pal.isAmbulance ? '#ef4444' : '#60a5fa');
        ctx.fillRect(x + 3, y - 4, 1, 1);
      }
    }
    }
    ctx.restore();
  }

  _drawSideMovingCar(ctx, sc) {
    // Перспективный рост размера: вдали у Энергетической ул. (~5x4), на Красноказарменной (~17x15 .. 19x16) вровень с основным потоком
    const u = Math.max(0, (sc.y - 246) / 56);
    const p = u <= 1.0
      ? Math.pow(u, 1.35)
      : (1.0 + Math.min(0.14, (sc.y - 302) / 360));

    const pal = sc.pal;
    const cx = Math.round(sc.x);
    const by = Math.round(sc.y);

    if (pal.bodyType === 'courier') {
      const mw = Math.max(3, Math.round(2.2 + p * 3.6));
      const mh = Math.max(5, Math.round(4.0 + p * 7.8));
      const tireW = mw >= 6 ? 2 : 1;
      const tireH = Math.max(2, Math.round(mh * 0.34));
      const bikeTop = by - Math.round(mh * 0.60);
      const riderTop = by - mh;

      ctx.fillStyle = 'rgba(10, 14, 22, 0.45)';
      ctx.fillRect(cx - Math.floor(mw / 2), by - 1, mw, 2);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(cx - Math.floor(tireW / 2), by - tireH, tireW, tireH);
      ctx.fillStyle = pal.body;
      ctx.fillRect(cx - Math.floor(mw / 2), bikeTop, mw, Math.max(2, Math.round(mh * 0.24)));

      const bodyW = Math.max(3, Math.round(mw * 0.72));
      const headW = Math.max(2, Math.round(mw * 0.48));
      const headH = Math.max(2, Math.round(mh * 0.22));
      if (sc.dirY > 0) {
        ctx.fillStyle = pal.box;
        ctx.fillRect(cx - Math.floor(bodyW / 2) - 1, riderTop + headH, bodyW + 2, Math.max(2, bikeTop - (riderTop + headH)));
        ctx.fillStyle = pal.jacket;
        ctx.fillRect(cx - Math.floor(bodyW / 2), riderTop + headH, bodyW, Math.max(2, bikeTop - (riderTop + headH) + 1));
        ctx.fillStyle = pal.helmet || '#1e293b';
        ctx.fillRect(cx - Math.floor(headW / 2), riderTop, headW, headH);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(cx - Math.floor(tireW / 2), bikeTop + 1, tireW, 2);
        if (this.isNight) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.26)';
          ctx.fillRect(cx - Math.floor(mw / 2), by, mw, Math.max(2, Math.round(2 + p * 5)));
        }
      } else {
        const boxW = Math.max(3, Math.round(mw * 0.85));
        const boxH = Math.max(3, Math.round(mh * 0.44));
        const boxY = riderTop + headH;
        ctx.fillStyle = pal.helmet || '#1e293b';
        ctx.fillRect(cx - Math.floor(headW / 2), riderTop, headW, headH);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - Math.floor(boxW / 2) - 1, boxY - 1, boxW + 2, boxH + 2);
        ctx.fillStyle = pal.box;
        ctx.fillRect(cx - Math.floor(boxW / 2), boxY, boxW, boxH);
        if (boxW >= 4 && pal.boxLogo) {
          ctx.fillStyle = pal.boxLogo;
          ctx.fillRect(cx - 1, boxY + Math.floor(boxH / 2), 2, 1);
        }
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - Math.floor(tireW / 2), boxY + boxH + 1, tireW, 1);
      }
      return;
    }

    if (pal.bodyType === 'moto') {
      const mw = Math.max(3, Math.round(2.4 + p * 3.8));
      const mh = Math.max(5, Math.round(4.0 + p * 8.0));
      const tireW = mw >= 6 ? 2 : 1;
      const tireH = Math.max(2, Math.round(mh * 0.34));
      const bikeTop = by - Math.round(mh * 0.62);
      const riderTop = by - mh;

      // Тень под мотоциклом
      ctx.fillStyle = 'rgba(10, 14, 22, 0.45)';
      ctx.fillRect(cx - Math.floor(mw / 2), by - 1, mw, 2);

      // Центральное колесо
      ctx.fillStyle = '#090d16';
      ctx.fillRect(cx - Math.floor(tireW / 2), by - tireH, tireW, tireH);

      // Обтекатель / корпус и руль
      const fairingW = Math.max(3, mw - 2);
      const fairingH = Math.max(2, Math.round(mh * 0.34));
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - Math.floor(fairingW / 2) - 1, bikeTop, fairingW + 2, fairingH);
      ctx.fillStyle = pal.body;
      ctx.fillRect(cx - Math.floor(fairingW / 2), bikeTop, fairingW, fairingH);
      // Руль
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - Math.floor(mw / 2), bikeTop, mw, 1);

      // Силуэт байкера и шлем
      const bodyW = Math.max(3, Math.round(mw * 0.68));
      const headW = Math.max(2, Math.round(mw * 0.48));
      const headH = Math.max(2, Math.round(mh * 0.24));
      ctx.fillStyle = pal.jacket || '#1e293b';
      ctx.fillRect(cx - Math.floor(bodyW / 2), riderTop + headH, bodyW, Math.max(2, bikeTop - (riderTop + headH) + 1));
      ctx.fillStyle = pal.helmet || '#f8fafc';
      ctx.fillRect(cx - Math.floor(headW / 2), riderTop, headW, headH);

      if (sc.dirY > 0) {
        // Вид спереди: визор шлема и яркая одиночная фара
        if (headW >= 3) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(cx - Math.floor((headW - 2) / 2), riderTop + 1, Math.max(1, headW - 2), 1);
        }
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(cx - Math.floor(tireW / 2), bikeTop + 1, tireW, Math.min(2, fairingH));
        if (this.isNight) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
          ctx.fillRect(cx - Math.floor(mw / 2), by, mw, Math.max(2, Math.round(2 + p * 6)));
        }
        if (sc.y >= 280 && !sc.committedMerge && Math.floor(this.time * 7) % 2 === 0) {
          const bx = sc.mergeDir === -1 ? (cx - Math.floor(mw / 2)) : (cx + Math.ceil(mw / 2) - 1);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(bx, bikeTop + 1, 1, 1);
        }
      } else {
        // Вид сзади: яркий красный стоп-сигнал и номерной знак
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - Math.floor(tireW / 2), bikeTop + 1, tireW, 1);
        if (this.isNight) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
          ctx.fillRect(cx - Math.floor(fairingW / 2), bikeTop, fairingW, 3);
        }
      }
      return;
    }

    const isSmall = pal.bodyType === 'matiz';
    const isTall = pal.bodyType === 'suv' || pal.bodyType === 'van' || pal.bodyType === 'boxtruck' || pal.bodyType === 'tenttruck' || pal.isAmbulance || pal.isFireTruck || pal.isSkVan;
    const wScale = isSmall ? 0.84 : (isTall ? 1.08 : 1.0);
    const hScale = isSmall ? 0.94 : (isTall ? 1.12 : 1.0);

    const w = Math.max(5, Math.round((4.6 + p * 12.9) * wScale));
    const h = Math.max(4, Math.round((4.0 + p * 11.0) * hScale));

    if (sc.dirY > 0) {
      this._drawFrontParkedCar(ctx, cx, by, w, h, pal.body, pal.roof);
      if (this.isNight) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
        ctx.fillRect(cx - Math.floor(w / 2), by, w, Math.max(2, Math.round(2 + p * 6)));
      }
      // Поворотник при ожидании выезда с левой улицы на Красноказарменную
      if (sc.y >= 280 && !sc.committedMerge && Math.floor(this.time * 7) % 2 === 0) {
        const bx = sc.mergeDir === -1 ? (cx - Math.floor(w / 2)) : (cx + Math.ceil(w / 2) - 2);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bx, by - Math.max(3, Math.round(h * 0.35)), w >= 12 ? 2 : 1, w >= 12 ? 2 : 1);
      }
    } else {
      this._drawRearParkedCar(ctx, cx, by, w, h, pal.body, pal.roof);
      if (this.isNight) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.fillRect(cx - Math.floor(w / 2), by - Math.max(2, Math.round(h * 0.3)), w, 3);
      }
    }

    // Шашка такси или мигалка спецтранспорта
    const topY = by - h;
    if (pal.isTaxi && w >= 6) {
      const tw = w >= 13 ? 4 : 2;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - Math.floor(tw / 2) - 1, topY - 2, tw + 2, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx - Math.floor(tw / 2), topY - 2, tw, 1);
    } else if (pal.isAmbulance || pal.isFireTruck || pal.isSkSedan || pal.isSkVan) {
      const flash = Math.floor(this.time * 10) % 2 === 0;
      const bw = w >= 13 ? 6 : 2;
      const bx = cx - Math.floor(bw / 2);
      if (w >= 13) {
        ctx.fillStyle = flash ? 'rgba(59, 130, 246, 0.32)' : 'rgba(239, 68, 68, 0.30)';
        ctx.fillRect(bx - 1, topY - 3, bw + 2, 3);
      }
      ctx.fillStyle = flash ? '#3b82f6' : (pal.isAmbulance ? '#ef4444' : '#60a5fa');
      ctx.fillRect(bx, topY - (w >= 13 ? 2 : 1), Math.max(1, Math.floor(bw / 2)), w >= 13 ? 2 : 1);
      ctx.fillStyle = flash ? (pal.isAmbulance ? '#ef4444' : '#60a5fa') : '#3b82f6';
      ctx.fillRect(bx + Math.max(1, Math.floor(bw / 2)), topY - (w >= 13 ? 2 : 1), Math.max(1, Math.ceil(bw / 2)), w >= 13 ? 2 : 1);
    }
  }

  _drawFrontParkedCar(ctx, cx, bottomY, w, h, bodyCol, roofCol) {
    const x = Math.round(cx - Math.floor(w / 2));
    const y = Math.round(bottomY - h);
    const bodyTop = y + Math.floor(h * 0.42);
    const wheelH = h >= 12 ? 3 : 2;
    const wheelW = w >= 12 ? 3 : 2;
    const bodyH = Math.max(2, bottomY - bodyTop - (h >= 12 ? 2 : 1));

    ctx.fillStyle = 'rgba(10, 14, 22, 0.45)';
    ctx.fillRect(x, bottomY - 1, w, 2);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x + (w >= 12 ? 1 : 0), bottomY - wheelH, wheelW, wheelH);
    ctx.fillRect(x + w - wheelW - (w >= 12 ? 1 : 0), bottomY - wheelH, wheelW, wheelH);

    // Боковые зеркала на близких машинах
    if (w >= 13) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 1, bodyTop - 1, 2, 2);
      ctx.fillRect(x + w - 1, bodyTop - 1, 2, 2);
    }

    const cabInset = w >= 12 ? 2 : 1;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + cabInset - 1, y, w - (cabInset - 1) * 2, Math.max(2, bodyTop - y + 1));
    ctx.fillStyle = roofCol;
    ctx.fillRect(x + cabInset, y, w - cabInset * 2, Math.max(2, bodyTop - y + 1));
    ctx.fillStyle = '#38bdf8';
    const winH = Math.max(1, bodyTop - y - (h >= 12 ? 2 : 1));
    ctx.fillRect(x + cabInset, y + (h >= 12 ? 2 : 1), Math.max(2, w - cabInset * 2), winH);
    if (w >= 12 && winH >= 2) {
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(x + cabInset + 1, y + 2, Math.max(2, Math.floor((w - cabInset * 2) * 0.45)), Math.max(1, winH - 1));
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, bodyTop, w, bodyH + 1);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(x + 1, bodyTop, w - 2, bodyH);
    if (h >= 12) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 1, bodyTop + bodyH - 2, w - 2, 2);
    }

    const hlY = h >= 12 ? (bodyTop + Math.max(1, Math.floor((bodyH - 2) * 0.45))) : (bottomY - 3);
    const hlW = w >= 13 ? 3 : (w >= 9 ? 2 : 1);
    const hlH = h >= 12 ? 2 : 1;
    if (w >= 7) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + hlW + 1, hlY, Math.max(2, w - (hlW + 1) * 2), hlH);
    }
    ctx.fillStyle = this.isNight ? '#fef08a' : '#ffffff';
    ctx.fillRect(x + 1, hlY, hlW, hlH);
    ctx.fillRect(x + w - 1 - hlW, hlY, hlW, hlH);
    if (w >= 12) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx - 2, bodyTop + bodyH - 2, 4, 1);
    }
  }

  _drawRearParkedCar(ctx, cx, bottomY, w, h, bodyCol, roofCol) {
    const x = Math.round(cx - Math.floor(w / 2));
    const y = Math.round(bottomY - h);
    const bodyTop = y + Math.floor(h * 0.42);
    const wheelH = h >= 12 ? 3 : 2;
    const wheelW = w >= 12 ? 3 : 2;
    const bodyH = Math.max(2, bottomY - bodyTop - (h >= 12 ? 2 : 1));

    ctx.fillStyle = 'rgba(10, 14, 22, 0.45)';
    ctx.fillRect(x, bottomY - 1, w, 2);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x + (w >= 12 ? 1 : 0), bottomY - wheelH, wheelW, wheelH);
    ctx.fillRect(x + w - wheelW - (w >= 12 ? 1 : 0), bottomY - wheelH, wheelW, wheelH);

    if (w >= 13) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 1, bodyTop - 1, 2, 2);
      ctx.fillRect(x + w - 1, bodyTop - 1, 2, 2);
    }

    const cabInset = w >= 12 ? 2 : 1;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + cabInset - 1, y, w - (cabInset - 1) * 2, Math.max(2, bodyTop - y + 1));
    ctx.fillStyle = roofCol;
    ctx.fillRect(x + cabInset, y, w - cabInset * 2, Math.max(2, bodyTop - y + 1));
    ctx.fillStyle = '#1e3a5f';
    const winH = Math.max(1, bodyTop - y - (h >= 12 ? 2 : 1));
    ctx.fillRect(x + cabInset, y + (h >= 12 ? 2 : 1), Math.max(2, w - cabInset * 2), winH);
    if (w >= 12 && winH >= 2) {
      ctx.fillStyle = '#334e73';
      ctx.fillRect(x + cabInset + 1, y + 2, Math.max(2, Math.floor((w - cabInset * 2) * 0.45)), 1);
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, bodyTop, w, bodyH + 1);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(x + 1, bodyTop, w - 2, bodyH);
    if (h >= 12) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 1, bodyTop + bodyH - 2, w - 2, 2);
    }

    const tlY = h >= 12 ? (bodyTop + Math.max(1, Math.floor((bodyH - 2) * 0.38))) : (bottomY - 3);
    const tlW = w >= 13 ? 3 : (w >= 9 ? 2 : 1);
    const tlH = h >= 12 ? 2 : 1;
    ctx.fillStyle = this.isNight ? '#ff3b3b' : '#dc2626';
    ctx.fillRect(x + 1, tlY, tlW, tlH);
    ctx.fillRect(x + w - 1 - tlW, tlY, tlW, tlH);
    if (w >= 7) {
      const pw = w >= 12 ? 4 : 2;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx - Math.floor(pw / 2), tlY + (tlH > 1 ? 1 : 0), pw, 1);
    }
  }

  _drawLongWingsAndPavilionsStatic(ctx) {
    const isNight = this.isNight;
    const isWinter = this.season === 'winter';

    const drawWingBody = (x, w) => {
      // Пологая скатная фальцевая крыша крыльев МЭИ (8px, y = 94..102 — с уровня фронтона y = 86 скат хорошо виден, как на фото!)
      for (let ry = 0; ry < 8; ry++) {
        ctx.fillStyle = isWinter
          ? (ry < 2 ? '#f8fbff' : (isNight ? '#b8c8db' : '#dce8f4'))
          : (ry < 2 ? (isNight ? '#58677a' : '#b4c6d9') : (isNight ? '#3a4657' : '#859cb3'));
        ctx.fillRect(x, 94 + ry, w, 1);
      }
      ctx.fillStyle = isWinter ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.16)';
      for (let sx = x + 10; sx < x + w - 8; sx += 14) {
        ctx.fillRect(sx, 95, 1, 7);
      }
      for (let dx = x + 28; dx < x + w - 24; dx += 52) {
        ctx.fillStyle = isWinter ? '#f1f7fd' : (isNight ? '#475569' : '#9fb3c8');
        ctx.fillRect(dx, 96, 8, 3);
        ctx.fillStyle = isNight ? '#1e293b' : '#475569';
        ctx.fillRect(dx + 2, 97, 4, 2);
      }

      ctx.fillStyle = isWinter ? '#f5f8fc' : (isNight ? '#aba59a' : '#eae4d7');
      ctx.fillRect(x, 102, w, 3);
      ctx.fillStyle = isNight ? '#969084' : '#dfd9cc';
      ctx.fillRect(x, 105, w, 3);
      ctx.fillStyle = isNight ? '#706b62' : '#b5ada0';
      for (let dx = x; dx < x + w; dx += 4) {
        ctx.fillRect(dx, 106, 2, 2);
      }

      ctx.fillStyle = isNight ? '#8f897d' : '#e3ddd0';
      ctx.fillRect(x, 108, w, 98);
      ctx.fillStyle = isNight ? '#757066' : '#c8c0b2';
      ctx.fillRect(x, 108, w, 2);

      ctx.fillStyle = isNight ? '#a39d90' : '#f0ebe0';
      ctx.fillRect(x, 141, w, 3);
      ctx.fillRect(x, 170, w, 3);
      ctx.fillStyle = isNight ? '#757066' : '#c4bcad';
      ctx.fillRect(x, 144, w, 1);
      ctx.fillRect(x, 173, w, 1);

      ctx.fillStyle = isWinter ? '#f5f8fc' : '#dcd6c8';
      ctx.fillRect(x, 206, w, 3);
      ctx.fillStyle = isNight ? '#9e988c' : '#e5dfd2';
      ctx.fillRect(x, 209, w, 8);
      ctx.fillStyle = isNight ? '#706b62' : '#b5ada0';
      ctx.fillRect(x, 217, w, 3);

      ctx.fillStyle = isNight ? '#8f8a7e' : '#dfd9cb';
      ctx.fillRect(x, 220, w, 40);
      ctx.fillStyle = isNight ? '#706c62' : '#bfb8a8';
      for (let row = 0, ry = 225; ry < 260; ry += 6, row++) {
        ctx.fillRect(x, ry, w, 1);
        const shift = (row % 2) * 7;
        for (let rx = x + 4 + shift; rx < x + w; rx += 14) {
          ctx.fillRect(rx, ry - 5, 1, 5);
        }
      }

      ctx.fillStyle = '#4a352d';
      ctx.fillRect(x, 260, w, 4);
      ctx.fillStyle = '#2e1f1a';
      ctx.fillRect(x, 264, w, 2);
    };

    drawWingBody(LEFT_PAV_X2, RISALIT_X1 - LEFT_PAV_X2);
    drawWingBody(RISALIT_X2, RIGHT_PAV_X1 - RISALIT_X2);

    // Симметричные пилястры между пролётами окон обоих крыльев
    for (const px of WING_PILASTERS_X) {
      ctx.fillStyle = isNight ? '#aba598' : '#ece7dc';
      ctx.fillRect(px, 110, 3, 96);
      ctx.fillStyle = isNight ? '#c4beb2' : '#faf7f2';
      ctx.fillRect(px, 110, 1, 96);
    }

    this._drawCornerPavilionStructure(ctx, LEFT_PAV_X1,  [LEFT_PAV_X1 + 17, LEFT_PAV_X1 + 34],   0);
    this._drawCornerPavilionStructure(ctx, RIGHT_PAV_X1, [RIGHT_PAV_X1 + 17, RIGHT_PAV_X1 + 34], 4);

    // Внутренние 3D-откосы выступающих угловых павильонов (видны в честной 1-точечной перспективе, т.к. обращены к центру X = 320)
    const drawPavilionInnerReturn = (rx, isLeftPav) => {
      const shadeWall = isNight ? '#69645b' : '#b8b0a0';
      const shadeDark = isNight ? '#524e47' : '#968f80';
      const shadeBase = isNight ? '#5c5850' : '#aba393';
      const roofCol   = isWinter ? (isNight ? '#cbd5e1' : '#e6f0fa') : (isNight ? '#334155' : '#7b92a8');

      // Верхний аттик-парапет павильона уходит вглубь на 3 px к крылу
      ctx.fillStyle = roofCol;
      ctx.fillRect(rx, 88, 3, 2);
      ctx.fillStyle = shadeWall;
      ctx.fillRect(rx, 90, 3, 18);
      ctx.fillStyle = shadeDark;
      ctx.fillRect(isLeftPav ? rx + 2 : rx, 90, 1, 174);

      // Основная стена уступа и пояски этажей
      ctx.fillStyle = shadeWall;
      ctx.fillRect(rx, 108, 3, 98);
      ctx.fillStyle = shadeDark;
      ctx.fillRect(rx, 105, 3, 3);
      ctx.fillRect(rx, 142, 3, 2);
      ctx.fillRect(rx, 171, 3, 2);

      // Уступ террасы и цокольного этажа
      ctx.fillStyle = shadeDark;
      ctx.fillRect(rx, 206, 3, 14);
      ctx.fillStyle = shadeBase;
      ctx.fillRect(rx, 220, 3, 40);
      ctx.fillStyle = '#3b2922';
      ctx.fillRect(rx, 260, 3, 5);
    };
    drawPavilionInnerReturn(LEFT_PAV_X2, true);
    drawPavilionInnerReturn(RIGHT_PAV_X1 - 3, false);

    // Тень и водосточные трубы строго на внешнем стыке центрального блока с крыльями
    ctx.fillStyle = 'rgba(20, 26, 38, 0.22)';
    ctx.fillRect(RISALIT_X1 - 4, 108, 4, 157);
    ctx.fillRect(RISALIT_X2, 108, 4, 157);
    for (const dx of [RISALIT_X1 - 1, RISALIT_X2]) {
      ctx.fillStyle = '#525863';
      ctx.fillRect(dx, 104, 1, 161);
    }
  }

  _drawWingWindows(ctx) {
    // Кэшируем 80 окон крыльев на offscreen-слое (перерисовывается только при переключении света или смене дня/ночи)
    const X0 = -14;
    const Y0 = 114;
    const cw = 670;
    const ch = 136;
    let litBits = this.isNight ? 'N' : 'D';
    for (let i = 0; i < this.wingWindows.length; i++) {
      litBits += this.wingWindows[i].lit ? '1' : '0';
    }
    const layer = this._ensureOffscreenLayer('_wingWinCache', cw, ch);
    if (layer.key !== litBits) {
      const octx = layer.ctx;
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, cw, ch);
      octx.save();
      octx.translate(-X0, -Y0);
      for (let i = 0; i < this.wingWindows.length; i++) {
        const w = this.wingWindows[i];
        if (w.isSingle) {
          this._drawSingleWingWindow(octx, w.x, w.y, w.h, w.lit);
        } else if (w.isPair) {
          this._drawPairedWingWindow(octx, w.x, w.y, w.h, w.lit);
        } else {
          this._drawWindow(octx, w.x, w.y, w.w, w.h, w.lit);
        }
      }
      octx.restore();
      layer.key = litBits;
    }
    ctx.drawImage(layer.canvas, X0, Y0);

    // Поверх кэша рисуем только активные силуэты гостей (обычно 0–2 окна на весь фасад)
    for (let i = 0; i < this.wingWindows.length; i++) {
      const w = this.wingWindows[i];
      if (!w.lit || !w.guest) continue;
      ctx.save();
      ctx.beginPath();
      if (w.isSingle) {
        ctx.rect(w.x + 1, w.y + 1, 5, w.h - 2);
      } else if (w.isPair) {
        ctx.rect(w.x + 1, w.y + 1, 5, w.h - 2);
        ctx.rect(w.x + 9, w.y + 1, 5, w.h - 2);
      } else {
        ctx.rect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);
      }
      ctx.clip();

      // Силуэт по пояс в масштабе пешехода (6–7px над подоконником)
      const isMoving = w.guest.state !== 'standing';
      const moveDir = w.guest.state === 'entering'
        ? (w.x < W / 2 ? -1 : 1)
        : (w.guest.state === 'leaving' ? (w.x < W / 2 ? 1 : -1) : 0);
      this._drawWindowSilhouette(ctx, w.guest, w.y + w.h - 1, isMoving, moveDir);
      ctx.restore();

      if (w.isSingle) {
        this._drawSingleWingMullions(ctx, w.x, w.y, w.h);
      } else if (w.isPair) {
        this._drawPairedWingMullions(ctx, w.x, w.y, w.h);
      } else {
        this._drawWindowMullions(ctx, w.x, w.y, w.w, w.h);
      }
    }
  }

  _drawCornerPavilionStructure(ctx, px, colCenters, rowStartIdx) {
    const w = 54;
    const isLeftPav = px < W / 2;
    const isNight = this.isNight;
    const isWinter = this.season === 'winter';
    const overX = isLeftPav ? px - 1 : px;

    // Разные крыши угловых павильонов МЭИ (фото 8–10):
    // Слева — плоская тёмно-серая кровля с парапетом (фото 10)
    // Справа — высокая скатная вальмовая серебристо-серая крыша со слуховыми выступами (фото 8–9)
    if (isLeftPav) {
      ctx.fillStyle = isWinter ? '#dce8f4' : (isNight ? '#262e3a' : '#4b5563');
      ctx.fillRect(px + 1, 86, w - 2, 3);
      ctx.fillStyle = isWinter ? '#f8fbff' : (isNight ? '#64748b' : '#94a3b8');
      ctx.fillRect(overX, 88, w + 1, 2);
    } else {
      // Пологая скатная вальмовая крыша правого павильона (в 2 раза ниже — 8px, y = 80..88)
      for (let ry = 0; ry < 8; ry++) {
        const inset = Math.round((7 - ry) * 1.15);
        ctx.fillStyle = isWinter
          ? (ry < 2 ? '#f8fbff' : (isNight ? '#b8c8db' : '#dde9f5'))
          : (ry < 2 ? (isNight ? '#64748b' : '#bccde0') : (isNight ? '#425063' : '#8da3ba'));
        ctx.fillRect(px + inset, 80 + ry, Math.max(4, w - inset * 2), 1);
      }
      ctx.fillStyle = isWinter ? '#ffffff' : (isNight ? '#94a3b8' : '#d6e2ee');
      ctx.fillRect(px + 8, 80, w - 16, 1);
      ctx.fillStyle = isWinter ? 'rgba(148,163,184,0.32)' : 'rgba(15,23,42,0.18)';
      ctx.fillRect(px + 18, 81, 1, 7);
      ctx.fillRect(px + 35, 81, 1, 7);
      for (const dx of [px + 14, px + 32]) {
        ctx.fillStyle = isWinter ? '#f1f7fd' : (isNight ? '#58677a' : '#a8bdd2');
        ctx.fillRect(dx, 83, 7, 3);
        ctx.fillStyle = isNight ? '#1e293b' : '#475569';
        ctx.fillRect(dx + 2, 84, 3, 2);
      }
      ctx.fillStyle = isWinter ? '#ffffff' : '#94a3b8';
      ctx.fillRect(overX, 88, w + 1, 2);
    }

    ctx.fillStyle = isNight ? '#9c968a' : '#eae4d7';
    ctx.fillRect(px, 90, w, 18);
    ctx.fillStyle = isNight ? '#757066' : '#bfb8a8';
    ctx.fillRect(px, 95, w, 1);
    ctx.fillRect(overX, 105, w + 1, 3);

    // Затенённая ниша лоджии
    ctx.fillStyle = isNight ? '#69645a' : '#c4bcad';
    ctx.fillRect(px + 4, 108, w - 8, 98);
    ctx.fillStyle = 'rgba(15, 20, 30, 0.22)';
    ctx.fillRect(px + 4, 108, w - 8, 6);

    // Рустованный первый этаж
    ctx.fillStyle = isNight ? '#8f8a7e' : '#dfd9cb';
    ctx.fillRect(px, 220, w, 40);
    ctx.fillStyle = isNight ? '#706c62' : '#bfb8a8';
    for (let row = 0, ry = 225; ry < 260; ry += 6, row++) {
      ctx.fillRect(px, ry, w, 1);
      const shift = (row % 2) * 7;
      for (let rx = px + 3 + shift; rx < px + w; rx += 14) {
        ctx.fillRect(rx, ry - 5, 1, 5);
      }
    }
    ctx.fillStyle = '#4a352d';
    ctx.fillRect(px, 260, w, 4);
    ctx.fillStyle = '#2e1f1a';
    ctx.fillRect(px, 264, w, 2);

    // Светлый каменный парапет под колоннами — в точности как в центре здания
    ctx.fillStyle = isWinter ? '#f5f8fc' : '#dcd6c8';
    ctx.fillRect(px, 206, w, 3);
    ctx.fillStyle = isNight ? '#9e988c' : '#e5dfd2';
    ctx.fillRect(px, 209, w, 8);
    ctx.fillStyle = isNight ? '#706b62' : '#b5ada0';
    ctx.fillRect(px, 217, w, 3);

    for (let k = 0; k < 4; k++) {
      const row = this.auditoriumRows[rowStartIdx + k];
      for (const wx of row.xs) {
        this._drawAuditoriumWindow(ctx, wx, row.y, row.w, row.h, row.lit);
      }
    }

    for (const pierX of [px, px + w - 5]) {
      ctx.fillStyle = isNight ? '#aba598' : '#ece7dc';
      ctx.fillRect(pierX, 108, 5, 98);
      ctx.fillStyle = isNight ? '#c4beb2' : '#faf7f2';
      ctx.fillRect(pierX, 108, 2, 98);
    }

    for (const cx of colCenters) {
      ctx.fillStyle = 'rgba(20, 26, 38, 0.24)';
      ctx.fillRect(cx + 3, 110, 2, 96);

      ctx.fillStyle = '#5b6370';
      ctx.fillRect(cx - 3, 113, 7, 89);
      ctx.fillStyle = '#f4f5f7';
      ctx.fillRect(cx - 2, 113, 5, 89);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 2, 113, 2, 89);
      ctx.fillStyle = '#cfd6df';
      ctx.fillRect(cx + 1, 113, 2, 89);

      ctx.fillStyle = '#6b7280';
      ctx.fillRect(cx - 4, 108, 9, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 3, 109, 7, 3);

      ctx.fillStyle = '#6b7280';
      ctx.fillRect(cx - 4, 202, 9, 4);
      ctx.fillStyle = '#e5e9f0';
      ctx.fillRect(cx - 3, 203, 7, 3);
      ctx.fillStyle = '#aeb6c2';
      ctx.fillRect(cx - 5, 205, 11, 2);
    }
  }

  _drawAuditoriumWindow(ctx, x, y, w, h, lit) {
    const isWinter = this.season === 'winter';
    ctx.fillStyle = '#40362e';
    ctx.fillRect(x, y, w, h);

    if (lit) {
      ctx.fillStyle = '#f6cf78';
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = '#d99f38';
      ctx.fillRect(x + 1, y + 1, w - 2, 3);
      ctx.fillRect(x + 1, y + h - 4, w - 2, 3);
      ctx.fillStyle = '#fff5c2';
      ctx.fillRect(x + 2, y + 2, 2, 4);
    } else {
      ctx.fillStyle = '#1d2633';
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = '#314359';
      ctx.fillRect(x + 2, y + 2, 2, h - 4);
    }

    ctx.fillStyle = '#362f29';
    ctx.fillRect(x + Math.floor(w / 2), y + 1, 1, h - 2);
    ctx.fillRect(x + 1, y + 6, w - 2, 1);
    if (h >= 20) {
      ctx.fillRect(x + 1, y + 13, w - 2, 1);
    }

    ctx.fillStyle = isWinter ? '#f4f7fb' : '#cfc8ba';
    ctx.fillRect(x - 1, y + h, w + 2, 2);
  }

  _drawSingleWingWindow(ctx, x, y, h, lit) {
    const isWinter = this.season === 'winter';
    ctx.fillStyle = '#453b32';
    ctx.fillRect(x, y, 7, h);

    if (lit) {
      ctx.fillStyle = '#f6cf78';
      ctx.fillRect(x + 1, y + 1, 5, h - 2);
      ctx.fillStyle = '#d99f38';
      ctx.fillRect(x + 1, y + 1, 5, 3);
      ctx.fillRect(x + 1, y + h - 4, 5, 3);
      ctx.fillStyle = '#fff5c2';
      ctx.fillRect(x + 2, y + 2, 2, 4);
    } else {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(x + 1, y + 1, 5, h - 2);
      ctx.fillStyle = '#33465e';
      ctx.fillRect(x + 2, y + 2, 2, h - 4);
    }

    this._drawSingleWingMullions(ctx, x, y, h);

    ctx.fillStyle = isWinter ? '#f4f7fb' : '#dcd5c7';
    ctx.fillRect(x - 1, y + h, 9, 2);
  }

  _drawSingleWingMullions(ctx, x, y, h) {
    ctx.fillStyle = '#38322c';
    ctx.fillRect(x + 3, y + 1, 1, h - 2);
    ctx.fillRect(x + 1, y + 6, 5, 1);
    if (h >= 20) {
      ctx.fillRect(x + 1, y + 10, 2, 1);
    }
  }

  _drawPairedWingWindow(ctx, x, y, h, lit) {
    const isWinter = this.season === 'winter';
    for (const ox of [0, 8]) {
      const nx = x + ox;
      ctx.fillStyle = '#453b32';
      ctx.fillRect(nx, y, 7, h);

      if (lit) {
        ctx.fillStyle = '#f6cf78';
        ctx.fillRect(nx + 1, y + 1, 5, h - 2);
        ctx.fillStyle = '#d99f38';
        ctx.fillRect(nx + 1, y + 1, 5, 3);
        ctx.fillRect(nx + 1, y + h - 4, 5, 3);
        ctx.fillStyle = '#fff5c2';
        ctx.fillRect(nx + 2, y + 2, 2, 4);
      } else {
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(nx + 1, y + 1, 5, h - 2);
        ctx.fillStyle = '#33465e';
        ctx.fillRect(nx + 2, y + 2, 2, h - 4);
      }
    }

    this._drawPairedWingMullions(ctx, x, y, h);

    ctx.fillStyle = isWinter ? '#f4f7fb' : '#dcd5c7';
    ctx.fillRect(x - 1, y + h, 17, 2);
  }

  _drawPairedWingMullions(ctx, x, y, h) {
    ctx.fillStyle = '#38322c';
    for (const ox of [0, 8]) {
      const nx = x + ox;
      ctx.fillRect(nx + 3, y + 1, 1, h - 2);
      ctx.fillRect(nx + 1, y + 6, 5, 1);
      ctx.fillRect(nx + 1, y + 10, 2, 1);
    }
  }

  _drawWindow(ctx, x, y, w, h, lit) {
    const isWinter = this.season === 'winter';
    ctx.fillStyle = '#453b32';
    ctx.fillRect(x, y, w, h);

    if (lit) {
      ctx.fillStyle = '#f6cf78';
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = '#d99f38';
      ctx.fillRect(x + 1, y + 1, w - 2, 3);
      ctx.fillRect(x + 1, y + h - 4, w - 2, 3);
      ctx.fillStyle = '#fff5c2';
      ctx.fillRect(x + 2, y + 2, 3, 4);
      ctx.fillRect(x + w - 5, y + 2, 3, 4);
    } else {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = '#33465e';
      ctx.fillRect(x + 2, y + 2, 3, h - 4);
      ctx.fillRect(x + w - 5, y + 2, 3, h - 4);
    }

    this._drawWindowMullions(ctx, x, y, w, h);
    ctx.fillStyle = isWinter ? '#f4f7fb' : '#dcd5c7';
    ctx.fillRect(x - 1, y + h, w + 2, 2);
  }

  _drawWindowMullions(ctx, x, y, w, h) {
    ctx.fillStyle = '#38322c';
    ctx.fillRect(x + 5, y + 1, 1, h - 2);
    ctx.fillRect(x + 9, y + 1, 1, h - 2);
    ctx.fillRect(x + 1, y + 6, w - 2, 1);
  }

  _drawMainFacadeAndUpperAttic(ctx) {
    const isNight = this.isNight;
    const isWinter = this.season === 'winter';
    const rw = RISALIT_X2 - RISALIT_X1;

    // 1. Трубы ТЭЦ и громоотвод рисуются ДО верхней кромки крыши (y = 38), чтобы выходить ровно из-за конька
    ctx.fillStyle = isNight ? '#94a3b8' : '#475569';
    ctx.fillRect(320, 12, 1, 28);

    const pipeOff = -3;
    for (const px of [301, 310]) {
      ctx.fillStyle = '#ef4444'; ctx.fillRect(px, 13 + pipeOff, 3, 6);
      ctx.fillStyle = '#dc2626'; ctx.fillRect(px + 2, 13 + pipeOff, 1, 6);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(px, 13 + pipeOff, 3, 1);
      ctx.fillRect(px, 16 + pipeOff, 3, 1);

      ctx.fillStyle = isNight ? '#cbd5e1' : '#ffffff';
      ctx.fillRect(px, 19 + pipeOff, 3, 6);
      ctx.fillStyle = isNight ? '#94a3b8' : '#e2e8f0';
      ctx.fillRect(px + 2, 19 + pipeOff, 1, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(px + 1, 20 + pipeOff, 1, 1);
      ctx.fillRect(px + 1, 22 + pipeOff, 1, 2);

      ctx.fillStyle = '#ef4444'; ctx.fillRect(px, 25 + pipeOff, 3, 4);
      ctx.fillStyle = '#dc2626'; ctx.fillRect(px + 2, 25 + pipeOff, 1, 4);

      ctx.fillStyle = isNight ? '#94a3b8' : '#f1f5f9';
      ctx.fillRect(px, 29 + pipeOff, 3, 6);
      ctx.fillStyle = isNight ? '#64748b' : '#cbd5e1';
      ctx.fillRect(px + 2, 29 + pipeOff, 1, 6);

      ctx.fillStyle = '#dc2626'; ctx.fillRect(px, 35 + pipeOff, 3, 5);
      ctx.fillStyle = '#991b1b'; ctx.fillRect(px + 2, 35 + pipeOff, 1, 5);

      ctx.fillStyle = isNight ? '#94a3b8' : '#e2e8f0';
      ctx.fillRect(px, 40 + pipeOff, 3, 3);
    }

    const frameCol = isNight ? '#94a3b8' : '#f8fafc';
    ctx.fillStyle = frameCol;
    ctx.fillRect(299, 29 + pipeOff, 1, 13);
    ctx.fillRect(314, 29 + pipeOff, 1, 13);
    ctx.fillRect(299, 34 + pipeOff, 16, 1);
    ctx.fillRect(299, 39 + pipeOff, 16, 1);
    this._drawPixelLine(ctx, 299, 29 + pipeOff, 303, 34 + pipeOff, frameCol, 1);
    this._drawPixelLine(ctx, 314, 29 + pipeOff, 310, 34 + pipeOff, frameCol, 1);
    this._drawPixelLine(ctx, 299, 39 + pipeOff, 303, 34 + pipeOff, frameCol, 1);
    this._drawPixelLine(ctx, 314, 39 + pipeOff, 310, 34 + pipeOff, frameCol, 1);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(304, 29 + pipeOff, 1, 13);
    ctx.fillRect(309, 29 + pipeOff, 1, 13);
    ctx.fillRect(304, 35 + pipeOff, 6, 1);
    this._drawPixelLine(ctx, 305, 29 + pipeOff, 308, 35 + pipeOff, '#2563eb', 1);
    this._drawPixelLine(ctx, 308, 36 + pipeOff, 305, 41 + pipeOff, '#2563eb', 1);
    ctx.fillStyle = '#60a5fa';
    for (let sy = 30; sy <= 40; sy += 2) {
      if (sy === 35) continue;
      ctx.fillRect(306, sy + pipeOff, 2, 1);
    }

    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(298, 26 + pipeOff, 19, 1);
    ctx.fillStyle = '#2563eb';
    for (const rx of [298, 302, 306, 310, 316]) {
      ctx.fillRect(rx, 26 + pipeOff, 1, 2);
    }
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(298, 28 + pipeOff, 19, 2);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(298, 29 + pipeOff, 19, 1);

    // 2. ВЕРХНЯЯ КРОМКА КРЫШИ ОСНОВНОГО АТТИКА МЭИ (карниз y = 41 выше уровня камеры y = 86, поэтому с этого ракурса видна лишь тонкая пологая кромка 3px, как на фото!)
    for (let ry = 0; ry < 3; ry++) {
      const inset = Math.round((2 - ry) * 2.5);
      const rx = RISALIT_X1 + inset;
      const curW = Math.max(20, rw - inset * 2);
      ctx.fillStyle = isWinter
        ? (ry === 0 ? '#f8fbff' : (isNight ? '#b8c8db' : '#dde9f5'))
        : (ry === 0 ? (isNight ? '#64748b' : '#bfd0e2') : (isNight ? '#445266' : '#8ea4bc'));
      ctx.fillRect(rx, 38 + ry, curW, 1);
      ctx.fillStyle = isNight ? 'rgba(10,16,28,0.12)' : 'rgba(15,23,42,0.06)';
      ctx.fillRect(320, 38 + ry, Math.max(0, (rx + curW) - 320), 1);
    }
    ctx.fillStyle = isWinter ? '#ffffff' : (isNight ? '#94a3b8' : '#d6e3f0');
    ctx.fillRect(RISALIT_X1 + 5, 38, rw - 10, 1);

    // 3. БОЛЬШОЙ ПРЯМОУГОЛЬНЫЙ ЦЕНТРАЛЬНЫЙ АТТИК (x = 190..450, внутри него вписан треугольный фронтон)
    ctx.fillStyle = isNight ? '#969186' : '#eae4d7';
    ctx.fillRect(RISALIT_X1, 45, rw, 65);

    ctx.fillStyle = isWinter ? '#f8fbff' : '#94a3b8';
    ctx.fillRect(RISALIT_X1 - 2, 41, rw + 4, 3);
    ctx.fillStyle = isNight ? '#757066' : '#bfb8a8';
    ctx.fillRect(RISALIT_X1 - 2, 44, rw + 4, 2);
    ctx.fillStyle = isNight ? '#aba59a' : '#f4efe4';
    ctx.fillRect(RISALIT_X1 - 1, 46, rw + 2, 3);

    // Внутренняя рамка прямоугольного аттика
    ctx.fillStyle = isNight ? '#827d73' : '#d5cec0';
    ctx.fillRect(RISALIT_X1, 49, 4, 50);
    ctx.fillRect(RISALIT_X2 - 4, 49, 4, 50);
    ctx.fillRect(RISALIT_X1 + 4, 50, rw - 8, 1);

    // Боковые пилоны («плечи») центрального прямоугольника слева (190..212) и справа (428..450)
    const drawRisalitPylon = (px, pw, winX, lit) => {


      // Карниз с зубчиками на уровне фриза
      ctx.fillStyle = isWinter ? '#ffffff' : (isNight ? '#b5afa2' : '#f0ebe0');
      ctx.fillRect(px - 1, 98, pw + 2, 2);
      ctx.fillStyle = isNight ? '#9e988c' : '#e5dfd2';
      ctx.fillRect(px, 100, pw, 6);
      ctx.fillStyle = isNight ? '#706b62' : '#b5ada0';
      for (let dx = px + 1; dx < px + pw - 1; dx += 4) {
        ctx.fillRect(dx, 102, 2, 2);
      }
      ctx.fillRect(px, 106, pw, 2);

      // Гладкая каменная стена пилона
      ctx.fillStyle = isNight ? '#969084' : '#e8e2d5';
      ctx.fillRect(px, 108, pw, 98);
      ctx.fillStyle = isNight ? '#7c776d' : '#cbc3b4';
      ctx.fillRect(px, 141, pw, 1);
      ctx.fillRect(px, 170, pw, 1);

      // Верхнее боковое окно в классическом обрамлении с треугольным сандриком
      for (let r = 0; r < 6; r++) {
        const sw = 2 + r * 2;
        const sx = winX + 4 - (sw >> 1);
        ctx.fillStyle = r === 0 ? (isWinter ? '#ffffff' : '#f5f1e8') : (isNight ? '#b5afa2' : '#f2ede2');
        ctx.fillRect(sx, 174 + r, sw, 1);
      }
      ctx.fillStyle = isNight ? '#706b62' : '#aba394';
      ctx.fillRect(winX - 3, 180, 14, 2);

      // Боковые колонки наличника и само окно (8x20)
      ctx.fillStyle = isNight ? '#aba598' : '#f2ede2';
      ctx.fillRect(winX - 2, 182, 2, 24);
      ctx.fillRect(winX + 8, 182, 2, 24);
      this._drawAuditoriumWindow(ctx, winX, 182, 8, 20, lit);
    };

    const sLit = this.sideRisalitLit || [true, true, true, false];
    drawRisalitPylon(RISALIT_X1, PORTICO_X1 - RISALIT_X1, 197, sLit[0]);
    drawRisalitPylon(PORTICO_X2, RISALIT_X2 - PORTICO_X2, 435, sLit[1]);

    // Углублённая стена за 6 колоннами центрального портика (212..428)
    ctx.fillStyle = isNight ? '#8f897d' : '#e3ddd0';
    ctx.fillRect(PORTICO_X1, 110, PORTICO_X2 - PORTICO_X1, 98);
    ctx.fillStyle = 'rgba(20, 26, 38, 0.18)';
    ctx.fillRect(PORTICO_X1, 110, 3, 96);
    ctx.fillRect(PORTICO_X2 - 3, 110, 3, 96);

    ctx.fillStyle = isNight ? '#635f56' : '#a8a092';
    ctx.fillRect(PORTICO_X1, 110, PORTICO_X2 - PORTICO_X1, 4);
    ctx.fillStyle = isNight ? '#7a756b' : '#c8c0b2';
    ctx.fillRect(PORTICO_X1, 114, PORTICO_X2 - PORTICO_X1, 2);

    ctx.fillStyle = isNight ? '#a39d90' : '#f0ebe0';
    ctx.fillRect(PORTICO_X1, 141, PORTICO_X2 - PORTICO_X1, 3);
    ctx.fillRect(PORTICO_X1, 170, PORTICO_X2 - PORTICO_X1, 3);
    ctx.fillStyle = isNight ? '#757066' : '#c4bcad';
    ctx.fillRect(PORTICO_X1, 144, PORTICO_X2 - PORTICO_X1, 1);
    ctx.fillRect(PORTICO_X1, 173, PORTICO_X2 - PORTICO_X1, 1);
  }

  _drawPorticoWindowsAndSilhouettes(ctx) {
    for (const win of this.porticoWindows) {
      this._drawPairedWingWindow(ctx, win.x, win.y, win.h, win.lit);

      for (const s of this.silhouettes) {
        if (s.floor !== win.floor) continue;
        if (s.x + 5 < win.x || s.x - 5 > win.x + win.w) continue;

        ctx.save();
        ctx.beginPath();
        ctx.rect(win.x + 1, win.y + 1, 5, win.h - 2);
        ctx.rect(win.x + 9, win.y + 1, 5, win.h - 2);
        ctx.clip();

        this._drawWindowSilhouette(ctx, s, win.y + win.h - 1, true, s.dir);
        ctx.restore();
      }

      this._drawPairedWingMullions(ctx, win.x, win.y, win.h);
    }
  }

_drawWindowSilhouette(ctx, obj, sy, isMoving, dir = 1) {
    if (!obj.silReady) {
      obj.silReady = true;
      obj.isFemale = Math.random() < 0.48;
      // Разный рост: от 6px (невысокие) до 9–10px (высокие) над подоконником
      obj.torsoH = obj.isFemale
        ? (3 + Math.floor(Math.random() * 3))
        : (4 + Math.floor(Math.random() * 3));
    }

    const sx = Math.round(obj.x);
    const bob = (isMoving && Math.sin(obj.phase) > 0.3) ? 1 : 0;
    const tH = obj.torsoH + bob;
    const headTop = sy - tH - 3;

    ctx.fillStyle = '#4c351e';
    ctx.fillRect(sx - 1, headTop, 3, 3);

    if (obj.isFemale) {
      if (dir === 0) {
        ctx.fillRect(sx - 2, headTop + 1, 1, 3);
        ctx.fillRect(sx + 2, headTop + 1, 1, 3);
      } else {
        const backSide = dir > 0 ? -2 : 2;
        ctx.fillRect(sx + backSide, headTop + 1, 1, 3);
      }
      // Ровный стройный силуэт 3px без широких бёдер
      ctx.fillRect(sx - 1, sy - tH, 3, tH);
    } else {
      // Высокие и широкоплечие мужские силуэты (5px плечи)
      if (obj.torsoH >= 6) {
        ctx.fillRect(sx - 1, headTop + 3, 3, 1);
        ctx.fillRect(sx - 2, sy - tH + 1, 5, tH - 1);
      } else {
        ctx.fillRect(sx - 2, sy - tH, 5, tH);
      }
    }
  }

  _drawColumnPair(ctx, cx) {
    ctx.fillStyle = 'rgba(28, 34, 48, 0.22)';
    ctx.fillRect(cx + 9, COLUMN_TOP_Y + 2, 4, COLUMN_BOT_Y - COLUMN_TOP_Y - 2);

    for (const ox of [-8, 1]) {
      const sx = cx + ox;
      ctx.fillStyle = '#5b6370';
      ctx.fillRect(sx - 1, COLUMN_TOP_Y + 6, 9, COLUMN_BOT_Y - COLUMN_TOP_Y - 12);

      ctx.fillStyle = '#f4f5f7';
      ctx.fillRect(sx, COLUMN_TOP_Y + 6, 7, COLUMN_BOT_Y - COLUMN_TOP_Y - 12);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + 1, COLUMN_TOP_Y + 6, 2, COLUMN_BOT_Y - COLUMN_TOP_Y - 12);
      ctx.fillStyle = '#cfd6df';
      ctx.fillRect(sx + 5, COLUMN_TOP_Y + 6, 2, COLUMN_BOT_Y - COLUMN_TOP_Y - 12);
      ctx.fillStyle = '#b4bcc8';
      ctx.fillRect(sx + 3, COLUMN_TOP_Y + 8, 1, COLUMN_BOT_Y - COLUMN_TOP_Y - 16);

      ctx.fillStyle = '#6b7280';
      ctx.fillRect(sx - 2, COLUMN_TOP_Y, 11, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, COLUMN_TOP_Y + 1, 9, 2);
      ctx.fillStyle = '#dfe4ec';
      ctx.fillRect(sx, COLUMN_TOP_Y + 3, 7, 2);

      ctx.fillStyle = '#6b7280';
      ctx.fillRect(sx - 2, COLUMN_BOT_Y - 5, 11, 5);
      ctx.fillStyle = '#e5e9f0';
      ctx.fillRect(sx - 1, COLUMN_BOT_Y - 4, 9, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, COLUMN_BOT_Y - 4, 9, 1);
    }

    ctx.fillStyle = '#aeb6c2';
    ctx.fillRect(cx - 10, COLUMN_BOT_Y - 2, 20, 2);
  }

  _drawPedimentRoofAndFrieze(ctx) {
    const isWinter = this.season === 'winter';
    const isNight = this.isNight;

    // Фриз строго над 6-колонным портиком (212..428), внутри большого прямоугольника (190..450)
    ctx.fillStyle = isNight ? '#c4beb2' : '#eae4d7';
    ctx.fillRect(212, 94, 216, 16);
    ctx.fillStyle = isWinter ? '#ffffff' : '#dfd9cc';
    ctx.fillRect(210, 94, 220, 2);
    ctx.fillStyle = '#b8b0a2';
    ctx.fillRect(211, 96, 218, 2);
    ctx.fillStyle = isNight ? '#d6d0c4' : '#faf7f0';
    ctx.fillRect(212, 107, 216, 2);
    ctx.fillStyle = '#9e9688';
    ctx.fillRect(212, 109, 216, 1);

    ctx.fillStyle = isNight ? '#d8d2c5' : '#f4efe4';
    ctx.fillRect(216, 98, 208, 8);
    ctx.fillStyle = '#bcb4a5';
    ctx.fillRect(216, 98, 208, 1);
    ctx.fillRect(216, 105, 208, 1);

    ctx.fillRect(232, 98, 1, 8);
    ctx.fillRect(407, 98, 1, 8);
    for (const rx of [218, 409]) {
      ctx.fillStyle = '#aba394';
      for (let ox = 0; ox < 13; ox += 4) {
        ctx.fillRect(rx + ox, 100 + ((ox >> 2) % 2), 3, 3);
      }
      ctx.fillStyle = '#faf7f0';
      for (let ox = 1; ox < 12; ox += 4) {
        ctx.fillRect(rx + ox, 100, 2, 2);
      }
    }

    drawFriezeText(ctx, 'МОСКОВСКИЙ ЭНЕРГЕТИЧЕСКИЙ ИНСТИТУТ', 320, 100, '#464038');

    // Треугольный фронтон (212..428, y = 53..94), вписанный внутрь прямоугольного аттика
    const peakX = 320, peakY = 53, baseY = 94, halfW = 108;
    for (let y = peakY; y <= baseY; y++) {
      const t = (y - peakY) / (baseY - peakY);
      const span = Math.round(halfW * t);
      ctx.fillStyle = isWinter ? '#ffffff' : '#94a3b8';
      ctx.fillRect(peakX - span - 1, y - 1, span * 2 + 3, 1);
      ctx.fillStyle = isNight ? '#d8d2c6' : '#f5f1e8';
      ctx.fillRect(peakX - span, y, span * 2 + 1, 1);
      if (span > 3) {
        ctx.fillStyle = isNight ? '#c2bcb0' : '#e8e2d5';
        ctx.fillRect(peakX - span + 3, y, (span - 3) * 2 + 1, 1);
      }
    }

    ctx.fillStyle = isNight ? '#e2dcd0' : '#fbf9f5';
    ctx.fillRect(peakX - halfW, baseY - 2, halfW * 2 + 1, 2);

    const inPeakY = 60, inBaseY = 90, inHalfW = 85;
    for (let y = inPeakY; y <= inBaseY; y++) {
      const t = (y - inPeakY) / (inBaseY - inPeakY);
      const span = Math.round(inHalfW * t);
      ctx.fillStyle = '#aba396';
      ctx.fillRect(peakX - span - 1, y, span * 2 + 3, 1);
      ctx.fillStyle = isNight ? '#b8b1a4' : '#dad3c5';
      ctx.fillRect(peakX - span, y, span * 2 + 1, 1);
    }

    const drawReliefSide = (dir) => {
      const x1 = dir === -1 ? peakX - 46 : peakX + 14;
      const x2 = dir === -1 ? peakX - 33 : peakX + 19;
      const x1In = dir === -1 ? peakX - 43 : peakX + 15;
      const x2In = dir === -1 ? peakX - 31 : peakX + 21;

      ctx.fillStyle = '#a39b8e';
      ctx.fillRect(x1, 77, 32, 10);
      ctx.fillRect(x2, 73, 14, 4);

      ctx.fillStyle = isNight ? '#dfd9cd' : '#f5f0e6';
      ctx.fillRect(x1In, 78, 28, 4);
      ctx.fillRect(x2In, 74, 10, 2);

      ctx.fillStyle = '#948c80';
      for (let k = 0; k < 4; k++) {
        const fx = dir === -1 ? (peakX - 20 - k * 7) : (peakX + 16 + k * 7);
        ctx.fillRect(fx, 81 + (k % 2), 4, 5);
      }
    };
    drawReliefSide(-1);
    drawReliefSide(1);

    const mx = peakX, my = 79;
    ctx.fillStyle = '#9e9689';
    ctx.fillRect(mx - 8, my - 7, 17, 14);
    ctx.fillRect(mx - 9, my - 5, 19, 10);
    ctx.fillStyle = isNight ? '#e5dfd4' : '#faf7f2';
    ctx.fillRect(mx - 7, my - 6, 15, 12);
    ctx.fillRect(mx - 8, my - 4, 17, 8);
    ctx.fillStyle = isNight ? '#c4bdb0' : '#dfd8ca';
    ctx.fillRect(mx - 5, my - 4, 11, 8);

    ctx.fillStyle = '#948c80';
    ctx.fillRect(mx - 2, my - 3, 5, 4);
    ctx.fillRect(mx - 4, my + 2, 9, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx - 1, my - 2, 3, 3);

    ctx.fillStyle = '#b5ada0';
    for (let dx = 214; dx < 426; dx += 4) {
      ctx.fillRect(dx, 92, 2, 2);
    }
  }

  // Физические корпуса прожекторов и настенных бра (днём видны выключенными)
  _drawLightFixtures(ctx) {
    // 1. Мини-прожекторы на полке внутри вписанного фронтона
    for (let fx = 240; fx <= 400; fx += 16) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(fx - 1, 91, 3, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(fx, 91, 1, 1);
    }

    // Светодиодные шины вдоль фриза, боковых выступов ризалита, крыльев и павильонов
    ctx.fillStyle = '#525a66';
    ctx.fillRect(211, 93, 218, 1);
    ctx.fillRect(212, 108, 216, 1);
    ctx.fillRect(RISALIT_X1, 99, PORTICO_X1 - RISALIT_X1, 1);
    ctx.fillRect(PORTICO_X2, 99, RISALIT_X2 - PORTICO_X2, 1);
    ctx.fillRect(LEFT_PAV_X1, 89, 54, 1);
    ctx.fillRect(RIGHT_PAV_X1, 89, 54, 1);
    ctx.fillRect(LEFT_PAV_X1, 105, 54, 1);
    ctx.fillRect(RIGHT_PAV_X1, 105, 54, 1);
    ctx.fillRect(LEFT_PAV_X2, 103, RISALIT_X1 - LEFT_PAV_X2, 1);
    ctx.fillRect(RISALIT_X2, 103, RIGHT_PAV_X1 - RISALIT_X2, 1);

    // 2. Прожекторы у баз 6 парных колонн портика
    for (const cx of COLUMN_XS) {
      for (const ox of [-8, 1]) {
        const sx = cx + ox;
        ctx.fillStyle = '#2b3340';
        ctx.fillRect(sx + 2, 204, 3, 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx + 2, 204, 3, 1);
      }
    }

    // 3. Короткие прожекторы по бокам верхних окон с сандриками на центральном ризалите
    for (const px of [192, 208, 430, 446]) {
      ctx.fillStyle = '#2b3340';
      ctx.fillRect(px, 204, 2, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(px, 204, 2, 1);
    }

    // 4. Прожекторы на пилястрах крыльев и колоннах угловых павильонов
    for (const ux of WING_UPLIGHT_XS) {
      ctx.fillStyle = '#2b3340';
      ctx.fillRect(ux - 1, 204, 3, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ux, 204, 1, 1);
    }

    // 5. Двусторонние настенные бра 1-го этажа центрального блока (вокруг боковых окон и 5 арок)
    const centralSconceXs = [
      192, 208,
      218,
      253, 260,
      295, 302,
      337, 344,
      379, 386,
      420,
      430, 446
    ];
    for (const sx of centralSconceXs) {
      ctx.fillStyle = '#2b3340';
      ctx.fillRect(sx, 238, 2, 5);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx, 238, 2, 1);
      ctx.fillRect(sx, 242, 2, 1);
    }

    // 6. Двусторонние бра на пилястрах 1-го этажа крыльев и угловых павильонов
    for (const wx of WARM_SCONCE_XS) {
      ctx.fillStyle = '#38322c';
      ctx.fillRect(wx, 237, 2, 5);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wx, 237, 2, 1);
      ctx.fillRect(wx, 241, 2, 1);
    }
  }

  _drawNightIllumination(ctx) {
    // 0. Линейная архитектурная подсветка верхней крыши и карниза центрального аттика МЭИ (190..450, y = 39..48)
    const atticW = RISALIT_X2 - RISALIT_X1;
    ctx.fillStyle = 'rgba(219, 234, 254, 0.16)';
    ctx.fillRect(RISALIT_X1 - 2, 37, atticW + 4, 4);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.30)';
    ctx.fillRect(RISALIT_X1 - 2, 41, atticW + 4, 7);
    ctx.fillStyle = '#f8fcff';
    ctx.fillRect(RISALIT_X1 - 1, 41, atticW + 2, 2);
    ctx.fillStyle = '#e0f2fe';
    for (let dx = RISALIT_X1 + 2; dx < RISALIT_X2 - 2; dx += 4) {
      ctx.fillRect(dx, 44, 2, 1);
    }

    // 1. Холодно-белая подсветка вписанного треугольного фронтона, скатов крыши и барельефа
    const peakX = 320, inPeakY = 60, inBaseY = 91, inHalfW = 85;
    for (let y = inPeakY; y <= inBaseY; y++) {
      const t = (y - inPeakY) / (inBaseY - inPeakY);
      const span = Math.round(inHalfW * t);
      const alpha = (0.18 + 0.38 * t * t).toFixed(2);
      ctx.fillStyle = 'rgba(240, 249, 255, ' + alpha + ')';
      ctx.fillRect(peakX - span, y, span * 2 + 1, 1);
    }
    // Акцентное свечение на центральном барельефе-медальоне фронтона
    ctx.fillStyle = 'rgba(248, 252, 255, 0.34)';
    ctx.fillRect(peakX - 18, 69, 37, 15);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(peakX - 10, 72, 21, 9);

    // Яркая контурная подсветка обоих скатов крыши фронтона (как на реальных ночных фото МЭИ)
    this._drawPixelLine(ctx, 210, 92, 320, 51, 'rgba(186, 230, 253, 0.38)', 2);
    this._drawPixelLine(ctx, 320, 51, 430, 92, 'rgba(186, 230, 253, 0.38)', 2);
    this._drawPixelLine(ctx, 211, 93, 320, 53, '#f8fcff', 1);
    this._drawPixelLine(ctx, 320, 53, 429, 93, '#f8fcff', 1);
    this._drawPixelLine(ctx, 212, 94, 320, 54, 'rgba(240, 249, 255, 0.78)', 1);
    this._drawPixelLine(ctx, 320, 54, 428, 94, 'rgba(240, 249, 255, 0.78)', 1);

    ctx.fillStyle = 'rgba(186, 230, 253, 0.32)';
    ctx.fillRect(211, 91, 218, 19);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(211, 93, 218, 2);
    ctx.fillStyle = '#f0f9ff';
    ctx.fillRect(212, 107, 216, 2);

    // Подсветка карнизов с зубчиками на боковых выступах ризалита (190..212 и 428..450)
    ctx.fillStyle = 'rgba(186, 230, 253, 0.36)';
    ctx.fillRect(RISALIT_X1, 96, PORTICO_X1 - RISALIT_X1, 10);
    ctx.fillRect(PORTICO_X2, 96, RISALIT_X2 - PORTICO_X2, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(RISALIT_X1, 98, PORTICO_X1 - RISALIT_X1, 2);
    ctx.fillRect(PORTICO_X2, 98, RISALIT_X2 - PORTICO_X2, 2);

    // 2. Яркая светодиодная подсветка всей кромки крыши и зубчатого карниза обоих крыльев и угловых павильонов
    ctx.fillStyle = 'rgba(219, 234, 254, 0.22)';
    ctx.fillRect(LEFT_PAV_X1 - 1, 84, 56, 5);
    ctx.fillRect(RIGHT_PAV_X1 - 1, 84, 56, 5);
    ctx.fillRect(LEFT_PAV_X2, 98, RISALIT_X1 - LEFT_PAV_X2, 5);
    ctx.fillRect(RISALIT_X2, 98, RIGHT_PAV_X1 - RISALIT_X2, 5);

    ctx.fillStyle = 'rgba(186, 230, 253, 0.36)';
    ctx.fillRect(LEFT_PAV_X1, 88, 54, 6);
    ctx.fillRect(RIGHT_PAV_X1, 88, 54, 6);
    ctx.fillRect(LEFT_PAV_X1, 102, RISALIT_X1 - LEFT_PAV_X1, 9);
    ctx.fillRect(RISALIT_X2, 102, RIGHT_PAV_X2 - RISALIT_X2, 9);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(LEFT_PAV_X1, 88, 54, 2);
    ctx.fillRect(RIGHT_PAV_X1, 88, 54, 2);
    ctx.fillRect(LEFT_PAV_X1, 104, 54, 2);
    ctx.fillRect(RIGHT_PAV_X1, 104, 54, 2);
    ctx.fillRect(LEFT_PAV_X2, 102, RISALIT_X1 - LEFT_PAV_X2, 2);
    ctx.fillRect(RISALIT_X2, 102, RIGHT_PAV_X1 - RISALIT_X2, 2);
    // Ритмичные подсвеченные зубчики (дентикулы) вдоль всей кромки крыши обоих крыльев
    ctx.fillStyle = '#e0f2fe';
    for (let dx = LEFT_PAV_X1 + 2; dx < RISALIT_X1 - 1; dx += 3) {
      const dy = dx < LEFT_PAV_X2 ? 90 : 104;
      ctx.fillRect(dx, dy, 1, 2);
    }
    for (let dx = RISALIT_X2 + 1; dx < RIGHT_PAV_X2 - 1; dx += 3) {
      const dy = dx >= RIGHT_PAV_X1 ? 90 : 104;
      ctx.fillRect(dx, dy, 1, 2);
    }

    // 3. Лучи прожекторов на 6 парных колоннах портика
    for (const cx of COLUMN_XS) {
      for (const ox of [-8, 1]) {
        const sx = cx + ox;
        ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
        ctx.fillRect(sx, 111, 7, 93);
        ctx.fillStyle = 'rgba(240, 249, 255, 0.25)';
        ctx.fillRect(sx, 154, 7, 50);
        ctx.fillStyle = 'rgba(240, 249, 255, 0.38)';
        ctx.fillRect(sx - 1, 184, 9, 20);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(sx - 1, 110, 9, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + 1, 203, 5, 2);
      }
    }

    // Аккуратные лучи по бокам верхних окон с сандриками (внутри пилонов 190..212 и 428..450)
    for (const px of [192, 208, 430, 446]) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
      ctx.fillRect(px - 1, 146, 4, 58);
      ctx.fillStyle = 'rgba(240, 249, 255, 0.28)';
      ctx.fillRect(px - 1, 174, 4, 30);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(px - 1, 192, 4, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px, 203, 2, 2);
    }

    // Лучи на пилястрах крыльев и колоннах угловых павильонов
    for (const ux of WING_UPLIGHT_XS) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.18)';
      ctx.fillRect(ux - 2, 110, 5, 94);
      ctx.fillStyle = 'rgba(240, 249, 255, 0.26)';
      ctx.fillRect(ux - 2, 162, 5, 42);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(ux - 3, 190, 7, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ux - 1, 203, 3, 2);
    }

    // 4. Холодно-белые лучи вверх-вниз на всём 1-м этаже центрального ризалита (190..450)
    const centralSconceXs = [
      192, 208,
      218,
      253, 260,
      295, 302,
      337, 344,
      379, 386,
      420,
      430, 446
    ];
    for (const sx of centralSconceXs) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
      ctx.fillRect(sx - 2, 221, 6, 17);
      ctx.fillRect(sx - 2, 243, 6, 16);
      ctx.fillStyle = 'rgba(240, 249, 255, 0.45)';
      ctx.fillRect(sx - 1, 225, 4, 13);
      ctx.fillRect(sx - 1, 243, 4, 13);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx, 237, 2, 2);
      ctx.fillRect(sx, 242, 2, 2);
    }

    ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
    ctx.fillRect(RISALIT_X1, 261, RISALIT_X2 - RISALIT_X1, 9);

    // 5. Тёплые золотистые лучи вверх-вниз на 1-м этаже боковых крыльев и павильонов
    for (const wx of WARM_SCONCE_XS) {
      ctx.fillStyle = 'rgba(255, 196, 105, 0.22)';
      ctx.fillRect(wx - 2, 222, 6, 15);
      ctx.fillRect(wx - 2, 242, 6, 16);
      ctx.fillStyle = 'rgba(254, 215, 130, 0.44)';
      ctx.fillRect(wx - 1, 227, 4, 10);
      ctx.fillRect(wx - 1, 242, 4, 11);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(wx, 236, 2, 2);
      ctx.fillRect(wx, 241, 2, 2);
    }

    if (this.isRain) {
      for (const cx of COLUMN_XS) {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.11)';
        ctx.fillRect(cx - 8, 271, 16, 19);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.07)';
        ctx.fillRect(cx - 6, 295, 12, 16);
      }
    }
  }

  _drawPrecipitation(ctx) {
    const vw = this.viewW;
    const vh = this.viewH;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, vw, vh);
    ctx.clip();

    // Вспышка молнии в грозу (мягкое небесное зарево, без резкого стробоскопа)
    if (this.lightningFlash > 0) {
      const a = Math.min(0.42, this.lightningFlash * 0.45);
      ctx.fillStyle = `rgba(214, 234, 255, ${a.toFixed(3)})`;
      ctx.fillRect(0, 0, vw, vh);
    }

    if (this.isBlizzard) {
      // Настоящая косая метель: быстрый уверенный снос по ветру, редкая плавная смена направления (45–80 с) и умеренная плотность без пестрения
      const windPos = this.blizzardWindPos || 0;
      const windSign = (this.blizzardWindCurr || 1) >= 0 ? 1 : -1;
      const hazeAlpha = (this.isNight ? 0.075 : 0.095) + 0.015 * Math.sin(this.time * 0.22);
      ctx.fillStyle = this.isNight
        ? `rgba(176, 202, 232, ${hazeAlpha.toFixed(3)})`
        : `rgba(226, 238, 252, ${hazeAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, vw, vh);

      // Дальний быстрый поток косых снежных штрихов
      ctx.fillStyle = this.isNight ? 'rgba(202, 222, 246, 0.58)' : 'rgba(242, 249, 255, 0.68)';
      const farCount = Math.min(this.weatherDrops.length, 155);
      for (let i = 0; i < farCount; i++) {
        const d = this.weatherDrops[i];
        const vy = d.speed * 2.05;
        const vx = vy * 1.48;
        const sy = (d.y + this.time * vy) % (vh + 10) - 5;
        const sx = ((d.x - windPos * vx + Math.sin(this.time * 0.9 + d.phase) * 2.5) % vw + vw) % vw;
        const ix = Math.round(sx);
        const iy = Math.round(sy);
        if (i % 3 === 0) {
          ctx.fillRect(ix, iy, 3, 1);
        } else {
          ctx.fillRect(ix, iy, 2, 1);
        }
      }

      // Ближний слой резвых хлопьев и ветровых полос (разреженный, чтобы не рябило в глазах)
      ctx.fillStyle = this.isNight ? 'rgba(230, 244, 255, 0.78)' : 'rgba(255, 255, 255, 0.88)';
      const nearCount = Math.min(this.weatherDrops.length, 92);
      for (let i = 0; i < nearCount; i++) {
        const d = this.weatherDrops[i];
        const vy = d.speed * 2.55;
        const vx = vy * 1.58;
        const sy = (d.y * 1.37 + 41 + this.time * vy) % (vh + 12) - 6;
        const sx = ((d.x * 1.29 + 113 - windPos * vx + Math.cos(this.time * 1.0 + d.phase) * 3) % vw + vw) % vw;
        const ix = Math.round(sx);
        const iy = Math.round(sy);
        if (i % 5 === 0) {
          ctx.fillRect(ix, iy, 2, 1);
          ctx.fillRect(ix - windSign, iy + 1, 2, 1);
        } else if (i % 2 === 0) {
          ctx.fillRect(ix, iy, 3, 1);
        } else {
          ctx.fillRect(ix, iy, 2, 1);
        }
      }

      // Быстрая низовая позёмка (снежные языки, стелющиеся над дорогой и тротуарами)
      ctx.fillStyle = this.isNight ? 'rgba(208, 226, 248, 0.20)' : 'rgba(255, 255, 255, 0.29)';
      const groundTop = this.padY + 266;
      const groundSpan = Math.max(40, 92 + this.padBot);
      for (let i = 0; i < 16; i++) {
        const spd = 72 + (i % 5) * 15;
        const len = 10 + (i % 4) * 5;
        const gx = (((i * 97 - windPos * spd) % (vw + len)) + vw + len) % (vw + len) - len;
        const gy = groundTop + ((i * 29) % groundSpan) + Math.round(Math.sin(this.time * 1.4 + i) * 0.8);
        ctx.fillRect(Math.round(gx), Math.round(gy), len, 1);
      }
    } else if (this.isSnow) {
      ctx.fillStyle = this.isNight ? 'rgba(226, 238, 255, 0.80)' : 'rgba(255, 255, 255, 0.90)';
      for (let i = 0; i < this.weatherDrops.length; i++) {
        const d = this.weatherDrops[i];
        const sy = (d.y + this.time * d.speed) % (vh + 8) - 4;
        const sx = (d.x + Math.sin(this.time * 1.6 + d.phase) * 6 + vw) % vw;
        const sz = (i % 6 === 0) ? 2 : 1;
        ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
      }
    } else if (this.isRain) {
      const isStorm = this.isStorm;
      const dropCount = isStorm ? this.weatherDrops.length : Math.min(this.weatherDrops.length, 155);
      const spdMult = isStorm ? 17.5 : 13;
      const slant = isStorm ? 0.28 : 0.18;
      ctx.fillStyle = isStorm
        ? (this.isNight ? 'rgba(168, 206, 248, 0.56)' : 'rgba(218, 238, 255, 0.66)')
        : (this.isNight ? 'rgba(148, 190, 235, 0.45)' : 'rgba(205, 230, 255, 0.58)');
      for (let i = 0; i < dropCount; i++) {
        const d = this.weatherDrops[i];
        const rainSpd = d.speed * spdMult;
        const sy = (d.y + this.time * rainSpd) % (vh + 12) - 6;
        const sx = ((d.x - this.time * rainSpd * slant) % vw + vw) % vw;
        const ix = Math.round(sx);
        const iy = Math.round(sy);
        ctx.fillRect(ix, iy, 1, 3);
        ctx.fillRect(ix - 1, iy + 3, 1, isStorm ? 4 : 3);
      }

      const splashCount = isStorm ? 64 : 44;
      ctx.fillStyle = this.isNight ? 'rgba(186, 220, 255, 0.42)' : 'rgba(235, 246, 255, 0.62)';
      for (let i = 0; i < splashCount; i++) {
        const prog = (this.time * 2.8 + i * 0.29) % 1;
        if (prog > 0.45) continue;
        const rx = (i * 73 + Math.floor(this.time * 2.8 + i * 0.29) * 41) % (vw - 12) + 6;
        const ry = this.padY + 270 + ((i * 31) % (86 + this.padBot));
        if (prog < 0.2) {
          ctx.fillRect(rx, ry, 2, 1);
        } else {
          ctx.fillRect(rx - 1, ry, 1, 1);
          ctx.fillRect(rx + 2, ry, 1, 1);
        }
      }
    }

    ctx.restore();
  }

  _drawFog(ctx) {
    const vw = this.viewW;
    const vh = this.viewH;
    const isNight = this.isNight;
    const fogRgb = isNight ? '152, 178, 212' : '226, 235, 244';

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, vw, vh);
    ctx.clip();

    // 1. Плавная однородная по ширине пелена тумана (без вертикальных стыков по краям экрана)
    const bands = [
      { y1: 0,               y2: this.padY + 75,  a: isNight ? 0.14 : 0.22 },
      { y1: this.padY + 75,  y2: this.padY + 135, a: isNight ? 0.17 : 0.26 },
      { y1: this.padY + 135, y2: this.padY + 195, a: isNight ? 0.20 : 0.29 },
      { y1: this.padY + 195, y2: this.padY + 245, a: isNight ? 0.22 : 0.32 },
      { y1: this.padY + 245, y2: this.padY + 275, a: isNight ? 0.18 : 0.26 },
      { y1: this.padY + 275, y2: this.padY + 305, a: isNight ? 0.14 : 0.20 },
      { y1: this.padY + 305, y2: this.padY + 335, a: isNight ? 0.10 : 0.14 },
      { y1: this.padY + 335, y2: vh,              a: isNight ? 0.07 : 0.10 }
    ];
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      const y1 = Math.max(0, Math.round(b.y1));
      const y2 = Math.min(vh, Math.round(b.y2));
      if (y2 <= y1) continue;
      ctx.fillStyle = `rgba(${fogRgb}, ${b.a.toFixed(3)})`;
      ctx.fillRect(0, y1, vw, y2 - y1);
    }

    // 2. Медленно плывущие слоистые «клубы» тумана в пиксель-арт стиле
    const wispCount = 15;
    for (let i = 0; i < wispCount; i++) {
      const w = 96 + (i % 5) * 32;
      const h = 8 + (i % 4) * 4;
      const spd = 3.8 + (i % 4) * 1.9;
      const dir = (i % 3 === 0) ? -1 : 1;
      const span = vw + w + 40;
      const rawX = i * 137 + this.time * spd * dir;
      const wx = Math.round(((rawX % span) + span) % span - w - 20);
      const baseY = this.padY + 95 + ((i * 23) % (235 + Math.min(40, this.padBot)));
      const wy = Math.round(baseY + Math.sin(this.time * 0.35 + i * 1.1) * 3);
      const a = (isNight ? 0.065 : 0.105) + (i % 3) * (isNight ? 0.015 : 0.025);

      ctx.fillStyle = `rgba(${fogRgb}, ${a.toFixed(3)})`;
      ctx.fillRect(wx + 12, wy, w - 24, h);
      ctx.fillRect(wx, wy + Math.floor(h * 0.3), w, Math.max(2, Math.floor(h * 0.55)));
      ctx.fillStyle = `rgba(${fogRgb}, ${(a * 0.65).toFixed(3)})`;
      ctx.fillRect(wx + 24, wy - 2, Math.max(16, w - 48), 2);
      ctx.fillRect(wx + 18, wy + h, Math.max(16, w - 36), 2);
    }

    // 3. Ночью — мягкое тёплое туманное свечение вокруг уличных фонарей площади
    if (isNight) {
      const lamps = this.padX > 100 ? STREETLAMPS_X.concat(ULTRAWIDE_LAMPS_X) : STREETLAMPS_X;
      for (let i = 0; i < lamps.length; i++) {
        const lx = Math.round(this.padX + lamps[i]);
        const ly = Math.round(this.padY + 258);
        ctx.fillStyle = 'rgba(255, 224, 160, 0.08)';
        ctx.fillRect(lx - 14, ly - 10, 28, 22);
        ctx.fillStyle = 'rgba(255, 234, 186, 0.09)';
        ctx.fillRect(lx - 8, ly - 6, 16, 13);
      }
    }

    ctx.restore();
  }

  _drawClouds(ctx) {
    const density = this.getCloudDensity();
    const visibleCount = Math.round(this.clouds.length * density);
    if (visibleCount <= 0) return;

    const isStorm = this.isStorm;
    const isBlizzard = this.isBlizzard;
    const isFog = this.isFog;
    const isOver = this.isOvercast;
    for (let i = 0; i < this.clouds.length; i++) {
      const cl = this.clouds[i];
      const order = cl.revealOrder !== undefined ? cl.revealOrder : i;
      if (order >= visibleCount) continue;
      const x = Math.round(cl.x);
      const y = Math.round(cl.y);
      let mainCol, shadeCol;
      if (this.isNight) {
        if (isStorm) {
          mainCol  = cl.layer === 1 ? '#182030' : '#111724';
          shadeCol = '#0a0e18';
        } else if (isFog) {
          mainCol  = cl.layer === 1 ? '#31425c' : '#26354c';
          shadeCol = '#1e2a3d';
        } else if (isBlizzard) {
          mainCol  = cl.layer === 1 ? '#364866' : '#2a3952';
          shadeCol = '#1e2a3f';
        } else {
          mainCol  = isOver ? '#222b3d' : (cl.layer === 1 ? '#293856' : '#1f2c46');
          shadeCol = '#141c2e';
        }
      } else if (isStorm) {
        mainCol  = cl.layer === 1 ? '#6e7f96' : '#58687d';
        shadeCol = '#404e61';
      } else if (isFog) {
        mainCol  = cl.layer === 1 ? '#d4e1ed' : '#c3d3e2';
        shadeCol = '#aec0d2';
      } else if (isBlizzard) {
        mainCol  = cl.layer === 1 ? '#d7e4f2' : '#c0d1e3';
        shadeCol = '#9eb3ca';
      } else if (isOver) {
        mainCol  = cl.layer === 1 ? '#b8c7d9' : '#9fb1c7';
        shadeCol = '#7f93ab';
      } else {
        mainCol  = cl.layer === 1 ? '#ffffff' : '#dceeff';
        shadeCol = cl.layer === 1 ? '#cbe3fa' : '#b2d5f5';
      }

      ctx.fillStyle = shadeCol;
      ctx.fillRect(x + 2, y + cl.h - 4, cl.w - 4, 4);
      ctx.fillRect(x, y + cl.h - 6, cl.w, 3);

      ctx.fillStyle = mainCol;
      ctx.fillRect(x + 2, y + cl.h - 8, cl.w - 4, 5);
      ctx.fillRect(x + 7, y + 2, Math.round(cl.w * 0.34), cl.h - 6);
      ctx.fillRect(x + Math.round(cl.w * 0.28), y, Math.round(cl.w * 0.38), cl.h - 4);
      ctx.fillRect(x + Math.round(cl.w * 0.56), y + 3, Math.round(cl.w * 0.3), cl.h - 7);
    }
  }

  // Перспективный скос краёв центральной площади (расширяется к зрителю: 182->174 слева и 458->466 справа)
  _getInnerLeftLawnX2(y) {
    const t = Math.max(0, Math.min(1, (y - 270) / 19));
    return Math.round(182 - t * 8);
  }

  _getInnerRightLawnX1(y) {
    const t = Math.max(0, Math.min(1, (y - 270) / 19));
    return Math.round(458 + t * 8);
  }

  _drawPedestalAndPlaza(ctx) {
    const isNight = this.isNight;
    const isWinter = this.season === 'winter';
    const isSummer = this.season === 'summer';
    const isSpring = this.season === 'spring';
    const isAutumn = this.season === 'autumn';
    const isWet = this.isRain;

    const rw = RISALIT_X2 - RISALIT_X1;
    ctx.fillStyle = isWinter ? '#f5f8fc' : '#dcd6c8';
    ctx.fillRect(RISALIT_X1, TERRACE_TOP_Y, rw, 3);
    ctx.fillStyle = isNight ? '#9e988c' : '#e5dfd2';
    ctx.fillRect(RISALIT_X1, TERRACE_TOP_Y + 3, rw, 8);
    ctx.fillStyle = isNight ? '#706b62' : '#b5ada0';
    ctx.fillRect(RISALIT_X1, TERRACE_TOP_Y + 11, rw, 3);

    ctx.fillStyle = isNight ? '#8f8a7e' : '#dfd9cb';
    ctx.fillRect(RISALIT_X1, 220, rw, 40);
    ctx.fillStyle = isNight ? '#706c62' : '#bfb8a8';
    for (let row = 0, ry = 225; ry < 260; ry += 6, row++) {
      ctx.fillRect(RISALIT_X1, ry, rw, 1);
      const shift = (row % 2) * 7;
      for (let rx = RISALIT_X1 + 4 + shift; rx < RISALIT_X2 - 2; rx += 14) {
        ctx.fillRect(rx, ry - 5, 1, 5);
      }
    }

    ctx.fillStyle = '#4a352d';
    ctx.fillRect(RISALIT_X1, 260, rw, 5);

    const sLit = this.sideRisalitLit || [true, true, true, false];
    this._drawAuditoriumWindow(ctx, 197, 228, 8, 18, sLit[2]);
    this._drawAuditoriumWindow(ctx, 435, 228, 8, 18, sLit[3]);

    for (const ax of ARCH_XS) {
      ctx.fillStyle = isNight ? '#a39d90' : '#ebe5d8';
      ctx.fillRect(ax - 12, 227, 24, 5);
      ctx.fillStyle = isNight ? '#757066' : '#b5ada0';
      ctx.fillRect(ax - 7, 227, 1, 4);
      ctx.fillRect(ax, 226, 1, 5);
      ctx.fillRect(ax + 7, 227, 1, 4);

      ctx.fillStyle = '#6e3623';
      ctx.fillRect(ax - 11, 231, 22, 33);
      ctx.fillRect(ax - 9, 229, 18, 3);

      ctx.fillStyle = '#140f0e';
      ctx.fillRect(ax - 9, 232, 18, 32);
      ctx.fillRect(ax - 7, 230, 14, 3);
      ctx.fillStyle = '#241815';
      ctx.fillRect(ax - 9, 233, 2, 31);
      ctx.fillRect(ax + 7, 233, 2, 31);
    }

    const px = Math.max(0, this.padX) + 8;
    const totalW = W + px * 2;

    let plazaCol;
    if (isWinter) {
      plazaCol = isNight ? '#5c6675' : '#d5e0ec';
    } else if (isWet) {
      plazaCol = isNight ? '#3e4652' : '#7e8794';
    } else {
      plazaCol = isNight ? '#525863' : '#9da6b2';
    }
    ctx.fillStyle = plazaCol;
    ctx.fillRect(-px, 265, totalW, 28);

    const curbTopCol  = isNight ? '#64748b' : '#b4bcc8';
    const curbFaceCol = isNight ? '#3f4756' : '#78808c';
    const curbSideCol = isNight ? '#525c6b' : '#949ca8';

    let lawnCol;
    if (isWinter) lawnCol = isNight ? '#75869c' : '#eef5fc';
    else if (isSpring) lawnCol = isNight ? '#2e6334' : '#56a84b';
    else if (isSummer) lawnCol = isNight ? '#245229' : '#3f8542';
    else lawnCol = isNight ? '#475227' : '#6e803b';

    const outerLeftW = OUTER_LEFT_LAWN_X2 + px;
    const outerRightW = (W + px) - OUTER_RIGHT_LAWN_X1;

    // 1. Тротуары перед соседними домами (фото 9, 11, 12):
    // Слева (перед ЖК «Лефортово Парк»): широкий плиточный тротуар у магазинов (y=265..277), узкий газон (y=279..284) и тротуар вдоль дороги
    // Справа (перед домом № 19): широкий мощёный тротуар прямо перед фасадом и витринами (y=265..288)
    const walkLightCol = isWinter
      ? (isNight ? '#6b7788' : '#dde7f3')
      : (isWet ? (isNight ? '#46505e' : '#858e9c') : (isNight ? '#5f6875' : '#aeb7c4'));
    const walkSeamCol = isWinter
      ? (isNight ? '#556070' : '#c3d0df')
      : (isNight ? '#474f5c' : '#8b94a2');

    if (outerLeftW > 0) {
      // Ровный тротуар у магазинов ЖК (y=265..277, без сетки-клеток)
      ctx.fillStyle = walkLightCol;
      ctx.fillRect(-px, 265, outerLeftW, 13);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fillRect(-px, 265, outerLeftW, 1);
      // Бордюр + узкая полоска газона перед дорогой (y=278..284)
      ctx.fillStyle = curbTopCol;
      ctx.fillRect(-px, 278, outerLeftW, 1);
      ctx.fillStyle = lawnCol;
      ctx.fillRect(-px, 279, outerLeftW, 5);
      ctx.fillStyle = curbFaceCol;
      ctx.fillRect(-px, 284, outerLeftW, 1);
    }

    if (outerRightW > 0) {
      // Одноцветный ровный тротуар перед домом № 19 (плавно переходит в тротуар вдоль дороги без лишнего бордюра)
      ctx.fillStyle = plazaCol;
      ctx.fillRect(OUTER_RIGHT_LAWN_X1, 265, outerRightW, 27);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fillRect(OUTER_RIGHT_LAWN_X1, 265, outerRightW, 1);
    }

    // 2. Газоны перед крыльями МЭИ начинаются ниже тротуара под окнами (с y = 272)
    ctx.fillStyle = lawnCol;
    ctx.fillRect(LEFT_LAWN_X1, 272, LEFT_PAV_X1 - LEFT_LAWN_X1, 17);
    ctx.fillRect(RIGHT_PAV_X2, 272, RIGHT_LAWN_X2 - RIGHT_PAV_X2, 17);

    // Внутренние газоны с перспективным диагональным скосом у площади (y = 272..289)
    for (let y = 272; y < 289; y++) {
      const lx2 = this._getInnerLeftLawnX2(y);
      const rx1 = this._getInnerRightLawnX1(y);
      ctx.fillStyle = lawnCol;
      ctx.fillRect(LEFT_LAWN_X1, y, lx2 - LEFT_LAWN_X1, 1);
      ctx.fillRect(rx1, y, RIGHT_LAWN_X2 - rx1, 1);
    }

    // 3. Ровный тротуар прямо под окнами 1-го этажа левого и правого крыльев МЭИ (y = 265..271, без клеток)
    const topLeftLawnX2 = this._getInnerLeftLawnX2(272);
    const topRightLawnX1 = this._getInnerRightLawnX1(272);
    const drawUnderWindowWalk = (wx1, wx2) => {
      const ww = wx2 - wx1;
      if (ww <= 0) return;
      ctx.fillStyle = walkLightCol;
      ctx.fillRect(wx1, 265, ww, 6);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.20)';
      ctx.fillRect(wx1, 265, ww, 1);
      ctx.fillStyle = curbTopCol;
      ctx.fillRect(wx1, 270, ww, 1);
      ctx.fillStyle = curbFaceCol;
      ctx.fillRect(wx1, 271, ww, 1);
    };
    drawUnderWindowWalk(LEFT_LAWN_X1, topLeftLawnX2);
    drawUnderWindowWalk(topRightLawnX1, RIGHT_LAWN_X2);

    const isPointOnLawn = (lx, ly) => {
      if (ly < 272 || ly > 287) return false;
      if (lx < OUTER_LEFT_LAWN_X2 - 2) return ly >= 279 && ly <= 284;
      if (lx > OUTER_RIGHT_LAWN_X1 + 2) return false;
      const inL2 = this._getInnerLeftLawnX2(ly) - 2;
      const inR1 = this._getInnerRightLawnX1(ly) + 2;
      if (lx > LEFT_LAWN_X1 + 2 && lx < inL2 && (ly >= 271 || lx < LEFT_PAV_X1 - 1)) return true;
      if (lx > inR1 && lx < RIGHT_LAWN_X2 - 2 && (ly >= 271 || lx > RIGHT_PAV_X2 + 1)) return true;
      return false;
    };

    // Густой ковёр осенней листвы или весенних полевых цветов (детерминированно без мерцания)
    if (isAutumn) {
      const leafCols = isNight
        ? ['#b45309', '#c2410c', '#991b1b', '#ca8a04']
        : ['#facc15', '#f59e0b', '#ea580c', '#dc2626'];
      const spanW = Math.max(640, totalW);
      const leafCount = Math.round(spanW * 0.28);
      for (let i = 1; i <= leafCount; i++) {
        const h1 = Math.imul(i ^ 0x5bd1e995, 0x27d4eb2d) >>> 0;
        const h2 = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
        const lx = (h1 % (spanW - 8)) - px + 4;
        const ly = 266 + (h2 % 22);
        if (!isPointOnLawn(lx, ly)) continue;
        ctx.fillStyle = leafCols[i & 3];
        ctx.fillRect(lx, ly, (i % 3 === 0) ? 2 : 1, 1);
      }
      // Плотное скопление опавших листьев вокруг стволов деревьев
      const treeList = this.padX > 100 ? LAWN_TREES.concat(ULTRAWIDE_TREES) : LAWN_TREES;
      for (let ti = 0; ti < treeList.length; ti++) {
        const tr = treeList[ti];
        for (let k = 0; k < 10; k++) {
          const ox = ((ti * 13 + k * 7) % 19) - 9;
          const oy = ((ti * 5 + k * 3) % 7) - 3;
          const lx = tr.x + ox;
          const ly = Math.min(287, Math.max(271, tr.y + oy));
          if (!isPointOnLawn(lx, ly)) continue;
          ctx.fillStyle = leafCols[(ti + k) & 3];
          ctx.fillRect(lx, ly, (k & 1) === 0 ? 2 : 1, 1);
        }
      }
      // Отдельные сдутые ветром листья вдоль серых бордюров и по краям площади
      for (let i = 0; i < 34; i++) {
        const h = Math.imul((i + 17) ^ 0x7f4a7c15, 0x165667b1) >>> 0;
        const lx = (h % (spanW - 16)) - px + 8;
        const ly = (i % 3 === 0) ? (271 + (h % 17)) : (289 + (i & 1));
        if (ly < 289 && (lx < 176 || lx > 464)) continue;
        if (ly < 289 && lx > 210 && lx < 430) continue;
        ctx.fillStyle = leafCols[(i + 1) & 3];
        ctx.fillRect(lx, ly, 1, 1);
      }
    } else if (isSpring) {
      const flowerCols = ['#facc15', '#fef08a', '#ffffff', '#f472b6', '#fbcfe8', '#c4b5fd'];
      const stemCol = isNight ? '#1e4620' : '#2e7d32';
      const spanW = Math.max(640, totalW);
      const flowerCount = Math.round(spanW * 0.20);
      for (let i = 1; i <= flowerCount; i++) {
        const h1 = Math.imul(i ^ 0x85ebca6b, 0xc2b2ae35) >>> 0;
        const h2 = Math.imul(i ^ 0x27d4eb2d, 0x9e3779b9) >>> 0;
        const fx = (h1 % (spanW - 8)) - px + 4;
        const fy = 267 + (h2 % 20);
        if (!isPointOnLawn(fx, fy)) continue;
        ctx.fillStyle = stemCol;
        ctx.fillRect(fx, fy + 1, 1, 1);
        ctx.fillStyle = flowerCols[i % flowerCols.length];
        ctx.fillRect(fx, fy, (i % 5 === 0) ? 2 : 1, 1);
      }
    }

    // Передняя кромка серых каменных бордюров вдоль главного тротуара (y = 288..289)
    const botLeftX2 = this._getInnerLeftLawnX2(289);
    const botRightX1 = this._getInnerRightLawnX1(289);

    ctx.fillStyle = curbTopCol;
    if (outerLeftW > 0) ctx.fillRect(-px, 288, outerLeftW, 1);
    ctx.fillRect(LEFT_LAWN_X1, 288, botLeftX2 - LEFT_LAWN_X1, 1);
    ctx.fillRect(botRightX1, 288, RIGHT_LAWN_X2 - botRightX1, 1);

    ctx.fillStyle = curbFaceCol;
    if (outerLeftW > 0) ctx.fillRect(-px, 289, outerLeftW, 1);
    ctx.fillRect(LEFT_LAWN_X1, 289, botLeftX2 - LEFT_LAWN_X1, 1);
    ctx.fillRect(botRightX1, 289, RIGHT_LAWN_X2 - botRightX1, 1);

    // Диагональные боковые бордюры центральной площади
    for (let y = 270; y <= 289; y++) {
      const lx2 = this._getInnerLeftLawnX2(y);
      const rx1 = this._getInnerRightLawnX1(y);
      ctx.fillStyle = curbTopCol;
      ctx.fillRect(lx2 - 1, y, 1, 1);
      ctx.fillRect(rx1, y, 1, 1);
      ctx.fillStyle = curbSideCol;
      ctx.fillRect(lx2, y, 1, 1);
      ctx.fillRect(rx1 - 1, y, 1, 1);
    }

    if (isWet) {
      ctx.fillStyle = isNight ? 'rgba(148, 197, 255, 0.12)' : 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(226, 274, 48, 3);
      ctx.fillRect(306, 281, 58, 3);
      ctx.fillRect(378, 275, 40, 2);
    }

    const lGap1 = LEFT_SIDE_ROAD_CX - 12, lGap2 = LEFT_SIDE_ROAD_CX + 12;
    const rGap1 = RIGHT_SIDE_ROAD_CX - 12, rGap2 = RIGHT_SIDE_ROAD_CX + 12;
    for (let bx = -px; bx < W + px; bx++) {
      if ((bx >= lGap1 && bx < lGap2) || (bx >= rGap1 && bx < rGap2)) continue;
      if (bx >= CROSSWALK_X1 - 2 && bx <= CROSSWALK_X2) {
        ctx.fillStyle = '#fde047';
      } else {
        ctx.fillStyle = ((bx >> 3) & 1) === 0 ? '#eab308' : '#334155';
      }
      ctx.fillRect(bx, 292, 1, 2);
    }

    // 2. Верхняя двухполосная автодорога
    ctx.fillStyle = isWet ? '#1b2029' : (isNight ? '#1e2430' : '#2b313d');
    ctx.fillRect(-px, 294, totalW, 19);
    for (let zx = 263; zx < 353; zx += 10) {
      this._drawPixelLine(ctx, zx, 296, zx + 5, 300, '#ca8a04', 1);
      this._drawPixelLine(ctx, zx + 5, 300, zx + 10, 296, '#ca8a04', 1);
    }
    ctx.fillStyle = '#94a3b8';
    for (let dx = -px + 18; dx < W + px - 18; dx += 20) {
      if ((dx > LEFT_SIDE_ROAD_CX - 19 && dx < LEFT_SIDE_ROAD_CX + 15) ||
          (dx > RIGHT_SIDE_ROAD_CX - 19 && dx < RIGHT_SIDE_ROAD_CX + 15)) continue;
      if (dx < CROSSWALK_X1 - 12 || dx > CROSSWALK_X2 + 6) {
        ctx.fillRect(dx, 303, 9, 1);
      }
    }
    ctx.fillRect(-px, 313, totalW, 1);

    // 3. Трамвайное полотно и рельсы
    ctx.fillStyle = isWet ? '#3a414e' : (isNight ? '#3d4452' : '#565e6b');
    ctx.fillRect(-px, 314, totalW, 27);
    ctx.fillStyle = isWet ? '#454d5c' : (isNight ? '#495161' : '#646d7c');
    ctx.fillRect(-px, 326, totalW, 2);

    ctx.fillStyle = isNight ? '#2e3440' : '#434a56';
    for (let sx = -180; sx < W + px; sx += 12) {
      if (sx < -px) continue;
      ctx.fillRect(sx, 315, 1, 10);
      ctx.fillRect(sx + 6, 329, 1, 11);
    }

    for (const ry of [317, 322, 331, 337]) {
      ctx.fillStyle = '#1f2430';
      ctx.fillRect(-px, ry + 1, totalW, 1);
      ctx.fillStyle = '#d8e0ea';
      ctx.fillRect(-px, ry, totalW, 1);
    }

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-px, 341, totalW, 1);

    // 4. Нижняя двухполосная автодорога
    ctx.fillStyle = isWet ? '#171c24' : (isNight ? '#1a202b' : '#272d38');
    ctx.fillRect(-px, 342, totalW, 18);
    for (let zx = 263; zx < 353; zx += 10) {
      this._drawPixelLine(ctx, zx, 358, zx + 5, 354, '#ca8a04', 1);
      this._drawPixelLine(ctx, zx + 5, 354, zx + 10, 358, '#ca8a04', 1);
    }
    ctx.fillStyle = '#94a3b8';
    for (let dx = -px + 14; dx < W + px - 14; dx += 20) {
      if (dx > BOT_SIDE_ROAD_CX - BOT_ROAD_HALF_W - 8 && dx < BOT_SIDE_ROAD_CX + BOT_ROAD_HALF_W + 4) continue;
      if (dx < CROSSWALK_X1 - 12 || dx > CROSSWALK_X2 + 6) {
        ctx.fillRect(dx, 350, 9, 1);
      }
    }

    // 5. Главный пешеходный переход («зебра») и стоп-линии
    const cwWidth = CROSSWALK_X2 - CROSSWALK_X1;
    for (let zy = 296; zy <= 356; zy += 6) {
      const onRails = (zy >= 315 && zy <= 339);
      ctx.fillStyle = onRails ? '#e2e8f0' : '#f8fafc';
      ctx.fillRect(CROSSWALK_X1, zy, cwWidth, 3);
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(CROSSWALK_X2 + 5, 295, 2, 17);
    ctx.fillRect(CROSSWALK_X1 - 7, 343, 2, 16);

    ctx.fillStyle = 'rgba(203, 213, 225, 0.34)';
    if (lGap1 > -px) ctx.fillRect(-px, 293, lGap1 + px, 1);
    ctx.fillRect(lGap2, 293, rGap1 - lGap2, 1);
    if (W + px > rGap2) ctx.fillRect(rGap2, 293, (W + px) - rGap2, 1);

    // 6. Нижний тротуар противоположной стороны Красноказарменной улицы и 1-й Краснокурсантский пр-д
    if (this.padBot > 0) {
      const botH = this.padBot;
      const bGap1 = BOT_SIDE_ROAD_CX - BOT_ROAD_HALF_W;
      const bGap2 = BOT_SIDE_ROAD_CX + BOT_ROAD_HALF_W;

      // Полосатый жёлто-серый бордюр вдоль нижнего края дороги (y = 360..361), с разрывом под нижнюю дорогу
      for (let bx = -px; bx < W + px; bx++) {
        if (bx >= bGap1 && bx < bGap2) continue;
        if (bx >= CROSSWALK_X1 - 2 && bx <= CROSSWALK_X2) {
          ctx.fillStyle = '#fde047';
        } else {
          ctx.fillStyle = ((bx >> 3) & 1) === 0 ? '#eab308' : '#334155';
        }
        ctx.fillRect(bx, H, 1, Math.min(2, botH));
      }
      ctx.fillStyle = 'rgba(203, 213, 225, 0.28)';
      if (bGap1 > -px) ctx.fillRect(-px, H, bGap1 + px, 1);
      if (W + px > bGap2) ctx.fillRect(bGap2, H, (W + px) - bGap2, 1);

      // Ровный тротуар без плиток и газона — как сверху (y >= 362)
      if (botH > 2) {
        const walkY = H + 2;
        const walkH = botH - 2;
        ctx.fillStyle = plazaCol;
        ctx.fillRect(-px, walkY, totalW, walkH);

        // Тень от бордюра или снежная кромка зимой
        ctx.fillStyle = isWinter
          ? (isNight ? '#75869c' : '#eef5fc')
          : 'rgba(15, 23, 42, 0.16)';
        ctx.fillRect(-px, walkY, totalW, 1);

        // Тактильная жёлтая полоса у выхода с главного пешеходного перехода
        if (botH >= 5) {
          ctx.fillStyle = isNight ? '#b48a14' : '#eab308';
          ctx.fillRect(CROSSWALK_X1, H + 3, cwWidth, 2);
          ctx.fillStyle = isNight ? '#856510' : '#ca8a04';
          for (let tx = CROSSWALK_X1 + 2; tx < CROSSWALK_X2; tx += 4) {
            ctx.fillRect(tx, H + 3, 1, 2);
          }
        }

        // Осенние листья на нижнем тротуаре
        if (isAutumn) {
          const leafCols = isNight
            ? ['#b45309', '#c2410c', '#991b1b', '#ca8a04']
            : ['#facc15', '#f59e0b', '#ea580c', '#dc2626'];
          const count = Math.round(totalW * 0.08);
          for (let i = 1; i <= count; i++) {
            const h1 = Math.imul(i ^ 0x6b2f1c3d, 0x27d4eb2d) >>> 0;
            const h2 = Math.imul(i ^ 0x4a9e3779, 0x85ebca6b) >>> 0;
            const lx = (h1 % (totalW - 8)) - px + 4;
            const ly = walkY + 1 + (h2 % Math.max(1, walkH - 2));
            if (lx >= bGap1 - 2 && lx <= bGap2 + 2) continue;
            ctx.fillStyle = leafCols[i & 3];
            ctx.fillRect(lx, ly, (i % 3 === 0) ? 2 : 1, 1);
          }
        }

        // Влажный блеск тротуара в дождь
        if (isWet && walkH >= 5) {
          ctx.fillStyle = isNight ? 'rgba(148, 197, 255, 0.11)' : 'rgba(255, 255, 255, 0.15)';
          ctx.fillRect(140, walkY + 3, 44, 2);
          ctx.fillRect(320, walkY + 4, 52, 2);
          ctx.fillRect(495, walkY + 3, 38, 2);
        }
      }

      // 7. Нижняя двухполосная дорога (1-й Краснокурсантский пр-д) строго вертикально вниз под дальней половиной левого крыла
      const botRoadCol = isWet ? '#171c24' : (isNight ? '#1a202b' : '#272d38');
      ctx.fillStyle = botRoadCol;
      ctx.fillRect(bGap1, H, BOT_ROAD_HALF_W * 2, botH);
      if (botH > 2) {
        ctx.fillStyle = curbSideCol;
        ctx.fillRect(bGap1 - 1, H + 2, 1, botH - 2);
        ctx.fillRect(bGap2, H + 2, 1, botH - 2);
      }

      // Пешеходная «зебра» через нижнюю дорогу (y = 363..370 — точно по уровню прохода пешеходов, роверов и самокатов)
      if (botH >= 5) {
        const zH = Math.min(7, botH - 3);
        ctx.fillStyle = isNight ? '#cbd5e1' : '#f8fafc';
        for (let zx = bGap1 + 3; zx <= bGap2 - 4; zx += 5) {
          ctx.fillRect(zx, H + 3, 2, zH);
        }
      }

      // Центральная пунктирная разметка строго вертикально между полосами (ниже зебры)
      if (botH >= 13) {
        ctx.fillStyle = '#94a3b8';
        for (let dy = 12; dy < botH; dy += 7) {
          ctx.fillRect(BOT_SIDE_ROAD_CX, H + dy, 1, Math.min(4, botH - dy));
        }
      }
    }
  }

  _drawTerraceClock(ctx) {
    const clkX = 305, clkY = TERRACE_TOP_Y + 3;
    ctx.fillStyle = '#111827';
    ctx.fillRect(clkX, clkY, 30, 7);
    ctx.fillStyle = '#374151';
    ctx.fillRect(clkX, clkY, 30, 1);

    const secNow = Math.floor(Date.now() / 1000);
    const showTempNow = this.showClockTemp && this.isRealisticMode() && Number.isFinite(this.realTempC) && ((secNow % 10) >= 7);
    const cacheKey = `${secNow}_${this.timeMode}_${this.realUtcOffsetSec ?? 'loc'}_${showTempNow ? Math.round(this.realTempC) : 't'}`;
    if (this._clockCacheKey !== cacheKey) {
      this._clockCacheKey = cacheKey;
      if (showTempNow) {
        const tInt = Math.round(this.realTempC);
        const sign = tInt > 0 ? '+' : (tInt < 0 ? '-' : '');
        this._clockCachedStr = `${sign}${Math.abs(tInt)}°C`;
      } else {
        const d = this.getLocationDate();
        this._clockCachedStr =
          String(d.hours).padStart(2, '0') + ':' +
          String(d.minutes).padStart(2, '0') + ':' +
          String(d.seconds).padStart(2, '0');
      }
    }

    const miniGlyphs = {
      '0': ['111','101','101','101','111'], '1': ['010','110','010','010','111'],
      '2': ['111','001','111','100','111'], '3': ['111','001','111','001','111'],
      '4': ['101','101','111','001','001'], '5': ['111','100','111','001','111'],
      '6': ['111','100','111','101','111'], '7': ['111','001','001','010','010'],
      '8': ['111','101','111','101','111'], '9': ['111','101','111','001','111'],
      '+': ['000','010','111','010','000'], '-': ['000','000','111','000','000'],
      '°': ['11','11','00','00','00'],      'C': ['111','100','100','100','111']
    };
    const tStr = this._clockCachedStr;
    let totalW = 0;
    for (let i = 0; i < tStr.length; i++) {
      const ch = tStr[i];
      if (ch === ':') totalW += 2;
      else if (ch === '°') totalW += 3;
      else totalW += 4;
    }
    if (totalW > 0) totalW -= 1;

    let dcx = showTempNow ? (clkX + Math.floor((30 - totalW) / 2)) : (clkX + 2);
    ctx.fillStyle = '#ff2e2e';
    for (let i = 0; i < tStr.length; i++) {
      const ch = tStr[i];
      if (ch === ':') {
        ctx.fillRect(dcx, clkY + 2, 1, 1);
        ctx.fillRect(dcx, clkY + 4, 1, 1);
        dcx += 2;
      } else {
        const g = miniGlyphs[ch];
        if (!g) continue;
        const gw = g[0].length;
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < gw; c++) {
            if (g[r][c] === '1') ctx.fillRect(dcx + c, clkY + 1 + r, 1, 1);
          }
        }
        dcx += gw + 1;
      }
    }
  }

  _drawWinterGarlandFloorGlow(ctx) {
    const isNight = this.isNight;
    for (let i = 0; i < WINTER_TREE_XS.length; i++) {
      const tx = WINTER_TREE_XS[i];
      const glowPulse = (isNight ? 0.32 : 0.20) + 0.05 * Math.sin(this.time * 4 + i * 1.4);
      ctx.fillStyle = 'rgba(255, 204, 0, ' + glowPulse.toFixed(2) + ')';
      ctx.fillRect(tx - 16, WINTER_TREE_BASE_Y - 3, 32, 6);
    }
    const elkaGlow = (isNight ? 0.36 : 0.20) + 0.05 * Math.sin(this.time * 3.4);
    ctx.fillStyle = 'rgba(255, 165, 36, ' + elkaGlow.toFixed(2) + ')';
    ctx.fillRect(WINTER_ELKA_X - 18, WINTER_ELKA_BASE_Y - 4, 36, 8);
  }

  _pushPlazaTagged(y, type, a = null, b = 0, c = 0) {
    const idx = this._plazaPoolUsed++;
    let slot = this._plazaPool[idx];
    if (!slot) {
      slot = { y: 0, type: 0, a: null, b: 0, c: 0, fn: null };
      this._plazaPool[idx] = slot;
    }
    slot.y = y;
    slot.type = type;
    slot.a = a;
    slot.b = b;
    slot.c = c;
    slot.fn = null;
    this._plazaItems.push(slot);
  }

  _drawPlazaTreesAndPeople(ctx) {
    const items = this._plazaItems;
    items.length = 0;
    this._plazaPoolUsed = 0;
    const isWinter = this.season === 'winter';

    for (let i = 0; i < BLUE_SPRUCES.length; i++) {
      const sp = BLUE_SPRUCES[i];
      this._pushPlazaTagged(sp.y, 3, sp);
    }

    for (let i = 0; i < LAWN_TREES.length; i++) {
      const tr = LAWN_TREES[i];
      this._pushPlazaTagged(tr.y, 4, tr, tr.variant);
    }

    // Зеркальные диагональные ряды флагштоков вдоль скошенного края площади
    const leftPoles = [
      { x: 184, y: 272, flag: 'ru' },
      { x: 182, y: 278, flag: '#2563eb' },
      { x: 179, y: 284, flag: '#dc2626' },
      { x: 177, y: 289, flag: '#eab308' }
    ];
    const rightPoles = [
      { x: 456, y: 272, flag: '#f8fafc' },
      { x: 458, y: 278, flag: '#2563eb' },
      { x: 461, y: 284, flag: '#16a34a' },
      { x: 463, y: 289, flag: '#ea580c' }
    ];
    this._pushFlagpolesAndBenches(ctx, items, leftPoles, 1);
    this._pushFlagpolesAndBenches(ctx, items, rightPoles, -1);

    if (isWinter) {
      for (let i = 0; i < WINTER_TREE_XS.length; i++) {
        this._pushPlazaTagged(WINTER_TREE_BASE_Y, 5, null, WINTER_TREE_XS[i], i);
      }
      this._pushPlazaTagged(WINTER_ELKA_BASE_Y, 16, null, WINTER_ELKA_X, WINTER_ELKA_BASE_Y);
    }

    for (let i = 0; i < STREETLAMPS_X.length; i++) {
      this._pushPlazaTagged(291, 6, null, STREETLAMPS_X[i]);
    }

    if (this.padX > 100) {
      for (let i = 0; i < ULTRAWIDE_SPRUCES.length; i++) {
        const sp = ULTRAWIDE_SPRUCES[i];
        this._pushPlazaTagged(sp.y, 3, sp);
      }
      for (let ui = 0; ui < ULTRAWIDE_TREES.length; ui++) {
        const tr = ULTRAWIDE_TREES[ui];
        this._pushPlazaTagged(tr.y, 4, tr, ui % 4);
      }
      for (let i = 0; i < ULTRAWIDE_LAMPS_X.length; i++) {
        this._pushPlazaTagged(291, 6, null, ULTRAWIDE_LAMPS_X[i]);
      }
    }

    this._pushPlazaTagged(TRAFFIC_LIGHT_BASE_Y, 7);
    this._pushPlazaTagged(291, 8, null, 263, 291);
    const botSignY = this.padBot >= 3 ? 363 : 359;
    this._pushPlazaTagged(botSignY, 8, null, 355, botSignY);

    // Деревья, припаркованные машины и дорожные знаки боковых улиц (с честной Z-сортировкой относительно пешеходов и самокатов)
    if (!this._sideStreetProps) {
      const lxAt = (y) => Math.round(getSideRoadCenterX('left', y));
      const rxAt = (y) => Math.round(getSideRoadCenterX('right', y));
      this._sideStreetProps = [
        { type: 4,  y: 251, a: { x: lxAt(251) - 10, y: 251, scale: 0.36, warmAccent: false }, b: 0 },
        { type: 4,  y: 251, a: { x: lxAt(251) + 9,  y: 251, scale: 0.36, warmAccent: false }, b: 1 },
        { type: 4,  y: 257, a: { x: lxAt(257) - 11, y: 257, scale: 0.45, warmAccent: false }, b: 2 },
        { type: 4,  y: 257, a: { x: lxAt(257) + 10, y: 257, scale: 0.45, warmAccent: false }, b: 3 },
        { type: 17, y: 260, a: { x: lxAt(260) - 4,  y: 260, w: 5, h: 5, c1: '#1e293b', c2: '#64748b' } },
        { type: 4,  y: 266, a: { x: lxAt(266) + 13, y: 266, scale: 0.56, warmAccent: true  }, b: 0 },
        { type: 4,  y: 267, a: { x: lxAt(267) - 14, y: 267, scale: 0.58, warmAccent: false }, b: 1 },
        { type: 17, y: 270, a: { x: lxAt(270) - 5,  y: 270, w: 7, h: 6, c1: '#334155', c2: '#94a3b8' } },
        { type: 4,  y: 279, a: { x: lxAt(279) - 17, y: 279, scale: 0.72, warmAccent: false }, b: 2 },
        { type: 17, y: 281, a: { x: lxAt(281) - 6,  y: 281, w: 9, h: 8, c1: '#e2e8f0', c2: '#ffffff' } },
        { type: 19, y: 289, a: 'noEntry',   b: LEFT_SIDE_ROAD_CX + 14, c: 289 },
        { type: 19, y: 289, a: 'crosswalk', b: LEFT_SIDE_ROAD_CX - 15, c: 289 },

        { type: 4,  y: 251, a: { x: rxAt(251) - 9,  y: 251, scale: 0.36, warmAccent: false }, b: 1 },
        { type: 4,  y: 251, a: { x: rxAt(251) + 10, y: 251, scale: 0.36, warmAccent: false }, b: 2 },
        { type: 4,  y: 257, a: { x: rxAt(257) - 10, y: 257, scale: 0.45, warmAccent: false }, b: 3 },
        { type: 4,  y: 257, a: { x: rxAt(257) + 11, y: 257, scale: 0.45, warmAccent: false }, b: 0 },
        { type: 18, y: 260, a: { x: rxAt(260) + 4,  y: 260, w: 5, h: 5, c1: '#94a3b8', c2: '#e2e8f0' } },
        { type: 4,  y: 266, a: { x: rxAt(266) - 13, y: 266, scale: 0.56, warmAccent: false }, b: 1 },
        { type: 4,  y: 267, a: { x: rxAt(267) + 14, y: 267, scale: 0.58, warmAccent: false }, b: 2 },
        { type: 18, y: 270, a: { x: rxAt(270) + 5,  y: 270, w: 7, h: 6, c1: '#e2e8f0', c2: '#ffffff' } },
        { type: 19, y: 275, a: 'parking',   b: rxAt(275) - 13, c: 275 },
        { type: 18, y: 281, a: { x: rxAt(281) + 6,  y: 281, w: 9, h: 8, c1: '#2563eb', c2: '#60a5fa' } },
        { type: 19, y: 289, a: 'crosswalk', b: RIGHT_SIDE_ROAD_CX - 15, c: 289 },
        { type: 19, y: 289, a: 'crosswalk', b: RIGHT_SIDE_ROAD_CX + 14, c: 289 }
      ];
    }
    for (let i = 0; i < this._sideStreetProps.length; i++) {
      const sp = this._sideStreetProps[i];
      this._pushPlazaTagged(sp.y, sp.type, sp.a, sp.b || 0, sp.c || 0);
    }
    // Знаки пешеходного перехода на углах 1-го Краснокурсантского пр-да (внизу)
    if (this.padBot >= 3) {
      this._pushPlazaTagged(362, 19, 'crosswalk', BOT_SIDE_ROAD_CX - BOT_ROAD_HALF_W - 3, 362);
      this._pushPlazaTagged(362, 19, 'crosswalk', BOT_SIDE_ROAD_CX + BOT_ROAD_HALF_W + 2, 362);
    }

    // Девушка в розовом стоит у левого окна только в рабочее время МЭИ (08:00–22:00) до встречи с ребятами с тележкой
    const rhythmNow = this.getLivingRhythm ? this.getLivingRhythm() : null;
    const allowPinkNow = !rhythmNow || rhythmNow.allowPinkGirl;
    if (!this.pinkGirl.joinedCart && allowPinkNow) {
      this._pushPlazaTagged(this.pinkGirl.y, 9);
    } else if (!this.cartGroup) {
      this.pinkGirl.visible = false;
    }

    // Группа студентов с деревянной грузовой тележкой
    if (this.cartGroup) {
      this._pushCartGroupItems(ctx, items);
    }

    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      this._pushPlazaTagged(car.y, 12, car);
    }

    if (this.sideCars) {
      for (let i = 0; i < this.sideCars.length; i++) {
        const sc = this.sideCars[i];
        this._pushPlazaTagged(sc.y, 15, sc);
      }
    }

    if (this.tram) {
      this._pushPlazaTagged(this.tram.y, 13, this.tram);
    }

    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      this._pushPlazaTagged(p.y, 14, p);
    }

    items.sort((a, b) => a.y - b.y);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.fn) {
        it.fn();
        continue;
      }
      switch (it.type) {
        case 3: this._drawBlueSpruce(ctx, it.a.x, it.a.y, it.a.h); break;
        case 4: this._drawSideLawnTree(ctx, it.a.x, it.a.y, it.a.scale || 1, it.a.warmAccent, it.b); break;
        case 5: this._drawYellowGarlandTree(ctx, it.b, WINTER_TREE_BASE_Y, it.c); break;
        case 6: this._drawStreetlamp(ctx, it.b, 291); break;
        case 7: this._drawTrafficLight(ctx); break;
        case 8: this._drawTransitStopSign(ctx, it.b, it.c); break;
        case 9: this._drawPinkGirl(ctx); break;
        case 12: this._drawCar(ctx, it.a); break;
        case 13: this._drawTram(ctx, it.a); break;
        case 14: {
          const p = it.a;
          if (p.isRover) this._drawYandexRover(ctx, p);
          else if (p.isRider) this._drawRiderPerson(ctx, p);
          else if (p.isLabMember) this._drawLabCartPerson(ctx, p, false);
          else this._drawStudentPerson(ctx, p);
          break;
        }
        case 15: this._drawSideMovingCar(ctx, it.a); break;
        case 16: this._drawWinterNewYearTree(ctx, it.b, it.c); break;
        case 17: this._drawFrontParkedCar(ctx, it.a.x, it.a.y, it.a.w, it.a.h, it.a.c1, it.a.c2); break;
        case 18: this._drawRearParkedCar(ctx, it.a.x, it.a.y, it.a.w, it.a.h, it.a.c1, it.a.c2); break;
        case 19: this._drawRoadSign(ctx, it.b, it.c, it.a); break;
      }
    }
  }

  _pushFlagpolesAndBenches(ctx, items, poles, inwardDir) {
    const sidePhase = inwardDir > 0 ? 0 : 1.1;
    for (let i = 0; i < poles.length; i++) {
      const cur = poles[i];

      if (i < poles.length - 1) {
        const nxt = poles[i + 1];
        items.push({
          y: cur.y + 3,
          fn: () => {
            this._drawPixelLine(ctx, cur.x, cur.y - 1, nxt.x, nxt.y - 1, '#52362b', 2);
            this._drawPixelLine(ctx, cur.x, cur.y - 2, nxt.x, nxt.y - 2, '#b87d46', 2);
            this._drawPixelLine(ctx, cur.x + (inwardDir > 0 ? 1 : 0), cur.y - 2, nxt.x + (inwardDir > 0 ? 1 : 0), nxt.y - 2, '#d9a166', 1);
          }
        });
      }

      items.push({
        y: cur.y,
        fn: () => {
          ctx.fillStyle = '#3b251d';
          ctx.fillRect(cur.x - 1, cur.y - 3, 3, 3);
          ctx.fillStyle = '#634135';
          ctx.fillRect(cur.x - 1, cur.y - 3, 2, 2);

          const poleH = 22;
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(cur.x, cur.y - 3 - poleH, 1, poleH);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(cur.x, cur.y - 4 - poleH, 1, 1);

          const wave = Math.round(Math.sin(this.time * 4.8 + i * 2.25 + sidePhase) * 1.05);
          const fx = cur.x + 1;
          const fy = cur.y - 3 - poleH;
          if (cur.flag === 'ru') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(fx, fy, 3, 2);
            ctx.fillRect(fx + 3, fy + wave, 2, 2);
            ctx.fillStyle = '#2563eb';
            ctx.fillRect(fx, fy + 2, 3, 2);
            ctx.fillRect(fx + 3, fy + 2 + wave, 2, 2);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(fx, fy + 4, 3, 2);
            ctx.fillRect(fx + 3, fy + 4 + wave, 2, 2);
          } else {
            ctx.fillStyle = cur.flag;
            ctx.fillRect(fx, fy, 3, 5);
            ctx.fillRect(fx + 3, fy + wave, 2, 5);
          }
        }
      });
    }
  }

  _drawBlueSpruce(ctx, x, baseY, h) {
    const sp = this._getSpriteCached(`spruce_${h}`, 30, h + 12, 14, h + 8, (octx, ox, oy) => {
      this._renderBlueSprucePixels(octx, ox, oy, h);
    });
    ctx.drawImage(sp.canvas, Math.round(x) - sp.anchorX, Math.round(baseY) - sp.anchorY);
  }

  _renderBlueSprucePixels(ctx, x, baseY, h) {
    const isNight = this.isNight;
    const isWinter = this.season === 'winter';

ctx.fillStyle = isNight ? 'rgba(8, 12, 20, 0.34)' : 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(x - 10, baseY - 2, 23, 4);
    ctx.fillRect(x - 7, baseY - 3, 18, 1);

    ctx.fillStyle = '#3e2f23';
    ctx.fillRect(x - 2, baseY - 6, 4, 6);

    const darkNeedle  = isNight ? '#16303d' : '#1f4e5f';
    const mainNeedle  = isNight ? '#214859' : '#2e6f85';
    const lightNeedle = isNight ? '#34687d' : '#5399b0';

    const crownH = h - 8;
    const tiers = 7;
    for (let t = 0; t < tiers; t++) {
      const ty = baseY - 6 - Math.round((t / (tiers - 1)) * (crownH - 6));
      const halfW = Math.max(2, Math.round((1 - t / (tiers + 0.2)) * 12));
      ctx.fillStyle = darkNeedle;
      ctx.fillRect(x - halfW, ty - 3, halfW * 2 + 1, 6);
      ctx.fillStyle = mainNeedle;
      ctx.fillRect(x - halfW + 1, ty - 4, halfW * 2 - 1, 5);
      ctx.fillStyle = lightNeedle;
      ctx.fillRect(x - halfW + 1, ty - 4, Math.max(1, halfW - 1), 2);

      if (isWinter && t > 0) {
        ctx.fillStyle = isNight ? '#cbd5e1' : '#f1f7fd';
        ctx.fillRect(x - halfW + 1, ty - 4, Math.max(2, halfW - 2), 1);
      }
    }

    // Цельная острая верхушка без пропуска пикселей
    const topTierY = baseY - crownH;
    ctx.fillStyle = darkNeedle;
    ctx.fillRect(x - 2, topTierY - 5, 5, 3);
    ctx.fillStyle = mainNeedle;
    ctx.fillRect(x - 1, topTierY - 7, 3, 4);
    ctx.fillRect(x,     topTierY - 9, 1, 3);
    ctx.fillStyle = lightNeedle;
    ctx.fillRect(x - 1, topTierY - 6, 1, 2);
    if (isWinter) {
      ctx.fillStyle = isNight ? '#cbd5e1' : '#f1f7fd';
      ctx.fillRect(x - 1, topTierY - 7, 2, 1);
    }
  }

  _drawSideLawnTree(ctx, x, baseY, scale = 1, warmAccent = false, variant = null) {
    const v = variant !== null ? variant : (Math.abs(Math.round(x * 7 + baseY * 3)) % 4);
    const scKey = Math.round(scale * 100);
    const half = Math.ceil(22 * scale) + 2;
    const top = Math.ceil(52 * scale) + 2;
    const bot = Math.ceil(5 * scale) + 2;
    const sp = this._getSpriteCached(
      `tree_${v}_${scKey}_${warmAccent ? 1 : 0}`,
      half * 2 + 1,
      top + bot,
      half,
      top,
      (octx, ox, oy) => {
        this._renderSideLawnTreePixels(octx, ox, oy, scale, warmAccent, v);
      }
    );
    ctx.drawImage(sp.canvas, Math.round(x) - sp.anchorX, Math.round(baseY) - sp.anchorY);
  }

  _renderSideLawnTreePixels(ctx, x, baseY, scale = 1, warmAccent = false, variant = null) {
    const s = this.season;
    const isNight = this.isNight;
    const v = variant !== null ? variant : (Math.abs(Math.round(x * 7 + baseY * 3)) % 4);
    const isBirch = v === 1;
    const isLinden = v === 2;
    const isRowan = v === 3;

    const shW = Math.max(6, Math.round((s === 'winter' ? 11 : (isBirch ? 16 : 21)) * scale));
    const shH = Math.max(2, Math.round(4 * scale));
    ctx.fillStyle = isNight ? 'rgba(8, 12, 20, 0.30)' : 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(x - Math.floor(shW * 0.42), baseY - Math.floor(shH / 2), shW, shH);

    // Ствол (у берёзы — светлая береста с тёмными чечевичками)
    const trunkH = Math.max(6, Math.round((isBirch ? 25 : 22) * scale));
    const tw = scale < 0.52 ? 2 : (isBirch ? (scale < 0.85 ? 2 : 3) : (scale < 0.8 ? 3 : 4));
    const tx = x - Math.floor(tw / 2);

    if (isBirch) {
      ctx.fillStyle = isNight ? '#94a3b8' : '#f1f5f9';
      ctx.fillRect(tx, baseY - trunkH, tw, trunkH);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(tx, baseY - Math.max(2, Math.round(3 * scale)), tw, Math.max(2, Math.round(3 * scale)));
      for (let by = baseY - Math.round(5 * scale); by > baseY - trunkH + 2; by -= Math.max(2, Math.round(4 * scale))) {
        ctx.fillRect(tx + (by % 2), by, 1, 1);
      }
    } else {
      ctx.fillStyle = isRowan ? '#4a3228' : '#42362c';
      ctx.fillRect(tx, baseY - trunkH, tw, trunkH);
    }

    if (s === 'winter') {
      const brCol = isBirch
        ? (isNight ? '#64748b' : '#94a3b8')
        : (isNight ? '#332c25' : '#544638');
      const y1 = baseY - Math.round(17 * scale);
      const y2 = baseY - Math.round(21 * scale);
      this._drawPixelLine(ctx, x, y1, x - Math.max(3, Math.round(10 * scale)), baseY - Math.round(30 * scale), brCol, 1);
      this._drawPixelLine(ctx, x, y1, x + Math.max(3, Math.round(10 * scale)), baseY - Math.round(30 * scale), brCol, 1);
      this._drawPixelLine(ctx, x, y2, x - Math.max(2, Math.round(5 * scale)),  baseY - Math.round(39 * scale), brCol, 1);
      this._drawPixelLine(ctx, x, y2, x + Math.max(2, Math.round(5 * scale)),  baseY - Math.round(39 * scale), brCol, 1);
      if (isBirch && scale >= 0.7) {
        // Тонкие плакучие веточки берёзы
        ctx.fillStyle = isNight ? '#475569' : '#64748b';
        ctx.fillRect(x - Math.round(9 * scale), baseY - Math.round(29 * scale), 1, Math.round(5 * scale));
        ctx.fillRect(x + Math.round(9 * scale), baseY - Math.round(29 * scale), 1, Math.round(5 * scale));
      } else if (isRowan && scale >= 0.65) {
        // Зимние гроздья красной рябины на ветках
        ctx.fillStyle = isNight ? '#b91c1c' : '#ef4444';
        for (const [rx, ry] of [[-7, -27], [6, -28], [-3, -34], [4, -35]]) {
          ctx.fillRect(x + Math.round(rx * scale), baseY + Math.round(ry * scale), 2, 2);
        }
      } else if (scale >= 0.65) {
        this._drawPixelLine(ctx, x - Math.round(4 * scale), baseY - Math.round(24 * scale), x - Math.round(11 * scale), baseY - Math.round(33 * scale), brCol, 1);
        this._drawPixelLine(ctx, x + Math.round(4 * scale), baseY - Math.round(24 * scale), x + Math.round(11 * scale), baseY - Math.round(33 * scale), brCol, 1);
      }
      return;
    }

    let darkCol, midCol, hiCol;
    if (s === 'autumn') {
      if (warmAccent) {
        darkCol = isNight ? '#5c1912' : '#991b1b';
        midCol  = isNight ? '#8f2c18' : '#dc2626';
        hiCol   = isNight ? '#c25122' : '#fb923c';
      } else if (isRowan) {
        darkCol = isNight ? '#5c2d10' : '#9a3412';
        midCol  = isNight ? '#92540c' : '#d97706';
        hiCol   = isNight ? '#c27816' : '#fbbf24';
      } else if (isBirch) {
        darkCol = isNight ? '#713f12' : '#b45309';
        midCol  = isNight ? '#a16207' : '#eab308';
        hiCol   = isNight ? '#eab308' : '#fef08a';
      } else if (isLinden) {
        darkCol = isNight ? '#5c2d10' : '#92400e';
        midCol  = isNight ? '#854d0e' : '#ca8a04';
        hiCol   = isNight ? '#ca8a04' : '#fde047';
      } else {
        darkCol = isNight ? '#69230c' : '#9a3412';
        midCol  = isNight ? '#9a5206' : '#d97706';
        hiCol   = isNight ? '#c49a0e' : '#facc15';
      }
    } else if (s === 'summer') {
      if (isBirch) {
        darkCol = isNight ? '#1e4620' : '#2e6f30';
        midCol  = isNight ? '#2d6a32' : '#439445';
        hiCol   = isNight ? '#468c4a' : '#74c465';
      } else if (isLinden) {
        darkCol = isNight ? '#11331a' : '#174a25';
        midCol  = isNight ? '#1a4d26' : '#256b35';
        hiCol   = isNight ? '#296935' : '#3f914c';
      } else {
        darkCol = isNight ? '#153d1f' : '#1e592d';
        midCol  = isNight ? '#1f592b' : '#2f7d3d';
        hiCol   = isNight ? '#2e7538' : '#4da653';
      }
    } else {
      // Весна
      if (isBirch) {
        darkCol = isNight ? '#275927' : '#3f8a36';
        midCol  = isNight ? '#3d7d39' : '#65b849';
        hiCol   = isNight ? '#5da653' : '#a3e635';
      } else {
        darkCol = isNight ? '#1e4f28' : '#2e7d32';
        midCol  = isNight ? '#2e7038' : '#4caf50';
        hiCol   = isNight ? '#4b9452' : '#81c784';
      }
    }

    let blobs;
    if (isBirch) {
      // Стройная высокая ажурная крона берёзы со свисающими боками
      blobs = [[-7, -23, 6], [7, -23, 6], [0, -29, 9], [-5, -35, 7], [5, -35, 7], [0, -43, 6]];
    } else if (isLinden) {
      // Ступенчатый купол липы
      blobs = [[-9, -23, 8], [9, -23, 8], [0, -25, 10], [-6, -33, 8], [6, -33, 8], [0, -42, 7]];
    } else if (isRowan) {
      // Асимметричная кудрявая крона рябины / яблони
      blobs = [[-8, -24, 7], [7, -26, 8], [-2, -29, 9], [-6, -35, 7], [5, -34, 7], [1, -40, 6]];
    } else {
      // Раскидистый шаровидный клён
      blobs = [[0, -29, 11], [-10, -25, 9], [10, -25, 9], [-6, -36, 8], [6, -36, 8], [0, -41, 8]];
    }

    for (const [bx, by, br] of blobs) {
      const ox = Math.round(bx * scale);
      const oy = Math.round(by * scale);
      const r  = Math.max(3, Math.round(br * scale));
      ctx.fillStyle = darkCol;
      ctx.fillRect(x + ox - r, baseY + oy - r + 1, r * 2, Math.max(2, r * 2 - 1));
      ctx.fillStyle = midCol;
      ctx.fillRect(x + ox - r + 1, baseY + oy - r, Math.max(2, r * 2 - 2), Math.max(2, r * 2 - 2));
      ctx.fillStyle = hiCol;
      ctx.fillRect(x + ox - r + 1, baseY + oy - r, Math.max(1, r - 1), Math.max(1, r - 2));
      if (!isNight) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
        ctx.fillRect(x + ox - r + 1, baseY + oy + r - 2, Math.max(2, r * 2 - 2), 2);
      }
    }

    // Детали кроны: пышное цветение весной и гроздья ягод на рябине осенью/летом
    if (s === 'spring' && scale >= 0.55) {
      const blossoms = isRowan
        ? [[-8, -25], [6, -26], [-4, -31], [3, -33], [-6, -36], [5, -35], [0, -40]]
        : [[-7, -27], [4, -30], [-3, -36], [7, -24], [0, -41]];
      for (let i = 0; i < blossoms.length; i++) {
        ctx.fillStyle = isRowan
          ? (i % 2 === 0 ? '#fbcfe8' : '#ffffff')
          : (i % 2 === 0 ? '#ffffff' : '#fef08a');
        const sz = (isRowan && scale >= 0.8) ? 2 : 1;
        ctx.fillRect(
          x + Math.round(blossoms[i][0] * scale),
          baseY + Math.round(blossoms[i][1] * scale),
          sz, sz
        );
      }
    } else if (isRowan && (s === 'autumn' || s === 'summer') && scale >= 0.6) {
      const berryCol = isNight ? '#dc2626' : '#ff2e2e';
      const stemCol  = isNight ? '#1e293b' : '#3f2318';
      for (const [rx, ry] of [[-7, -24], [6, -26], [-4, -34], [4, -33]]) {
        const bx = x + Math.round(rx * scale);
        const by = baseY + Math.round(ry * scale);
        ctx.fillStyle = stemCol;
        ctx.fillRect(bx, by - 1, 2, 1);
        ctx.fillStyle = berryCol;
        ctx.fillRect(bx, by, 2, 2);
      }
    }
  }

  _drawStreetlamp(ctx, x, baseY) {
if (!this.isNight) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(x, baseY - 1, 12, 2);
  }

    ctx.fillStyle = '#475569';
    ctx.fillRect(x, baseY - 38, 2, 38);
    ctx.fillRect(x, baseY - 39, 6, 2);

    if (this.isNight) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
      ctx.fillRect(x + 1, baseY - 41, 10, 8);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
      ctx.fillRect(x - 8, baseY - 3, 22, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + 4, baseY - 38, 3, 2);
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + 4, baseY - 38, 3, 2);
    }
  }

  _drawTrafficLight(ctx) {
    const x = TRAFFIC_LIGHT_X;
    const baseY = TRAFFIC_LIGHT_BASE_Y;

    ctx.fillStyle = '#475569';
    ctx.fillRect(x, baseY - 25, 2, 25);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x, baseY - 25, 1, 25);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 3, baseY - 25, 8, 13);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 2, baseY - 24, 6, 11);

    if (!this.pedLightGreen) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
      ctx.fillRect(x - 5, baseY - 25, 12, 7);
      ctx.fillStyle = '#ff3b3b';
      ctx.fillRect(x - 1, baseY - 23, 4, 4);
      ctx.fillStyle = '#fecaca';
      ctx.fillRect(x, baseY - 22, 2, 2);
    } else {
      ctx.fillStyle = '#451a1a';
      ctx.fillRect(x - 1, baseY - 23, 4, 4);
    }

    if (this.pedLightGreen) {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.34)';
      ctx.fillRect(x - 5, baseY - 19, 12, 7);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x - 1, baseY - 18, 4, 4);
      ctx.fillStyle = '#bbf7d0';
      ctx.fillRect(x, baseY - 17, 2, 2);
    } else {
      ctx.fillStyle = '#143321';
      ctx.fillRect(x - 1, baseY - 18, 4, 4);
    }
  }

_drawTransitStopSign(ctx, x, baseY) {
    if (!this.isNight && baseY < 300) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(x, baseY - 1, 7, 2);
    }

    // Аккуратная невысокая стойка (21px)
    ctx.fillStyle = '#475569';
    ctx.fillRect(x, baseY - 21, 2, 21);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x, baseY - 21, 1, 21);

    const sx = x - 4;
    const topY = baseY - 21;

    if (this.isNight) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
      ctx.fillRect(sx - 1, topY - 1, 12, 14);
    }

    // Компактная табличка 10x12: белая рамка + синее поле со свободным синим низом + 1 белый квадрат
    ctx.fillStyle = 'rgba(30, 41, 59, 0.42)';
    ctx.fillRect(sx, topY, 10, 13);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, topY, 10, 12);

    ctx.fillStyle = '#1884db';
    ctx.fillRect(sx + 1, topY + 1, 8, 10);

    // Белый квадрат (6x5) с тёмным силуэтом транспорта
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + 2, topY + 2, 6, 5);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sx + 3, topY + 3, 4, 2);
    ctx.fillRect(sx + 3, topY + 5, 1, 1);
    ctx.fillRect(sx + 6, topY + 5, 1, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + 4, topY + 3, 2, 1);
  }

  _drawCar(ctx, car) {
    const pal = car.pal || {};
    const w = car.w;
    const dir = car.dir;
    const brk = car.speed < 5 ? 1 : 0;
    const blinkOn = (car.blinker && Math.floor(this.time * 7) % 2 === 0) ? 1 : 0;
    const isEmerg = pal.isAmbulance || pal.isFireTruck || pal.isSkSedan || pal.isSkVan;
    const emergFlash = isEmerg
      ? (Math.floor(this.time * (pal.isAmbulance ? 9 : 10)) % 2)
      : 0;
    const spin = (pal.bodyType === 'courier' && car.speed > 2) ? (Math.floor(this.time * 12) % 2) : 0;
    const doors = (pal.isBus && car.doorsOpen && dir === 1) ? 1 : 0;

    if (!car._spriteBaseKey) {
      car._spriteBaseKey = [
        pal.isBus ? 'bus' : (pal.isFireTruck ? 'fire' : (pal.isAmbulance ? 'amb' : (pal.isSkVan ? 'skv' : (pal.isSkSedan ? 'sks' : (pal.bodyType || 'sed'))))),
        w,
        pal.body || '',
        pal.cab || '',
        pal.stripe || '',
        pal.isTaxi ? 'tx' : '',
        pal.isHeavy ? 'hv' : '',
        pal.box || '',
        pal.jacket || '',
        pal.helmet || '',
        pal.brand || '',
        pal.vehicleStyle || ''
      ].join('|');
    }
    const blinkSide = blinkOn ? (car.blinker || 'r') : '';
    const key = `c|${car._spriteBaseKey}|${dir}|${brk}|${blinkSide}|${emergFlash}|${spin}|${doors}`;
    const padX = 14;
    const sw = w + padX * 2;
    const sh = 35;
    const ax = padX + Math.round(w / 2);
    const ay = 30;
    const sp = this._getActorSpriteCached(key, sw, sh, ax, ay, (octx, ox, oy) => {
      const proxy = {
        x: ox,
        y: oy,
        w,
        h: car.h,
        dir,
        speed: brk ? 0 : 30,
        doorsOpen: Boolean(doors),
        blinker: blinkOn ? (car.blinker || 'right') : null,
        pal
      };
      this._renderCarPixels(octx, proxy);
    });
    ctx.drawImage(sp.canvas, Math.round(car.x) - sp.anchorX, Math.round(car.y) - sp.anchorY);
  }

  _renderCarPixels(ctx, car) {
    const x = Math.round(car.x - car.w / 2);
    const y = Math.round(car.y);
    const w = car.w;
    const dir = car.dir;
    const pal = car.pal;
    const beamAlpha = this.isNight ? '0.36' : '0.22';

    ctx.fillStyle = 'rgba(10, 14, 22, 0.48)';
    ctx.fillRect(x + 2, y - 1, w - 4, 3);

    // 1. БОЛЬШОЙ СОЧЛЕНЁННЫЙ ЭЛЕКТРОБУС («гармошка» 126x20 — в размер трамвая)
    // 1. ОДНОСЕКЦИОННЫЙ МОСКОВСКИЙ ЭЛЕКТРОБУС (76x21 — без гармошки, в высоту трамвая)
    if (pal.isBus) {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(dir === 1 ? x + 36 : x + 14, y - 21, 26, 1);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(dir === 1 ? x + 38 : x + 16, y - 21, 22, 1);

      ctx.fillStyle = '#090d16';
      ctx.fillRect(x, y - 20, w, 18);

      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x + 1, y - 20, w - 2, 4);
      ctx.fillRect(x + 1, y - 6, w - 2, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + 2, y - 20, w - 4, 1);
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(x + 1, y - 3, w - 2, 1);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 1, y - 16, w - 2, 10);

      ctx.fillStyle = '#0284c7';
      ctx.fillRect(dir === 1 ? x + w - 4 : x + 1, y - 18, 3, 15);
      ctx.fillRect(dir === 1 ? x + 1 : x + w - 3, y - 18, 2, 15);

      ctx.fillStyle = '#bae6fd';
      for (let ox = 6; ox < w - 8; ox += 6) {
        ctx.fillRect(x + ox, y - 18, 3, 1);
        ctx.fillRect(x + ox + 3, y - 17, 3, 1);
      }

      const cabWinX = dir === 1 ? x + w - 9 : x + 2;
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(cabWinX, y - 15, 7, 8);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(cabWinX + 1, y - 15, 5, 3);
      // Силуэт водителя в освещённой кабине
      ctx.fillStyle = '#334155';
      ctx.fillRect(dir === 1 ? cabWinX + 1 : cabWinX + 4, y - 12, 2, 4);
      ctx.fillRect(dir === 1 ? cabWinX + 1 : cabWinX + 4, y - 14, 2, 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(dir === 1 ? x + 58 : x + 11, y - 16, 7, 1);

      if (dir === 1) {
        // Окна салона между 3 дверями
        for (const [wx, ww] of [[x + 12, 16], [x + 39, 17]]) {
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(wx, y - 14, ww, 5);
          ctx.fillStyle = '#fef9c3';
          ctx.fillRect(wx + 1, y - 14, ww - 2, 2);
          ctx.fillStyle = '#475569';
          ctx.fillRect(wx + 2, y - 11, 3, 2);
          ctx.fillRect(wx + ww - 5, y - 11, 3, 2);
        }

        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 20, y - 8, 3, 3);
        ctx.fillRect(x + 24, y - 7, 2, 2);
        ctx.fillRect(x + 27, y - 7, 2, 2);
        for (let lx = 39; lx <= 46; lx += 3) {
          ctx.fillRect(x + lx, y - 7, 2, 2);
        }

        // Двери 7x12 точно в стиле трамвая (двустворчатые с голубыми стёклами #93c5fd)
        for (const dx of [x + 3, x + 30, x + 58]) {
          if (car.doorsOpen) {
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(dx, y - 15, 7, 12);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(dx, y - 15, 1, 12);
            ctx.fillRect(dx + 6, y - 15, 1, 12);
          } else {
            ctx.fillStyle = '#334155';
            ctx.fillRect(dx, y - 15, 7, 12);
            ctx.fillStyle = '#93c5fd';
            ctx.fillRect(dx + 1, y - 14, 2, 7);
            ctx.fillRect(dx + 4, y - 14, 2, 7);
          }
        }
      } else {
        for (const gx of [11, 23, 35, 47, 59]) {
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(x + gx, y - 14, 10, 5);
          ctx.fillStyle = '#fef9c3';
          ctx.fillRect(x + gx + 1, y - 14, 8, 2);
          ctx.fillStyle = '#475569';
          ctx.fillRect(x + gx + 2, y - 11, 2, 2);
          ctx.fillRect(x + gx + 6, y - 11, 2, 2);
        }

        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 28, y - 8, 3, 3);
        ctx.fillRect(x + 32, y - 7, 2, 2);
        ctx.fillRect(x + 35, y - 7, 2, 2);
        for (let lx = 39; lx <= 51; lx += 4) {
          ctx.fillRect(x + lx, lx === 47 ? y - 8 : y - 7, 3, lx === 47 ? 3 : 2);
        }
        ctx.fillRect(x + 54, y - 6, 1, 1);
      }

      if (dir === 1) {
        ctx.fillStyle = '#fef08a'; ctx.fillRect(x + w - 2, y - 6, 2, 2);
        ctx.fillStyle = '#facc15'; ctx.fillRect(x + w - 3, y - 3, 2, 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
        ctx.fillRect(x + w, y - 7, 12, 4);
        ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
        ctx.fillRect(x, y - 6, 2, 2);
      } else {
        ctx.fillStyle = '#fef08a'; ctx.fillRect(x, y - 6, 2, 2);
        ctx.fillStyle = '#facc15'; ctx.fillRect(x + 1, y - 3, 2, 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
        ctx.fillRect(x - 12, y - 7, 12, 4);
        ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
        ctx.fillRect(x + w - 2, y - 6, 2, 2);
      }

      const wheelXs = dir === 1 ? [x + 11, x + 49] : [x + 19, x + 57];
      for (const wx of wheelXs) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(wx, y - 6, 8, 7);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(wx + 2, y - 4, 4, 3);
      }
      return;
    }

    // 1Б. МОТОЦИКЛ С БАЙКЕРОМ В ШЛЕМЕ (18x13 — в едином масштабе с пешеходами и велосипедистами)
    if (pal.bodyType === 'moto') {
      // Два колеса (4x4) с дисками
      for (const wx of [x + 1, x + w - 5]) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(wx, y - 4, 4, 4);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(wx + 1, y - 3, 2, 2);
      }

      // Двигатель и рама посередине между колёсами
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 5, y - 5, 8, 3);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 7, y - 4, 4, 1);

      // Выхлопная труба сзади
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(dir === 1 ? x + 2 : x + w - 7, y - 3, 5, 1);

      if (dir === 1) {
        // Хвост, сиденье, бензобак и обтекатель
        ctx.fillStyle = pal.dark;
        ctx.fillRect(x + 2, y - 6, 4, 2);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 5, y - 6, 4, 1);
        ctx.fillStyle = pal.body;
        ctx.fillRect(x + 8, y - 7, 6, 3);
        ctx.fillStyle = pal.roof;
        ctx.fillRect(x + 9, y - 7, 4, 1);
        // Передняя вилка и ветровое стекло
        this._drawPixelLine(ctx, x + 12, y - 8, x + 15, y - 2, '#cbd5e1', 1);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 13, y - 9, 2, 2);
        // Фара + конус света и стоп-сигнал
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(x + 15, y - 7, 2, 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
        ctx.fillRect(x + 17, y - 8, 8, 3);
        ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
        ctx.fillRect(x + 1, y - 6, 1, 2);

        // Байкер (пропорции человека ~10-12px): ноги, куртка с полосой, рука на руле, шлем 3x3
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 7, y - 6, 2, 3);
        ctx.fillStyle = pal.jacket || '#1e293b';
        ctx.fillRect(x + 6, y - 10, 4, 4);
        ctx.fillStyle = pal.body;
        ctx.fillRect(x + 7, y - 9, 2, 1);
        ctx.fillStyle = '#334155';
        ctx.fillRect(x + 10, y - 9, 2, 1);
        ctx.fillStyle = pal.helmet || '#f8fafc';
        ctx.fillRect(x + 8, y - 13, 3, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 10, y - 12, 2, 1);
      } else {
        // Зеркально влево (dir === -1)
        ctx.fillStyle = pal.dark;
        ctx.fillRect(x + w - 6, y - 6, 4, 2);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + w - 9, y - 6, 4, 1);
        ctx.fillStyle = pal.body;
        ctx.fillRect(x + 4, y - 7, 6, 3);
        ctx.fillStyle = pal.roof;
        ctx.fillRect(x + 5, y - 7, 4, 1);
        this._drawPixelLine(ctx, x + 5, y - 8, x + 2, y - 2, '#cbd5e1', 1);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 3, y - 9, 2, 2);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(x + 1, y - 7, 2, 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
        ctx.fillRect(x - 7, y - 8, 8, 3);
        ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
        ctx.fillRect(x + w - 2, y - 6, 1, 2);

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + w - 9, y - 6, 2, 3);
        ctx.fillStyle = pal.jacket || '#1e293b';
        ctx.fillRect(x + w - 10, y - 10, 4, 4);
        ctx.fillStyle = pal.body;
        ctx.fillRect(x + w - 9, y - 9, 2, 1);
        ctx.fillStyle = '#334155';
        ctx.fillRect(x + w - 12, y - 9, 2, 1);
        ctx.fillStyle = pal.helmet || '#f8fafc';
        ctx.fillRect(x + w - 11, y - 13, 3, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + w - 12, y - 12, 2, 1);
      }

      if (car.blinker && Math.floor(this.time * 7) % 2 === 0) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(dir === 1 ? x + 14 : x + 2, y - 7, 2, 1);
        ctx.fillRect(dir === 1 ? x + 2 : x + w - 4, y - 7, 2, 1);
      }
      return;
    }

    // 1В. КУРЬЕР ДОСТАВКИ (15x13 — в едином масштабе с тротуарными велосипедистами и пешеходами)
    if (pal.bodyType === 'courier') {
      const isMoped = pal.vehicleStyle === 'moped';
      const spin = car.speed > 2 ? (Math.floor(this.time * 12) % 2) : 0;

      // Два колеса (3x3) с лёгким вращением ступицы
      for (const wx of [x + 1, x + w - 4]) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(wx, y - 3, 3, 3);
        ctx.fillStyle = spin ? '#cbd5e1' : '#94a3b8';
        ctx.fillRect(wx + 1, y - 2, 1, 1);
      }

      if (dir === 1) {
        if (isMoped) {
          // Компактный скутер/мопед
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(x + 3, y - 5, 9, 3);
          ctx.fillStyle = pal.body;
          ctx.fillRect(x + 4, y - 5, 7, 2);
          ctx.fillRect(x + 10, y - 8, 2, 4);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(x + 10, y - 9, 2, 1);
        } else {
          // Электровелосипед / велосипед
          ctx.fillStyle = pal.body;
          ctx.fillRect(x + 4, y - 3, 7, 1);
          this._drawPixelLine(ctx, x + 4, y - 3, x + 9, y - 6, pal.body, 1);
          this._drawPixelLine(ctx, x + 10, y - 8, x + 12, y - 2, pal.body, 1);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x + 10, y - 9, 2, 1);
          if (pal.brand === 'yandex') {
            ctx.fillStyle = '#111827';
            ctx.fillRect(x + 12, y - 7, 2, 2);
          }
        }

        // Фара + световой пучок и красный стоп-сигнал
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(x + 12, y - 7, 1, 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
        ctx.fillRect(x + 13, y - 8, 6, 3);
        ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
        ctx.fillRect(x + 1, y - 5, 1, 1);

        // Курьер в масштабе пешехода/велосипедиста (ноги 2x3, куртка 3x4, голова+шлем 3x3)
        ctx.fillStyle = '#111827';
        ctx.fillRect(x + 7, y - 6, 2, 3);
        ctx.fillStyle = pal.jacket;
        ctx.fillRect(x + 6, y - 10, 3, 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + 7, y - 8, 2, 1);
        ctx.fillStyle = pal.jacket;
        ctx.fillRect(x + 9, y - 9, 2, 1);
        ctx.fillStyle = '#f3d1b0';
        ctx.fillRect(x + 7, y - 12, 3, 2);
        ctx.fillStyle = pal.helmet;
        ctx.fillRect(x + 7, y - 13, 3, 1);
        if (isMoped) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(x + 9, y - 12, 1, 1);
        }

        // Фирменный термокороб за спиной (5x5 с контрастной рамкой и логотипом)
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 1, y - 11, 5, 5);
        ctx.fillStyle = pal.box;
        ctx.fillRect(x + 2, y - 10, 3, 3);
        ctx.fillStyle = pal.boxHi;
        ctx.fillRect(x + 2, y - 10, 3, 1);
        ctx.fillStyle = pal.boxLogo;
        ctx.fillRect(x + 2, y - 9, 2, 1);
        if (pal.boxDot) {
          ctx.fillStyle = pal.boxDot;
          ctx.fillRect(x + 4, y - 9, 1, 1);
        }
      } else {
        // Движение влево (dir === -1)
        if (isMoped) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(x + 3, y - 5, 9, 3);
          ctx.fillStyle = pal.body;
          ctx.fillRect(x + 4, y - 5, 7, 2);
          ctx.fillRect(x + 3, y - 8, 2, 4);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(x + 3, y - 9, 2, 1);
        } else {
          ctx.fillStyle = pal.body;
          ctx.fillRect(x + 4, y - 3, 7, 1);
          this._drawPixelLine(ctx, x + 10, y - 3, x + 5, y - 6, pal.body, 1);
          this._drawPixelLine(ctx, x + 4, y - 8, x + 2, y - 2, pal.body, 1);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x + 3, y - 9, 2, 1);
          if (pal.brand === 'yandex') {
            ctx.fillStyle = '#111827';
            ctx.fillRect(x + 1, y - 7, 2, 2);
          }
        }

        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(x + 2, y - 7, 1, 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
        ctx.fillRect(x - 4, y - 8, 6, 3);
        ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
        ctx.fillRect(x + w - 2, y - 5, 1, 1);

        ctx.fillStyle = '#111827';
        ctx.fillRect(x + w - 9, y - 6, 2, 3);
        ctx.fillStyle = pal.jacket;
        ctx.fillRect(x + w - 9, y - 10, 3, 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + w - 9, y - 8, 2, 1);
        ctx.fillStyle = pal.jacket;
        ctx.fillRect(x + w - 11, y - 9, 2, 1);
        ctx.fillStyle = '#f3d1b0';
        ctx.fillRect(x + w - 10, y - 12, 3, 2);
        ctx.fillStyle = pal.helmet;
        ctx.fillRect(x + w - 10, y - 13, 3, 1);
        if (isMoped) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(x + w - 10, y - 12, 1, 1);
        }

        // Фирменный термокороб сзади (справа при движении влево)
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + w - 6, y - 11, 5, 5);
        ctx.fillStyle = pal.box;
        ctx.fillRect(x + w - 5, y - 10, 3, 3);
        ctx.fillStyle = pal.boxHi;
        ctx.fillRect(x + w - 5, y - 10, 3, 1);
        ctx.fillStyle = pal.boxLogo;
        ctx.fillRect(x + w - 4, y - 9, 2, 1);
        if (pal.boxDot) {
          ctx.fillStyle = pal.boxDot;
          ctx.fillRect(x + w - 5, y - 9, 1, 1);
        }
      }
      return;
    }

    // 2. DAEWOO MATIZ (компактный округлый хэтчбек 30x15 с раскосыми фарами и чёрным молдингом)
    if (pal.bodyType === 'matiz') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y - 8, w, 6);
      ctx.fillStyle = pal.body;
      ctx.fillRect(x + 1, y - 8, w - 2, 5);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(x + 1, y - 4, w - 2, 1);

      // Округлая высокая кабина-капля
      const cabX = dir === 1 ? x + 2 : x + 7;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cabX, y - 14, 21, 6);
      ctx.fillRect(cabX + 3, y - 15, 14, 1);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(cabX + 3, y - 14, 14, 1);
      ctx.fillStyle = pal.body;
      ctx.fillRect(cabX + 1, y - 13, 19, 5);

      // Два окошка с чёрной центральной стойкой
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cabX + 2, y - 12, 7, 4);
      ctx.fillRect(cabX + 11, y - 12, 7, 4);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(dir === 1 ? cabX + 13 : cabX + 3, y - 12, 4, 2);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cabX + 9, y - 12, 2, 4);

      // Чёрный боковой молдинг по дверям
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 8, y - 5, 14, 1);

      if (dir === 1) {
        // Овальная фара на покатом капоте + оранжевый поворотник + высокий задний фонарь
        ctx.fillStyle = '#fef9c3'; ctx.fillRect(x + w - 4, y - 8, 3, 2);
        ctx.fillStyle = '#f59e0b'; ctx.fillRect(x + w - 3, y - 5, 2, 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
        ctx.fillRect(x + w, y - 8, 8, 4);
        ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
        ctx.fillRect(x + 1, y - 12, 2, 4);
      } else {
        ctx.fillStyle = '#fef9c3'; ctx.fillRect(x + 1, y - 8, 3, 2);
        ctx.fillStyle = '#f59e0b'; ctx.fillRect(x + 1, y - 5, 2, 1);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
        ctx.fillRect(x - 8, y - 8, 8, 4);
        ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
        ctx.fillRect(x + w - 3, y - 12, 2, 4);
      }

      // Маленькие колёса Матиза (5x5)
      for (const wx of [x + 4, x + w - 9]) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(wx, y - 4, 5, 5);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(wx + 1, y - 3, 3, 3);
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx + 2, y - 2, 1, 1);
      }
      return;
    }

    // 2в. ПОЖАРНАЯ МАШИНА МЧС (70x24 — массивный трёхосный КамАЗ с белой полосой, роллетами, лестницей и маячками)
    if (pal.isFireTruck) {
      // Рама и нижняя часть
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y - 12, w, 10);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 1, y - 12, w - 2, 9);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(x + 1, y - 4, w - 2, 2);

      // Высокая надстройка кузова и кабина (выше автобуса!)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y - 23, w, 12);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 1, y - 22, w - 2, 11);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 1, y - 22, w - 2, 1);

      // Белая пожарная полоса вдоль всего борта
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x + 1, y - 11, w - 2, 2);

      // Кабина спереди + лобовое и боковое окно
      const cabW = 21;
      const cabX = dir === 1 ? (x + w - cabW) : x;
      const gapX = dir === 1 ? (cabX - 1) : (cabX + cabW);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(gapX, y - 23, 1, 19);
      const frontWinX = dir === 1 ? (x + w - 11) : (x + 2);
      const rearCabWinX = dir === 1 ? (x + w - 19) : (x + 13);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(frontWinX, y - 21, 9, 7);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(frontWinX + 1, y - 21, 3, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(rearCabWinX, y - 20, 6, 6);

      // Два крупных серебристых отсека-роллеты в кузове
      const boxStart = dir === 1 ? (x + 3) : (x + cabW + 4);
      for (const off of [0, 21]) {
        const rx = boxStart + off;
        ctx.fillStyle = '#475569';
        ctx.fillRect(rx, y - 20, 18, 13);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(rx + 1, y - 19, 16, 11);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(rx + 1, y - 17, 16, 1);
        ctx.fillRect(rx + 1, y - 15, 16, 1);
        ctx.fillRect(rx + 1, y - 13, 16, 1);
        ctx.fillRect(rx + 1, y - 11, 16, 1);
      }

      // Серебристая выдвижная лестница на крыше кузова
      const ladX = dir === 1 ? (x + 2) : (x + cabW + 1);
      const ladW = w - cabW - 3;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ladX, y - 25, ladW, 2);
      ctx.fillStyle = '#f1f5f9';
      for (let lx = ladX + 2; lx < ladX + ladW - 2; lx += 4) {
        ctx.fillRect(lx, y - 25, 2, 1);
      }

      // Мигающие синие маячки МЧС на крыше кабины и сзади
      const flash = Math.floor(this.time * 10) % 2 === 0;
      const frontBeacX = dir === 1 ? (x + w - 14) : (x + 8);
      const rearBeacX = dir === 1 ? (x + 2) : (x + w - 5);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.36)';
      ctx.fillRect(frontBeacX - 2, y - 27, 10, 4);
      ctx.fillStyle = flash ? '#3b82f6' : '#1d4ed8';
      ctx.fillRect(frontBeacX, y - 25, 2, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(frontBeacX + 2, y - 25, 2, 2);
      ctx.fillStyle = flash ? '#1d4ed8' : '#60a5fa';
      ctx.fillRect(frontBeacX + 4, y - 25, 2, 2);
      ctx.fillStyle = flash ? '#60a5fa' : '#2563eb';
      ctx.fillRect(rearBeacX, y - 25, 2, 2);
    } else if (pal.bodyType === 'van') {
      // 2г. ЦЕЛЬНОМЕТАЛЛИЧЕСКАЯ ГАЗЕЛЬ / ГОРОДСКОЙ ФУРГОН (54x20 — ощутимо выше и длиннее легковушки)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y - 11, w, 9);
      ctx.fillStyle = pal.body;
      ctx.fillRect(x + 1, y - 11, w - 2, 8);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(x + 1, y - 4, w - 2, 2);

      const vanX = dir === 1 ? x : x + 7;
      const vanW = w - 7;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(vanX, y - 19, vanW, 9);
      ctx.fillStyle = pal.body;
      ctx.fillRect(vanX + 1, y - 18, vanW - 2, 8);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(vanX + 1, y - 18, vanW - 2, 1);

      // Лобовое/боковое окно кабины
      const winX = dir === 1 ? x + w - 17 : x + 8;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(winX, y - 17, 9, 6);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(winX + 1, y - 17, 3, 2);

      // Контур сдвижной боковой двери и выштамповка фургона
      const doorX = dir === 1 ? (x + 18) : (x + 21);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(doorX, y - 17, 1, 13);
      ctx.fillRect(doorX + 14, y - 17, 1, 13);
      ctx.fillRect(dir === 1 ? x + 2 : x + w - 18, y - 12, 15, 1);

      if (pal.stripe) {
        ctx.fillStyle = pal.stripe;
        ctx.fillRect(x + 1, y - 9, w - 2, 2);
      }
    } else if (pal.bodyType === 'boxtruck' || pal.bodyType === 'tenttruck') {
      // 2д. ПОРТЕР / ГРУЗОВАЯ ГАЗЕЛЬ (58x23) И КРУПНЫЙ ГОРОДСКОЙ ГРУЗОВИК-ФУРГОН (68x25)
      const isTent = pal.bodyType === 'tenttruck';
      const isHeavy = Boolean(pal.isHeavy) || w >= 64;
      const cabW = isHeavy ? 20 : 18;
      const cabTopOff = isHeavy ? 20 : 19;
      const boxTopOff = isHeavy ? 25 : 23;
      const boxW = w - cabW - 1;
      const cabX = dir === 1 ? (x + w - cabW) : x;
      const boxX = dir === 1 ? x : (x + cabW + 1);

      // Тёмное шасси / рама под кузовом
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 1, y - 7, w - 2, 5);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 2, y - 6, w - 4, 2);

      // Высокая грузовая кабина спереди (y - 19..20)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cabX, y - cabTopOff, cabW, cabTopOff - 3);
      ctx.fillStyle = pal.cab;
      ctx.fillRect(cabX + 1, y - cabTopOff + 1, cabW - 2, cabTopOff - 5);
      ctx.fillStyle = pal.cabRoof;
      ctx.fillRect(cabX + 1, y - cabTopOff + 1, cabW - 2, 1);
      ctx.fillStyle = pal.cabDark;
      ctx.fillRect(cabX + 1, y - 6, cabW - 2, 2);

      const cabWinW = isHeavy ? 10 : 9;
      const cabWinX = dir === 1 ? (cabX + cabW - cabWinW - 1) : (cabX + 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cabWinX, y - cabTopOff + 2, cabWinW, 6);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(cabWinX + 1, y - cabTopOff + 2, 3, 2);

      // Высокий грузовой кузов: будка или тент (y - 23..25 — массивнее легковушек и вровень/выше автобуса!)
      const boxH = boxTopOff - 5;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(boxX, y - boxTopOff, boxW, boxH);
      ctx.fillStyle = pal.body;
      ctx.fillRect(boxX + 1, y - boxTopOff + 1, boxW - 2, boxH - 2);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(boxX + 1, y - boxTopOff + 1, boxW - 2, 1);

      if (isTent) {
        // Нижний металлический борт + вертикальные складки тента
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(boxX + 1, y - 10, boxW - 2, 4);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(boxX + 1, y - 10, boxW - 2, 1);
        ctx.fillStyle = pal.dark;
        for (let sx = boxX + 6; sx < boxX + boxW - 4; sx += 8) {
          ctx.fillRect(sx, y - boxTopOff + 2, 1, boxTopOff - 12);
        }
      } else {
        // Алюминиевая окантовка и рёбра жёсткости белой изотермической будки
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(boxX + 1, y - boxTopOff + 1, boxW - 2, 1);
        ctx.fillRect(boxX + 1, y - 7, boxW - 2, 1);
        ctx.fillStyle = '#e2e8f0';
        for (let sx = boxX + 9; sx < boxX + boxW - 4; sx += 10) {
          ctx.fillRect(sx, y - boxTopOff + 2, 1, boxTopOff - 9);
        }
        if (pal.stripe) {
          ctx.fillStyle = pal.stripe;
          ctx.fillRect(boxX + 2, y - Math.round(boxTopOff * 0.62), boxW - 4, 2);
        }
      }
    } else if (pal.isAmbulance) {
      // 3а. СКОРАЯ ПОМОЩЬ (54x20 — на базе высокой ГАЗели, вровень с обычными фургонами)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y - 11, w, 9);
      ctx.fillStyle = pal.body;
      ctx.fillRect(x + 1, y - 11, w - 2, 8);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(x + 1, y - 4, w - 2, 2);

      const vanX = dir === 1 ? x : x + 7;
      const vanW = w - 7;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(vanX, y - 19, vanW, 9);
      ctx.fillStyle = pal.body;
      ctx.fillRect(vanX + 1, y - 18, vanW - 2, 8);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(vanX + 1, y - 18, vanW - 2, 1);

      // Кабина водителя
      const winX = dir === 1 ? x + w - 17 : x + 8;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(winX, y - 17, 9, 6);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(winX + 1, y - 17, 3, 2);

      // Матовое медицинское окно салона
      const medWinX = dir === 1 ? x + 23 : x + 21;
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(medWinX, y - 17, 10, 5);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(medWinX + 1, y - 16, 8, 3);

      // Красная полоса и крупный красный крест скорой
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 1, y - 8, w - 2, 2);
      const crossX = dir === 1 ? x + 12 : x + 41;
      ctx.fillRect(crossX - 1, y - 17, 2, 8);
      ctx.fillRect(crossX - 4, y - 14, 8, 2);

      // Проблесковые маячки на высокой крыше (спереди и сзади)
      const beaconX = dir === 1 ? x + 36 : x + 11;
      const rearBeacX = dir === 1 ? x + 3 : x + w - 5;
      const flash = Math.floor(this.time * 9) % 2 === 0;
      ctx.fillStyle = flash ? 'rgba(59, 130, 246, 0.34)' : 'rgba(239, 68, 68, 0.30)';
      ctx.fillRect(beaconX - 2, y - 23, 11, 5);
      ctx.fillStyle = flash ? '#2563eb' : '#ef4444';
      ctx.fillRect(beaconX, y - 21, 3, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(beaconX + 3, y - 21, 1, 2);
      ctx.fillStyle = flash ? '#93c5fd' : '#2563eb';
      ctx.fillRect(beaconX + 4, y - 21, 3, 2);
      ctx.fillStyle = flash ? '#60a5fa' : '#2563eb';
      ctx.fillRect(rearBeacX, y - 21, 2, 2);
    } else if (pal.isSkVan) {
      // 3б. ТЁМНО-СИНИЙ МИКРОАВТОБУС СК РФ
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y - 10, w, 8);
      ctx.fillStyle = pal.body;
      ctx.fillRect(x + 1, y - 10, w - 2, 7);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(x + 1, y - 4, w - 2, 2);

      const vanX = dir === 1 ? x : x + 5;
      const vanW = w - 5;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(vanX, y - 16, vanW, 7);
      ctx.fillStyle = pal.body;
      ctx.fillRect(vanX + 1, y - 15, vanW - 2, 6);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(vanX + 1, y - 15, vanW - 2, 1);

      const winX = dir === 1 ? x + w - 14 : x + 7;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(winX, y - 14, 7, 4);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(winX + 1, y - 14, 3, 2);

      const sideWinX = dir === 1 ? x + 6 : x + 17;
      ctx.fillStyle = '#090d16';
      ctx.fillRect(sideWinX, y - 14, 22, 4);
      ctx.fillStyle = '#334155';
      ctx.fillRect(sideWinX + 2, y - 13, 6, 2);

      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 1, y - 7, w - 2, 2);
      ctx.fillRect(dir === 1 ? x + w - 4 : x + 2, y - 10, 2, 2);

      ctx.fillStyle = '#f8fafc';
      for (let tx = x + 7; tx < x + w - 8; tx += 3) {
        ctx.fillRect(tx, y - 7, 2, 1);
      }
      ctx.fillStyle = '#facc15';
      ctx.fillRect(dir === 1 ? x + 31 : x + 12, y - 8, 2, 3);

      const frontBarX = dir === 1 ? x + 30 : x + 9;
      const rearBeacX = dir === 1 ? x + 3  : x + w - 6;
      const flash = Math.floor(this.time * 10) % 2 === 0;
      ctx.fillStyle = 'rgba(59, 130, 246, 0.34)';
      ctx.fillRect(frontBarX - 2, y - 19, 9, 4);
      ctx.fillStyle = flash ? '#3b82f6' : '#1d4ed8';
      ctx.fillRect(frontBarX, y - 18, 2, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(frontBarX + 2, y - 18, 1, 2);
      ctx.fillStyle = flash ? '#1d4ed8' : '#60a5fa';
      ctx.fillRect(frontBarX + 3, y - 18, 2, 2);
      ctx.fillStyle = flash ? '#60a5fa' : '#2563eb';
      ctx.fillRect(rearBeacX, y - 18, 2, 2);
    } else {
      // 4. РАЗНЫЕ КУЗОВА ЛЕГКОВЫХ АВТО (седан, хэтчбек, универсал, кроссовер SUV, купе и СК РФ)
      const bt = pal.bodyType || 'sedan';
      const isSuv = bt === 'suv';
      const isCoupe = bt === 'coupe';
      const isWagon = bt === 'wagon';
      const isHatch = bt === 'hatchback';

      const bodyTop = isSuv ? y - 10 : y - 9;
      const bodyH = isSuv ? 8 : 7;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, bodyTop, w, bodyH);
      ctx.fillStyle = pal.body;
      ctx.fillRect(x + 1, bodyTop, w - 2, bodyH - 1);
      ctx.fillStyle = isSuv ? '#1e293b' : pal.dark;
      ctx.fillRect(x + 1, y - 4, w - 2, 2);

      let cabX, cabW, cabTop, cabH;
      if (isWagon || isSuv) {
        cabW = w - 12;
        cabX = dir === 1 ? x + 2 : x + 10;
        cabTop = isSuv ? y - 16 : y - 15;
        cabH = 6;
      } else if (isHatch) {
        cabW = w - 13;
        cabX = dir === 1 ? x + 3 : x + 10;
        cabTop = y - 15;
        cabH = 6;
      } else if (isCoupe) {
        cabW = w - 17;
        cabX = dir === 1 ? x + 8 : x + 9;
        cabTop = y - 14;
        cabH = 5;
      } else {
        cabW = w - 16;
        cabX = dir === 1 ? x + 7 : x + 9;
        cabTop = y - 15;
        cabH = 6;
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cabX - 1, cabTop, cabW + 2, cabH);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(cabX, cabTop, cabW, isCoupe ? 1 : 2);

      const winTop = cabTop + (isCoupe ? 1 : 2);
      const winH = cabH - (isCoupe ? 1 : 2);
      ctx.fillStyle = pal.isSkSedan ? '#1e293b' : '#38bdf8';
      ctx.fillRect(cabX + 1, winTop, cabW - 2, winH);
      ctx.fillStyle = pal.isSkSedan ? '#38bdf8' : '#bae6fd';
      ctx.fillRect(dir === 1 ? cabX + cabW - 7 : cabX + 2, winTop, 5, Math.min(3, winH));

      // Стойки окон под тип кузова
      ctx.fillStyle = pal.body;
      if (isWagon || isSuv) {
        ctx.fillRect(cabX + Math.floor(cabW * 0.36), winTop, 2, winH);
        ctx.fillRect(cabX + Math.floor(cabW * 0.68), winTop, 2, winH);
        // Рейлинги на крыше универсала и кроссовера
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(cabX + 2, cabTop - 1, cabW - 4, 1);
      } else if (isCoupe) {
        // Стойка двухдверного купе + спорт-спойлер на багажнике
        const coupePillarX = dir === 1 ? cabX + 8 : cabX + cabW - 10;
        ctx.fillRect(coupePillarX, winTop, 2, winH);
        ctx.fillStyle = pal.dark;
        ctx.fillRect(dir === 1 ? x + 1 : x + w - 4, y - 11, 3, 2);
      } else {
        ctx.fillRect(cabX + Math.floor(cabW / 2) - 1, winTop, 2, winH);
      }

      if (pal.isTaxi) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cabX + Math.floor(cabW / 2) - 3, cabTop - 2, 6, 2);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(cabX + Math.floor(cabW / 2) - 2, cabTop - 2, 4, 1);
      } else if (pal.isSkSedan) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + 2, y - 8, w - 4, 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 10, y - 8, 5, 1);
        ctx.fillRect(x + 25, y - 8, 5, 1);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(dir === 1 ? x + 22 : x + 18, y - 6, 2, 2);

        const barX = cabX + Math.floor(cabW / 2) - 4;
        const flash = Math.floor(this.time * 10) % 2 === 0;
        ctx.fillStyle = 'rgba(59, 130, 246, 0.32)';
        ctx.fillRect(barX - 1, y - 19, 10, 4);
        ctx.fillStyle = flash ? '#3b82f6' : '#1d4ed8';
        ctx.fillRect(barX, y - 17, 3, 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(barX + 3, y - 17, 2, 2);
        ctx.fillStyle = flash ? '#1d4ed8' : '#60a5fa';
        ctx.fillRect(barX + 5, y - 17, 3, 2);
      }
    }

    if (dir === 1) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + w - 2, y - 8, 2, 3);
      ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
      ctx.fillRect(x + w, y - 8, 10, 4);
      ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
      ctx.fillRect(x, y - 8, 2, 3);
    } else {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x, y - 8, 2, 3);
      ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
      ctx.fillRect(x - 10, y - 8, 10, 4);
      ctx.fillStyle = car.speed < 5 ? '#ff2a2a' : '#dc2626';
      ctx.fillRect(x + w - 2, y - 8, 2, 3);
    }

    if (car.blinker && Math.floor(this.time * 7) % 2 === 0) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.38)';
      ctx.fillRect(x - 1, y - 9, 4, 4);
      ctx.fillRect(x + w - 3, y - 9, 4, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, y - 8, 2, 2);
      ctx.fillRect(x + w - 2, y - 8, 2, 2);
    }

    const isHeavyWheel = pal.isFireTruck || pal.bodyType === 'boxtruck' || pal.bodyType === 'tenttruck';
    const wheelXs = pal.isFireTruck
      ? (dir === 1 ? [x + 8, x + 19, x + w - 15] : [x + 7, x + w - 27, x + w - 16])
      : (isHeavyWheel
        ? (dir === 1 ? [x + 9, x + w - 15] : [x + 7, x + w - 17])
        : [x + 6, x + w - 13]);
    for (const wx of wheelXs) {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(wx, isHeavyWheel ? y - 6 : y - 5, isHeavyWheel ? 8 : 7, isHeavyWheel ? 7 : 6);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wx + 2, isHeavyWheel ? y - 4 : y - 3, isHeavyWheel ? 4 : 3, isHeavyWheel ? 3 : 2);
    }
  }

  _drawSweeperTram(ctx, tr) {
    const x = Math.round(tr.x - tr.w / 2);
    const y = Math.round(tr.y);
    const w = tr.w;
    const dir = tr.dir;
    const isWinter = this.season === 'winter';
    const bx = x + 13;
    const bw = w - 26; // 44px — компактный служебный кузов ГС-4
    const brushStep = Math.floor(tr.brushPhase || 0) % 3;

    // Тень на рельсах
    ctx.fillStyle = 'rgba(10, 14, 22, 0.50)';
    ctx.fillRect(x + 2, y - 1, w - 4, 2);

    // Ходовые тележки и рама
    ctx.fillStyle = '#090d16';
    for (const bogieX of [bx + 5, bx + bw - 15]) {
      ctx.fillRect(bogieX, y - 3, 10, 4);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(bogieX + 1, y - 1, 3, 2);
      ctx.fillRect(bogieX + 6, y - 1, 3, 2);
      ctx.fillStyle = '#090d16';
    }
    // Серая стальная платформа-рама
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 8, y - 5, w - 16, 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 9, y - 5, w - 18, 1);

    // Подножка-лесенка под центральной дверью
    const midDoorX = bx + 19;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(midDoorX, y - 4, 6, 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(midDoorX + 1, y - 3, 4, 1);
    ctx.fillRect(midDoorX + 1, y - 1, 4, 1);

    // Вращающиеся щётки и изогнутые металлические щитки спереди и сзади
    const drawBrushEnd = (endX, isRight) => {
      // Вращающийся барабан щётки (9x5)
      const rx = isRight ? endX + 3 : endX + 1;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(rx, y - 5, 9, 5);
      // Полосы щетины с анимацией вращения (с фирменными синими вставками щёток, как на фото)
      for (let i = 0; i < 9; i += 2) {
        const shift = (i + brushStep) % 3;
        ctx.fillStyle = shift === 0
          ? (isWinter ? '#e2e8f0' : '#94a3b8')
          : (shift === 1 ? '#2563eb' : '#475569');
        ctx.fillRect(rx + i, y - 4, 1, 4);
      }
      if (isWinter) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(rx + ((brushStep * 3) % 7), y - 2, 2, 1);
      }

      // Изогнутый защитный кожух/отвал над щёткой
      ctx.fillStyle = '#475569';
      if (isRight) {
        ctx.fillRect(endX, y - 11, 10, 6);
        ctx.fillRect(endX + 10, y - 10, 3, 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(endX + 1, y - 10, 8, 4);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(endX + 2, y - 10, 7, 1);
      } else {
        ctx.fillRect(endX + 3, y - 11, 10, 6);
        ctx.fillRect(endX, y - 10, 3, 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(endX + 4, y - 10, 8, 4);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(endX + 4, y - 10, 7, 1);
      }
    };
    drawBrushEnd(x, false);
    drawBrushEnd(x + w - 13, true);

    // Красный ромбовидный пантограф на крыше (как у московского ГС-4 «0513»)
    const pantX = bx + Math.floor(bw / 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(pantX - 5, y - 21, 11, 1);
    this._drawPixelLine(ctx, pantX, y - 21, pantX - 7, y - 26, '#dc2626', 1);
    this._drawPixelLine(ctx, pantX - 7, y - 26, pantX, y - 31, '#ef4444', 1);
    this._drawPixelLine(ctx, pantX, y - 21, pantX + 7, y - 26, '#dc2626', 1);
    this._drawPixelLine(ctx, pantX + 7, y - 26, pantX, y - 31, '#ef4444', 1);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(pantX - 4, y - 31, 9, 1);

    // Оборудование на крыше (вентиляционный короб + мигающий оранжевый спецмаячок)
    const boxX = dir === 1 ? (bx + bw - 9) : (bx + 3);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(boxX, y - 23, 6, 3);
    ctx.fillStyle = '#475569';
    ctx.fillRect(boxX + 1, y - 22, 4, 1);

    const beaconX = dir === 1 ? (bx + 4) : (bx + bw - 6);
    const beaconFlash = Math.floor(this.time * 8) % 2 === 0;
    if (beaconFlash) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.36)';
      ctx.fillRect(beaconX - 2, y - 25, 6, 5);
    }
    ctx.fillStyle = beaconFlash ? '#fef08a' : '#d97706';
    ctx.fillRect(beaconX, y - 22, 2, 2);

    // Основной жёлто-красный кузов снегоочистителя (44x16)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx, y - 20, bw, 16);

    // Верхняя половина — яркий жёлтый
    ctx.fillStyle = '#eab308';
    ctx.fillRect(bx + 1, y - 19, bw - 2, 7);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(bx + 2, y - 19, bw - 4, 1);

    // Нижняя половина — насыщенный красный
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx + 1, y - 12, bw - 2, 7);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(bx + 1, y - 6, bw - 2, 1);

    // Центральная узкая служебная дверь
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(midDoorX + 1, y - 19, 4, 14);
    ctx.fillStyle = '#334155';
    ctx.fillRect(midDoorX + 2, y - 18, 2, 12);

    // Бортовой номер «0513» белыми пикселями на красном борту
    ctx.fillStyle = '#f8fafc';
    const numX = dir === 1 ? (bx + 27) : (bx + 10);
    ctx.fillRect(numX, y - 9, 1, 2);
    ctx.fillRect(numX + 2, y - 9, 2, 1);
    ctx.fillRect(numX + 2, y - 8, 1, 1);
    ctx.fillRect(numX + 5, y - 9, 1, 2);
    ctx.fillRect(numX + 7, y - 9, 1, 2);

    // Скобы-ступеньки на крышу вдоль жёлтого борта
    const ladX = dir === 1 ? (bx + bw - 12) : (bx + 9);
    ctx.fillStyle = '#92400e';
    for (let ry = y - 18; ry <= y - 13; ry += 2) {
      ctx.fillRect(ladX, ry, 3, 1);
    }

    // Окна передней и задней кабин с тёплым светом и силуэтом водителя
    const frontCabX = dir === 1 ? (bx + bw - 8) : (bx + 2);
    for (const wx of [bx + 2, bx + bw - 8]) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wx, y - 18, 6, 6);
      ctx.fillStyle = wx === frontCabX ? '#fde68a' : '#f5d07a';
      ctx.fillRect(wx + 1, y - 17, 4, 4);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(wx + 1, y - 17, 4, 1);
      if (wx === frontCabX) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(wx + 2, y - 16, 2, 3);
      }
    }

    // Фара спереди и красный габарит сзади
    const beamAlpha = this.isNight ? '0.38' : '0.24';
    if (dir === 1) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bx + bw - 2, y - 10, 2, 2);
      ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
      ctx.fillRect(bx + bw, y - 11, 14, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx, y - 10, 2, 2);
    } else {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bx, y - 10, 2, 2);
      ctx.fillStyle = 'rgba(254, 240, 138, ' + beamAlpha + ')';
      ctx.fillRect(bx - 14, y - 11, 14, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx + bw - 2, y - 10, 2, 2);
    }
  }

  _drawTram(ctx, tr) {
    if (tr.isSweeper) {
      this._drawSweeperTram(ctx, tr);
      return;
    }
    const showOpenDoors = (tr.doorsOpen && tr.dir === 1) ? 1 : 0;
    const key = `tram|${tr.w}|${tr.dir}|${showOpenDoors}`;
    const sw = tr.w + 32;
    const sh = 39;
    const ax = 16 + Math.round(tr.w / 2);
    const ay = 34;
    const sp = this._getActorSpriteCached(key, sw, sh, ax, ay, (octx, ox, oy) => {
      this._renderTramPixels(octx, {
        x: ox,
        y: oy,
        w: tr.w,
        dir: tr.dir,
        doorsOpen: Boolean(showOpenDoors)
      });
    });
    ctx.drawImage(sp.canvas, Math.round(tr.x) - sp.anchorX, Math.round(tr.y) - sp.anchorY);
  }

  _renderTramPixels(ctx, tr) {
    const x = Math.round(tr.x - tr.w / 2);
    const y = Math.round(tr.y);
    const w = tr.w;
    const dir = tr.dir;
    const showOpenDoors = tr.doorsOpen && dir === 1;

    ctx.fillStyle = 'rgba(10, 14, 22, 0.48)';
    ctx.fillRect(x + 4, y - 1, w - 8, 2);
    ctx.fillStyle = '#090d16';
    for (const bogieX of [x + 12, x + 60, x + 108]) {
      ctx.fillRect(bogieX, y - 2, 16, 3);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bogieX + 2, y - 1, 3, 2);
      ctx.fillRect(bogieX + 11, y - 1, 3, 2);
      ctx.fillStyle = '#090d16';
    }

    // Красный полупантограф московского «Витязя-М»
    const pantX = dir === 1 ? x + w - 26 : x + 26;
    const kneeX = pantX + dir * 5;
    const topX = pantX + dir * 1;
    this._drawPixelLine(ctx, pantX, y - 20, kneeX, y - 26, '#dc2626', 1);
    this._drawPixelLine(ctx, kneeX, y - 26, topX, y - 30, '#ef4444', 1);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(topX - 3, y - 30, 7, 1);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 12, y - 21, 22, 1);
    ctx.fillRect(x + 54, y - 21, 22, 1);
    ctx.fillRect(x + 96, y - 21, 22, 1);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y - 20, w, 19);

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(x + 2, y - 19, w - 4, 13);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(x + 2, y - 6, w - 4, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 2, y - 7, w - 4, 1);

    // Чёрный пояс остекления и фирменная волнистая лента «Московский транспорт» сверху
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 3, y - 18, w - 6, 10);
    ctx.fillStyle = '#cbd5e1';
    for (let ox = 5; ox < w - 9; ox += 4) {
      ctx.fillRect(x + ox, y - 18, 2, 1);
      ctx.fillRect(x + ox + 2, y - 17, 2, 1);
    }

    // Две гармошки между 3 секциями (задняя 44px, средняя 34px, передняя 46px)
    const accordions = dir === 1 ? [x + 45, x + 83] : [x + 48, x + 86];
    for (const bx of accordions) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx, y - 19, 4, 17);
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx + 1, y - 18, 1, 15);
      ctx.fillRect(bx + 2, y - 18, 1, 15);
    }

    // Тёплый освещённый салон (окна по всем 3 секциям)
    const winSpans = dir === 1
      ? [[x + 10, 6], [x + 26, 7], [x + 51, 14], [x + 67, 14], [x + 99, 7], [x + 116, 6]]
      : [[x + 14, 13], [x + 30, 15], [x + 54, 14], [x + 70, 14], [x + 92, 15], [x + 110, 16]];
    for (const [wx, ww] of winSpans) {
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(wx, y - 16, ww, 6);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(wx + 1, y - 16, Math.max(2, ww - 2), 2);
      ctx.fillStyle = '#475569';
      ctx.fillRect(wx + 2, y - 13, Math.min(3, ww - 3), 3);
      if (ww >= 12) {
        ctx.fillRect(wx + ww - 5, y - 13, 3, 3);
      }
    }

    // Пиктограмма коляски/велосипеда на белом борту средней секции (как на фото Витязь-М)
    const midIconX = dir === 1 ? (x + 61) : (x + 65);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(midIconX, y - 9, 4, 2);
    ctx.fillRect(midIconX + 6, y - 9, 3, 2);

    // 6 полноценных дверей «Витязя-М» (2 одностворчатые по краям + 4 двустворчатые, с жёлтыми порогами)
    if (dir === 1) {
      const doorSpecs = [
        { dx: x + 4,   dw: 5 }, // задняя одинарная
        { dx: x + 17,  dw: 8 }, // задняя секция, двойная 1
        { dx: x + 34,  dw: 8 }, // задняя секция, двойная 2
        { dx: x + 90,  dw: 8 }, // передняя секция, двойная 3
        { dx: x + 107, dw: 8 }, // передняя секция, двойная 4
        { dx: x + 123, dw: 5 }  // передняя одинарная у кабины
      ];
      for (const ds of doorSpecs) {
        if (showOpenDoors) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(ds.dx, y - 16, ds.dw, 13);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(ds.dx, y - 16, 1, 13);
          ctx.fillRect(ds.dx + ds.dw - 1, y - 16, 1, 13);
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(ds.dx, y - 16, ds.dw, 13);
          // Стёкла дверей с тёплым светом салона внутри
          ctx.fillStyle = '#e6c670';
          if (ds.dw >= 8) {
            ctx.fillRect(ds.dx + 1, y - 15, 2, 7);
            ctx.fillRect(ds.dx + 5, y - 15, 2, 7);
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(ds.dx + 1, y - 15, 2, 2);
            ctx.fillRect(ds.dx + 5, y - 15, 2, 2);
          } else {
            ctx.fillRect(ds.dx + 1, y - 15, 3, 7);
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(ds.dx + 1, y - 15, 3, 2);
          }
        }
        // Жёлтая ступенька-порог под каждой дверью (характерная деталь с фото 5 и 7)
        ctx.fillStyle = '#facc15';
        ctx.fillRect(ds.dx, y - 3, ds.dw, 1);
      }
    }

    // Освещённая кабина водителя (тёплый свет + силуэт водителя) и фары
    if (dir === 1) {
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + w - 7, y - 16, 5, 7);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(x + w - 6, y - 16, 3, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + w - 6, y - 13, 2, 4);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(x + w - 12, y - 18, 7, 1);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + w - 2, y - 5, 2, 2);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
      ctx.fillRect(x + w, y - 6, 12, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x, y - 5, 2, 2);
    } else {
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + 2, y - 16, 5, 7);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(x + 3, y - 16, 3, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 4, y - 13, 2, 4);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(x + 5, y - 18, 7, 1);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x, y - 5, 2, 2);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
      ctx.fillRect(x - 12, y - 6, 12, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + w - 2, y - 5, 2, 2);
    }
  }

  _drawYellowGarlandTree(ctx, x, baseY, idx) {
    // Статичный каркас дерева (кадка, ствол и 11 веток) кэшируем на спрайте — каждый кадр мерцают только лампочки
    const baseSp = this._getSpriteCached('garland_tree_base', 37, 50, 18, 46, (octx, ox, oy) => {
      octx.fillStyle = this.isNight ? 'rgba(8, 12, 20, 0.34)' : 'rgba(15, 23, 42, 0.24)';
      octx.fillRect(ox - 7, oy, 16, 2);

      octx.fillStyle = '#475569';
      octx.fillRect(ox - 6, oy - 4, 13, 5);
      octx.fillStyle = '#94a3b8';
      octx.fillRect(ox - 5, oy - 4, 11, 3);
      octx.fillStyle = '#cbd5e1';
      octx.fillRect(ox - 5, oy - 4, 11, 1);

      octx.fillStyle = '#cbd5e1';
      octx.fillRect(ox - 2, oy - 19, 5, 15);
      octx.fillStyle = '#f8fafc';
      octx.fillRect(ox - 1, oy - 19, 3, 15);

      const branches = [
        [0, -15, -15, -28], [0, -15, 15, -28],
        [0, -18, -11, -36], [0, -18, 11, -36],
        [0, -19, -5, -42],  [0, -19, 5, -42],
        [0, -19, 0, -44],
        [-8, -23, -17, -33], [8, -23, 17, -33],
        [-6, -29, -14, -39], [6, -29, 14, -39]
      ];
      for (const [x1, y1, x2, y2] of branches) {
        this._drawPixelLine(octx, ox + x1, oy + y1, ox + x2, oy + y2, '#d8e0ea', 1);
      }
    });
    ctx.drawImage(baseSp.canvas, Math.round(x) - baseSp.anchorX, Math.round(baseY) - baseSp.anchorY);

    const garlandPts = [
      [-2, -5], [2, -6], [-1, -8], [1, -9], [-2, -11], [2, -12], [-1, -14], [1, -16], [0, -18],
      [-16, -28], [-13, -25], [-10, -22], [-7, -19], [-4, -17],
      [16, -28],  [13, -25],  [10, -22],  [7, -19],  [4, -17],
      [-17, -33], [-14, -32], [-11, -29], [-8, -26], [-5, -23], [-2, -21],
      [17, -33],  [14, -32],  [11, -29],  [8, -26],  [5, -23],  [2, -21],
      [-14, -39], [-11, -37], [-8, -34],  [-5, -31], [-2, -28],
      [14, -39],  [11, -37],  [8, -34],   [5, -31],  [2, -28],
      [-10, -41], [-7, -39],  [-4, -36],  [-1, -33], [0, -30],
      [10, -41],  [7, -39],   [4, -36],   [1, -33],
      [-6, -43],  [-3, -42],  [0, -40],   [3, -42],  [6, -43],
      [-2, -45],  [0, -45],   [2, -45],   [0, -37],  [-4, -25], [4, -25]
    ];

    const palette = ['#ffab00', '#ffd600', '#ffe047', '#fff59d'];
    for (let i = 0; i < garlandPts.length; i++) {
      const [ox, oy] = garlandPts[i];
      const phase = Math.sin(this.time * 5.2 + i * 1.15 + idx * 2.1);
      const colIdx = phase > 0.62 ? 3 : (phase > 0.1 ? 2 : (phase > -0.45 ? 1 : 0));
      ctx.fillStyle = palette[colIdx];
      ctx.fillRect(x + ox - 1, baseY + oy - 1, 2, 2);

      if (phase > 0.8) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + ox, baseY + oy, 1, 1);
      }
    }
  }

  _drawWinterNewYearTree(ctx, x, baseY) {
    const isNight = this.isNight;
    const tipY = baseY - 5 - 51 - 4;

    // Статичная часть ёлки (хвоя, тень, ограждение и шары) кэшируется 1 раз
    const treeSp = this._getSpriteCached('ny_tree_base', 31, 68, 15, 64, (octx, ox, oy) => {
      octx.fillStyle = isNight ? 'rgba(8, 12, 20, 0.42)' : 'rgba(15, 23, 42, 0.26)';
      octx.fillRect(ox - 13, oy - 1, 27, 3);
      octx.fillRect(ox - 10, oy - 2, 21, 1);

      const darkCol  = isNight ? '#071d12' : '#0d3320';
      const midCol   = isNight ? '#0f3320' : '#164d30';
      const lightCol = isNight ? '#194d32' : '#236e45';
      const snowCol  = isNight ? '#cbd5e1' : '#f1f7fd';

      const tiers = 11;
      const treeBotY = oy - 5;
      const crownH = 51;
      for (let t = 0; t < tiers; t++) {
        const frac = t / (tiers - 1);
        const ty = Math.round(treeBotY - frac * crownH);
        const halfW = Math.max(1, Math.round((1 - frac * 0.92) * 13));
        const rowH = t < tiers - 2 ? 6 : 5;

        octx.fillStyle = darkCol;
        octx.fillRect(ox - halfW, ty - rowH + 1, halfW * 2 + 1, rowH);
        octx.fillStyle = midCol;
        octx.fillRect(ox - halfW + 1, ty - rowH, Math.max(1, halfW * 2 - 1), rowH - 1);
        if (halfW >= 3) {
          octx.fillStyle = lightCol;
          octx.fillRect(ox - halfW + 1, ty - rowH, Math.max(1, halfW - 1), 2);
        }
        if (t > 0 && t < tiers - 1 && halfW >= 3) {
          octx.fillStyle = snowCol;
          octx.fillRect(ox - halfW, ty - rowH + 1, 2, 1);
          if (t % 2 === 0) {
            octx.fillRect(ox + halfW - 1, ty - rowH + 1, 2, 1);
          }
        }
      }
      const localTipY = treeBotY - crownH - 4;
      octx.fillStyle = darkCol;
      octx.fillRect(ox - 1, localTipY, 3, 4);
      octx.fillStyle = midCol;
      octx.fillRect(ox, localTipY - 2, 1, 4);

      octx.fillStyle = '#9a3412';
      octx.fillRect(ox - 10, oy - 5, 21, 5);
      octx.fillStyle = isNight ? '#f97316' : '#ea580c';
      octx.fillRect(ox - 9, oy - 4, 19, 4);
      octx.fillStyle = '#fde047';
      octx.fillRect(ox - 9, oy - 5, 19, 1);
      octx.fillStyle = '#7c2d12';
      octx.fillRect(ox - 3, oy - 4, 1, 4);
      octx.fillRect(ox + 3, oy - 4, 1, 4);
      octx.fillStyle = '#fef08a';
      for (const lx of [-7, -5, -1, 1, 5, 7]) {
        octx.fillRect(ox + lx, oy - 3, 1, 1);
      }
      octx.fillStyle = '#fed7aa';
      for (const lx of [-8, -6, 0, 6, 8]) {
        octx.fillRect(ox + lx, oy - 2, 1, 1);
      }

      const baubles = [
        [-9, -9, '#eab308'], [-4, -10, '#dc2626'], [2, -9, '#e2e8f0'], [8, -10, '#eab308'],
        [-8, -16, '#e2e8f0'], [-2, -17, '#eab308'], [5, -16, '#dc2626'], [9, -15, '#eab308'],
        [-7, -23, '#dc2626'], [0, -24, '#e2e8f0'], [6, -23, '#eab308'],
        [-5, -30, '#eab308'], [1, -31, '#dc2626'], [5, -29, '#e2e8f0'],
        [-4, -37, '#e2e8f0'], [2, -38, '#eab308'],
        [-2, -44, '#dc2626'], [2, -45, '#eab308'],
        [0, -50, '#e2e8f0']
      ];
      for (let i = 0; i < baubles.length; i++) {
        const [bx, by, col] = baubles[i];
        octx.fillStyle = col;
        octx.fillRect(ox + bx, oy + by, 2, 2);
        octx.fillStyle = '#ffffff';
        octx.fillRect(ox + bx, oy + by, 1, 1);
      }
    });
    ctx.drawImage(treeSp.canvas, Math.round(x) - treeSp.anchorX, Math.round(baseY) - treeSp.anchorY);

    // Тёплые мерцающие золотые гирлянды (россыпь огоньков, как на фото ёлки МЭИ)
    const lights = [
      [-11, -8], [-7, -8], [-2, -7], [4, -8], [10, -8],
      [-9, -13], [-5, -14], [0, -13], [4, -14], [9, -13],
      [-8, -20], [-4, -19], [1, -20], [6, -19], [8, -20],
      [-6, -26], [-2, -27], [3, -26], [6, -27],
      [-5, -33], [-1, -34], [3, -33], [5, -34],
      [-4, -40], [0, -41], [3, -40],
      [-2, -47], [1, -48], [0, -53]
    ];
    for (let i = 0; i < lights.length; i++) {
      const [lx, ly] = lights[i];
      const ph = Math.sin(this.time * 4.6 + i * 1.37);
      ctx.fillStyle = ph > 0.45 ? '#fffbeb' : (ph > -0.25 ? '#fde047' : '#f59e0b');
      ctx.fillRect(x + lx, baseY + ly, 1, 1);
      if (isNight && ph > 0.65) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.32)';
        ctx.fillRect(x + lx - 1, baseY + ly - 1, 3, 3);
      }
    }

    // Светящиеся золотые снежинки-звёздочки на ветвях
    const flakes = [[-5, -21], [4, -34], [-1, -14]];
    for (let i = 0; i < flakes.length; i++) {
      const [fx, fy] = flakes[i];
      const fPulse = 0.72 + 0.28 * Math.sin(this.time * 3.8 + i * 2.1);
      ctx.fillStyle = 'rgba(254, 240, 138, ' + (isNight ? 0.34 : 0.20) * fPulse + ')';
      ctx.fillRect(x + fx - 2, baseY + fy - 2, 5, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + fx - 1, baseY + fy, 3, 1);
      ctx.fillRect(x + fx, baseY + fy - 1, 1, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + fx, baseY + fy, 1, 1);
    }

    // Яркая сияющая бело-золотая звезда на макушке
    const starY = tipY - 3;
    const starGlow = (isNight ? 0.40 : 0.22) + 0.08 * Math.sin(this.time * 5.0);
    ctx.fillStyle = 'rgba(255, 252, 230, ' + starGlow.toFixed(2) + ')';
    ctx.fillRect(x - 4, starY - 4, 9, 9);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x - 3, starY, 7, 1);
    ctx.fillRect(x, starY - 3, 1, 7);
    ctx.fillRect(x - 2, starY - 2, 1, 1);
    ctx.fillRect(x + 2, starY - 2, 1, 1);
    ctx.fillRect(x - 2, starY + 2, 1, 1);
    ctx.fillRect(x + 2, starY + 2, 1, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 1, starY - 1, 3, 3);
  }

_drawDaytimeFacadeShadows(ctx, roofFell) {
    // Глубокие падающие тени под карнизами крыльев, павильонов и балконов/террасы
    ctx.fillStyle = 'rgba(30, 35, 46, 0.20)';
    ctx.fillRect(LEFT_PAV_X1, 90, 54, 2);
    ctx.fillRect(RIGHT_PAV_X1, 90, 54, 2);
    ctx.fillRect(LEFT_PAV_X1, 108, RISALIT_X1 - LEFT_PAV_X1, 4);
    ctx.fillRect(RISALIT_X2, 108, RIGHT_PAV_X2 - RISALIT_X2, 4);

    // Тень под парапетом террасы (y = 220..223) по всей ширине здания
    ctx.fillRect(LEFT_PAV_X1, 220, RIGHT_PAV_X2 - LEFT_PAV_X1, 3);

    // Глубина портика (оба внутренних откоса обращены к центру камеры X = 320) и лёгкий объём ризалита
    ctx.fillStyle = 'rgba(30, 35, 46, 0.16)';
    ctx.fillRect(PORTICO_X1, 110, 7, 96);
    ctx.fillStyle = 'rgba(30, 35, 46, 0.13)';
    ctx.fillRect(PORTICO_X2 - 7, 110, 7, 96);
    ctx.fillStyle = 'rgba(30, 35, 46, 0.12)';
    ctx.fillRect(RISALIT_X2 - 3, 46, 3, 214);

    if (!roofFell) {
      // Тень под скатами фронтона и под антаблементом портика
      ctx.fillStyle = 'rgba(30, 35, 46, 0.22)';
      ctx.fillRect(PORTICO_X1, 110, PORTICO_X2 - PORTICO_X1, 5);
      ctx.fillRect(212, 94, 216, 2);
      ctx.fillStyle = 'rgba(30, 35, 46, 0.16)';
      ctx.fillRect(RISALIT_X1, 49, RISALIT_X2 - RISALIT_X1, 2);
    }

    // Чёткие тени под подоконниками окон портика и крыльев
    ctx.fillStyle = 'rgba(30, 35, 46, 0.22)';
    for (const w of this.porticoWindows) {
      ctx.fillRect(w.x - 1, w.y + w.h + 2, 17, 2);
    }
    for (const w of this.wingWindows) {
      ctx.fillRect(w.x - 1, w.y + w.h + 2, w.isPair ? 17 : w.w + 2, 2);
    }
    for (const sx of [197, 435]) {
      ctx.fillRect(sx - 3, 182, 14, 2);
      ctx.fillRect(sx - 1, 204, 10, 2);
      ctx.fillRect(sx - 1, 248, 10, 2);
    }
  }

_drawPixelLine(ctx, x0, y0, x1, y1, color, size = 1) {
    let ix0 = Math.round(x0), iy0 = Math.round(y0);
    const ix1 = Math.round(x1), iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0), sx = ix0 < ix1 ? 1 : -1;
    const dy = -Math.abs(iy1 - iy0), sy = iy0 < iy1 ? 1 : -1;
    let err = dx + dy;
    ctx.fillStyle = color;
    while (true) {
      ctx.fillRect(ix0, iy0, size, size);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ix0 += sx; }
      if (e2 <= dx) { err += dx; iy0 += sy; }
    }
  }
});
