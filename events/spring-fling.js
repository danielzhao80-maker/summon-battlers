// 🌸 SPRING FLING (20 March – 30 April) — everything about this event in Summoner Battles lives in this file.
// Loaded before the game (see index.html); daily() runs later and uses the game's own helpers (S, evCur).
// What all three seasons share (the door, the boss prize, the 🥕 shop) is in index.html under "THE THREE SEASONS".
(window.SB_EVENT_FILES = window.SB_EVENT_FILES || {}).spring = {
  id: "spring", name: "Spring Fling", emoji: "🌸", cur: "petals", curEmoji: "🌸", curName: "petals", fall: ["🌸", "🌼", "🦋", "🌸"], ends: "30 April",
  on: (d) => (d.getMonth() === 2 && d.getDate() >= 20) || d.getMonth() === 3, boss: "blossom",
  world: { name: "Bunny Meadow", emoji: "🌷", sky: ["#7ec8f2", "#ffd6ea"], ground: "#8ed081" }, foes: ["bunny", "bee", "frog", "bird", "fox", "unicorn"],
  dates: "20 March – 30 April",
  season: true, jr: "blossomjr",
  banner: "linear-gradient(135deg, #ff9ecb, #3f9b4a)",
  bg: "radial-gradient(circle at 50% 15%, #ff9ecb, #1f5a3a 70%)",
  badges: [[1, "🌱 Little Sprout"], [3, "🥚 Egg Hunter"], [10, "🌸 King of Spring"]],   // 🏅 for beating the event boss 1, 3 and 10 times
  codes: { HOPHOP: 30, BUNNYHOP: 50 }, hint: "HOPHOP",
  egg: { emoji: "🥚", name: "Easter Egg" },
  PETS: {   // only from the event shop while the event is on — yours for good after that
    eggknight:    { name: "Egg Knight",       emoji: "🥚", rarity: "epic",      event: "spring", price: 60,  element: "earth",  role: "tank",    cost: 5, hp: 780,  dmg: 18, range: 28,  speed: 0.8, rate: 46, shield: 0.4, boom: { dmg: 150, r: 80 }, desc: "🌸 SPRING FLING — a hard shell that blocks 40%. When it finally cracks… BOOM, confetti!" },
    springfly:    { name: "Spring Butterfly", emoji: "🦋", rarity: "legendary", event: "spring", price: 120, element: "wind",   role: "flyer",   cost: 6, hp: 820,  dmg: 30, range: 90,  speed: 1.9, rate: 34, fly: true, heal: 35, desc: "🌸 SPRING FLING — FLIES, and the sparkles from its wings HEAL everyone near it." },
    flowerfairy:  { name: "Flower Fairy",     emoji: "🧚", rarity: "legendary", event: "spring", price: 150, element: "nature", role: "shooter", cost: 7, hp: 760,  dmg: 42, range: 165, speed: 1.0, rate: 42, splash: 55, freeze: 20, desc: "🌸 SPRING FLING — throws pollen on whole groups: they stop to sneeze (frozen for a moment)." },
    rainbowhare:  { name: "Rainbow Hare",     emoji: "🐇", rarity: "mythic",    event: "spring", price: 300, element: "light",  role: "runner",  cost: 9, hp: 1900, dmg: 62, range: 28,  speed: 2.1, rate: 34, charge: 3, aura: 0.3, summon: { id: "bunny", every: 300 }, desc: "🌸 SPRING FLING — the fastest hare in the world: 3× first hit, +30% for friends, and 🐰 bunnies hop after it." },
    blossomjr:    { name: "Blossom Jr",       emoji: "🐰", rarity: "mythic",    event: "spring", drop: true, element: "nature", role: "fighter", cost: 9, hp: 2300, dmg: 64, range: 40,  speed: 1.6, rate: 36, splash: 60, freeze: 20, heal: 60, desc: "🌸 SPRING FLING — RARE: a little boss! Hops on whole groups and HEALS her friends with flowers." },
  },
  BOSS: {
    blossom:      { name: "Blossom the Bunny", emoji: "🐰", boss: true, hp: 5000, dmg: 55, range: 45, speed: 0.75, rate: 52, splash: 90, freeze: 18, summon: { id: "bunny", every: 220 } },
  },
  dailyName: "🥚 Egg Hunt (an egg a day)", dailyDesc: "Somebody hid an egg for you every day. The 30th of April is the golden one!",
  dailyBtn: "🥚 Look for today's egg", dailyAgain: "egg",
  daily(d) {   // once a day
    if (d.getMonth() === 3 && d.getDate() === 30) { S.petals = evCur(this) + 100; S.freeEggs.golden = (S.freeEggs.golden || 0) + 1; return "🥚 THE GOLDEN EGG! 🌸 +100 petals and a free 🌟 Golden Egg!"; }
    const n = 8 + Math.floor(Math.random() * 13), g = 50 + Math.floor(Math.random() * 101);
    S.petals = evCur(this) + n; S.coins += g; return `🥚 You found an egg! 🌸 +${n} petals and 🪙 ${g}`;
  },
};
