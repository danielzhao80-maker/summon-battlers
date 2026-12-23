// 🎄 CHRISTMAS (1 December – 7 January) — everything about this event in Summoner Battles lives in this file.
// Loaded before the game (see index.html); daily() runs later and uses the game's own helpers (S, evCur).
(window.SB_EVENT_FILES = window.SB_EVENT_FILES || {}).christmas = {
  id: "christmas", name: "Christmas", emoji: "🎄", cur: "presents", curEmoji: "🎁", curName: "presents", fall: ["❄️", "❄️", "⛄", "❄️"], ends: "7 January",
  on: (d) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 7), boss: "snowking",
  world: { name: "North Pole", emoji: "🎄", sky: ["#0b2a3a", "#a5d8ff"], ground: "#f1f6fb" }, foes: ["penguin", "wolf", "turtle", "owl", "ice-polarbear", "ice-seal"],
  dates: "1 December – 7 January",
  banner: "linear-gradient(135deg, #c0392b, #1e8449)",
  bg: "radial-gradient(circle at 50% 15%, #2ecc71, #0b2a3a 70%)",
  badges: [[1, "⛄ Snow Buster"], [3, "🧝 Santa's Helper"], [10, "🎅 Christmas Hero"]],   // 🏅 for beating the event boss 1, 3 and 10 times
  codes: { SNOWMAN: 30, MERRYXMAS: 50 }, hint: "SNOWMAN",
  egg: { emoji: "🎁", name: "Present Box" },
  PETS: {   // only from the event shop while the event is on — yours for good after that
    snowman:       { name: "Snowman",         emoji: "⛄", rarity: "epic",      event: "christmas", price: 60,  element: "ice",    role: "tank",    cost: 5, hp: 800,  dmg: 16, range: 120, speed: 0.6, rate: 50, shield: 0.3, freeze: 40, desc: "🎄 CHRISTMAS — a tough snowman throwing snowballs that FREEZE." },
    reindeer:      { name: "Flying Reindeer", emoji: "🦌", rarity: "legendary", event: "christmas", price: 120, element: "wind",   role: "flyer",   cost: 6, hp: 900,  dmg: 42, range: 26,  speed: 2.2, rate: 32, fly: true, charge: 3, desc: "🎄 CHRISTMAS — FLIES in fast and hits 3× on its first charge." },
    elf:           { name: "Toy Elf",         emoji: "🧝", rarity: "legendary", event: "christmas", price: 150, element: "nature", role: "healer",  cost: 6, hp: 700,  dmg: 20, range: 140, speed: 1.1, rate: 40, heal: 70, desc: "🎄 CHRISTMAS — fixes up (HEALS) every friend near it." },
    santa:         { name: "Santa Claus",     emoji: "🎅", rarity: "mythic",    event: "christmas", price: 300, element: "light",  role: "shooter", cost: 9, hp: 2200, dmg: 55, range: 150, speed: 0.9, rate: 44, splash: 70, aura: 0.3, summon: { id: "elf", every: 360 }, desc: "🎄 CHRISTMAS — present bombs on whole groups, +30% for friends, and calls 🧝 elves." },
  },
  BOSS: {
    snowking:    { name: "Snow Monster",  emoji: "☃️", boss: true, hp: 5000, dmg: 55, range: 40, speed: 0.45, rate: 55, splash: 80, freeze: 20, summon: { id: "penguin", every: 240 } },
  },
  dailyName: "📅 Advent Calendar (a door a day)", dailyDesc: "Every December door is bigger — and Christmas Day is the best.",
  dailyBtn: "📅 Open today's door", dailyAgain: "door",
  daily(d) {   // once a day
    const dec = d.getMonth() === 11, n = d.getDate();
    if (dec && n === 25) { S.presents = evCur(this) + 100; S.freeEggs.golden = (S.freeEggs.golden || 0) + 1; return "🎅 MERRY CHRISTMAS! 🎁 +100 presents and a free 🌟 Golden Egg!"; }
    if (dec && n <= 24) { S.presents = evCur(this) + 5 + n; return `📅 Door ${n}: 🎁 +${5 + n} presents`; }
    S.presents = evCur(this) + 10; return "📅 🎁 +10 presents";
  },
};
