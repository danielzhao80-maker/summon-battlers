// 💘 VALENTINE'S (1 – 21 February) — everything about this event in Summoner Battles lives in this file.
// Loaded before the game (see index.html); daily() runs later and uses the game's own helpers (S, evCur).
(window.SB_EVENT_FILES = window.SB_EVENT_FILES || {}).valentine = {
  id: "valentine", name: "Valentine's", emoji: "💘", cur: "hearts", curEmoji: "💖", curName: "hearts", fall: ["💖", "🌹", "💕", "💘"], ends: "21 February",
  on: (d) => d.getMonth() === 1 && d.getDate() <= 21, boss: "cupidqueen",
  world: { name: "Lovers' Garden", emoji: "🌹", sky: ["#3a0f3a", "#ff8fb8"], ground: "#ffd1e3" }, foes: ["bunny", "fox", "unicorn", "bat", "owl", "wolf"],
  dates: "1 – 21 February",
  banner: "linear-gradient(135deg, #ff6b9d, #8e1f55)",
  bg: "radial-gradient(circle at 50% 15%, #ff8fb8, #3a0f3a 70%)",
  badges: [[1, "💕 Sweetheart"], [3, "💘 Cupid's Arrow"], [10, "💖 King of Hearts"]],   // 🏅 for beating the event boss 1, 3 and 10 times
  codes: { BEMINE: 30, LOVEBUG: 50 }, hint: "BEMINE",
  egg: { emoji: "💝", name: "Heart Box" },
  PETS: {   // only from the event shop while the event is on — yours for good after that
    cuddlebear:    { name: "Cuddle Bear",     emoji: "🧸", rarity: "epic",      event: "valentine", price: 60,  element: "nature", role: "tank",    cost: 5, hp: 850,  dmg: 18, range: 28,  speed: 0.7, rate: 46, shield: 0.35, desc: "💘 VALENTINE'S — a huge cuddly SHIELD that soaks up the hits for its friends." },
    lovebird:      { name: "Lovebird",        emoji: "🕊️", rarity: "legendary", event: "valentine", price: 120, element: "wind",   role: "flyer",   cost: 6, hp: 850,  dmg: 40, range: 26,  speed: 2.1, rate: 32, fly: true, lifesteal: 0.3, desc: "💘 VALENTINE'S — FLIES in and pecks, stealing life back with every hit." },
    cupid:         { name: "Cupid",           emoji: "👼", rarity: "legendary", event: "valentine", price: 150, element: "light",  role: "shooter", cost: 7, hp: 750,  dmg: 44, range: 170, speed: 1.0, rate: 40, lifesteal: 0.4, freeze: 20, desc: "💘 VALENTINE'S — love arrows from far away: they make foes LOVESTRUCK (frozen) and suck their life into her." },
    queenhearts:   { name: "Queen of Hearts", emoji: "👸", rarity: "mythic",    event: "valentine", price: 300, element: "light",  role: "fighter", cost: 9, hp: 2100, dmg: 58, range: 30,  speed: 1.2, rate: 38, lifesteal: 0.5, aura: 0.3, summon: { id: "cupid", every: 360 }, desc: "💘 VALENTINE'S — steals life, +30% for friends, and calls 👼 Cupids to fight for her." },
  },
  BOSS: {
    cupidqueen:  { name: "Cupid Queen",   emoji: "💘", boss: true, hp: 5000, dmg: 55, range: 150, speed: 0.6, rate: 50, splash: 70, freeze: 25, summon: { id: "bunny", every: 240 } },
  },
  dailyName: "💌 Love Letter (once a day)", dailyDesc: "Somebody sent you hearts! The 14th is the biggest letter of all.",
  dailyBtn: "💌 Open today's letter", dailyAgain: "love letter",
  daily(d) {   // once a day
    if (d.getMonth() === 1 && d.getDate() === 14) { S.hearts = evCur(this) + 100; S.freeEggs.golden = (S.freeEggs.golden || 0) + 1; return "💘 HAPPY VALENTINE'S DAY! 💖 +100 hearts and a free 🌟 Golden Egg!"; }
    const h = 8 + Math.floor(Math.random() * 13), g = 50 + Math.floor(Math.random() * 101);
    S.hearts = evCur(this) + h; S.coins += g; return `💌 A love letter! 💖 +${h} hearts and 🪙 ${g}`;
  },
};
