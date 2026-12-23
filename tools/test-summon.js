// 🐾 Summoner Battles: eggs, levels, deck, battles (pets, powers, bosses, AI), stars, rewards, codes, drawing.
// Run: node tools/test-summon.js
const fs = require('fs'), vm = require('vm');
const html = require('./load-game')(require('path').join(__dirname, '..', 'index.html'));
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

// ---- start ----
reset();
check(q('Object.keys(PETS).length') === 1102 && q('Object.keys(S.pets).length') === 4 && q('S.deck.length') === 4 && q('S.coins') === 250, 'a new player: 1102 pets (24 + 47 top-rarity + 3 👑 owner-only + 1000 elemental + 27 event + the 👑 Bot King), 4 to start with, 🪙 250');
check(JSON.stringify(q('RAR_ORDER')) === JSON.stringify(['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'divine', 'celestial', 'secret', 'forbidden', 'chaos', 'transcendent', 'owner']), '13 rarities: Common … 🤫 Secret, ⛧ Forbidden, 🌀 Chaos, 💫 Transcendent and 👑 Owner');
check(q("Object.values(PETS).filter(function (p) { return p.rarity === 'transcendent'; }).length") === 10 && q('RAR_MUL.transcendent') > q('RAR_MUL.chaos') && q('RAR_RANK.transcendent') > q('RAR_RANK.chaos') && q('RAR_RANK.owner') > q('RAR_RANK.transcendent'), '💫 Transcendent: 10 pets, above Chaos (only 👑 Owner is higher)');
check(q("Object.keys(EGGS).filter(function (k) { return EGGS[k].odds.transcendent > 0; }).join()") === 'chaos' && q("EGGS.chaos.odds.transcendent") === 1, '…only from the 🌪️ Chaos Egg (1%)');
reset(); q("startStage(1); battle.units.push(makeUnit(0, 'transcendent', 1, 100, 1)); battle.units[0].summonCd = 1; step();");
check(q("battle.units.some(function (u) { return u !== battle.units[0] && u.side === 0 && PETS[u.id] && PETS[u.id].rarity === 'forbidden'; })"), '💫 The Transcendent calls a ⛧ Forbidden pet');
q('battle = null;');
check(q("Object.values(PETS).filter(function (p) { return p.rarity === 'chaos'; }).length") === 11 && q('RAR_MUL.chaos') > q('RAR_MUL.forbidden') && q('RAR_RANK.chaos') > q('RAR_RANK.forbidden') && q('RAR_RANK.owner') > q('RAR_RANK.chaos'), '🌀 Chaos: 11 pets, above Forbidden (only 👑 Owner is higher)');
check(q("EGGS.infinity.odds.chaos") === 2 && q("EGGS.chaos.odds.chaos") === 10 && q("Object.keys(EGGS).filter(function (k) { return EGGS[k].odds.chaos > 0; }).join()") === 'infinity,chaos', '…only from the ♾️ Infinity Egg (2%) and the 🌪️ Chaos Egg (10%)');
check(q("Object.keys(EGGS).length") === 16 && q("EGGS.chaos.rebirth") === 10 && q("EGGS.chaos.cost") === 100000 && q("EGGS.chaos.odds.secret + EGGS.chaos.odds.forbidden + EGGS.chaos.odds.chaos + EGGS.chaos.odds.transcendent") === 100, '🌪️ the Chaos Egg: Rebirth 10, 🪙 100,000 — only Secret, Forbidden, Chaos or Transcendent (16 eggs)');
reset(); q("startStage(1); battle.units.push(makeUnit(0, 'chaosvortex', 1, 100, 1)); battle.units[0].summonCd = 1; step();");
check(q("battle.units.some(function (u) { return u !== battle.units[0] && u.side === 0 && PETS[u.id] && PETS[u.id].rarity === 'secret'; })"), '🌀 the Chaos Vortex calls a random 🤫 Secret pet');
q('battle = null;');
check(q("Object.values(PETS).filter(function (p) { return p.rarity === 'forbidden'; }).length") === 12 && q('RAR_MUL.forbidden') > q('RAR_MUL.secret') && q('RAR_RANK.forbidden') > q('RAR_RANK.secret') && q('RAR_RANK.owner') > q('RAR_RANK.forbidden'), '⛧ Forbidden: 12 pets, stronger than Secret (only 👑 Owner is above)');
check(q("EGGS.infinity.odds.forbidden") === 5 && q("EGGS.void.odds.forbidden") === 1 && q("EGGS.galaxy.odds.forbidden") === 0.5 && q("EGGS.celestial.odds.forbidden") === 0.1 && !q("EGGS.basic.odds.forbidden"), '…only from the best eggs: ♾️ Infinity 5%, 🕳️ Void 1%, 🌌 Galaxy 0.5%, 🌠 Celestial 0.1%');
check(q("TOP_PETS.every(function (t) { var d = PETS[t[0]]; return d && abilitiesOf(t[0]).length === 3 && d.hp > 10000 && d.dmg > 100 && d.cost === 10; })") && q("new Set(Object.values(PETS).filter(function (p) { return ['forbidden', 'chaos', 'transcendent'].indexOf(p.rarity) >= 0; }).map(function (p) { return p.emoji; })).size") === 33, 'the 29 new top pets: all strong, all with abilities, all look different');
check(q("PETS.blackstar.hp") < q("PETS.chaosoni.hp") && q("PETS.chaosoni.hp") < q("PETS.seaemperor.hp"), '…Forbidden < Chaos < Transcendent');
check(q("abilitiesOf('doomreaper').length") === 3 && q("abilitiesOf('chaosdragon')[2][1]") === 'titan', '…with abilities (Lv 10: 👑 Titan)');
check(q('CREATURES.length') === 50 && q(`new Set(CREATURES.map(function(c){ return c[1]; }).concat(ANIMALS.map(function(a){ return a[1]; }))).size`) === 100, 'the 50 new creatures all look different (100 different animals in all)');
check(q(`CREATURES.every(function(c){ return c[4] && Object.keys(c[4]).length && c[5]; })`), 'every new creature has its own signature power');
check(q("PETS['shadow-vampire'].lifesteal") === 0.6 && q("PETS['fire-robot'].boom.dmg") > 300 && /NINE LIVES/.test(q("PETS['ice-blackcat'].desc")), '…e.g. 🧛 Blood Bite, 🤖 Self-Destruct, 🐈‍⬛ Nine Lives');
check(q('ANIMALS.length') === 50 && q('Object.keys(ELEMENTS).length') === 10 && q("PETS['fire-cat'].name") === 'Fire Cat' && q("PETS['light-tiger'].rarity") === 'mythic' && q("PETS['fire-cat'].rarity") === 'uncommon' && q("PETS['nature-cat'].rarity") === 'common', '50 animals × 10 elements ("Fire Cat"); a ✨ Light Tiger is Mythic, a Fire Cat Uncommon, a Nature Cat Common');
const rc = JSON.parse(q(`JSON.stringify(RAR_ORDER.map(function(r){ return Object.values(PETS).filter(function(p){ return p.rarity === r && !p.botKing; }).length; }))`));
check(rc[3] > rc[4] && rc[4] > rc[5] && rc[5] > rc[6] && rc[6] > rc[7] && rc[7] > rc[8] && rc[8] === 3 && rc[9] === 12 && rc[10] === 11 && rc[11] === 10, 'from Epic to Secret: the rarer, the fewer — then 12 Forbidden, 11 Chaos, 10 Transcendent: ' + rc.join(' / '));
check(q(`Object.values(PETS).every(function(p){ return p.element && p.role && p.hp > 0 && p.dmg > 0 && (p.botKing ? p.cost === 0 : p.cost >= 2 && p.cost <= 10); })`), 'every pet has an element, a role and sensible stats (the 👑 Bot King is free)');
check(q(`PETS['light-tiger'].hp`) > q(`PETS['fire-cat'].hp`) * 2, 'rarer pets are stronger');
check(['common', 'rare', 'epic', 'legendary', 'mythic'].every((r) => q(`Object.values(PETS).filter(function(p){ return p.rarity === '${r}'; }).length`) > 0), 'pets of every rarity (Common → Mythic)');
check(q('STAGES') === 30 && q('stageInfo(6).boss') === true && q('stageInfo(7).boss') === false && q('stageInfo(30).bossId') === 'voidlord' && q('stageInfo(13).worldDef.name') === 'Ice', '30 stages in 5 worlds, a boss every 6th');
check(q('stageInfo(20).enemyLvl') > q('stageInfo(2).enemyLvl') && q('stageInfo(20).baseHp') > q('stageInfo(2).baseHp'), 'later stages are harder');
check(/locked/.test(q('startStage(2)')), 'stage 2 is locked until you beat stage 1');

// ---- eggs ----
reset({ coins: 100 });
const h1 = JSON.parse(q(`JSON.stringify(hatch('basic', false, 0.99, 0))`));   // r1 0.99 → the last bucket (mythic-ish)
check(!h1.error && q('S.coins') === 0 && q('S.hatched') === 1, '🥚 hatch an egg for 🪙 100');
check(/You need/.test(q(`hatch('basic').error`)), 'not enough coins: no egg');
check(q(`rollRarity(EGGS.basic.odds, 0)`) === 'common' && q(`rollRarity(EGGS.basic.odds, 0.9999)`) === 'divine' && q(`rollRarity(EGGS.golden.odds, 0)`) === 'uncommon' && q(`rollRarity(EGGS.celestial.odds, 0.998)`) === 'secret' && q(`rollRarity(EGGS.celestial.odds, 0.9999)`) === 'forbidden', 'rarity odds (even a plain egg can be ✨ Divine; 🌠 Celestial Eggs can be 🤫 Secret — or ⛧ Forbidden)');
check(q(`Object.values(EGGS).filter(function(e){ return !e.prestige; }).every(function(e){ var t = 0; for (var k in e.odds) t += e.odds[k]; return Math.abs(t - 100) < 1e-6; })`), 'every egg\'s odds add up to 100% (15 eggs + the 🏆 Prestige Egg)');
reset({ coins: 1000 });
const dup = JSON.parse(q(`JSON.stringify(hatch('basic', false, 0.01, 0))`));   // a common — mouse is pool[0]
check(dup.id === 'mouse' && dup.fresh === false && dup.shards === 10 && q('S.pets.mouse.shards') === 10, 'a pet you already have → 10 shards instead');
q(`hatch('basic', false, 0.7, 0)`);   // a rare
check(Object.keys(JSON.parse(q('JSON.stringify(S.pets)'))).length === 5 && q('S.deck.length') === 5, 'a NEW pet joins your pets (and your deck, if there\'s room)');
// level up
check(q(`levelUp('mouse')`) === null && q('S.pets.mouse.lvl') === 2 && q('S.pets.mouse.shards') === 0 && q('S.coins') === 1000 - 200 - 60, '⬆️ level up with shards + coins');
check(/shards/.test(q(`levelUp('mouse')`)), '…not without enough shards');
check(q('Math.round(lvlMul(2) * 100)') === 115, '+15% stats a level');
// deck
check(q(`toggleDeck('mouse')`) === null && !q(`S.deck.includes('mouse')`) && q(`toggleDeck('mouse')`) === null && q(`S.deck.includes('mouse')`), 'take a pet out of the deck and put it back');
check(/don't have/.test(q(`toggleDeck('kraken')`)), "can't use a pet you don't have");
q(`S.deck = ['mouse']; save();`);
check(/at least 1/.test(q(`toggleDeck('mouse')`)), 'the deck keeps at least 1 pet');
q(`S.pets = {}; Object.keys(PETS).forEach(function(k){ S.pets[k] = { lvl: 1, shards: 0 }; }); S.deck = ['mouse','bunny','bee','frog','snail','bird'];`);
check(/full/.test(q(`toggleDeck('kraken')`)), 'a deck holds 6');

// ---- a battle ----
reset();
check(q('startStage(1, function(){ return 0.5; })') === null && q('battle.st.n') === 1 && q('battle.energy[0]') === 5, '⚔️ start stage 1 (⚡ 5 to begin)');
check(q(`summon(0, 'mouse')`) === true && q('battle.energy[0]') === 3 && q('battle.units.length') === 1, 'summon a pet: it costs ⚡ (Mouse 2)');
check(q(`summon(0, 'kraken')`) === false, "can't summon a pet that isn't in your deck");
q(`battle.energy[0] = 1;`);
check(q(`summon(0, 'frog')`) === false, 'not enough ⚡: no summon');
q(`for (var i = 0; i < ENERGY_EVERY * 3; i++) step();`);
check(q('battle.energy[0]') >= 3, '⚡ fills up over time');
check(q(`battle.units.some(function(u){ return u.side === 1; })`), '🤖 the enemy summons pets too');
const x0 = q('battle.units[0].x'); q('for (var i = 0; i < 30; i++) step();');
check(q('(function(){ var u = battle.units.find(function(v){ return v.side === 0; }); return !u || u.x > ' + x0 + '; })()'), 'your pets walk towards the enemy');
// a fight: fox vs mouse
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; battle.units = [makeUnit(0, 'fox', 1, 500, 1), makeUnit(1, 'mouse', 1, 520, 1)];`);
q(`for (var i = 0; i < 300; i++) step();`);
check(q(`battle.units.filter(function(u){ return u.side === 1; }).length`) === 0 && q(`battle.units.some(function(u){ return u.side === 0 && u.id === 'fox'; })`), 'pets fight: the Fox beats a Mouse');
// win by breaking the base
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; battle.base[1] = 30; battle.units = [makeUnit(0, 'frog', 3, BASE_X[1] - 60, 1)];`);
run(); check(q('battle.over') && /VICTORY/.test(q(`document.getElementById('resTitle').textContent`)), '🏯 break the enemy base: VICTORY');
check(q('S.stage') === 2 && q('S.stars[1]') === 3 && q('S.coins') > 250, 'stage 2 unlocked, ⭐⭐⭐ (your base untouched), coins');
// lose
reset({ stage: 1 }); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; battle.base[0] = 20; battle.units = [makeUnit(1, 'frog', 3, BASE_X[0] + 60, 1)];`);
run(); check(/Defeat/.test(q(`document.getElementById('resTitle').textContent`)) && q('S.stage') === 1, '🏰 your base falls: Defeat (stage stays locked)');
// stars
reset(); q(`startStage(1, function(){ return 0.5; }); battle.base[0] = battle.baseMax[0] * 0.6;`);
check(q('starsFor(battle)') === 2, '⭐⭐ with 60% of your base left'); q('battle.base[0] = battle.baseMax[0] * 0.3;'); check(q('starsFor(battle)') === 1, '⭐ with 30%');
q('battle = null;');

// ---- powers ----
const duel = (a, b, steps, opts) => { reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; battle.units = [makeUnit(0, '${a}', 1, 450, 1), makeUnit(1, '${b}', 1, ${opts && opts.bx || 470}, 1)]; for (var i = 0; i < ${steps}; i++) step();`); };
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; var mo = makeUnit(0, 'mouse', 1, 450, 1), be = makeUnit(1, 'bee', 1, 470, 1), fr = makeUnit(1, 'frog', 1, 470, 1); battle.units = [mo, be]; mo.cd = 1; step(); window.__fly = be.maxHp - be.hp; battle.units = [mo, fr]; mo.cd = 1; step(); window.__gnd = fr.maxHp - fr.hp;`);
check(q('__fly') > 0 && Math.abs(q('__fly') * 2 - q('__gnd')) < 1e-6, '🕊️ ground pets only do HALF damage to flyers (Mouse vs Bee)', q('__fly') + ' vs ' + q('__gnd'));
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; var bi = makeUnit(0, 'bird', 1, 450, 1), be2 = makeUnit(1, 'bee', 1, 470, 1); battle.units = [bi, be2]; bi.cd = 1; step(); window.__sh = be2.maxHp - be2.hp;`);
check(Math.abs(q('__sh') - q(`def('bird').dmg`)) < 1e-6, '…shooters do full damage to them (Songbird vs Bee)');
duel('snake', 'snail', 80);
check(q(`battle.units.find(function(u){ return u.id === 'snail'; }).poison`) > 0, '🐍 poison');
duel('penguin', 'frog', 80, { bx: 560 });
check(q(`battle.units.find(function(u){ return u.id === 'frog'; }).frozen`) > 0 || q(`battle.units.find(function(u){ return u.id === 'frog'; }).hp`) < q(`def('frog').hp`), '🐧 snowballs freeze');
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; battle.units = [makeUnit(0, 'wolf', 1, 300, 1)]; for (var i = 0; i < 361; i++) step();`);
check(q(`battle.units.some(function(u){ return u.id === 'pup'; })`), '🐺 the Wolf calls a 🐶 pup');
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; var ph = makeUnit(0, 'phoenix', 1, 300, 1); battle.units = [ph]; hurt(battle, ph, 99999);`);
check(q('battle.units[0].hp') === q('battle.units[0].maxHp') && q('battle.units[0].revived') === true, '🐦‍🔥 the Phoenix comes back to life once');
q(`hurt(battle, battle.units[0], 99999); step();`);
check(q('battle.units.length') === 0, '…only once');
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; var pf = makeUnit(0, 'puffer', 1, 400, 1), e1 = makeUnit(1, 'mouse', 1, 430, 1); battle.units = [pf, e1]; hurt(battle, pf, 99999); step();`);
check(q(`battle.units.every(function(u){ return u.id !== 'mouse'; })`), '🐡 the Pufferfish explodes when it is beaten');
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; var tu = makeUnit(0, 'turtle', 1, 400, 1); battle.units = [tu]; hurt(battle, tu, 100);`);
check(Math.round(q('battle.units[0].maxHp - battle.units[0].hp')) === 50, '🐢 the shell blocks half the damage');
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; var un = makeUnit(0, 'unicorn', 1, 400, 1), fr = makeUnit(0, 'frog', 1, 420, 1), en = makeUnit(1, 'snail', 1, 425, 1); fr.hp = 10; battle.units = [un, fr, en]; for (var i = 0; i < 60; i++) step();`);
check(q(`battle.units.find(function(u){ return u.id === 'frog'; }).hp`) > 10, '🦄 the Unicorn heals its friends');
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; battle.units = [makeUnit(0, 'lion', 1, 400, 1), makeUnit(0, 'frog', 1, 420, 1)];`);
check(Math.abs(q(`auraBoost(battle, battle.units[1])`) - 1.25) < 1e-9, '🦁 the Lion King: +25% damage to pets near him');
q('battle = null;');

// ---- 🏰 bases fight back ----
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; battle.units = [makeUnit(1, 'snail', 1, BASE_X[0] + 120, 1)]; battle.units[0].frozen = 1e9; for (var i = 0; i < 45; i++) step();`);
check(q('battle.units[0].hp') < q('battle.units[0].maxHp'), '🏰 your base shoots enemies that come close');
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; battle.units = [makeUnit(1, 'snail', 1, 500, 1)]; battle.units[0].frozen = 1e9; for (var i = 0; i < 45; i++) step();`);
check(q('battle.units[0].hp') === q('battle.units[0].maxHp'), '…but not ones far away');
q('battle = null;');

// ---- 🔓 abilities unlock with levels ----
check(JSON.stringify(JSON.parse(q(`JSON.stringify(abilitiesOf('fire-cat'))`))) === JSON.stringify([[3, 'burn'], [6, 'crit'], [10, 'giant']]), 'a Fire Cat: 🔥 Burn at Lv 3, 🗡️ Critical Hits at Lv 6, 🌟 Giant Form at Lv 10');
check(q(`abilitiesAt('fire-cat', 2).length`) === 0 && q(`abilitiesAt('fire-cat', 6).length`) === 2 && q(`abilitiesAt('light-tiger', 10).includes('titan')`), '…they unlock as it levels up (Mythic ultimate: 👑 Titan)');
check(q(`abilitiesOf('dragon').length`) === 3 && q(`abilitiesOf('dragon')[0][1]`) === 'burn', 'the original pets get abilities too (🐉 Dragon: Burn)');
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9;`);
const ab = (id, lvl, foe, steps, setup) => q(`(function(){ var u = makeUnit(0, '${id}', ${lvl}, 450, 1), e = makeUnit(1, '${foe || 'frog'}', 1, 470, 1); e.frozen = 0; ${setup || ''}; battle.units = [u, e]; u.cd = 1; for (var i = 0; i < ${steps || 1}; i++) step(); return JSON.stringify({ u: { hp: u.hp, max: u.maxHp, dmg: u.dmg }, e: { hp: e.hp, max: e.maxHp, burn: e.burn, poison: e.poison, frozen: e.frozen } }); })()`);
let r = JSON.parse(ab('fire-cat', 3)); check(r.e.burn > 0, '🔥 Burn sets enemies on fire');
r = JSON.parse(ab('ice-cat', 3)); check(r.e.frozen > 0, '❄️ Frostbite freezes them');
r = JSON.parse(ab('toxic-cat', 3)); check(r.e.poison > 0, '☠️ Venom poisons them');
r = JSON.parse(ab('fire-cat', 1)); check(!(r.e.burn > 0), '…not before Lv 3');
const giant = JSON.parse(ab('fire-cat', 10)), noGiant = JSON.parse(ab('fire-cat', 9));
check(Math.abs(giant.u.max / noGiant.u.max - 1.4 * (1 + 0.15 * 9) / (1 + 0.15 * 8)) < 1e-9, '🌟 Giant Form: +40% health at Lv 10');
q(`var a1 = makeUnit(0, 'earth-cow', 3, 450, 1); battle.units = [a1]; hurt(battle, a1, 100);`);
check(Math.round(q('battle.units[0].maxHp - battle.units[0].hp')) === Math.round(100 * 0.7 * 0.75), '🪨 Stone Skin: 25% less damage (on top of a tank\'s shell)');
q(`var rv = makeUnit(0, 'fire-dolphin', 10, 450, 1); battle.units = [rv]; hurt(battle, rv, 1e9);`);
check(q('battle.units[0].hp') === q('battle.units[0].maxHp') * 0.5, '♻️ Second Life: comes back once with half health');
q(`var ch = makeUnit(0, 'storm-cat', 3, 450, 1), e1 = makeUnit(1, 'frog', 1, 470, 1), e2 = makeUnit(1, 'frog', 1, 520, 1); battle.units = [ch, e1, e2]; ch.cd = 1; step();`);
check(q('battle.units[2].hp') < q('battle.units[2].maxHp'), '⚡ Chain Lightning jumps to a 2nd enemy');
q(`var th = makeUnit(0, 'storm-tiger', 10, 300, 1), far = makeUnit(1, 'snail', 1, 800, 1); far.frozen = 1e9; battle.units = [th, far]; for (var i = 0; i < 301; i++) step();`);
check(q('battle.units.find(function(u){ return u.side === 1; }).hp') < q('battle.units.find(function(u){ return u.side === 1; }).maxHp'), '🌩️ Thunder Call strikes the strongest enemy from far away');
q(`var hs = makeUnit(0, 'wind-cat', 3, 300, 1); battle.units = [hs]; var x0 = hs.x; step(); window.__hs = hs.x - x0; var no = makeUnit(0, 'wind-cat', 1, 300, 1); battle.units = [no]; x0 = no.x; step(); window.__nh = no.x - x0;`);
check(Math.abs(q('__hs') / q('__nh') - 1.3) < 1e-6, '🌪️ Haste: 30% faster');
q('battle = null;');
// enemy worlds use the new pets too
check(q(`WORLDS.slice(0, 5).every(function(w){ return w.pool.some(function(id){ return PETS[id].gen; }); })`), 'the first 5 worlds also send new elemental pets');
// collection filters
reset(); q(`S.pets['fire-cat'] = { lvl: 1, shards: 0 }; petFilter.rarity = 'uncommon'; petFilter.element = 'fire'; petFilter.owned = false; petFilter.text = ''; window.__f1 = filteredPets().length; petFilter.owned = true; window.__f2 = filteredPets(); petFilter.rarity = ''; petFilter.element = ''; petFilter.owned = false; petFilter.text = 'fire c'; window.__f3 = filteredPets(); petFilter.text = '';`);
check(q('__f1') > 5 && JSON.stringify(q('__f2')) === JSON.stringify(['fox', 'fire-cat']) === false && q('__f2').includes('fire-cat') && q('__f3').length === 1, '🔎 filter by rarity, element, mine only, and search');
q(`renderPets(); showPet('fire-cat');`);
check(/Lv 3: 🔥 Burn/.test(q(`document.getElementById('petInfo').innerHTML`)) && /🔒/.test(q(`document.getElementById('petInfo').innerHTML`)), 'a pet shows its abilities (🔒 until unlocked)');

// ---- signature powers of the new creatures ----
reset(); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9; battle.units = [makeUnit(0, 'nature-rat', 1, 300, 1)]; for (var i = 0; i < 421; i++) step();`);
check(q(`battle.units.some(function(u){ return u.id === 'ratling'; })`), '🐀 Rat: SWARM calls more rats');
q(`var sk = makeUnit(0, 'fire-skeleton', 1, 300, 1); battle.units = [sk]; hurt(battle, sk, 1e9);`);
check(q('battle.units[0].hp') === q('battle.units[0].maxHp') && q('battle.units[0].revived') === true, '💀 Skeleton: UNDEAD rises again');
q(`var rb = makeUnit(0, 'fire-robot', 1, 400, 1), en = makeUnit(1, 'frog', 1, 450, 1); battle.units = [rb, en]; hurt(battle, rb, 1e9); step();`);
check(q(`battle.units.every(function(u){ return u.id !== 'frog'; })`), '🤖 Robot: SELF-DESTRUCT wipes out what is near');
q('battle = null;');

// ---- bosses ----
reset({ stage: 6 }); q(`startStage(6, function(){ return 0.5; }); battle.aiWait = 1e9; for (var i = 0; i < 100; i++) step();`);
check(q(`battle.units.some(function(u){ return u.id === 'ogre' && u.side === 1; })`) && q('battle.st.boss'), '👹 a boss stage: the Meadow Ogre comes out');
q(`battle.base[1] = 0; step();`);
check(q('S.freeEggs.golden') === 1 && /Meadow Ogre/.test(q(`document.getElementById('resText').textContent`)), 'beat a boss stage the first time: a free 🌟 Golden Egg');
q('battle = null;');

// ---- a whole battle with the AI on both sides ----
reset({ stage: 12 }); q(`S.pets = {}; Object.keys(PETS).forEach(function(k){ S.pets[k] = { lvl: 5, shards: 0 }; }); S.deck = ['dragon','trex','unicorn','wolf','octopus','phoenix']; startStage(12);`);
q(`var i = 0; while (battle && !battle.over && i++ < BATTLE_TIME + 10) { if (i % 40 === 0) { var c = S.deck.filter(function(id){ return PETS[id].cost <= battle.energy[0]; }); if (c.length) summon(0, c[i % c.length]); } step(); battle && battle.units.forEach(function(u){ if (!isFinite(u.hp) || !isFinite(u.x)) throw new Error('NaN ' + u.id); }); }`);
check(q('battle.over') && q('battle.units.length') < 200, 'a full stage-12 boss battle plays out (no NaN, ends)', q(`document.getElementById('resTitle').textContent`));
q('battle = null;');

// ---- codes + free eggs ----
reset();
check(/\+300/.test(q(`redeemCode('summon')`)) && q('S.coins') === 550 && /already/.test(q(`redeemCode('SUMMON')`)), '🎁 codes (once each)');
check(/free/.test(q(`redeemCode('EGGHUNT')`)) && q('S.freeEggs.basic') === 1 && !q(`hatch('basic', true).error`) && q('S.coins') === 550, '…a free egg (hatching it costs nothing)');
check(/❌/.test(q(`redeemCode('NOPE')`)), 'a wrong code');

// ---- arcade titles ----
q(`window.__titles = []; window.ArcadeShop = Object.assign(window.ArcadeShop || {}, { earnTitle: function(id){ __titles.push(id); return true; } });`);
reset({ coins: 1e6, hatched: 9 }); q(`hatch('basic', false, 0.5, 0);`);
check(q(`__titles.includes('sb-summoner')`), '🐣 10 eggs hatched → the Summoner arcade title');
q(`hatch('basic', false, 0.999, 0);`);
check(q(`__titles.includes('sb-mythic')`), '🤫 hatch a Mythic → the secret Mythic Finder title');

// ---- 👑 owner panel ----
reset();
check(/OWNER_HASH = "[0-9a-z]+"/.test(html) && !(process.env.OWNER_CODE && html.toUpperCase().includes(process.env.OWNER_CODE.toUpperCase())), 'the owner code is not in the page (only its hash)');
check(q(`ownerAction('coins')`) === '🔒 Not allowed.', 'no owner powers without the code');
if (process.env.OWNER_CODE) {   // the real code is only checked when given: OWNER_CODE=... node tools/test-summon.js
  check(/OWNER PANEL/.test(q(`redeemCode(${JSON.stringify(process.env.OWNER_CODE.toLowerCase())})`)) && q('S.owner') === true, '(the real owner code opens the Owner Panel)');
} else { console.log('  (skip) set OWNER_CODE=... to check the real owner code'); q('S.owner = true;'); }
check(/10,000/.test(q(`ownerAction('coins')`)) && q('S.coins') === 10250 && q('ownerVisit') === true, '🪙 +10,000 coins (and the 👑 button shows for this visit)');
q(`ownerAction('infcoins'); S.coins = 0;`);
check(!q(`hatch('cosmic').error`) && q('S.coins') === 0, '♾️ infinite coins: eggs are free');
check(/1102/.test(q(`ownerAction('allpets')`)) && q('Object.keys(S.pets).length') === 1102, '🐾 every pet (all 1102)');
q(`ownerAction('maxpets'); ownerAction('bestdeck');`);
check(q(`Object.values(S.pets).every(function(p){ return p.lvl === MAX_LVL; })`) && q('S.deck.length') === 6, '⭐ max level for every pet, 🃏 best deck');
check(/every stage/.test(q(`ownerAction('stars')`)) && q('S.stage') === 66 && q('totalStars()') === 198, '⭐⭐⭐ every stage (all 66)');
q(`ownerAction('infenergy'); ownerAction('anypet'); startStage(30); battle.energy[0] = 0; step();`);
check(q('battle.energy[0]') === 10 && q(`summon(0, 'light-tiger')`) && q(`summon(0, 'fire-robot')`), '⚡ infinite energy, and summon ANY pet you own');
check(/fights for YOU/.test(q(`ownerAction('boss', '4')`)) && q(`battle.units.some(function(u){ return u.id === 'voidlord' && u.side === 0; })`), '👾 a boss on your side');
check(/won/.test(q(`ownerAction('win')`)) && /VICTORY/.test(q(`document.getElementById('resTitle').textContent`)), '⚡ win this battle');
q(`battle = null; renderOwner();`);
check(/Infinite coins: ON/.test(q(`document.getElementById('ownBody').innerHTML`)) && /Void Lord on my side/.test(q(`document.getElementById('ownBody').innerHTML`)), 'the Owner Panel shows every button');
check(/Started over/.test(q(`ownerAction('reset')`)) && q('S.owner') === true && q('Object.keys(S.pets).length') === 4, '🔄 start over (still the owner)');
q(`load(); ownerVisit = false; refreshOwnerBtn();`);
check(q(`document.getElementById('btnOwner').style.display`) === 'none', 'reload: the 👑 button is hidden until you use the panel again');

// ---- 🌐 online fight (a pretend connection) ----
reset(); q(`S.pets['fire-tiger'] = { lvl: 7, shards: 0 }; S.deck = ['mouse', 'fire-tiger']; window.__sent = []; NETS.conn = { open: true, send: function(o){ __sent.push(o); }, close: function(){} }; NETS.role = 'host';`);
q(`netData({ t: 'hello', name: 'Bob', deck: ['frog', 'light-tiger', 'not-a-pet'], lvls: { frog: 4, 'light-tiger': 99 } });`);
check(q('NETS.friendName') === 'Bob' && JSON.stringify(q('NETS.friendDeck')) === JSON.stringify(['frog', 'light-tiger']) && q("NETS.friendLvls['light-tiger']") === 10, "the friend's deck and levels arrive (cleaned up: no fake pets, max level 10)");
q(`startOnline();`);
check(q('battle.online && battle.host') && q('battle.base[0] === battle.base[1]') && q('battle.aiWait') > 1e8, '🌐 the host starts a fair battle: same bases, no computer enemy');
q(`netData({ t: 'sum', id: 'frog' }); netData({ t: 'sum', id: 'kraken' });`);
check(q(`battle.units.filter(function(u){ return u.side === 1; }).length`) === 1 && q(`battle.units.find(function(u){ return u.side === 1; }).lvl`) === 4, "the friend's summons come out on their side, at THEIR level (and only from their deck)");
q(`S.infEnergy = true; battle.energy[0] = 0;`);
check(q(`summon(0, 'fire-tiger')`) === false, '👑 owner infinite energy is off in online fights (fair play)');
q(`S.infEnergy = false; for (var i = 0; i < 6; i++) { step(); if (battle.frame % 6 === 0) netSend(hostState()); }`);
check(q(`__sent.some(function(m){ return m.t === 'state' && Array.isArray(m.u) && m.u.length >= 1; })`), 'the host sends what is happening');
q(`battle.base[1] = 0; step();`);
check(q(`__sent.some(function(m){ return m.t === 'end' && m.win === 0; })`) && /YOU WIN ONLINE/.test(q(`document.getElementById('resTitle').textContent`)) && q('S.onlineWins') === 1, 'break their base: you win online (and the friend is told)');
// the guest side
reset(); q(`battle = null; window.__sent = []; NETS.conn = { open: true, send: function(o){ __sent.push(o); }, close: function(){} }; NETS.role = 'guest'; NETS.friendName = 'Host';`);
q(`netData({ t: 'state', f: 30, base: [1500, 1400], energy: [3, 8], over: false, u: [['frog', 1, 800, 300, 100, 150, 0, 0, 0], ['mouse', 0, 200, 250, 80, 80, 1, 0, 0]], sh: [], tx: [] });`);
check(q('battle.guest') === true && q('battle.units.length') === 2 && q('battle.energy[1]') === 8, "the guest shows the host's battle");
check(q(`summon(1, 'mouse')`) === true && q(`__sent.some(function(m){ return m.t === 'sum' && m.id === 'mouse'; })`) && q('battle.energy[1]') === 6, 'the guest summons by asking the host');
q(`renderHud(); draw();`);
check(/6 \/ 10/.test(q(`document.getElementById('energyTxt').textContent`)), "the guest's ⚡ bar shows THEIR energy");
q(`netData({ t: 'end', win: 1 });`);
check(/YOU WIN ONLINE/.test(q(`document.getElementById('resTitle').textContent`)), 'the guest is told who won');
reset(); q(`battle = null; NETS.role = 'host'; startOnline(); netData({ t: 'quit' });`);
check(/friend left/.test(q(`document.getElementById('resTitle').textContent`)), 'a friend who gives up or leaves: you win');
q(`battle = null; netReset();`);

// ---- 🎲 3D mode ----
reset();
q(`window.THREE = undefined; T3 = null; setMode3d(true);`);   // (no three.js in this test sandbox)
check(q('S.mode3d') === true && /ON/.test(q(`document.getElementById('btn3d').textContent`)), '🎲 3D mode switches on (and is saved)');
q(`startStage(1); for (var i = 0; i < 30; i++) step(); frame(performance.now());`);
check(q(`document.getElementById('game').style.display`) === 'block', '…without 3D graphics (no WebGL here) the battle quietly stays 2D');
q(`setMode3d(false); battle = null;`);

// ---- ✨ spells ----
reset({ stage: 1 }); q(`startStage(1, function(){ return 0.5; }); battle.aiWait = 1e9;`);
check(/Beat stage 1/.test(q(`castSpell('lightning')`)), 'spells unlock by beating stages');
reset({ stage: 30 }); q(`startStage(5, function(){ return 0.5; }); battle.aiWait = 1e9; battle.units = [makeUnit(1, 'cow' in PETS ? 'cow' : 'snail', 1, 600, 1), makeUnit(1, 'frog', 1, 620, 0), makeUnit(0, 'mouse', 1, 300, 1)]; battle.units[2].hp = 10;`);
check(q(`castSpell('lightning')`) === null && q(`battle.units.filter(function(u){ return u.side === 1 && u.hp < u.maxHp; }).length`) === 2, '⚡ Lightning hits the strongest enemies');
check(/Not ready/.test(q(`castSpell('lightning')`)), '…then it has to recharge');
q(`castSpell('heal');`); check(q('battle.units[2].hp') > 10, '💚 Healing Rain heals your pets');
q(`battle.units.push(makeUnit(1, 'turtle', 9, 640, 1)); castSpell('freeze');`); check(q(`battle.units.filter(function(u){ return u.side === 1 && u.hp > 0; }).every(function(u){ return u.frozen >= 180; })`), '❄️ Blizzard freezes every enemy');
const b0 = q('battle.base[1]'); q(`castSpell('meteor');`); check(q('battle.base[1]') < b0, '☄️ Meteor hits every enemy and their base');
q(`castSpell('rage');`); check(q('battle.units[2].rageUntil') > q('battle.frame'), '😡 Battle Rage powers up your pets');
q(`for (var i = 0; i < 900; i++) step();`); check(q(`castSpell('lightning')`) === null || q('battle.over'), '…and recharges after a while');
q(`battle = null; renderMenu(); startStage(5); showBattle();`);
check(/data-spell="rage"/.test(q(`document.getElementById('spells').innerHTML`)), 'the spell buttons are in the battle');
q('battle = null;');

// ---- ♾️ survival ----
reset(); q(`startSurvival(); battle.rnd = function(){ return 0.4; };`);
check(q('battle.survival') && !isFinite(q('battle.base[1]')), '♾️ survival: their base can\'t be broken');
q(`for (var i = 0; i < 200; i++) step();`);
check(q('battle.wave') === 1 && q(`battle.units.filter(function(u){ return u.side === 1; }).length`) === 3, 'wave 1 comes (3 pets)');
q(`battle.units.forEach(function(u){ if (u.side === 1) u.hp = 0; }); for (var i = 0; i < 200; i++) step();`);
check(q('battle.wave') === 2, 'beat a wave and the next one comes sooner');
q(`battle.units = []; battle.wave = 11; survivalWave(battle);`);
check(q(`battle.units.filter(function(u){ return u.side === 1; }).every(function(u){ return u.lvl === 5; })`) && q(`battle.units.some(function(u){ return u.side === 1 && RAR_RANK[PETS[u.id].rarity] >= 1; })`), 'later waves: more pets, rarer and higher level');
q(`battle.frame = BATTLE_TIME + 10; step();`);
check(!q('battle.over'), 'no time limit in survival');
q(`battle.units.forEach(function(u){ u.hp = 0; }); battle.base[0] = 0; step();`);
check(/wave/.test(q(`document.getElementById('resTitle').textContent`)) && q('S.bestWave') >= 11 && q('S.coins') > 250, 'your base falls: coins for every wave and a best record');
q('battle = null;');

// ---- 📅 daily reward + 📜 quests ----
reset();
check(/Day 1/.test(q(`claimDailyReward(new Date(2026, 10, 1, 12))`)) && /tomorrow/.test(q(`claimDailyReward(new Date(2026, 10, 1, 20))`)), '📅 a daily reward (once a day)');
q(`for (var d = 2; d <= 7; d++) claimDailyReward(new Date(2026, 10, d, 12));`);
check(q('S.streak') === 7 && q('S.freeEggs.golden') === 1, '…day 7 of the streak: a free 🌟 Golden Egg');
check(/Day 1/.test(q(`claimDailyReward(new Date(2026, 10, 10, 12))`)), 'miss a day and the streak starts again');
q(`S.quests = null;`);
const qs = JSON.parse(q('JSON.stringify(dailyQuests())'));
check(qs.list.length === 3 && new Set(qs.list.map((x) => x.id)).size === 3 && q('JSON.stringify(dailyQuests())') === JSON.stringify(qs), '📜 3 different quests a day (the same all day)');
q(`S.quests = { day: localDay(), list: [{ id: 'hatch', n: 0, done: false }, { id: 'summon', n: 0, done: false }, { id: 'win', n: 0, done: false }], bonus: false }; S.coins = 10000;`);
q(`hatch('basic'); hatch('basic');`);
check(/Not done/.test(q('claimQuest(0)')), 'a quest must be finished first');
q(`hatch('basic');`);
check(/\+150/.test(q('claimQuest(0)')) && /Already/.test(q('claimQuest(0)')), 'hatch 3 eggs → claim 🪙 150 (once)');
q(`startStage(1); for (var i = 0; i < 30; i++) { battle.energy[0] = 10; summon(0, 'mouse'); } battle.base[1] = 0; step(); battle = null; startStage(1); battle.base[1] = 0; step(); battle = null;`);
check(/\+120/.test(q('claimQuest(1)')) && /ALL 3 DONE/.test(q('claimQuest(2)')), 'summon 30 and win 2 → all 3 done: a bonus 🥚');
q(`renderDaily(); renderMenu();`);
check(/Daily reward/.test(q(`document.getElementById('dailyBody').innerHTML`)), 'the 📅 Daily & Quests screen');

// ---- 👑 owner-only summons ----
reset();
check(q(`Object.values(PETS).filter(function(p){ return p.ownerOnly; }).length`) === 3 && q(`Object.values(EGGS).every(function(e){ return !e.odds.owner; })`), '3 👑 owner-only pets, and no egg can give them');
q(`S.pets.danielsummoner = { lvl: 10, shards: 0 };`);
check(/Only the owner/.test(q(`toggleDeck('danielsummoner')`)), 'not the owner: you can\'t use them');
q(`S.owner = true;`);
check(/yours/.test(q(`ownerAction('ownerpets')`)) && q(`toggleDeck('danielsummoner')`) === null, 'the owner gets all 3 (and can use them)');
q(`startStage(1, function(){ return 0.3; }); battle.aiWait = 1e9; battle.energy[0] = 10; summon(0, 'danielsummoner'); for (var i = 0; i < 241; i++) step();`);
check(q(`battle.units.some(function(u){ return u.side === 0 && PETS[u.id] && PETS[u.id].rarity === 'legendary'; })`), '🧙‍♂️ Daniel the Summoner calls Legendary pets');
q(`var ib = makeUnit(0, 'infinitybeast', 10, 300, 1); battle.units = [ib]; hurt(battle, ib, 1e9); hurt(battle, ib, 1e9); hurt(battle, ib, 1e9); window.__ib3 = ib.hp > 0; hurt(battle, ib, 1e9); step();`);
check(q('__ib3') === true && q('battle.units.length') === 0, '♾️ Infinity Beast comes back 3 times (then it\'s done)');
q(`S.owner = false; battle.energy[0] = 10;`);
check(q(`summon(0, 'danielsummoner')`) === false, '…and nobody but the owner can summon them');
q('battle = null; S.owner = true;');
// custom summon
const cid = q(`saveCustom({ name: 'Mega <b>Dan</b>', emoji: '🦸', role: 'shooter', element: 'fire', hp: 999999, dmg: 500, cost: 0, speed: 9, powers: ['fly', 'splash', 'nope'] })`);
check(/^custom-/.test(cid) && q(`PETS['${cid}'].name`) === 'Mega bDan/b' && q(`PETS['${cid}'].hp`) === 50000 && q(`PETS['${cid}'].cost`) === 1 && q(`PETS['${cid}'].speed`) === 3 && q(`PETS['${cid}'].fly`) === true && q(`PETS['${cid}'].splash`) === 70, '🛠️ Custom Summon: the owner makes a pet (numbers kept sensible, no tags)');
check(q(`S.pets['${cid}'].lvl`) === 10 && q(`S.deck.includes('${cid}')`), '…it joins your pets at Lv 10 (and your deck)');
q(`load();`);
check(q(`PETS['${cid}'] && PETS['${cid}'].emoji`) === '🦸', '…and is still there after a reload');
check(q(`(function(){ S.owner = false; var e = saveCustom({ name: 'x' }); S.owner = true; return e; })()`) === null, 'only the owner can make custom pets');
check(q(`myHello().custom['${cid}'].name`) === 'Mega <b>Dan</b>', 'online: your custom pet is sent to your friend…');
q(`delete PETS['${cid}']; netData({ t: 'hello', name: 'Me', deck: ['${cid}'], lvls: {}, custom: { '${cid}': { name: 'Mega Dan', emoji: '🦸', role: 'tank', hp: 1000 } } });`);
check(q(`PETS['${cid}'].name`) === 'Mega Dan' && JSON.stringify(q('NETS.friendDeck')) === JSON.stringify([cid]), '…so they can see it in the battle');
check(q(`deleteCustom('${cid}')`) === true && !q(`PETS['${cid}']`) && !q(`S.deck.includes('${cid}')`), 'delete a custom pet');
q(`renderCustom();`);
check(/Create my pet/.test(q(`document.getElementById('customForm').innerHTML`)), 'the 🛠️ Custom Summon screen');
q(`netReset();`);

// ---- ⭐ equip a created pet ----
reset({ owner: true, deck: ['mouse', 'bunny', 'frog', 'bird', 'fox', 'owl'], pets: { mouse: { lvl: 1, shards: 0 }, bunny: { lvl: 1, shards: 0 }, frog: { lvl: 1, shards: 0 }, bird: { lvl: 1, shards: 0 }, fox: { lvl: 1, shards: 0 }, owl: { lvl: 1, shards: 0 } } });
const eid = q(`saveCustom({ name: 'Equip Me', emoji: '🦸', role: 'tank', hp: 2000 })`);
check(!q(`S.deck.includes('${eid}')`), 'a full deck: the new pet is not in it yet');
q('renderOwner();');
check(new RegExp('data-oa="equipcustom" data-arg="' + eid + '"').test(q("document.getElementById('ownBody').innerHTML")) && /Equip 🦸 Equip Me/.test(q("document.getElementById('ownBody').innerHTML")), '👑 Owner Panel: a ⭐ Equip button for each created pet');
check(/EQUIPPED/.test(q(`ownerAction('equipcustom', '${eid}')`)) && q(`S.deck.includes('${eid}')`) && q('S.deck.length') === 6 && !q(`S.deck.includes('owl')`), '⭐ Equip: in the deck (the last pet makes room)');
q('renderOwner();');
check(/in deck/.test(q("document.getElementById('ownBody').innerHTML")), '…and the button says it is in your deck');
check(/out of your deck/.test(q(`equipCustom('${eid}')`)) && !q(`S.deck.includes('${eid}')`), 'tap again: out of the deck');
q('renderCustom();');
check(new RegExp('data-cequip="' + eid + '"').test(q("document.getElementById('customList').innerHTML")), 'the 🛠️ Custom Summon list has ⭐ Equip too');
q('S.owner = false;'); check(/Owner only/.test(q(`equipCustom('${eid}')`)), 'only the owner');
q(`S.owner = true; deleteCustom('${eid}');`);

// ---- ♻️ rebirth ----
reset();
check(/Beat stage 30/.test(q('doRebirth()')) && q('rebirths()') === 0, "♻️ can't rebirth before beating stage 30");
check(/unlocks at ♻️ Rebirth 1/.test(q("hatch('reborn').error")), 'super eggs are locked before their rebirth');
reset({ stage: 30, stars: { 30: 2, 5: 3 }, coins: 99999, pets: { mouse: { lvl: 7, shards: 30 }, dragon: { lvl: 9, shards: 0 } }, deck: ['mouse', 'dragon'] });
check(/REBIRTH 1/.test(q('doRebirth()')) && q('rebirths()') === 1 && q('S.stage') === 1 && JSON.stringify(q('S.stars')) === '{}' && q('S.coins') === 750, 'Rebirth 1: back to stage 1, no stars, 🪙 750');
check(q('S.pets.dragon.lvl') === 1 && q('S.pets.mouse.shards') === 0 && q("owned('dragon')"), '…pets kept, but back to level 1');
q('S.coins = 99999;'); check(q("hatch('reborn', false, 0.5, 0.5).id") && q("hatch('phoenix').error").includes('Rebirth 2'), '🐣 the Reborn Egg is open — the 🔥 Phoenix Egg needs Rebirth 2');
check(Math.abs(q('rebirthPower()') - 1.1) < 1e-9 && Math.abs(q('rebirthCoins()') - 1.25) < 1e-9, '+10% power and +25% coins a rebirth');
q("startStage(1); battle.energy[0] = 10; summon(0, 'mouse');");
const plain = q("makeUnit(0, 'mouse', lvlOf('mouse'), 0, 0)");
check(Math.abs(q('battle.units[battle.units.length - 1].dmg') - plain.dmg * 1.1) < 1e-6 && Math.abs(q('battle.units[battle.units.length - 1].maxHp') - plain.maxHp * 1.1) < 1e-6, 'in battle: your pets are 10% stronger and tougher');
q('battle = null;');
// rebirth 10 → prestige
reset({ rebirths: 9, rebirthCycle: 9, stage: 30, stars: { 30: 1 }, coins: 0 });
check(/REBIRTH 10/.test(q('doRebirth()')) && q('rebirths()') === 10, '♻️ Rebirth 10');
q('S.coins = 60000;');
check(q("hatch('prestige').prestige") === true && q('S.coins') === 10000, '🏆 the Prestige Egg (🪙 50,000)…');
check(q("Object.keys(PETS).filter(function (id) { return !PETS[id].ownerOnly; }).every(function (id) { return S.pets[id] && S.pets[id].lvl === 10; })") && q('S.stage') === 66 && q('totalStars()') === 198 && q('S.prestigeMax') && q('S.prestigeEver'), '…MAXES OUT the account: every pet Lv 10, all 66 stages ⭐⭐⭐');
q('S.coins = 60000;'); check(/already hatched/.test(q("hatch('prestige').error")), 'one Prestige Egg per rebirth');
check(/REBIRTH 10/.test(q('doRebirth()')) && q('rebirths()') === 10 && q('S.stage') === 1 && q("S.pets['fire-dog'] ? S.pets['fire-dog'].lvl : 1") === 1 && !q('S.prestigeMax'), '…it lasts only until the next rebirth (still 10 rebirths, levels back to 1)');
q('S.coins = 60000;'); check(q("hatch('prestige').prestige") === true, '…which gives a new Prestige Egg');
q('renderRebirth(); renderEggs();');
check(/Rebirths: 10 \/ 10/.test(q("document.getElementById('rebirthBody').innerHTML")) && /Infinity Egg/.test(q("document.getElementById('eggGrid').innerHTML")), 'the ♻️ Rebirth and 🥚 screens draw');
reset({ owner: true, coins: 99999 }); check(/Rebirths: 10\/10/.test(q("ownerAction('rebirths', 10)")) && !q("hatch('infinity', false, 0.1, 0.1).error"), '👑 owner: all 10 rebirths');

// ---- 🧬 mutations ----
reset();
check(q('Object.keys(MUTATIONS).length') >= 20 && q('MUT_LIMIT') === 3 && q("Object.values(MUTATIONS).every(function (m) { return m.emoji && m.name && m.w > 0 && m.desc && (!m.ab || ABILITIES[m.ab]); })"), 'lots of mutations (' + q('Object.keys(MUTATIONS).length') + '), each with a real power');
check(q('mutChance("basic")') < q('mutChance("celestial")') && q('mutChance("celestial")') < q('mutChance("infinity")'), 'better eggs mutate more often');
q("S.coins = 99999;");
const h = JSON.parse(q(`JSON.stringify(hatch('basic', false, 0.01, 0.5))`));
check(h.id && !h.mut, 'most hatches: no mutation');
check(q(`maybeMutate('mouse', 1, 0, 0)`) && q("mutsOf('mouse').length") === 1, 'a lucky hatch mutates the pet');
q("maybeMutate('mouse', 1, 0, 0.5); maybeMutate('mouse', 1, 0, 0.9);");
check(q("mutsOf('mouse').length") === 3 && q("maybeMutate('mouse', 1, 0, 0.3)") === null && q("mutsOf('mouse').length") === 3, 'at most 3 mutations on one pet');
check(new Set(q("mutsOf('mouse')")).size === 3, '…all different');
check(/already has 3/.test(q("buyMutation('mouse')")), '🧪 no potion past 3 either');
check(/MUTATION/.test(q("buyMutation('frog')")) && q("mutsOf('frog').length") === 1 && q('S.coins') < 99999 - 4999, '🧪 a Mutation Potion (🪙 5,000) gives a random one');
// in battle
q("S.pets.bird.muts = ['mighty', 'hearty', 'giant']; startStage(1); battle.energy[0] = 10; summon(0, 'bird');");
const pb = q("makeUnit(0, 'bird', lvlOf('bird'), 0, 0)"), ub = q('battle.units[battle.units.length - 1]');
check(Math.abs(ub.dmg - pb.dmg * 1.25 * 1.4) < 1e-6 && Math.abs(ub.maxHp - pb.maxHp * 1.4 * 1.4) < 1e-6, 'in battle: 💪 Mighty +25% damage, ❤️ Hearty +40% health, 🌟 Giant ×1.4');
q("S.pets.bunny.muts = ['blazing', 'swift']; summon(0, 'bunny');");
check(q("battle.units[battle.units.length - 1].ab.has('burn')") && Math.abs(q("battle.units[battle.units.length - 1].spd") - 1.3) < 1e-9, '…🔥 Blazing gives Burn, 💨 Swift +30% speed');
q('battle = null;');
// the owner: no limit
reset({ owner: true });
check(/ALL \d+ mutations/.test(q("ownerAction('mutall', 'mouse')")) && q("mutsOf('mouse').length") === q('Object.keys(MUTATIONS).length'), '👑 owner: EVERY mutation on one pet');
q('renderOwner();'); check(/ownMutPet/.test(q("document.getElementById('ownBody').innerHTML")), '…from a 🧬 section in the Owner Panel');
check(/ALL \d+ mutations on ALL 4 of your pets/.test(q("ownerAction('mutallpets')")) && q("Object.keys(S.pets).every(function (id) { return mutsOf(id).length === Object.keys(MUTATIONS).length; })"), '👑 owner: ALL mutations on ALL pets (one button)');
check(/mutallpets/.test(q("document.getElementById('ownBody').innerHTML")), '…the button is in the 🧬 section');
check(/cleared/.test(q("ownerAction('mutclear', 'mouse')")) && q("mutsOf('mouse').length") === 0, '…and clear them');
q("S.pets.mouse.muts = ['mighty'];"); q('showPet("mouse"); renderPets();');
check(/Mighty/.test(q("document.getElementById('petInfo').innerHTML")) && /🧬💪/.test(q("document.getElementById('petGrid').innerHTML")), 'mutations show on the pet card and in its info');

// ---- ♻️ 🏆 the new worlds ----
reset();
check(q('WORLDS.length') === 11 && q('TOTAL_STAGES') === 66 && q("WORLDS.slice(5).every(function (w) { return EXTRA[w.boss] && EXTRA[w.boss].boss && w.pool.length === 6 && w.pool.every(function (id) { return !!PETS[id]; }); })"), '6 new worlds (66 stages), each with 6 strong enemy pets and its own boss');
check(q("WORLDS.slice(5, 10).map(function (w) { return w.rebirth; }).join()") === '1,3,5,7,10' && q('WORLDS[10].prestige') === true, '…opened by Rebirth 1, 3, 5, 7, 10 — and the 🏆 Prestige Palace by a Prestige Egg');
q('S.stage = 31; S.stars[30] = 3;');
check(/Rebirth 1/.test(q('startStage(31)')) && !q('stagePlayable(31)'), "world 6 is locked before your first rebirth");
q('S.rebirths = 1;');
check(q('startStage(31)') === null && q('battle.st.worldDef.name') === 'Crystal Caves', '♻️ Rebirth 1: 💎 Crystal Caves opens');
check(q('battle.st.elite') > 1 && q('battle.st.enemyLvl') <= 10, '…its enemies are tougher (and never above level 10)');
q('battle.energy[1] = 10; summon(1, battle.st.deck[0]);');
const e1 = q('battle.units[battle.units.length - 1]'), e0 = q('makeUnit(1, battle.st.deck[0], battle.st.enemyLvl, 0, 0)');
check(Math.abs(e1.maxHp - e0.maxHp * q('eliteMul(31)')) < 1e-6, '…every enemy there gets the extra toughness');
q('battle.base[1] = 0; step();');
check(q('S.stage') === 32 && q('S.stars[31]') > 0, 'beat stage 31: on to 32');
q('battle = null; S.stage = 37;');
check(/Rebirth 3/.test(q('startStage(37)')), '☁️ Sky Kingdom needs Rebirth 3');
q('S.rebirths = 10; S.stage = 61;');
check(/Prestige Egg/.test(q('startStage(61)')), '🏆 the Prestige Palace needs a Prestige Egg');
q('S.prestigeEver = true;'); check(q('startStage(61)') === null && q('battle.st.worldDef.prestige') === true, '…then it opens');
q('battle.base[1] = 0; step();'); q('battle = null; renderMap(); renderMenu();');
check(/Prestige Palace/.test(q("document.getElementById('worlds').innerHTML")) && String(q("document.getElementById('stageMax').textContent")) === '66', 'the map shows all 11 worlds; the menu counts 66 open stages');
reset(); q('renderMap(); renderMenu();');
check(/Opens at Rebirth 1/.test(q("document.getElementById('worlds').innerHTML")) && String(q("document.getElementById('stageMax').textContent")) === '30', '…and the locked ones say what opens them');
reset({ owner: true }); check(/Every world open/.test(q("ownerAction('worlds')")) && q('stagePlayable(66)'), '👑 owner: open every world');

// ---- ⚔️ PvP (same screen) ----
reset(); q(`S.pets['fire-tiger'] = { lvl: 5, shards: 0 };`);
check(/at least 1/.test(q(`startPvP([])`)), 'Player 2 needs a deck');
check(q(`startPvP(['frog', 'fire-tiger'])`) === null && q('battle.pvp') && q('battle.aiWait') > 1e8, '⚔️ PvP: two players, no computer');
q('battle.energy[1] = 10;'); check(q(`summon(1, 'fire-tiger')`) === true && q(`battle.units[0].side`) === 1 && q(`battle.units[0].lvl`) === 5, 'Player 2 summons on the right (their own deck)');
check(q(`summon(1, 'mouse')`) === false && q(`summon(0, 'mouse')`) === true, "…each player can only use their own deck");
q(`S.infEnergy = true; battle.energy[0] = 0;`);
check(q(`summon(0, 'mouse')`) === false, 'no owner infinite energy in PvP');
q(`S.infEnergy = false; showBattle(); renderHud();`);
check(q(`document.getElementById('p2box').style.display`) === 'flex' && /data-sum2/.test(q(`document.getElementById('hand2').innerHTML`)), "Player 2's cards and ⚡ bar show");
q(`battle.base[0] = 0; step();`);
check(/PLAYER 2 WINS/.test(q(`document.getElementById('resTitle').textContent`)) && /Summoners' health/.test(q(`document.getElementById('resText').textContent`)), "beat the other 🧙 summoner: that player wins");
q('battle = null;');

// ---- 🎃 🎄 events ----
reset(); store['monster_attack_event_force'] = 'off';
check(q('eventNow(new Date(2026, 5, 1))') === null, 'no event in June (and the arcade’s “off” link turns them off)');
delete store['monster_attack_event_force'];
check(q('eventNow(new Date(2026, 9, 20)).id') === 'halloween' && q('eventNow(new Date(2026, 10, 7)).id') === 'halloween' && q('eventNow(new Date(2026, 10, 8))') === null, '🎃 Halloween: October to 7 November');
check(q('eventNow(new Date(2026, 11, 3)).id') === 'christmas' && q('eventNow(new Date(2027, 0, 7)).id') === 'christmas' && q('eventNow(new Date(2027, 0, 8))') === null, '🎄 Christmas: December to 7 January');
store['monster_attack_event_force'] = 'christmas';
check(q('eventNow(new Date(2026, 5, 1)).id') === 'christmas', 'the arcade’s /christmas/ link turns it on any time');
store['summon_battlers_event_force'] = 'halloween';
check(q('eventNow(new Date(2026, 5, 1)).id') === 'halloween', "…and the owner's switch wins over the link");
delete store['monster_attack_event_force'];
check(q('Object.keys(EVENT_PETS).length') === 27 && q('Object.keys(EVENT_PETS).every(function (id) { return PETS[id] && abilitiesOf(id).length === 3; })'), '27 event pets (4 each, and a boss pet for each season), with abilities that unlock');
check(q('Object.keys(EVENTS).every(function (k) { return EVENTS[k].foes.every(function (id) { return !!PETS[id]; }); })'), "every boss fight's enemy pets exist");
reset({ freeEggs: { celestial: 300, cosmic: 300 } });
check(q(`(function () { for (var i = 0; i < 300; i++) { hatch('celestial', true); hatch('cosmic', true); } return !Object.keys(S.pets).some(function (id) { return PETS[id].event; }); })()`), 'event pets never come out of normal eggs');
reset();
q('startStage(1); battle.base[1] = 0; step();');
check(/🍬 \+5 candy/.test(q("document.getElementById('resText').textContent")) && q('S.candy') === 5, 'win a stage during Halloween: 🍬 candy');
reset({ stage: 12 });
q('startStage(12); battle.base[0] = 0; step();');
check(q('S.candy') === 1, '…even a loss gives 1');
reset({ candy: 59 });
check(/need 🍬 60/.test(q("buyEventPet('pumpkinknight')")) && !q("owned('pumpkinknight')"), 'event shop: not enough candy');
q('S.candy = 200;');
check(q("buyEventPet('pumpkinknight')") === null && q("owned('pumpkinknight')") && q('S.candy') === 140 && q("S.deck.includes('pumpkinknight')"), '🎃 buy the Pumpkin Knight with candy (yours for good)');
check(/already have/.test(q("buyEventPet('pumpkinknight')")) && /Christmas event shop/.test(q("buyEventPet('santa')")), "…once — and Christmas pets aren't sold at Halloween");
check(q('hatchEventEgg(0).id') === 'pumpkinknight' && q("S.pets.pumpkinknight.shards") === 10 && q('S.candy') === 115, '🧺 Candy Basket: a random Halloween pet (or shards)');
q('S.candy = 0;');
check(/need 🍬 25/.test(q('hatchEventEgg().error')), '…costs 🍬 25');
check(/TREAT|TRICK/.test(q('claimEventDaily(new Date(2026, 9, 20))')) && /tomorrow/.test(q('claimEventDaily(new Date(2026, 9, 20))')), '🚪 Trick or Treat once a day');
// the boss
reset({ stage: 9, pets: { mouse: { lvl: 1, shards: 0 } }, deck: ['mouse'] });
check(q('startEventBoss()') === null && q('battle.st.event') === 'halloween' && q('battle.st.bossId') === 'pumpkinking' && /Pumpkin King/.test(q("document.getElementById('hudStage').textContent")), '👹 the Pumpkin King boss fight');
q('for (var i = 0; i < 200; i++) step();');
check(q("battle.units.some(function (u) { return u.id === 'pumpkinking' && u.side === 1; })"), '…the boss comes out');
q('battle.base[1] = 0; step();');
check(/PUMPKIN KING/.test(q("document.getElementById('resTitle').textContent")) && q('S.candy') === 40 && q('S.evBossWins.halloween') === 1 && /Pumpkin Smasher/.test(q("document.getElementById('resText').textContent")), 'beat it: 🍬 40 and the 🎃 Pumpkin Smasher badge');
check(q("document.getElementById('resNext').style.display") === 'none' && /event/.test(q("document.getElementById('resMap').textContent")), '…and back to the event (no “next stage”)');
// codes
reset();
check(/\+30 candy/.test(q("redeemCode('spooky')")) && q('S.candy') === 30 && /already/.test(q("redeemCode('SPOOKY')")), '🎁 SPOOKY: 🍬 30 (once a year)');
check(/only works during Christmas/.test(q("redeemCode('SNOWMAN')")), "a Christmas code doesn't work at Halloween");
// Christmas
store['summon_battlers_event_force'] = 'christmas'; reset();
check(/Door 5: 🎁 \+10/.test(q('claimEventDaily(new Date(2026, 11, 5))')) && q('S.presents') === 10, '📅 Advent Calendar door 5: 🎁 10');
reset(); check(/MERRY CHRISTMAS/.test(q('claimEventDaily(new Date(2026, 11, 25))')) && q('S.freeEggs.golden') === 1, '🎅 Christmas Day: 🎁 100 and a Golden Egg');
reset({ presents: 300 });
check(q("buyEventPet('santa')") === null && q("owned('santa')") && q('S.presents') === 0, '🎅 buy Santa Claus with presents');
q("startEventBoss(); battle.base[1] = 0; step();");
check(/SNOW MONSTER/.test(q("document.getElementById('resTitle').textContent")) && q('S.presents') === 40, '☃️ beat the Snow Monster: 🎁 40');
q('battle = null; renderEvent();');
check(/Santa Claus/.test(q("document.getElementById('evBody').innerHTML")) && /Christmas Event/.test(q("document.getElementById('evTitle').textContent")), 'the 🎄 event screen draws');
// 💘 Valentine's
delete store['summon_battlers_event_force'];
check(q('eventNow(new Date(2027, 1, 1)).id') === 'valentine' && q('eventNow(new Date(2027, 1, 21)).id') === 'valentine' && q('eventNow(new Date(2027, 1, 22))') === null, "💘 Valentine's: 1 – 21 February");
store['summon_battlers_event_force'] = 'valentine'; reset();
check(/love letter/i.test(q('claimEventDaily(new Date(2027, 1, 5))')) && q('S.hearts') >= 8 && q('S.hearts') <= 20, '💌 a love letter a day: 💖 8 – 20');
reset(); check(/VALENTINE'S DAY/.test(q('claimEventDaily(new Date(2027, 1, 14))')) && q('S.hearts') === 100 && q('S.freeEggs.golden') === 1, "💘 Valentine's Day: 💖 100 and a Golden Egg");
reset({ hearts: 700 });
check(['cuddlebear', 'lovebird', 'cupid', 'queenhearts'].every(function (id) { return q("buyEventPet('" + id + "')") === null && q("owned('" + id + "')"); }) && q('S.hearts') === 70, "🛒 the Valentine's shop: 🧸 Cuddle Bear, 🕊️ Lovebird, 👼 Cupid, 👸 Queen of Hearts");
check(/Christmas event shop/.test(q("buyEventPet('santa')")), "…and Christmas pets aren't sold at Valentine's");
check(/\+30 hearts/.test(q("redeemCode('bemine')")) && /\+50 hearts/.test(q("redeemCode('LOVEBUG')")), '🎁 BEMINE: 💖 30 · LOVEBUG: 💖 50');
reset({ stage: 9, pets: { mouse: { lvl: 1, shards: 0 } }, deck: ['mouse'] });
check(q('startEventBoss()') === null && q('battle.st.bossId') === 'cupidqueen', "👹 the 💘 Cupid Queen boss fight, in Lovers' Garden");
q('for (var i = 0; i < 200; i++) step();');
check(q("battle.units.some(function (u) { return u.id === 'cupidqueen' && u.side === 1; })"), '…the Cupid Queen comes out');
q('battle.base[1] = 0; step();');
check(/CUPID QUEEN/.test(q("document.getElementById('resTitle').textContent")) && q('S.hearts') === 40 && q('S.evBossWins.valentine') === 1 && /Sweetheart/.test(q("document.getElementById('resText').textContent")), 'beat her: 💖 40 and the 💕 Sweetheart badge');
q('battle = null; renderEvent();');
check(/Queen of Hearts/.test(q("document.getElementById('evBody').innerHTML")) && /Love Letter/.test(q("document.getElementById('evBody').innerHTML")) && /Heart Box/.test(q("document.getElementById('evBody').innerHTML")), "the 💘 event screen draws (shop, love letter, Heart Box)");
// owner
reset({ owner: true });
check(/Halloween event ON/.test(q("ownerAction('evforce', 'halloween')")) && store['summon_battlers_event_force'] === 'halloween', '👑 owner: turn Halloween on');
check(/Events off/.test(q("ownerAction('evforce', 'off')")) && q('eventNow()') === null, '…or events off');
q("ownerAction('evcur'); ownerAction('evpets');");
check(q('S.candy') === 500 && q('S.presents') === 500 && q("Object.keys(EVENT_PETS).every(function (id) { return owned(id); })"), '…+500 of each, and all the event pets');
q('ownerAction("evforce", "");'); delete store['summon_battlers_event_force'];
q('renderEvent();');
check(q("document.getElementById('evBody').innerHTML") === '' || q('eventNow()') !== null, 'no event: the event screen says come back later');

// ---- ⚡ the arcade's abilities ----
reset({ stage: 5 });
q(`var __base = (startStage(1), battle.base[0]); battle = null;`);
q(`window.ArcadeShop = Object.assign(window.ArcadeShop || {}, { abilityValue: function (k, g) { return g === 'summon' ? ({ tough: 50, power: 40, swift: 30, energy: 3, greed: 50, spell: 100 })[k] || 0 : 0; } });`);
q(`startStage(1);`);
check(q('battle.base[0]') === Math.round(q('__base') * 1.5) && q('battle.baseMax[0]') === q('battle.base[0]'), '🏰 Strong Castle: +50% base HP');
check(q('battle.energy[0]') === 8, '💎 Head Start: +3 ⚡ at the start');
q(`battle.energy[0] = 10; summon(0, 'mouse');`);
check(Math.abs(q(`battle.units[battle.units.length - 1].dmg`) - q(`makeUnit(0, 'mouse', lvlOf('mouse'), 0, 0).dmg`) * 1.4) < 1e-6, '💥 Fierce Pets: +40% damage');
q(`S.stage = 5; castSpell('lightning');`);
check(q(`battle.spellCd.lightning`) === Math.round(q('SPELLS.lightning.cd') / 2), '✨ Spell Master: spells recharge 2× faster');
q(`battle.energy[0] = 0; battle.tick[0] = 0; for (var i = 0; i < 51; i++) step();`);
check(q('battle.energy[0]') >= 1, '⚡ Quick Energy: ⚡ comes faster (1 in 51 frames, normally 66)');
q(`S.coins = 0; battle.base[1] = 0; step();`);
check(q('S.coins') === Math.round((q('stageInfo(1).coins') + 50 + (q('S.stars[1]') === 3 ? 60 : 0)) * 1.5), '🪙 Coin Finder: +50% coins', q('S.coins'));
// not in PvP / online
reset(); q(`startPvP(['frog']);`);
check(!q('battle.shop') && q('battle.energy[0]') === 5, '…not in ⚔️ PvP (fair play)');
q('battle = null; delete window.ArcadeShop.abilityValue;');

// ---- 🧙 PvP: summoners, not castles ----
reset(); q(`startPvP(['frog']);`);
check(q('isDuel(battle)') && q('SUMMONERS.length') === 2 && q('duelName(battle, 0)') === '🟢 Player 1', '⚔️ PvP: you are 🧙 summoners (not castles)');
q('for (var i = 0; i < 30; i++) step();');
const ctxRec = q(`(function () { var c = document.getElementById('game').getContext('2d'), n = 0, s0 = c.save, r0 = c.restore; c.save = function () { n++; }; c.restore = function () { n--; }; draw(); c.save = s0; c.restore = r0; return n; })()`);
check(q('battle.base[0]') > 0 && ctxRec === 0, '…the summoners draw (2D, every save has its restore) and have health like a base', ctxRec);
q('battle = null; startStage(1);'); check(!q('isDuel(battle)'), '…the campaign keeps its castles');
q('battle = null;');

// ---- 👷 the Builder secret (found in REBUILD) ----
reset(); delete store['daniels-arcade-v1'];
check(!q('checkBuilderPet()') && !q("owned('masterbuilder')"), 'no Master Builder without the Builder secret');
check(q("Object.keys(PETS).filter(function (id) { return PETS[id].builder; }).join()") === 'masterbuilder', '…and he never comes out of eggs');
store['daniels-arcade-v1'] = JSON.stringify({ builderSecret: true });
check(q('checkBuilderPet()') === true && q("owned('masterbuilder')") && q("S.deck.includes('masterbuilder')"), '👷 Builder secret: the Master Builder joins you (in your deck)');
check(q('checkBuilderPet()') === false, '…once');
q("startStage(1); battle.rnd = function () { return 0.9; }; battle.units.push(makeUnit(0, 'masterbuilder', 1, 100, 1)); battle.units[0].summonCd = 1; step();");
check(q("battle.units.some(function (u) { return u.id === 'brickwall' && u.side === 0; })"), '…in battle he builds 🧱 brick walls');
q("for (var i = 0; i < 60; i++) step();");
check(q("battle.units.filter(function (u) { return u.id === 'brickwall'; }).every(function (u) { return Math.abs(u.x - 100) < 40; })"), '…walls stay where they are built');
// 🤖 sometimes he builds a ROBOT, which sparks — click it right after and it confesses
q("battle.rnd = function () { return 0.1; }; battle.units[0].summonCd = 1; step();");
check(q("battle.units.some(function (u) { return u.id === 'builtbot' && u.side === 0; })"), '👷 30% of builds: a 🤖 Builder Bot instead of a wall');
q("var __bot = battle.units.find(function (u) { return u.id === 'builtbot'; }); battle.rnd = function () { return 0.5; }; while (battle.frame % FPS) step(); step(); for (var i = 0; i < 59; i++) step();");
check(q('__bot.sparkUntil') >= q('battle.frame'), '…every second, a 60% chance it SPARKS');
check(q('clickBattle(__bot.x + 200, __bot.y, false)') === false, '…clicking somewhere else does nothing');
q("window.__bots = []; window.ArcadeShop = Object.assign(window.ArcadeShop || {}, { foundBot: function (id) { __bots.push(id); return true; } });");
check(q('clickBattle(__bot.x, __bot.y, false)') === true && q('battle.paused') === true && /BLOWN MY COVER/.test(q("document.getElementById('robotTalkLine').textContent")), '…click it right after: "You\'ve BLOWN MY COVER!" (the battle pauses)');
const lines = q('ROBOT_STORY.length'), dmg0 = q('__bot.dmg');
q(`for (var i = 0; i < ROBOT_STORY.length - 1; i++) document.getElementById('robotTalkNext').onclick();`);
check(/invasion/i.test(q('ROBOT_STORY.join(" ")')) && /crystal/.test(q('ROBOT_STORY.join(" ")')), '…it tells you about the ROBOT INVASION (' + lines + ' lines)');
q(`document.getElementById('robotTalkNext').onclick();`);
check(!q('battle.paused') && q('__bot.dmg') === dmg0 * 1.5 && q('S.robotConfessed') === true, '…then back to the battle — and the bot is LOYAL (+50% damage)');
check(q('__bots.join()') === 'builderbot', '…🕵️ it counts as a bot found for Robert\'s bot hunt');
check(q('eggTap()') === false && q('eggTap(), eggTap(), eggTap()') === false && q('eggTap()') === true && q('__bots.join()') === 'builderbot,eggbot', '🥚 tap the egg pictures 5 times: tick… tick… an 🤖 Egg Bot!');
q('battle.rnd = function () { return 0.9; }; __bot.sparkUntil = 0;');
check(q('clickBattle(__bot.x, __bot.y, false)') === false, 'no spark, no confession');
q('battle = null;'); delete store['daniels-arcade-v1'];

// ---- 🤖 the Bot Invasion (after Robert's bot hunt) ----
reset(); q("window.ArcadeShop = Object.assign(window.ArcadeShop || {}, { botWarOpen: function (id) { return !!window.__ready && !(window.__wars || []).includes(id); }, botWarsWon: function () { return window.__wars || []; }, winBotWar: function (id) { (window.__wars = window.__wars || []).push(id); return true; } });");
check(typeof q('startBotWar()') === 'string' && !q('battle'), '🤖 no Bot Invasion before you find all the bots');
q('window.__ready = true; startBotWar(function () { return 0.5; });');
check(q('battle.st.botwar') && q('battle.base.join()') === '100,200', '…then: you have 100 HP, the bots 200');
q('for (var i = 0; i < 100; i++) step();');
const boss = q("JSON.stringify((function () { var b = battle.units.find(function (u) { return u.id === 'botmaster'; }); return b && { hp: b.maxHp, dmg: b.dmg, buff: b.botBuff }; })())");
check(boss && JSON.parse(boss).buff && JSON.parse(boss).hp >= 8000 * 2, '…the 👾 Bot Master comes out, with DOUBLE (your power ×2)', boss);
q('battle.base[1] = 0; endBattle();');
check(q('(window.__wars || []).join()') === 'sb' && /BOT MASTER/.test(q("document.getElementById('resTitle').textContent")), '…break their base: you beat the Bot Master (counts for 👑 King of the Bots)');
q('battle = null;'); check(/one time only/.test(q('startBotWar()')) && !q('battle'), '…ONE TIME ONLY: once you beat it, you can\'t play it again');
q('window.__wars = [];');
q('startBotWar(); endBattle(true);');
check(q('(window.__wars || []).length') === 0 && /gave up/.test(q("document.getElementById('resTitle').textContent")), '…give up: no win');
check(q('(window.__lost || []).length') === 0, '…(giving up is not losing)');
q("window.ArcadeShop.loseBotWar = function (id) { (window.__lost = window.__lost || []).push(id); return true; }; startBotWar(); battle.base[0] = 0; endBattle();");
check(q('(window.__lost || []).join()') === 'sb', '…a real loss: 💥 Cannon Fodder');
// 👑 King of the Bots: the Bot King
reset(); q("window.ArcadeShop.botKing = function () { return !!window.__king; };");
check(q('checkBotKingPet()') === false && !q('S.pets.botking'), '👑 no Bot King before King of the Bots');
check(q("Object.keys(EGGS).every(function (k) { for (var i = 0; i < 30; i++) { if (hatch(k, true).id === 'botking') return false; } return true; })"), '…and never from an egg');
reset(); q("window.__king = true; checkBotKingPet();");
check(q('S.pets.botking.lvl') === q('MAX_LVL') && q("S.deck.includes('botking')"), '…King of the Bots: the 🤖 Bot King joins your deck (max level)');
q("startStage(1); battle.energy[0] = 0;");
check(q("summon(0, 'botking') && summon(0, 'botking') && summon(0, 'botking')") && q("battle.units.filter(function (u) { return u.id === 'botking'; }).length") === 3, '…summon him for FREE, as many times as you like');
q("battle.units.forEach(function (u) { u.summonCd = 1; }); step();");
check(q("battle.units.some(function (u) { return u.side === 0 && u.id === 'botgrunt'; })"), '…and he summons 🤖 Bot Soldiers');
q('window.__king = false; delete window.ArcadeShop.botKing; delete window.ArcadeShop.loseBotWar;');
q('battle = null; delete window.ArcadeShop.botWarOpen; delete window.ArcadeShop.botWarsWon; delete window.ArcadeShop.winBotWar;');

// ---- screens + drawing ----
reset();
q(`renderMenu(); renderMap(); renderPets(); renderEggs(); showPet('mouse'); startStage(1); for (var i = 0; i < 200; i++) step(); renderHud(); draw();`);
check(/Stage 1/.test(q(`document.getElementById('hudStage').textContent`)) && /data-stage="1"/.test(q(`document.getElementById('worlds').innerHTML`)), 'the menu, map, pets, eggs and battle screens all draw');
check(q('nullpState().pets') === 4, 'Nullp can read the game');

console.log(ok ? '\nSUMMON PASS' : '\nSUMMON FAIL');
process.exit(ok ? 0 : 1);
