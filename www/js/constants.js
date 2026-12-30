'use strict';

/**
 * Копирует методы и геттеры/сеттеры из вспомогательного класса в основной прототип.
 * Работает напрямую при открытии index.html, в Electron, Capacitor, PWA и Wallpaper Engine.
 */
function extendClass(TargetClass, MixinClass) {
  const descriptors = Object.getOwnPropertyDescriptors(MixinClass.prototype);
  delete descriptors.constructor;
  for (const key of Object.keys(descriptors)) {
    if (Object.prototype.hasOwnProperty.call(TargetClass.prototype, key)) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[MPEI] extendClass duplicate method overwritten:', key);
      }
    }
  }
  Object.defineProperties(TargetClass.prototype, descriptors);
}

/* =====================================================================
   1. КОНСТАНТЫ ШИРОКОФОРМАТНОЙ ПАНОРАМЫ 640x360 (16:9, СТРОГАЯ СИММЕТРИЯ)
   ===================================================================== */
const W = 640;
const H = 360;
const ASPECT_MODES = [
  { id: '16x9',   w: 880,  h: 496, isMobile: false, label: 'ЭКРАН: 16:9' },
  { id: '16x10',  w: 792,  h: 496, isMobile: false, label: 'ЭКРАН: 16:10' },
  { id: '21x9',   w: 1056, h: 448, isMobile: false, label: 'ЭКРАН: 21:9' },
  { id: '4x3',    w: 640,  h: 480, isMobile: false, label: 'ЭКРАН: 4:3' },
  { id: '9x19_5', w: 306,  h: 663, isMobile: true,  label: 'ЭКРАН: 9:19.5 ТЕЛ' },
  { id: '9x20',   w: 306,  h: 680, isMobile: true,  label: 'ЭКРАН: 9:20 ТЕЛ' },
  { id: '5x4',    w: 640,  h: 512, isMobile: false, label: 'ЭКРАН: 5:4' }
];
const SETTINGS_KEY = 'mpei_wallpaper_pc_16x9_prefs_v5';

// Центральный ризалит с 6 парными колоннами (x = 212..428, ось симметрии = 320)
const PORTICO_X1 = 212;
const PORTICO_X2 = 428;
const RISALIT_X1 = 190;
const RISALIT_X2 = 450;
const COLUMN_XS = [225, 263, 301, 339, 377, 415];
const COLUMN_TOP_Y = 110;
const COLUMN_BOT_Y = 206;
const TERRACE_TOP_Y = 206;

// Угловые трёхпролётные павильоны с колоннами (полные крылья: 1 одиночное + 8 пар + 1 одиночное на каждое крыло)
const LEFT_PAV_X1 = -69;
const LEFT_PAV_X2 = -15;
const RIGHT_PAV_X1 = 655;
const RIGHT_PAV_X2 = 709;

// Пилястры, верхние прожекторы и настенные бра 1-го этажа крыльев и угловых павильонов (строгая симметрия относительно X = 320)
const WING_PILASTERS_X = [
  -2, 20, 42, 64, 86, 108, 130, 152, 174,
  463, 485, 507, 529, 551, 573, 595, 617, 639
];
const WING_UPLIGHT_XS = [
  LEFT_PAV_X1 + 2, LEFT_PAV_X1 + 17, LEFT_PAV_X1 + 34, LEFT_PAV_X2 - 3,
  -1, 21, 43, 65, 87, 109, 131, 153, 175,
  464, 486, 508, 530, 552, 574, 596, 618, 640,
  RIGHT_PAV_X1 + 2, RIGHT_PAV_X1 + 17, RIGHT_PAV_X1 + 34, RIGHT_PAV_X2 - 3
];
const WARM_SCONCE_XS = [
  LEFT_PAV_X1 + 2, LEFT_PAV_X1 + 18, LEFT_PAV_X1 + 35, LEFT_PAV_X2 - 3,
  -2, 20, 42, 64, 86, 108, 130, 152, 174,
  463, 485, 507, 529, 551, 573, 595, 617, 639,
  RIGHT_PAV_X1 + 2, RIGHT_PAV_X1 + 18, RIGHT_PAV_X1 + 35, RIGHT_PAV_X2 - 3
];

// Скрытая кнопка на часах террасы МЭИ
const CLOCK_HITBOX = { x1: 296, x2: 344, y1: 202, y2: 224 };

const SEASONS = [
  { id: 'summer', label: 'СЕЗОН: ЛЕТО' },
  { id: 'autumn', label: 'СЕЗОН: ОСЕНЬ' },
  { id: 'winter', label: 'СЕЗОН: ЗИМА' },
  { id: 'spring', label: 'СЕЗОН: ВЕСНА' }
];

const WEATHER_MODES = [
  { id: 'clear',    label: 'ЯСНО' },
  { id: 'cloudy',   label: 'ОБЛАЧНО' },
  { id: 'overcast', label: 'ПАСМУРНО' },
  { id: 'fog',      label: 'ТУМАН' },
  { id: 'rain',     label: 'ДОЖДЬ' },
  { id: 'snow',     label: 'СНЕГ' },
  { id: 'blizzard', label: 'МЕТЕЛЬ' },
  { id: 'storm',    label: 'ГРОЗА' }
];
const MPEI_COORDS = { lat: 55.755, lon: 37.708 };
const LIVE_WEATHER_CACHE_KEY = 'mpei_live_weather_cache_v1';

// 3 верхних этажа окон + широкий первый этаж
const WIN_H = 20;
const FLOOR_YS = [117, 146, 175];

// 5 входных арок центрального цоколя и зимние световые деревья на простенках
const ARCH_XS = [236, 278, 320, 362, 404];
const ARCH_EXIT_Y = 264;
const WINTER_TREE_XS = [257, 299, 341, 383];
const WINTER_TREE_BASE_Y = 288;
const WINTER_ELKA_X = 424;
const WINTER_ELKA_BASE_Y = 276;

// Оси второстепенных улиц на выходе к Красноказарменной и внешние газоны за ними
const LEFT_SIDE_ROAD_CX = -89;
const RIGHT_SIDE_ROAD_CX = 732;
const BOT_SIDE_ROAD_CX = 26;   // 1-й Краснокурсантский пр-д: строго вертикально вниз под дальней половиной левого крыла МЭИ
const BOT_ROAD_HALF_W = 22;    // Ширина 44px — две полноценные полосы по 22px (левая вниз, правая вверх)
const SIDE_ROAD_PERSP_SHIFT = 12; // Честная 1-точечная перспектива: к горизонту (y = 245) улицы сходятся к центру (X = 320)
function getSideRoadCenterX(side, y) {
  const depth = Math.max(0, Math.min(1, (288 - y) / 43));
  const shift = depth * SIDE_ROAD_PERSP_SHIFT;
  return side === 'left' ? (LEFT_SIDE_ROAD_CX + shift) : (RIGHT_SIDE_ROAD_CX - shift);
}
function getBotRoadGeom() {
  return {
    cx: BOT_SIDE_ROAD_CX,
    halfW: BOT_ROAD_HALF_W
  };
}
const OUTER_LEFT_LAWN_X2 = -102;
const OUTER_RIGHT_LAWN_X1 = 746;

// Внутренние газоны перед длинными боковыми крыльями
const LEFT_LAWN_X1 = -78;
const LEFT_LAWN_X2 = 178;
const RIGHT_LAWN_X1 = 462;
const RIGHT_LAWN_X2 = 718;

// variant: 0 = клён, 1 = берёза, 2 = липа, 3 = рябина
const LAWN_TREES = [
  { x: -62, y: 281, scale: 0.95, warmAccent: true,  variant: 0 },
  { x: -24, y: 283, scale: 1.00, warmAccent: false, variant: 1 },
  { x: 10,  y: 280, scale: 0.94, warmAccent: false, variant: 2 },
  { x: 36,  y: 284, scale: 0.92, warmAccent: false, variant: 3 },
  { x: 70,  y: 281, scale: 0.96, warmAccent: true,  variant: 0 },
  { x: 100, y: 283, scale: 1.00, warmAccent: false, variant: 1 },
  { x: 126, y: 279, scale: 0.94, warmAccent: false, variant: 2 },
  { x: 144, y: 284, scale: 0.90, warmAccent: false, variant: 3 },
  { x: 496, y: 284, scale: 0.92, warmAccent: false, variant: 3 },
  { x: 514, y: 279, scale: 1.00, warmAccent: false, variant: 1 },
  { x: 540, y: 283, scale: 0.96, warmAccent: true,  variant: 0 },
  { x: 570, y: 281, scale: 0.96, warmAccent: false, variant: 2 },
  { x: 604, y: 284, scale: 0.92, warmAccent: false, variant: 3 },
  { x: 630, y: 280, scale: 0.94, warmAccent: false, variant: 2 },
  { x: 664, y: 283, scale: 1.00, warmAccent: false, variant: 1 },
  { x: 702, y: 281, scale: 0.95, warmAccent: true,  variant: 0 }
];

const BLUE_SPRUCES = [
  { x: -42, y: 283, h: 46 },
  { x: 52,  y: 282, h: 46 },
  { x: 161, y: 282, h: 48 },
  { x: 479, y: 282, h: 48 },
  { x: 588, y: 282, h: 46 },
  { x: 682, y: 283, h: 46 }
];

const STREETLAMPS_X = [-75, -18, 38, 96, 155, 485, 544, 602, 658, 715];

// Аккуратные деревья по краям на ультрашироких экранах (не перекрывают фасады ЖК «Лефортово Парк» и дома № 19)
const ULTRAWIDE_TREES = [
  { x: -242, y: 282, scale: 0.78, warmAccent: false },
  { x: -174, y: 282, scale: 0.74, warmAccent: true  }
];
const ULTRAWIDE_SPRUCES = [];
const ULTRAWIDE_LAMPS_X = [-224, -168, -118, 758, 816, 874];

const SIDEWALK_MIN_Y = 272;
const SIDEWALK_MAX_Y = 289;
const NARROW_FRONT_WALK_Y = 290.6;

const UPPER_LANE_YS = [302, 311];
const TRAM_UPPER_Y  = 323;
const TRAM_LOWER_Y  = 338;
const LOWER_LANE_YS = [349, 358];

// Зебра и светофор внутри правого края симметричной площади (как в вертикальной версии)
const TRAM_MID_STOP_X = 308;
const CROSSWALK_X1 = 400;
const CROSSWALK_X2 = 422;
const TRAFFIC_LIGHT_X = 429;
const TRAFFIC_LIGHT_BASE_Y = 292;

/* =====================================================================
   2. ШРИФТ ФРИЗА И ЧАСТИЦЫ ДЫМКА СИГАРЕТ
   ===================================================================== */
const FONT_FRIEZE = {
  ' ': ['000','000','000','000','000'],
  'М': ['10001','11011','10101','10001','10001'],
  'О': ['0110','1001','1001','1001','0110'],
  'С': ['0111','1000','1000','1000','0111'],
  'К': ['1001','1010','1100','1010','1001'],
  'В': ['1110','1001','1110','1001','1110'],
  'И': ['1001','1001','1011','1101','1001'],
  'Й': ['0110','1001','1011','1101','1001'],
  'Э': ['1110','0001','0111','0001','1110'],
  'Н': ['1001','1001','1111','1001','1001'],
  'Е': ['1111','1000','1110','1000','1111'],
  'Р': ['1110','1001','1110','1000','1000'],
  'Г': ['1111','1000','1000','1000','1000'],
  'Т': ['11111','00100','00100','00100','00100'],
  'Ч': ['1001','1001','0111','0001','0001'],
  'У': ['1001','1001','0111','0001','1110']
};

function drawFriezeText(ctx, text, centerX, y, color) {
  const str = String(text).toUpperCase();
  let totalW = 0;
  for (let i = 0; i < str.length; i++) {
    const g = FONT_FRIEZE[str[i]] || FONT_FRIEZE[' '];
    totalW += g[0].length + (i < str.length - 1 ? 1 : 0);
  }
  let cx = Math.round(centerX - totalW / 2);
  const sy = Math.round(y);
  ctx.fillStyle = color;
  for (let i = 0; i < str.length; i++) {
    const g = FONT_FRIEZE[str[i]] || FONT_FRIEZE[' '];
    const gw = g[0].length;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < gw; c++) {
        if (g[r][c] === '1') ctx.fillRect(cx + c, sy + r, 1, 1);
      }
    }
    cx += gw + 1;
  }
}

class DustPuff {
  constructor(x, y, vx, vy, size, life, color = '#b8c2cc') {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.life = life;
    this.maxLife = life;
    this.color = color;
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }
  draw(ctx) {
    const r = this.life / this.maxLife;
    if (r <= 0) return;
    const s = Math.max(1, Math.round(this.size + (1 - r) * 3));
    const ix = Math.round(this.x - s / 2);
    const iy = Math.round(this.y - s / 2);
    ctx.fillStyle = this.color;
    for (let py = 0; py < s; py++) {
      for (let px = 0; px < s; px++) {
        if (r < 0.45 && ((px + py) & 1)) continue;
        if (s > 2 && (px === 0 || px === s - 1) && (py === 0 || py === s - 1)) continue;
        ctx.fillRect(ix + px, iy + py, 1, 1);
      }
    }
  }
}


const AUDIO_PREFS_KEY = 'mpei_wallpaper_audio_prefs_v1';

const TRACK_TITLES = [
  'ТРЕК 1: АВРАЛ',
  'ТРЕК 2: СМЕНА',
  'ТРЕК 3: СЕССИЯ',
  'ТРЕК 4: ЛАБА',
  'ТРЕК 5: КУРСОВАЯ',
  'ТРЕК 6: ДИПЛОМ',
  'ТРЕК 7: ПЕРЕГРУЗКА',
  'ТРЕК 8: ЧУГУН',
  'ТРЕК 9: МАЛЕНЬКИЙ',
  'ТРЕК 10: СОЛНЦЕ',
  'ТРЕК 11: ГОРОД',
  'ТРЕК 12: ПОЛЬКА',
  'ТРЕК 13: ОПАСНОСТЬ',
  'ТРЕК 14: ОБЩАГА'
];

function bindRangeNumberPair(rangeEl, numEl, min, max, isFloat, onApply) {
  const commit = (raw, syncNum) => {
    const clean = String(raw).trim().replace(',', '.');
    let val = isFloat ? parseFloat(clean) : parseInt(clean, 10);
    if (!Number.isFinite(val)) return;
    val = Math.max(min, Math.min(max, val));
    if (isFloat) val = Math.round(val * 10) / 10;
    rangeEl.value = String(val);
    if (syncNum) numEl.value = String(val);
    onApply(val);
  };
  rangeEl.addEventListener('input', () => commit(rangeEl.value, true));
  numEl.addEventListener('input', () => commit(numEl.value, false));
  numEl.addEventListener('change', () => commit(numEl.value || min, true));
}
