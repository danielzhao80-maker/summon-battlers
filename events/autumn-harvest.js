// 🍂 AUTUMN HARVEST (22 September – 7 November) — everything about this event in Summoner Battles lives in this file.
// Loaded before the game (see index.html); daily() runs later and uses the game's own helpers (S, evCur).
// What all three seasons share (the door, the boss prize, the 🌽 shop) is in index.html under "THE THREE SEASONS".
// From 1 October 🎃 Halloween is on too: Halloween shows first, and the event screen has a 🔄 button to play this one.
(window.SB_EVENT_FILES = window.SB_EVENT_FILES || {}).harvest = {
  id: "harvest", name: "Autumn Harvest", emoji: "🍂", cur: "acorns", curEmoji: "🌰", curName: "acorns", fall: ["🍂", "🍁", "🌰", "🍂"], ends: "7 November",
  on: (d) => (d.getMonth() === 8 && d.getDate() >= 22) || d.getMonth() === 9 || (d.getMonth() === 10 && d.getDate() <= 7), boss: "harvestwitch",
  world: { name: "Harvest Farm", emoji: "🌽", sky: ["#8e3b12", "#ffc26b"], ground: "#b9772f" }, foes: ["mouse", "fox", "owl", "bird", "wolf", "scorpion"],
  dates: "22 September – 7 November",
  season: true, jr: "harvestjr",
  banner: "linear-gradient(135deg, #d35400, #6e2c00)",
  bg: "radial-gradient(circle at 50% 15%, #e58e26, #2e1205 70%)",
  badges: [[1, "🌽 Corn Picker"], [3, "🧹 Broom Breaker"], [10, "🍂 King of the Harvest"]],   // 🏅 for beating the event boss 1, 3 and 10 times
  codes: { HOEDOWN: 30, PUMPKINPIE: 50 }, hint: "HOEDOWN",
  egg: { emoji: "🧺", name: "Harvest Basket" },
  PETS: {   // only from the event shop while the event is on — yours for good after that
    scarecrow:    { name: "Scarecrow",        emoji: "🧑‍🌾", rarity: "epic",      event: "harvest", price: 60,  element: "nature", role: "tank",    cost: 5, hp: 900,  dmg: 16, range: 30,  speed: 0.6, rate: 46, shield: 0.3, freeze: 20, desc: "🍂 AUTUMN HARVEST — stands in the way, and scares foes so much that they FREEZE." },
    harvestcrow:  { name: "Harvest Crow",     emoji: "🐦‍⬛", rarity: "legendary", event: "harvest", price: 120, element: "shadow", role: "flyer",   cost: 6, hp: 800,  dmg: 44, range: 26,  speed: 2.3, rate: 32, fly: true, charge: 3, desc: "🍂 AUTUMN HARVEST — FLIES in fast and dives: a 3× first hit." },
    corncannon:   { name: "Corn Cannon",      emoji: "🌽", rarity: "legendary", event: "harvest", price: 150, element: "fire",   role: "shooter", cost: 7, hp: 780,  dmg: 22, range: 170, speed: 0.8, rate: 18, desc: "🍂 AUTUMN HARVEST — pops corn from far away, super fast." },
    turkeyking:   { name: "Turkey King",      emoji: "🦃", rarity: "mythic",    event: "harvest", price: 300, element: "earth",  role: "fighter", cost: 9, hp: 2400, dmg: 56, range: 32,  speed: 1.1, rate: 38, splash: 60, aura: 0.3, summon: { id: "mouse", every: 260 }, desc: "🍂 AUTUMN HARVEST — GOBBLES over whole groups, +30% for friends, and 🐭 field mice come running." },
    harvestjr:    { name: "Harvest Jr",       emoji: "🧙‍♀️", rarity: "mythic",    event: "harvest", drop: true, element: "toxic", role: "shooter", cost: 9, hp: 1800, dmg: 62, range: 170, speed: 1.1, rate: 40, splash: 75, poison: 60, freeze: 15, desc: "🍂 AUTUMN HARVEST — RARE: a little boss! Her potions POISON whole groups and stop them for a moment." },
  },
  BOSS: {
    harvestwitch: { name: "Harvest the Witch", emoji: "🧙‍♀️", boss: true, hp: 5000, dmg: 52, range: 160, speed: 0.6, rate: 50, splash: 75, poison: 30, summon: { id: "owl", every: 260 } },
  },
  dailyName: "🥧 Fresh Pie (one a day)", dailyDesc: "Straight from the oven! The 22nd of September, the first day of autumn, is the biggest pie.",
  dailyBtn: "🥧 Get today's pie", dailyAgain: "pie",
  daily(d) {   // once a day
    if (d.getMonth() === 8 && d.getDate() === 22) { S.acorns = evCur(this) + 100; S.freeEggs.golden = (S.freeEggs.golden || 0) + 1; return "🍂 THE FIRST DAY OF AUTUMN! 🌰 +100 acorns and a free 🌟 Golden Egg!"; }
    const n = 8 + Math.floor(Math.random() * 13), g = 50 + Math.floor(Math.random() * 101);
    S.acorns = evCur(this) + n; S.coins += g; return `🥧 Still warm! 🌰 +${n} acorns and 🪙 ${g}`;
  },
};
