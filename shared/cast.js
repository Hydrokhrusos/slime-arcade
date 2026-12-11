'use strict';
/* The sisters' looks and outfits, shared by Squish Sisters, Loop de Goo and the arcade page. Each game's own data lives in its js/data.js.
   bangs: alternating valley / tip points in head units (radius = 1, y down).
   side: how far the side locks hang. back: hair drawn behind the head. */
const GIRLS = [null,
  {
    id: 'pip', name: 'Pip', kind: 'Dewdrop slime', skin: '#e4fbff', skin2: '#9ce8f7', hair: '#55cfee', hairD: '#1f9fca', hairL: '#b9f4ff', line: '#12708f', iris: ['#0b6f9c', '#4fe0f5'], pupil: 'dot', back: 'short',
    bangs: [[-.86, .05], [-.62, .12], [-.42, -.28], [-.18, .06], [-.02, -.3], [.2, .02], [.4, -.28], [.64, .12], [.86, .05]], side: .42,
    bio: 'The littlest sister. Fell off a leaf one morning and has been saying hello to everyone since.',
    perk: ['Head start', l => `Party meter starts ${l * 10}% full`],
    lines: ['Hi! Hi! Hi!', 'I am small but I am MANY.', 'Drop me next to me!', 'Wheee, gravity!', 'Boing. That was on purpose.'],
    diary: ['Today I was a puddle. Then I was not a puddle! Good day.', 'Regina let me sit on her head. I could see the WHOLE shelf.', 'I practised being big. I held my breath and got one bubble bigger.', 'Someone picked me as partner and I wobbled for an hour.', 'You always drop me so gently. I told the others you are my best friend.']
  },
  {
    id: 'berri', name: 'Berri', kind: 'Strawberry slime', skin: '#ffe9ee', skin2: '#ffb3c6', hair: '#ff5f8c', hairD: '#d92b62', hairL: '#ffc0d2', line: '#9c1c48', iris: ['#a3123f', '#ff86a6'], pupil: 'heart', back: 'buns',
    bangs: [[-.88, .02], [-.66, .16], [-.5, -.26], [-.3, .08], [-.1, -.36], [.08, -.06], [.2, -.34], [.42, .1], [.56, -.22], [.7, .14], [.88, .02]], side: .5,
    bio: 'Runs on sugar and compliments. Will trade secrets for jam.',
    perk: ['Sweet tooth', l => `Earn ${l * 8}% more dew`],
    lines: ['Did somebody say dessert?', 'Compliment me. Quickly.', 'Sweet! Literally!', 'Two Berris are better than one!', 'I saved you the biggest seed.'],
    diary: ['Counted my seeds. Forty-one. Yesterday it was forty. Suspicious.', 'Citra says I am "too sweet". She said it like it is a bad thing??', 'I hid jam behind the third jar. Do not tell Ember.', 'You gave me a snack and I have decided we are family now.', 'If I were a cake I would want you to have the corner piece.']
  },
  {
    id: 'citra', name: 'Citra', kind: 'Lemon slime', skin: '#fffbe0', skin2: '#ffe98a', hair: '#ffd02e', hairD: '#e59a00', hairL: '#fff3ab', line: '#8f5a00', iris: ['#9c5200', '#ffc63d'], pupil: 'dot', back: 'ponytail',
    bangs: [[-.88, .0], [-.7, .2], [-.56, -.2], [-.34, .02], [-.2, -.3], [.1, .12], [.34, -.4], [.6, -.02], [.72, -.18], [.8, .16], [.9, .0]], side: .38,
    bio: 'Zero patience, zero filter, secretly cries at shelf sunsets.',
    perk: ['Zing', l => `Combos stay alive ${(l * .15).toFixed(2)}s longer`],
    lines: ['Faster, faster!', 'Hmph. Not bad.', 'Combo! Combo! COMBO!', "I'm not sour. I'm focused.", 'You call that an angle?'],
    diary: ['Timed everyone rolling across the shelf. I won. Nobody else knew it was a race.', 'Someone said I have "zest". Looked it up. Acceptable.', 'The sunset got in my eyes. That is why they were wet.', 'You came back today. I mean, whatever. I noticed, that is all.', 'Fine. You are my favourite. Say it out loud and I will deny it.']
  },
  {
    id: 'minty', name: 'Minty', kind: 'Mint-chip slime', skin: '#e9fff5', skin2: '#a6f0d0', hair: '#3fd6a0', hairD: '#119a6e', hairL: '#b5ffe0', line: '#0b6549', iris: ['#0c6b4f', '#5ff0bb'], pupil: 'dot', back: 'twin',
    bangs: [[-.88, .04], [-.7, .14], [-.54, -.3], [-.28, .04], [-.12, -.2], [0, -.02], [.12, -.2], [.28, .04], [.54, -.3], [.7, .14], [.88, .04]], side: .6,
    bio: 'Keeps a checklist for her checklists. The chips are decorative. Probably.',
    perk: ['Cool head', l => `${(l * .4).toFixed(1)}s more time when the jar overflows`],
    lines: ['Breathe. Then drop.', 'Big ones on one side. Trust me.', 'Very tidy. Very good.', 'I made a chart about this.', 'Cool. Cool cool cool.'],
    diary: ['Item one: wake up. Item two: tick item one. Excellent start.', 'Found a chocolate chip I had not catalogued. Today is a big day.', 'Sora slept on my list. It is her list now.', 'I added a line for you. It says "nice". I tick it every day.', 'Plan for tomorrow: the same as today, if you are in it.']
  },
  {
    id: 'viola', name: 'Viola', kind: 'Grape witch slime', skin: '#f6ecff', skin2: '#d6b6ff', hair: '#9a5cf5', hairD: '#6326c4', hairL: '#dfc6ff', line: '#431788', iris: ['#4b1796', '#c78bff'], pupil: 'star', back: 'long',
    bangs: [[-.9, .04], [-.74, .22], [-.56, -.08], [-.4, .1], [-.26, -.16], [-.06, .04], [.06, -.18], [.24, .08], [.4, -.1], [.58, .12], [.72, -.04], [.82, .2], [.92, .04]], side: .72,
    bio: 'Certified in three schools of magic and one school of soda.',
    perk: ['Hexed brew', l => `Start with ${l >= 4 ? 2 : 1} extra Grow`],
    lines: ['The bubbles foretold this.', 'Double, double, jelly and trouble.', 'Abraca-squish!', 'My hat is load-bearing.', 'I put a spell on that corner.'],
    diary: ['Brewed a potion of growth. It was just grape soda. It still worked.', 'My familiar is a bubble. His name is Gerald. He popped. New Gerald.', 'Pip asked if the hat is part of me. I do not know. I am afraid to check.', 'I read your fortune. It said "one more round". It always does.', 'The strongest spell I know is when you laugh at a big merge.']
  },
  {
    id: 'peach', name: 'Momo', kind: 'Peach slime', skin: '#fff1e6', skin2: '#ffcaa6', hair: '#ff9466', hairD: '#e0582d', hairL: '#ffd9bf', line: '#96330f', iris: ['#8f2f10', '#ffa36e'], pupil: 'dot', back: 'hime',
    bangs: [[-.92, .0], [-.78, .1], [-.66, -.02], [-.44, .05], [-.3, -.06], [-.1, .06], [.02, -.06], [.2, .05], [.34, -.06], [.5, .05], [.66, -.02], [.78, .1], [.92, .0]], side: .8,
    bio: 'Raised in a very fancy fruit basket. Pours tea for everyone, including the jar.',
    perk: ['Soft touch', l => `Start with ${l >= 4 ? 2 : 1} extra Pop`],
    lines: ['Oh my, how bouncy.', 'Mind the fuzz, dear.', 'Tea after this round?', 'Gently does it.', 'What lovely company.'],
    diary: ['Served tea at three. Ember boiled it by looking at it. Efficient.', 'A lady never wobbles. I wobbled twice. Nobody saw.', 'Mochi fell asleep in my sleeve. I did not move until morning.', 'I set out a cup for you today, just in case.', 'The basket was beautiful. The jar is better. The jar has you.']
  },
  {
    id: 'sora', name: 'Sora', kind: 'Blueberry cat slime', skin: '#e9f2ff', skin2: '#aecdff', hair: '#4c8dff', hairD: '#1c55cf', hairL: '#bfd9ff', line: '#123a94', iris: ['#b77800', '#ffe25e'], pupil: 'slit', back: 'cat',
    bangs: [[-.88, .06], [-.72, .18], [-.6, -.14], [-.42, .1], [-.3, -.24], [-.08, .14], [.1, -.32], [.34, .06], [.46, -.2], [.64, .16], [.88, .06]], side: .46,
    bio: 'Naps nineteen hours a day. Knocks smaller slimes off things for science.',
    perk: ['Pounce', l => `Start with ${l >= 4 ? 2 : 1} extra Jiggle`],
    lines: ['Nya. Five more minutes.', 'I pushed it. No regrets.', 'This spot is mine now.', 'Pet the head. Not the tummy.', 'Zzz... huh? Combo?'],
    diary: ['Nap. Nap. Snack. Nap. Busy day.', 'There was a red dot on the wall. It was Ember. I pounced. Hot.', 'Minty made a schedule for me. It made an excellent pillow.', 'Your pointer moves and I must follow it. That is not affection. Maybe.', 'I slept in the corner closest to you. Coincidence. Nya.']
  },
  {
    id: 'mochi', name: 'Mochi', kind: 'Rice-cake bunny slime', skin: '#ffffff', skin2: '#ffe3ea', hair: '#fff6f2', hairD: '#f3a9bb', hairL: '#ffffff', line: '#a8506b', iris: ['#b02a55', '#ff9ab5'], pupil: 'dot', back: 'bunny',
    bangs: [[-.9, .02], [-.7, .18], [-.5, -.12], [-.26, .08], [-.06, -.28], [.14, .1], [.34, -.18], [.54, .12], [.7, -.06], [.8, .18], [.9, .02]], side: .56,
    bio: 'Soft, stretchy, unbothered. Has been pounded by experts.',
    perk: ['Extra chewy', l => `Jelly Party lasts ${l}s longer`],
    lines: ['So... stretchy...', 'Squish is love.', 'Boing boing.', 'Hug? Hug.', 'I am 90% cheek.'],
    diary: ['Stretched. Kept stretching. Reached the other side of the shelf. Waved.', 'Was mistaken for a pillow by Sora. Honoured.', 'Filled with red bean today. Emotionally, also red bean.', 'You pressed my cheek and it stayed pressed for a minute. I left it.', 'If you are ever sad I can be very, very round at you.']
  },
  {
    id: 'ember', name: 'Ember', kind: 'Cinnamon imp slime', skin: '#fff0e2', skin2: '#ffc08a', hair: '#f5402c', hairD: '#a80f1e', hairL: '#ffb27a', line: '#6e0716', iris: ['#7a0a12', '#ffb02e'], pupil: 'slit', back: 'horns',
    bangs: [[-.9, .02], [-.78, .24], [-.6, -.16], [-.4, .14], [-.3, -.3], [-.02, .0], [.08, -.42], [.3, .16], [.48, -.2], [.66, .1], [.76, -.06], [.84, .22], [.92, .02]], side: .66,
    bio: 'Self-appointed final boss of the spice rack. Afraid of ice cubes.',
    perk: ['Hot streak', l => `Combos multiply ${l * 10}% harder`],
    lines: ['BEHOLD! Me!', 'Feel the heat! Of cinnamon!', 'Kneel, tiny jellies!', 'Heh. Too easy.', 'That was MY combo.'],
    diary: ['Conquered the second shelf. It was already ours. Still counts.', 'Tried an evil laugh. Got hiccups. Evil hiccups.', 'Momo gave me a tiny cushion for my throne. I have a throne now.', 'You are permitted to be my right hand. It is a great honour. Say yes.', 'Do not tell the others, but I would give you the whole spice rack.']
  },
  {
    id: 'luna', name: 'Luna', kind: 'Midnight galaxy slime', skin: '#e8e6ff', skin2: '#a9a5f0', hair: '#3a3aa8', hairD: '#171560', hairL: '#9fb0ff', line: '#0e0b45', iris: ['#1b1470', '#ffd86b'], pupil: 'star', back: 'longest',
    bangs: [[-.92, .02], [-.8, .24], [-.64, -.02], [-.44, .14], [-.3, -.3], [-.2, -.08], [-.1, -.42], [.16, .12], [.36, -.14], [.56, .14], [.7, -.04], [.82, .24], [.92, .02]], side: .86,
    bio: 'There is an actual galaxy in there. Please do not tap the glass.',
    perk: ['Starfall', l => `${l * 1.5}% of drops become Rainbow Jelly`],
    lines: ['The stars are watching. Politely.', 'Shh. Listen to the fizz.', 'I orbit you, a little.', 'Night is just a big jar.', 'A wish? Drop it in.'],
    diary: ['A comet passed through my left side. It tickled.', 'Pip asked if I am the sky. I said "some of it".', 'Counted stars until I reached one I did not remember having.', 'I named the new star after you. It is the one that blinks.', 'The universe is very large, and yet, here we both are. Well aimed.']
  },
  {
    id: 'regina', name: 'Regina', kind: 'Queen of all jelly', skin: '#fff8ec', skin2: '#ffd9ef', hair: '#ffb0dc', hairD: '#c65bd6', hairL: '#fff2c4', line: '#7c2a78', iris: ['#1a7f86', '#8dfff0'], pupil: 'heart', back: 'drill',
    bangs: [[-.92, .0], [-.78, .2], [-.6, -.14], [-.36, .1], [-.2, -.2], [0, -.04], [.2, -.2], [.36, .1], [.6, -.14], [.78, .2], [.92, .0]], side: .7,
    bio: 'Every sister, all at once, wearing a crown. Rules the jar with snacks.',
    perk: ['Royal decree', l => `All points +${l * 6}%`],
    lines: ['We are amused!', 'A round of jelly for everyone!', 'Our wobble is majestic.', 'You have Our squish of approval.', 'Two of Us? Imagine!'],
    diary: ['We decreed a nap. Sora has been promoted to Minister.', 'Being everybody at once is loud. Berri and Citra argue in Our left cheek.', 'The crown is candy. We have licked it. Once. Twice.', 'We looked out of the jar and saw you looking in. Splendid view.', 'A queen needs a kingdom. Ours is wherever you keep dropping jellies.']
  }
];
const TOP = GIRLS.length - 1;

/* Drawn by Art (the id picks the drawing); cost is the price in each game's shop. */
const OUTFITS = [
  { id: 'bow', name: 'Big bow', cost: 60 },
  { id: 'glasses', name: 'Round glasses', cost: 90 },
  { id: 'flowers', name: 'Flower crown', cost: 120 },
  { id: 'phones', name: 'Headphones', cost: 160 },
  { id: 'maid', name: 'Café frill', cost: 200 },
  { id: 'shades', name: 'Star shades', cost: 260 },
  { id: 'halo', name: 'Halo', cost: 340 },
  { id: 'tiara', name: 'Tiny crown', cost: 500 }
];

if (typeof module !== 'undefined') module.exports = { GIRLS, TOP, OUTFITS };
