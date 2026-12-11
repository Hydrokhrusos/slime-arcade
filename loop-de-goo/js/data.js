'use strict';
/* Loop de Goo: rules, critters, sisters' talents, missions. All distances are arena units (short side = 480). */

const ARENA_S = 480;
const TUNE = {
  speed: 360,           // head top speed, units/s
  stretch: 1.75,        // seconds of trail behind her
  stretchPerLevel: .06, // trail grows a little as the run gets harder
  headR: 17,
  gooW: 13,
  hearts: 3,
  levelTime: 20,        // seconds per level
  nineLives: 30,        // Sora: seconds until her free hit comes back
  streakGap: 2.6,       // seconds between loops to keep a streak
  rushNeed: 1600,       // points that fill the Sugar Rush meter
  rushTime: 7,
  hurtGrace: 1.6
};

/* pts: base points. r: radius. The multiplier for a loop is the number of critters in it. */
const CRITTERS = {
  puff:   { name: 'Puff',   r: 12, pts: 10,  speed: 30,  cute: true, text: 'Wanders about. Wants a hug.' },
  hopper: { name: 'Hopper', r: 12, pts: 20,  speed: 38,  cute: true, text: 'Hops away when you get close.' },
  glim:   { name: 'Glim',   r: 11, pts: 100, speed: 135, cute: true, text: 'Rare and quick. Gone in seconds.' },
  chonk:  { name: 'Chonk',  r: 27, pts: 40,  speed: 16,  cute: true, text: 'Too big for one hug. Loop her twice.' },
  fizz:   { name: 'Fizz',   r: 14, pts: 15,  speed: 24,  cute: true, text: 'Hug it and it bursts, hugging everything nearby.' },
  burr:   { name: 'Burr',   r: 14, pts: 30,  speed: 42,  cute: false, text: 'Cuts your goo. A loop with a burr inside pops.' },
  roller: { name: 'Roller', r: 13, pts: 40,  speed: 120, cute: false, text: 'A burr in a hurry.' },
  grump:  { name: 'Grump',  r: 16, pts: 60,  speed: 34,  cute: false, text: 'A burr that follows you around.' }
};
// Level at which each critter starts to appear, and the banner that introduces it.
const INTRO = [
  { lv: 1, k: 'puff' }, { lv: 1, k: 'burr' }, { lv: 2, k: 'hopper' }, { lv: 3, k: 'fizz' }, { lv: 3, k: 'glim' },
  { lv: 4, k: 'roller' }, { lv: 5, k: 'chonk' }, { lv: 6, k: 'grump' }
];

const POWERS = {
  heart:  { name: 'Heart',      text: '+1 heart' },
  clock:  { name: 'Slow-mo',    text: 'Everything else slows down' },
  taffy:  { name: 'Taffy',      text: 'Much longer goo' },
  shield: { name: 'Hard candy', text: 'Burrs can\'t cut your goo' }
};
const POWER_TIME = { clock: 6, taffy: 9, shield: 9 };

/* Each sister plays differently. The talent text is shown on the title and in the sisters list. */
const TALENTS = {
  pip:    { cost: 0,    talent: 'All-rounder', text: 'No tricks. Just a very good loop.', line: 'Hi! Let\'s hug everyone!' },
  berri:  { cost: 120,  talent: 'Big heart', text: 'Starts with 4 hearts.', line: 'Sweet! Group hug!' },
  citra:  { cost: 180,  talent: 'Zest', text: 'Moves 14% faster.', line: 'Faster, faster!' },
  minty:  { cost: 250,  talent: 'Chill', text: 'Burrs move 25% slower.', line: 'Cool. Cool cool cool.' },
  viola:  { cost: 320,  talent: 'Fizzy brew', text: 'Fizz shows up twice as often and bursts 30% wider.', line: 'Abraca-squish!' },
  peach:  { cost: 400,  talent: 'Gentle', text: 'Hoppers don\'t run from her and Glims are slower.', line: 'Gently does it, dears.' },
  sora:   { cost: 500,  talent: 'Nine lives', text: 'Shrugs off a hit, then again 30s later.', line: 'Nya. Missed me.' },
  mochi:  { cost: 600,  talent: 'Extra stretchy', text: 'Her goo is 35% longer.', line: 'So... stretchy...' },
  ember:  { cost: 750,  talent: 'Toasty', text: 'Burrs in her loops get toasted for points instead of popping it.', line: 'Feel the heat! Of cinnamon!' },
  luna:   { cost: 900,  talent: 'Starfall', text: 'Glims show up three times as often and stay longer.', line: 'A wish? Loop it.' },
  regina: { cost: 1200, talent: 'Royal decree', text: 'All points +25% and Sugar Rush lasts 3s longer.', line: 'We are amused!' }
};
const SAY = {
  hug: ['Gotcha!', 'Hugs!', 'Squish!', 'Come here!', 'So soft!'],
  big: ['GROUP HUG!', 'Everyone!!', 'So many!', 'Best day!'],
  pop: ['Ow, spiky!', 'Eep!', 'Not that one!'],
  hurt: ['Ouchie!', 'Owww!', 'Hey!'],
  cut: ['My goo!', 'Snip?!'],
  rush: ['Sugar rush!', 'Wheeee!']
};

/* run: best value of a stat within one run. life: total since the mission was dealt. */
const MISSIONS = [
  { id: 'l4', text: 'Hug 4 critters in one loop', stat: 'bestLoop', n: 4, kind: 'run', pay: 20 },
  { id: 'l6', text: 'Hug 6 critters in one loop', stat: 'bestLoop', n: 6, kind: 'run', pay: 35 },
  { id: 'l9', text: 'Hug 9 critters in one loop', stat: 'bestLoop', n: 9, kind: 'run', pay: 60 },
  { id: 's2', text: 'Score 2,500 in one run', stat: 'score', n: 2500, kind: 'run', pay: 20 },
  { id: 's6', text: 'Score 6,000 in one run', stat: 'score', n: 6000, kind: 'run', pay: 40 },
  { id: 's12', text: 'Score 12,000 in one run', stat: 'score', n: 12000, kind: 'run', pay: 70 },
  { id: 's25', text: 'Score 25,000 in one run', stat: 'score', n: 25000, kind: 'run', pay: 110 },
  { id: 't90', text: 'Last 90 seconds in one run', stat: 'time', n: 90, kind: 'run', pay: 25 },
  { id: 't180', text: 'Last 3 minutes in one run', stat: 'time', n: 180, kind: 'run', pay: 55 },
  { id: 'g2', text: 'Hug 2 Glims in one run', stat: 'glims', n: 2, kind: 'run', pay: 35 },
  { id: 'f4', text: 'Burst a Fizz that hugs 4 more', stat: 'bestFizz', n: 4, kind: 'run', pay: 40 },
  { id: 'k5', text: 'Make a 5-loop streak', stat: 'streak', n: 5, kind: 'run', pay: 35 },
  { id: 'k8', text: 'Make an 8-loop streak', stat: 'streak', n: 8, kind: 'run', pay: 60 },
  { id: 'r2', text: 'Start Sugar Rush twice in one run', stat: 'rushes', n: 2, kind: 'run', pay: 40 },
  { id: 'n60', text: 'Go 60 seconds without a hit', stat: 'noHit', n: 60, kind: 'run', pay: 35 },
  { id: 'h100', text: 'Hug 100 critters', stat: 'hugs', n: 100, kind: 'life', pay: 30 },
  { id: 'h400', text: 'Hug 400 critters', stat: 'hugs', n: 400, kind: 'life', pay: 80 },
  { id: 'o40', text: 'Close 40 loops', stat: 'loops', n: 40, kind: 'life', pay: 30 },
  { id: 'c3', text: 'Hug 3 Chonks', stat: 'chonks', n: 3, kind: 'life', pay: 45 },
  { id: 'p5', text: 'Pick up 5 power bubbles', stat: 'powers', n: 5, kind: 'life', pay: 30 },
  { id: 'u3', text: 'Play 3 runs', stat: 'runs', n: 3, kind: 'life', pay: 25 }
];

const COMBO_NAMES = [, , 'Double hug!', 'Triple hug!', 'Squad hug!', 'Group hug!', 'Big group hug!', 'Mega hug!', 'Mega hug!', 'Giga hug!!', 'Hug-a-palooza!!'];
const comboName = n => n >= 10 ? (n >= 14 ? 'HUG-POCALYPSE!!!' : COMBO_NAMES[10]) : COMBO_NAMES[n] || '';

if (typeof module !== 'undefined') module.exports = { TUNE, CRITTERS, TALENTS, MISSIONS, ARENA_S };
