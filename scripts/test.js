'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const wwwJsDir = path.join(root, 'www', 'js');

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERT FAILED: ' + msg);
}

console.log('1. Checking JS syntax across project...');
const jsFiles = [
  ...fs.readdirSync(wwwJsDir).filter(f => f.endsWith('.js')).map(f => path.join(wwwJsDir, f)),
  path.join(root, 'electron-main.js'),
  path.join(root, 'scripts', 'build-single.js')
];
for (const fp of jsFiles) {
  execFileSync(process.execPath, ['--check', fp], { stdio: 'pipe' });
}
console.log(`   OK (${jsFiles.length} JS files)`);

console.log('2. Checking JSON configs...');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const proj = JSON.parse(fs.readFileSync(path.join(root, 'www', 'project.json'), 'utf8'));
assert(Boolean(pkg.version), 'package.json missing version');
assert(proj.general && proj.general.properties, 'www/project.json missing properties');
console.log(`   OK (version ${pkg.version})`);

console.log('3. Checking extendClass for duplicate method definitions...');
const dupes = [];
const classCtx = {
  window: {},
  document: undefined,
  console: {
    log: () => {},
    warn: (msg, key) => {
      if (String(msg).includes('duplicate')) dupes.push(key);
    }
  }
};
vm.createContext(classCtx);
const coreFiles = ['constants.js', 'audio-engine.js', 'tracks.js', 'scene-core.js', 'scene-render.js', 'scene-crowd.js'];
const bundleCode = coreFiles.map(f => fs.readFileSync(path.join(wwwJsDir, f), 'utf8')).join('\n') +
  '\nglobalThis.MpeiDesktopWallpaper = MpeiDesktopWallpaper;' +
  '\nglobalThis.MegaDriveFMAudio = MegaDriveFMAudio;' +
  '\nglobalThis.UPPER_LANE_YS = UPPER_LANE_YS;' +
  '\nglobalThis.LOWER_LANE_YS = LOWER_LANE_YS;' +
  '\nglobalThis.ACTOR_SPRITE_CACHE_LIMIT = ACTOR_SPRITE_CACHE_LIMIT;';
vm.runInContext(bundleCode, classCtx);
assert(dupes.length === 0, 'Duplicate mixin methods found: ' + dupes.join(', '));
console.log('   OK (0 duplicate mixin methods)');

console.log('4. Checking Wallpaper Engine FPS limit enforcement (144Hz monitor -> 15 / 30 / 60 FPS)...');
function simulateFps(fpsLimit, monitorHz = 144, durationMs = 2000) {
  let rendered = 0;
  let lastFrameTime = 0;
  const targetFps = fpsLimit > 0 ? fpsLimit : 60;
  const minFrameMs = 1000 / targetFps;
  const stepMs = 1000 / monitorHz;
  for (let now = 0; now < durationMs; now += stepMs) {
    if (lastFrameTime > 0) {
      const elapsed = now - lastFrameTime;
      if (elapsed < (minFrameMs - 0.5)) continue;
      lastFrameTime = elapsed > minFrameMs * 2 ? now : (lastFrameTime + minFrameMs);
    } else {
      lastFrameTime = now;
    }
    rendered++;
  }
  return rendered / (durationMs / 1000);
}
// Verify actual loop code in main.js has minFrameMs phase-accumulator throttling
const mainSrc = fs.readFileSync(path.join(wwwJsDir, 'main.js'), 'utf8');
assert(mainSrc.includes('const targetFps = weBridge.fpsLimit > 0 ? weBridge.fpsLimit : 60;'), 'main.js missing targetFps throttling');
assert(mainSrc.includes('weBridge.lastFrameTime + minFrameMs'), 'main.js missing phase accumulator');
for (const target of [15, 30, 60]) {
  const actual = simulateFps(target, 144, 2000);
  assert(actual >= target * 0.9 && actual <= target * 1.1, `FPS ${target} produced ${actual.toFixed(1)}`);
}
console.log('   OK (15 / 30 / 60 FPS enforced accurately on 144Hz)');

console.log('5. Checking night realism, MPEI closing hours (22:00-08:00), and night caps...');
const mockScene = Object.create(classCtx.MpeiDesktopWallpaper.prototype);
mockScene.dynamicRhythm = true;
mockScene.dayTimeAuto = true;
mockScene.isNight = true;
mockScene.maxPeds = 24;
mockScene.maxCarsPerDir = 10;
mockScene.smokerCount = 8;
mockScene.maxRiders = 8;
mockScene.seasonIdx = 0;
mockScene.getLocationDate = () => ({ hours: 2, minutes: 30, seconds: 0, dayOfWeek: 3 });

const nightRhythm = mockScene.getLivingRhythm(true);
assert(nightRhythm.mpeiOpen === false, 'MPEI should be closed at 02:30');
assert(nightRhythm.archEnterBias === 0 && nightRhythm.archExitBias === 0, 'Zero arch enter/exit bias at 02:30');
assert(nightRhythm.allowBus === false && nightRhythm.allowTram === false, 'No public transit at 02:30');
assert(nightRhythm.isQuietNight === true, '02:30 should be quiet night');
assert(nightRhythm.shopLitRatio === 0, 'Ground floor shops must be OFF at night');
assert(nightRhythm.resLitRatio <= 0.10, 'Residential lit ratio should be <= 10% at 02:30, got ' + nightRhythm.resLitRatio);
assert(mockScene._getEffectiveMaxPeds() <= 2, 'Night max peds must be <= 2, got ' + mockScene._getEffectiveMaxPeds());
assert(mockScene._getEffectiveMaxCars() <= 1, 'Night max cars per dir must be <= 1, got ' + mockScene._getEffectiveMaxCars());
console.log('   OK (night caps 1-2 peds/cars, closed MPEI, dark shops, dimmed residential windows)');

console.log('6. Checking ПДД lane-change yield rules...');
mockScene.padBot = 5;
mockScene.sideCars = [];
const egoCar = { x: 200, y: 302, w: 42, dir: -1, lane: 0, speed: 30, maxSpeed: 55, pal: {} };
mockScene.cars = [egoCar];
assert(mockScene._isAdjacentLaneSafeByPdd(egoCar, 1) === true, 'Clear adjacent lane should be safe');
// Fast approaching car behind in target lane (dir = -1 means behind is at x > egoCar.x)
mockScene.cars.push({ x: 265, y: 311, w: 42, dir: -1, lane: 1, speed: 60, maxSpeed: 60, pal: {} });
assert(mockScene._isAdjacentLaneSafeByPdd(egoCar, 1) === false, 'Must yield to faster car approaching in target lane');
// Emergency vehicle approaching further back
mockScene.cars = [egoCar, { x: 315, y: 311, w: 54, dir: -1, lane: 1, speed: 62, maxSpeed: 62, pal: { isAmbulance: true } }];
assert(mockScene._isAdjacentLaneSafeByPdd(egoCar, 1) === false, 'Must yield to approaching ambulance');
console.log('   OK (ПДД right-of-way and emergency yield verified)');

console.log('7. Checking audio seek & repeat modes...');
const audio = new classCtx.MegaDriveFMAudio();
const t0 = audio.getTrackTimeInfo();
assert(t0.duration > 40, 'Track duration should be > 40s');
audio.seekTrackProgress(0.5);
assert(Math.abs(audio.getTrackTimeInfo().ratio - 0.5) < 0.02, 'Seek to 50% failed');
audio.setPlayMode('one');
audio.trackIndex = 1;
audio.isPlaying = true;
audio.musicEnabled = true;
audio.isPaused = false;
audio.ctx = { state: 'running', currentTime: 10 };
audio.nextTime = 10;
audio._playStep = () => {};
audio.seekTrackProgress(0.998);
for (let k = 0; k < 6; k++) { audio.ctx.currentTime += 0.2; audio._tick(); }
assert(audio.trackIndex === 1, 'Repeat track mode changed track');
console.log('   OK (audio seek & repeat track verified)');

console.log('8. Checking pedestrian sprite cache (no arch clip) & bottomUp merge clearance...');
let clipCalled = false;
let fillRectCount = 0;
const fakeCtx = {
  fillStyle: '',
  globalAlpha: 1,
  save() {},
  restore() {},
  beginPath() {},
  rect() {},
  clip() { clipCalled = true; },
  translate() {},
  scale() {},
  fillRect() { fillRectCount++; }
};
const samplePed = { kind: 'ped', mode: 'walk', x: 8, y: 20, dir: 1, coat: '#b91c1c', hat: '#1f2937', phase: 0, _offscreenSprite: true };
mockScene._renderStudentPersonPixels(fakeCtx, samplePed);
assert(!clipCalled, 'Offscreen pedestrian sprite must NOT trigger arch clip()');
assert(fillRectCount >= 6, 'Offscreen pedestrian sprite must draw visible pixels, got ' + fillRectCount);

// Verify yielding upper car leaves clean merge slot for bottomUp cars (sedan 42px & fire truck 70px)
for (const origW of [42, 54, 70]) {
  const scX = 121;
  const spawnX = scX - 6;
  const stopLine = scX + Math.max(26, Math.ceil(origW / 2) + 4);
  mockScene.cars = [{ x: stopLine + 21, y: 313, w: 42, dir: -1, lane: 1, speed: 0 }];
  assert(mockScene._isMergeSlotClear(-1, spawnX, 1, origW) === true, `Merge slot must be clear for origW=${origW} with yielding upper car`);
}
console.log('   OK (pedestrian sprite unclipped & bottomUp merge deadlock-free)');

console.log('9. Checking bad-weather taxi demand boost...');
mockScene.weatherType = 'clear';
assert(mockScene._getBadWeatherTaxiFactor() === 0, 'Clear weather taxi boost should be 0');
mockScene.weatherType = 'rain';
assert(mockScene._getBadWeatherTaxiFactor() >= 0.7, 'Rain weather taxi boost should be >= 0.7');
mockScene.weatherType = 'blizzard';
assert(mockScene._getBadWeatherTaxiFactor() === 1.0, 'Blizzard weather taxi boost should be 1.0');
console.log('   OK (bad-weather taxi boost verified)');

console.log('10. Checking actor sprite cache LRU eviction, capacity & env reset...');
{
  const limit = classCtx.ACTOR_SPRITE_CACHE_LIMIT;
  assert(limit >= 512, 'Actor sprite cache limit too small for a full crowd, got ' + limit);
  let created = 0;
  classCtx.document = {
    createElement: () => {
      created++;
      return { width: 0, height: 0, getContext: () => ({ imageSmoothingEnabled: false }) };
    }
  };
  const cacheScene = Object.create(classCtx.MpeiDesktopWallpaper.prototype);
  cacheScene.seasonIdx = 0;
  cacheScene.isNight = false;
  let draws = 0;
  const drawSprite = () => { draws++; };
  const first = cacheScene._getActorSpriteCached('k0', 17, 22, 8, 20, drawSprite);
  for (let i = 1; i < limit; i++) cacheScene._getActorSpriteCached('k' + i, 17, 22, 8, 20, drawSprite);
  assert(cacheScene._actorCache.size === limit, 'Actor cache should fill up to ' + limit + ' entries');
  assert(created === limit && draws === limit, 'Cold fill must create exactly ' + limit + ' sprites');
  // Hit on the oldest key must refresh it (LRU), so the next eviction removes k1, not k0.
  assert(cacheScene._getActorSpriteCached('k0', 17, 22, 8, 20, drawSprite) === first, 'Hit must return the cached entry');
  cacheScene._getActorSpriteCached('k' + limit, 17, 22, 8, 20, drawSprite);
  assert(cacheScene._actorCache.has('k0'), 'Recently used k0 must survive eviction');
  assert(!cacheScene._actorCache.has('k1'), 'Least recently used k1 must be evicted first');
  assert(cacheScene._actorCache.size === limit, 'Actor cache size must stay at the limit');
  assert(cacheScene._actorCacheHits === 1 && cacheScene._actorCacheMisses === limit + 1 && cacheScene._actorCacheEvictions === 1, 'Actor cache counters mismatch');
  assert(created === limit + 1 && draws === limit + 1, 'Only one new sprite may be drawn after eviction');
  // Season/night switch must reset the cache and counters.
  cacheScene.isNight = true;
  cacheScene._getActorSpriteCached('k0', 17, 22, 8, 20, drawSprite);
  assert(cacheScene._actorCache.size === 1 && cacheScene._actorCacheMisses === 1 && cacheScene._actorCacheHits === 0 && cacheScene._actorCacheEvictions === 0, 'Env switch must reset the actor cache');
  classCtx.document = undefined;
}
console.log('   OK (actor cache: ' + classCtx.ACTOR_SPRITE_CACHE_LIMIT + ' slots, LRU refresh, counters, env reset)');

console.log('\nALL_TESTS_PASSED');
