'use strict';
/* Squish Sisters: shop, quests and tuning. The sisters' looks and outfits are in shared/cast.js. */

// Jar is JAR_W x JAR_H world units; radii are in the same units.
const JAR_W = 440, JAR_H = 560;
const RADII = [0, 19, 26, 34, 42, 52, 63, 75, 88, 102, 117, 134];

const HEART_STEPS = [0, 40, 130, 320, 700];   // affection needed for hearts 1..5
const heartLevel = a => { let l = 0; for (const s of HEART_STEPS) if (a >= s) l++; return l; };
const affectionFor = tier => tier < 2 ? 1 : Math.round(Math.pow(1.75, tier - 2));

const SNACKS = [
  { id: 'gum', name: 'Gummy drop', cost: 25, love: 12 },
  { id: 'parfait', name: 'Fruit parfait', cost: 80, love: 45 },
  { id: 'cake', name: 'Towering cake', cost: 200, love: 130 }
];

const ROOMS = [
  { id: 'ramune', name: 'Ramune shop', cost: 0, ui: { bg: '#bff0ee', ink: '#0d4a5c', accent: '#ff4f7b' } },
  { id: 'sakura', name: 'Sakura picnic', cost: 200, ui: { bg: '#ffd3e0', ink: '#6a2145', accent: '#e8336d' } },
  { id: 'onsen', name: 'Sunset onsen', cost: 400, ui: { bg: '#ffb38a', ink: '#5d1f2e', accent: '#e0395b' } },
  { id: 'night', name: 'Moonlit festival', cost: 700, ui: { bg: '#2b2f7a', ink: '#191a52', accent: '#ff5d8f' } }
];

// g: lifetime stat the quest watches. Progress counts from when the quest was dealt.
const QUEST_POOL = [
  { id: 'm60', text: 'Merge 60 times', stat: 'merges', n: 60, pay: 30 },
  { id: 'm150', text: 'Merge 150 times', stat: 'merges', n: 150, pay: 60 },
  { id: 'f2', text: 'Start 2 Jelly Parties', stat: 'fevers', n: 2, pay: 35 },
  { id: 'f5', text: 'Start 5 Jelly Parties', stat: 'fevers', n: 5, pay: 75 },
  { id: 'c4', text: 'Reach a 4-chain, 8 times', stat: 'chain4', n: 8, pay: 45 },
  { id: 'c7', text: 'Reach a 7-chain', stat: 'chain7', n: 1, pay: 60 },
  { id: 'viola3', text: 'Make 5 Violas', stat: 'made5', n: 5, pay: 30 },
  { id: 'momo3', text: 'Make 5 Momos', stat: 'made6', n: 5, pay: 45 },
  { id: 'sora2', text: 'Make 3 Soras', stat: 'made7', n: 3, pay: 50 },
  { id: 'mochi2', text: 'Make 2 Mochis', stat: 'made8', n: 2, pay: 60 },
  { id: 'ember1', text: 'Make an Ember', stat: 'made9', n: 1, pay: 70 },
  { id: 'luna1', text: 'Make a Luna', stat: 'made10', n: 1, pay: 110 },
  { id: 'spark', text: 'Merge 8 sparkly jellies', stat: 'sparkles', n: 8, pay: 40 },
  { id: 'run3', text: 'Finish 3 rounds', stat: 'runs', n: 3, pay: 35 },
  { id: 'pts', text: 'Score 60,000 points in total', stat: 'points', n: 60000, pay: 60 },
  { id: 'poke', text: 'Poke 15 slimes', stat: 'pokes', n: 15, pay: 20 },
  { id: 'rain', text: 'Use 3 Rainbow Jellies', stat: 'rainbows', n: 3, pay: 45 }
];

const SKILLS = {
  jiggle: { name: 'Jiggle', key: '1', hint: 'Shake the whole jar' },
  grow: { name: 'Grow', key: '2', hint: 'Tap a slime to evolve her' },
  pop: { name: 'Pop', key: '3', hint: 'Tap a slime to send her home' }
};

const MODES = {
  classic: { name: 'Classic', text: 'Keep merging until the jar overflows.' },
  rush: { name: 'Two-minute rush', text: 'Score all you can in 120 seconds.' },
  daily: { name: 'Daily jar', text: 'The same drops for everyone today.' }
};

if (typeof module !== 'undefined') module.exports = { JAR_W, JAR_H, RADII };
