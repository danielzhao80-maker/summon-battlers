// 🌸 ☀️ 🍂 Summoner Battles' three seasons: dates, pets, door, boss, prize, drops, shop, 🔄 switch.
// Run: node tools/test-seasons.js
const fs = require('fs'), vm = require('vm');
const html = require('./load-game')(require('path').join(__dirname, '..', 'index.html'), true);
const code = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;\n');

const anyHandler = {
  get(t,k){ if(k===Symbol.toPrimitive) return ()=>0; if(k==='then') return undefined;
            if(k===Symbol.iterator) return function*(){}; if(k==='length') return 0; return mkAny(); },
  set(){return true}, has(){return true}, apply(){return mkAny()}, construct(){return mkAny()},
  deleteProperty(){return true}, ownKeys(){return []},
  getOwnPropertyDescriptor(){return {configurable:true,enumerable:false}} };
function mkAny(){ const f=function(){}; f.nodeType=1; return new Proxy(f, anyHandler); }

// A CHEAP 2d context. The Proxy allocates a new Proxy on every property touch, and draw() makes
// hundreds of context calls per frame — that alone made the draw-heavy raycast mode look like it hung.
function mkCtx() {
  const noop = () => {};
  const c = { canvas: null, globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
    font: '', textAlign: '', textBaseline: '', shadowBlur: 0, shadowColor: '', lineCap: '', lineJoin: '',
    globalCompositeOperation: 'source-over', imageSmoothingEnabled: true, filter: 'none' };
  for (const m of ['save','restore','beginPath','closePath','moveTo','lineTo','arc','arcTo','rect',
    'fill','stroke','fillRect','strokeRect','clearRect','fillText','strokeText','translate','rotate',
    'scale','transform','setTransform','resetTransform','clip','drawImage','quadraticCurveTo',
    'bezierCurveTo','ellipse','setLineDash','putImageData','roundRect','createImageData','drawFocusIfNeeded'])
    c[m] = noop;
  c.measureText = () => ({ width: 10 });
  c.createLinearGradient = c.createRadialGradient = () => ({ addColorStop: noop });
  c.createPattern = () => null;
  c.getImageData = () => ({ data: new Uint8Array(4) });
  return c;
}
function mkCanvas(id) {
  const el = { id, width: 900, height: 550, style: {}, dataset: {}, nodeType: 1,
    getContext: () => el.__ctx || (el.__ctx = mkCtx()),
    getBoundingClientRect: () => ({ left:0, top:0, width:900, height:550, right:900, bottom:550 }),
    addEventListener: (t, f) => { (el.__on = el.__on || {})[t] = f; }, removeEventListener: () => {},   // (kept, so tests can really tap the game)
    requestPointerLock: () => {}, appendChild: () => {}, focus: () => {},
    toDataURL: () => 'data:,' };
  return el;
}
// A DOM element that actually REMEMBERS what you set on it, so tests can assert on textContent,
// style.display, value and so on. Unknown properties still fall through to the tolerant proxy, so
// anything the game reaches for that we have not modelled does not explode.
function mkEl(id) {
  const real = {
    id, nodeType: 1, style: {}, dataset: {}, classList: { add(){}, remove(){}, toggle(){}, contains: () => false },
    // Every stub can act as a canvas. The game has canvases all over the place (pet portraits, the
    // map maker, the minimap) and a stub whose .width reads as a proxy silently turns coordinate
    // maths into zero, which looks like a game bug and is not one.
    width: 900, height: 550, getContext() { return this.__ctx || (this.__ctx = mkCtx()); },
    childElementCount: 0, setPointerCapture() {}, releasePointerCapture() {},
    textContent: '', innerHTML: '', innerText: '', value: '', className: '',
    checked: false, disabled: false, children: [], parentNode: null,
    appendChild(c) { real.children.push(c); return c; }, removeChild() {}, remove() {},
    addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    setAttribute() {}, getAttribute: () => null, removeAttribute() {},
    focus() {}, blur() {}, click() {}, scrollIntoView() {}, insertAdjacentHTML() {},
    querySelector: () => mkAny(), querySelectorAll: () => [], closest: () => null, contains: () => false,
    getBoundingClientRect: () => ({ left:0, top:0, width:900, height:550, right:900, bottom:550 }),
    requestPointerLock() {},
  };
  return new Proxy(real, {
    get(t, k) { return (k in t) ? t[k] : (typeof k === 'symbol' ? undefined : mkAny()); },
    set(t, k, v) { t[k] = v; return true; },
    has() { return true; },
  });
}
const _els = {};
function getEl(id) {
  if (!_els[id]) _els[id] = (id === 'game' || id === 'game3d' || id === 'minimap') ? mkCanvas(id) : mkEl(id);
  return _els[id];
}
const store={};
const sandbox = {
  console,
  document: new Proxy(function(){}, { ...anyHandler, get(t,k){
    if(k==='getElementById') return getEl;
    if(k==='querySelector') return ()=>mkAny();
    if(k==='createElement') return t=>(t==='canvas'?mkCanvas('tmp'):mkEl('new-'+t));   // real-ish elements, so the menu can be inspected
    if(k==='querySelectorAll') return ()=>[];
    if(k==='addEventListener'||k==='removeEventListener') return ()=>{};
    if(k==='hidden') return false;
    if(k==='pointerLockElement') return null;
    return mkAny(); } }),
  localStorage:{ getItem:k=>(k in store?store[k]:null), setItem:(k,v)=>{store[k]=String(v)},
                 removeItem:k=>{delete store[k]}, clear:()=>{} },
  navigator:{ maxTouchPoints:0, userAgent:'node', language:'en' },
  performance:{ now:()=>sandbox.__clock },
  __clock: 0,
  location:{ href:'file:///index.html', protocol:'file:' },
  requestAnimationFrame:()=>1, cancelAnimationFrame:()=>{},
  setTimeout:()=>1, clearTimeout:()=>{}, setInterval:()=>1, clearInterval:()=>{},
  alert:()=>{}, confirm:()=>true, prompt:()=>null,
  THREE:mkAny(), Peer:mkAny(), AudioContext:mkAny(), webkitAudioContext:mkAny(),
  Image:function(){return mkAny()}, Audio:function(){return mkAny()},
  matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),
  MutationObserver:function(){return {observe(){},disconnect(){}}},
  fetch:()=>Promise.resolve(mkAny()),
  addEventListener:()=>{}, removeEventListener:()=>{}, dispatchEvent:()=>true,
  getComputedStyle:()=>mkAny(), innerWidth:1440, innerHeight:900, devicePixelRatio:2,
  Math, JSON, Date, BigInt, Object, Array, String, Number, Boolean, Map, Set, WeakMap, WeakSet,
  Promise, RegExp, Error, TypeError, Symbol, Proxy, Reflect, isNaN, isFinite, parseInt, parseFloat,
  encodeURIComponent, decodeURIComponent, Float32Array, Uint8Array, Int32Array, ArrayBuffer,
};
sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.self = sandbox;
const ctx = vm.createContext(sandbox);

function fail(stage, e) {
  console.log('FAILED during ' + stage);
  console.log('  ' + e.name + ': ' + e.message);
  const m = (e.stack||'').match(/game\.js:(\d+)/);
  if (m) {
    const n = +m[1], src = code.split('\n');
    console.log('  at script line ' + n + ':');
    for (let i=Math.max(0,n-3); i<Math.min(src.length,n+2); i++)
      console.log('   ' + (i+1===n?'>':' ') + ' ' + String(i+1).padStart(6) + '  ' + src[i].slice(0,115));
  }
  process.exit(1);
}
try { vm.runInNewContext(code, ctx, { filename:'game.js', timeout:20000 }); }
catch (e) { fail('LOAD', e); }
console.log('load        : OK');



function q(js){ return vm.runInNewContext(js, ctx, {filename:'game.js', timeout:20000}); }
let ok = true;
function check(pass, label, extra) {
  if (!pass) ok = false;
  console.log('  ' + (pass ? 'PASS' : 'FAIL'), label + (extra ? '  (' + extra + ')' : ''));
}
const ARC = 'daniels-arcade-v1';
const setArcade = obj => { if (obj === null) delete store[ARC]; else store[ARC] = JSON.stringify(obj); };
// The special-maps grid as the Worlds menu drew it: [title, grid], grid.children = cards.
// (rank 8 by default so the older tests can upgrade the Town Hall freely; the 🎖️ Rank tests set it themselves)
const reset = (extra) => q(`localStorage.removeItem(SAVE_KEY); S = freshSave(); Object.assign(S, ${JSON.stringify(extra || {})}); save(); battle = null;`);
const run = (n, max) => q(`(function(){ var i = 0; while (battle && !battle.over && i++ < ${max || 20000}) step(); return battle.over; })()`);


const Y = new Date().getFullYear(), day = (a) => `new Date(2027, ${a[0]}, ${a[1]})`;
const clear = () => { for (const k of Object.keys(store)) delete store[k]; };
const SEA = {
  spring:  { key: 'sf', cur: 'petals', boss: 'blossom', jr: 'blossomjr', pets: ['eggknight', 'springfly', 'flowerfairy', 'rainbowhare'], coins: 1000, pct: 10, days: 7, code: 'HOPHOP', big: [3, 30], from: [2, 20], to: [3, 30], before: [2, 19], after: [4, 1], egg: 'Easter Egg' },
  summer:  { key: 'ss', cur: 'shells', boss: 'sunbeam', jr: 'sunbeamjr', pets: ['sandcrab', 'partyparrot', 'surfdolphin', 'sunking'], coins: 1500, pct: 20, days: 14, code: 'SUNNYDAY', big: [5, 21], from: [5, 20], to: [6, 31], before: [5, 19], after: [7, 1], egg: 'Sand Bucket' },
  harvest: { key: 'ah', cur: 'acorns', boss: 'harvestwitch', jr: 'harvestjr', pets: ['scarecrow', 'harvestcrow', 'corncannon', 'turkeyking'], coins: 1200, pct: 15, days: 7, code: 'HOEDOWN', big: [8, 22], from: [8, 22], to: [10, 7], before: [8, 21], after: [10, 8], egg: 'Harvest Basket' },
};
check(q('Object.keys(EVENTS).join()') === 'halloween,christmas,valentine,spring,summer,harvest', 'six events, each from its own file in events/');
check(q(`(function () { var n = 0; ['PETS', 'BOSS', 'codes'].forEach(function (k) { EVENT_IDS.forEach(function (i) { n += Object.keys(EVENT_FILES[i][k]).length; }); n -= Object.keys(evAll(k)).length; }); return n; })()`) === 0, 'no two events use the same pet, boss or code');
check(q(`Object.keys(EVENT_CODES).every(function (c) { return !CODES[c]; })`), '…and no event code hides a normal code');
check(q(`Object.values(EVENTS).every(function (e) { return e.foes.every(function (f) { return PETS[f]; }) && EXTRA[e.boss] && Object.values(e.PETS).concat(Object.values(e.BOSS)).every(function (p) { return !p.summon || def(p.summon.id); }); })`), 'every foe, boss and helper exists');
for (const [id, X] of Object.entries(SEA)) {
  console.log('--- ' + id); clear(); store.monster_attack_event_pick = id; reset();
  check(q(`eventNow(${day(X.from)}).id`) === id && q(`eventNow(${day(X.to)}).id`) === id && q(`(eventNow(${day(X.before)}) || {}).id`) !== id && q(`(eventNow(${day(X.after)}) || {}).id`) !== id, 'the dates: first day to last day');
  store.monster_attack_event_force = id;
  const T = `ArcadeShop.SEASONS.${id}`, m1 = q(`claimEventDaily(new Date(2027, ${X.from[0]}, 25))`), h1 = q(`S.${X.cur}`);
  check(h1 >= 8 && h1 <= 20 && /tomorrow/.test(q(`claimEventDaily(new Date(2027, ${X.from[0]}, 25))`)), 'a present a day: 8 – 20', m1);
  check(/\+100/.test(q(`claimEventDaily(${day(X.big)})`)) && q('S.freeEggs.golden') === 1, 'the big day: +100 and a Golden Egg');
  check(/\+30/.test(q(`redeemCode('${X.code}')`)) && /already/.test(q(`redeemCode('${X.code}')`)), 'code ' + X.code);
  q(`S.${X.cur} = 5000;`);
  check(X.pets.every((p) => q(`buyEventPet('${p}')`) === null && q(`owned('${p}')`)) && q(`eventPetsOf(eventNow()).length`) === 4, 'the four pets');
  check(/rare drop/.test(q(`buyEventPet('${X.jr}')`)) && [0, 0.3, 0.6, 0.99].every((r) => q(`hatchEventEgg(${r}).id`) !== X.jr), '…the boss pet is not for sale, and not in the event egg');
  check(q(`claimSeasonDoor()`).includes('+1') && q(`${T}.tokens()`) === 1 && /tomorrow/.test(q('claimSeasonDoor()')) && q(`${T}.tokens()`) === 1, 'the door: one special item a day');
  // the boss
  reset({ stage: 9, pets: { mouse: { lvl: 1, shards: 0 } }, deck: ['mouse'] }); q(`${T}.addTokens(-1e6);`);
  check(q('startEventBoss()') === null && q('battle.st.bossId') === X.boss, 'the boss fight');
  q('for (var i = 0; i < 200; i++) step();');
  check(q(`battle.units.some(function (u) { return u.id === '${X.boss}' && u.side === 1; })`), '…the boss comes out');
  const c0 = q('S.coins'); q('battle.base[1] = 0; step();');
  check(q('S.coins') >= c0 + X.coins + 200 && q(`${T}.tokens()`) === 5 && q(`S.${X.cur}`) === 40, `beat it: 🪙 +${X.coins}, 5 special items, 40 ${X.cur}`, q("document.getElementById('resText').textContent"));
  const b = JSON.parse(store.monster_attack_season_boost || '{}');
  check(b.pct === X.pct && Math.abs(b.until - Date.now() - X.days * 864e5) < 60000 && q('shopCoins({}, 1000)') === 1000 + 10 * X.pct, `…and +${X.pct}% coins for ${X.days} days`);
  const c1 = q('S.coins'); q(`seasonBossPrize(eventNow(), null, function () { return 0.99; })`);
  check(q('S.coins') === c1 && q(`${T}.tokens()`) === 6, 'again the same day: only one special item');
  q(`delete S.pets['${X.jr}']`); check(/RARE DROP/.test(q(`seasonBossPrize(eventNow(), null, function () { return 0; })`)) && q(`owned('${X.jr}')`), "the 15% drop: the boss's little one");
  // a stage
  q('battle = null; startStage(1); battle.base[1] = 0; step();');
  check(store[`monster_attack_${X.key}_once_summon_${Y}`] === '1' && store['monster_attack_' + X.cur] === '30', 'the first stage win: 30 for the Monster Attack! pass');
  check(/found/.test(q('seasonStageDrops(function () { return 0; })')) && q('seasonStageDrops(function () { return 0.99; })') === '', '…and a small chance of a special item or a pet');
  // the special-item shop
  reset(); q(`${T}.addTokens(-1e6);`); check(/need/.test(q('buySeasonItem(0)')) && /first/.test(q('buySeasonItem(2)')), 'the special-item shop: never for free');
  q(`${T}.addTokens(105); S.pets.${X.pets[0]} = { lvl: 1, shards: 0 };`);
  q('buySeasonItem(0); buySeasonItem(1); buySeasonItem(2); buySeasonItem(3);');
  check(q('S.coins') === 1250 && q('S.freeEggs.golden') === 2 && q(`S.pets.${X.pets[0]}.shards`) === 20 && q(`owned('${X.jr}')`) && q(`${T}.tokens()`) === 0, '…coins, eggs, shards and the boss pet');
  q('battle = null; renderEvent();');
  const h = q("document.getElementById('evBody').innerHTML"); check(h.includes(X.egg) && h.includes('big prize') && !h.includes('undefined'), 'the event screen draws');
}
console.log('--- October: two events at once'); clear();
const oct = 'new Date(2027, 9, 20)';
check(q(`eventNow(${oct}).id`) === 'halloween' && /Autumn Harvest is on/.test(q(`switchEvent(${oct})`)) && q(`eventNow(${oct}).id`) === 'harvest', '🔄 Halloween first, then switch to Autumn Harvest');
check(/Halloween is on/.test(q(`switchEvent(${oct})`)) && q(`eventNow(${oct}).id`) === 'halloween', '…and back');
store.summon_battlers_event_force = 'off'; check(q('eventNow()') === null && q('claimSeasonDoor()') === '' && q('seasonStageDrops()') === '', 'events off: no door, no drops');
console.log('\n' + (ok ? 'SUMMON SEASONS PASS' : 'SUMMON SEASONS FAIL')); process.exit(ok ? 0 : 1);
