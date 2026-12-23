// 🎃 HALLOWEEN (1 October – 7 November) — everything about this event in Summoner Battles lives in this file.
// Loaded before the game (see index.html); daily() runs later and uses the game's own helpers (S, evCur).
(window.SB_EVENT_FILES = window.SB_EVENT_FILES || {}).halloween = {
  id: "halloween", name: "Halloween", emoji: "🎃", cur: "candy", curEmoji: "🍬", curName: "candy", fall: ["🦇", "🍂", "👻", "🦇"], ends: "7 November",
  on: (d) => d.getMonth() === 9 || (d.getMonth() === 10 && d.getDate() <= 7), boss: "pumpkinking",
  world: { name: "Haunted Graveyard", emoji: "🎃", sky: ["#1a0b2e", "#e67e22"], ground: "#3d2b1f" }, foes: ["bat", "snake", "scorpion", "owl", "shadow-cat", "toxic-spider"],
  dates: "1 October – 7 November",
  banner: "linear-gradient(135deg, #e67e22, #6c3483)",
  bg: "radial-gradient(circle at 50% 15%, #e67e22, #2c0f3a 70%)",
  badges: [[1, "🎃 Pumpkin Smasher"], [3, "🦇 Night Hunter"], [10, "👑 Pumpkin King Slayer"]],   // 🏅 for beating the event boss 1, 3 and 10 times
  codes: { SPOOKY: 30, TRICKORTREAT: 50 }, hint: "SPOOKY",
  egg: { emoji: "🧺", name: "Candy Basket" },
  PETS: {   // only from the event shop while the event is on — yours for good after that
    pumpkinknight: { name: "Pumpkin Knight",  emoji: "🎃", rarity: "epic",      event: "halloween", price: 60,  element: "fire",   role: "tank",    cost: 6, hp: 700,  dmg: 24, range: 28,  speed: 0.9, rate: 44, shield: 0.3, boom: { dmg: 200, r: 90 }, desc: "🎃 HALLOWEEN — a tough knight whose pumpkin head EXPLODES when it's beaten." },
    ghost:         { name: "Friendly Ghost",  emoji: "👻", rarity: "legendary", event: "halloween", price: 120, element: "shadow", role: "flyer",   cost: 6, hp: 900,  dmg: 40, range: 26,  speed: 1.6, rate: 36, fly: true, lifesteal: 0.3, desc: "🎃 HALLOWEEN — FLOATS over the ground and heals from its spooky touch." },
    witch:         { name: "Witch",           emoji: "🧙‍♀️", rarity: "legendary", event: "halloween", price: 150, element: "toxic",  role: "shooter", cost: 7, hp: 800,  dmg: 45, range: 160, speed: 0.9, rate: 46, splash: 60, poison: 30, desc: "🎃 HALLOWEEN — throws POISON potions that splash whole groups." },
    vampire:       { name: "Vampire Count",   emoji: "🧛", rarity: "mythic",    event: "halloween", price: 300, element: "shadow", role: "fighter", cost: 9, hp: 1800, dmg: 60, range: 28,  speed: 1.3, rate: 38, lifesteal: 0.6, summon: { id: "bat", every: 300 }, desc: "🎃 HALLOWEEN — drinks HEALTH from its bites and calls 🦇 bats every 5 s." },
  },
  BOSS: {
    pumpkinking: { name: "Pumpkin King",  emoji: "🎃", boss: true, hp: 5000, dmg: 60, range: 40, speed: 0.5, rate: 55, splash: 80, poison: 25, summon: { id: "bat", every: 240 } },
  },
  dailyName: "🚪 Trick or Treat (once a day)", dailyDesc: "Knock for candy and coins… or a trick!",
  dailyBtn: "🚪 Knock knock!", dailyAgain: "trick or treat",
  daily(d) {   // once a day
    if (Math.random() < 0.25) { S.candy = evCur(this) + 3; return "👻 TRICK! BOO! … ok, here's 🍬 3 candy anyway."; }
    const c = 10 + Math.floor(Math.random() * 16), g = 100 + Math.floor(Math.random() * 201);
    S.candy = evCur(this) + c; S.coins += g; return `🍬 TREAT! +${c} candy and 🪙 ${g}`;
  },
};
