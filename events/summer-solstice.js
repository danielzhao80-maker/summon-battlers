// ☀️ SUMMER SOLSTICE (20 June – 31 July) — everything about this event in Summoner Battles lives in this file.
// Loaded before the game (see index.html); daily() runs later and uses the game's own helpers (S, evCur).
// What all three seasons share (the door, the boss prize, the 🍍 shop) is in index.html under "THE THREE SEASONS".
(window.SB_EVENT_FILES = window.SB_EVENT_FILES || {}).summer = {
  id: "summer", name: "Summer Solstice", emoji: "☀️", cur: "shells", curEmoji: "🐚", curName: "shells", fall: ["☀️", "🫧", "🐚", "🫧"], ends: "31 July",
  on: (d) => (d.getMonth() === 5 && d.getDate() >= 20) || d.getMonth() === 6, boss: "sunbeam",
  world: { name: "Sunny Beach", emoji: "🏖️", sky: ["#0a8fd6", "#ffe08a"], ground: "#f7dc8f" }, foes: ["turtle", "puffer", "bird", "octopus", "snake", "eagle"],
  dates: "20 June – 31 July",
  season: true, jr: "sunbeamjr",
  banner: "linear-gradient(135deg, #f0932b, #0984e3)",
  bg: "radial-gradient(circle at 50% 15%, #ffb52e, #06518a 70%)",
  badges: [[1, "🏖️ Beach Buddy"], [3, "🐲 Dragon Tamer"], [10, "☀️ King of Summer"]],   // 🏅 for beating the event boss 1, 3 and 10 times
  codes: { SUNNYDAY: 30, SANDCASTLE: 50 }, hint: "SUNNYDAY",
  egg: { emoji: "🪣", name: "Sand Bucket" },
  PETS: {   // only from the event shop while the event is on — yours for good after that
    sandcrab:     { name: "Sandcastle Crab",  emoji: "🦀", rarity: "epic",      event: "summer", price: 60,  element: "earth",  role: "tank",    cost: 5, hp: 860,  dmg: 22, range: 28,  speed: 0.7, rate: 44, shield: 0.35, desc: "☀️ SUMMER SOLSTICE — wears a sandcastle as armour: blocks 35% of every hit." },
    partyparrot:  { name: "Party Parrot",     emoji: "🦜", rarity: "legendary", event: "summer", price: 120, element: "wind",   role: "flyer",   cost: 6, hp: 800,  dmg: 38, range: 26,  speed: 2.2, rate: 30, fly: true, aura: 0.2, desc: "☀️ SUMMER SOLSTICE — FLIES in dancing: everyone near it does +20% damage." },
    surfdolphin:  { name: "Surfer Dolphin",   emoji: "🐬", rarity: "legendary", event: "summer", price: 150, element: "water",  role: "shooter", cost: 7, hp: 850,  dmg: 46, range: 155, speed: 1.2, rate: 44, splash: 65, desc: "☀️ SUMMER SOLSTICE — splashes giant waves over whole groups." },
    sunking:      { name: "Sun King",         emoji: "🌞", rarity: "mythic",    event: "summer", price: 300, element: "fire",   role: "shooter", cost: 9, hp: 2000, dmg: 58, range: 160, speed: 0.9, rate: 42, splash: 70, poison: 40, summon: { id: "sandcrab", every: 420 }, desc: "☀️ SUMMER SOLSTICE — gives whole groups a SUNBURN that keeps hurting, and calls 🦀 crabs to guard him." },
    sunbeamjr:    { name: "Sunbeam Jr",       emoji: "🐲", rarity: "mythic",    event: "summer", drop: true, element: "fire", role: "flyer",   cost: 9, hp: 1900, dmg: 66, range: 150, speed: 1.4, rate: 40, fly: true, splash: 75, poison: 30, desc: "☀️ SUMMER SOLSTICE — RARE: a little boss! FLIES and breathes sunbeams that burn whole groups." },
  },
  BOSS: {
    sunbeam:      { name: "Sunbeam the Dragon", emoji: "🐲", boss: true, hp: 5200, dmg: 55, range: 150, speed: 0.55, rate: 54, splash: 80, poison: 25, summon: { id: "bird", every: 240 } },
  },
  dailyName: "🍦 Ice Cream (one a day)", dailyDesc: "A free ice cream every day. The 21st of June, the longest day of the year, is the biggest!",
  dailyBtn: "🍦 Get today's ice cream", dailyAgain: "ice cream",
  daily(d) {   // once a day
    if (d.getMonth() === 5 && d.getDate() === 21) { S.shells = evCur(this) + 100; S.freeEggs.golden = (S.freeEggs.golden || 0) + 1; return "☀️ THE LONGEST DAY OF THE YEAR! 🐚 +100 shells and a free 🌟 Golden Egg!"; }
    const n = 8 + Math.floor(Math.random() * 13), g = 50 + Math.floor(Math.random() * 101);
    S.shells = evCur(this) + n; S.coins += g; return `🍦 Yum! 🐚 +${n} shells and 🪙 ${g}`;
  },
};
