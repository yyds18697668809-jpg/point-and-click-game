// Wick & Tide — all the numbers, names, items, dialogue and hotspot
// definitions in one place, so tuning the game never means hunting
// through the painter or the rules. Nothing here runs the game.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 520; // where Pip's feet walk, in both scenes
export const WALK_SPEED = 260; // pixels per second
export const SHIP_STEPS = 4; // notches the Meridian advances, one per solved step

// Palette: warm lamp-amber against cold night teal. The cottage is the
// warm room, the lamp room the cold one; the lit lamp is the warmest
// thing in either.
export const COLORS = {
  nightSky: '#101d2e',
  seaDeep: '#0d2733',
  seaLight: '#1d4b5e',
  cottageWall: '#5a3d28',
  cottageWallDark: '#452e1d',
  floorWood: '#6b4a2f',
  floorWoodDark: '#54371f',
  fireGlow: '#ff9a3c',
  fireCore: '#ffd27a',
  brass: '#c9962e',
  brassDark: '#8a6420',
  lampGlass: '#cfe8ef',
  lensSalt: '#d8e4e0',
  beamGold: '#ffe9a8',
  pipCoat: '#2e5d8a',
  pipScarf: '#c23b2e',
  pipSkin: '#f2c9a0',
  marlowCoat: '#4a3b52',
  marlowBeard: '#d8d2c4',
  catOrange: '#d98a3d',
  catCream: '#f2ddba',
  paper: '#efe3c2',
  ink: '#2b2118',
  hudBg: 'rgba(12, 20, 28, 0.88)',
  hudEdge: '#c9962e',
  text: '#f4ead2',
  textDim: '#b8a98a',
};

// The inventory strip shows these first; the puzzle items join as found.
export const ITEMS = {
  note: {
    id: 'note', name: "Keeper's Note", icon: 'note',
    blurb: 'Marlow’s note, in his shaky hand.',
    read: '“Pip — lamp’s out, and the Meridian’s coming in with the tide. Oil’s upstairs on the shelf. Matches are wherever Brine’s sleeping. And wipe that salt off the lens, or the beam won’t carry. — M.”',
  },
  watch: {
    id: 'watch', name: 'Pocket Watch', icon: 'watch',
    blurb: 'Brass, warm from your pocket. It still ticks.',
    read: 'The watch ticks on. The Meridian is out there in the dark, and the tide does not wait for anyone.',
  },
  rag: {
    id: 'rag', name: 'Rag', icon: 'rag',
    blurb: 'A clean rag, for the salt-caked lens.',
    read: 'A clean rag. It smells faintly of vinegar and lamp oil.',
  },
  oil: {
    id: 'oil', name: 'Oil Can', icon: 'oil',
    blurb: 'Heavy. The lamp drinks this.',
    read: 'Lamp oil, full to the brim. One good pour should wake the wick.',
  },
  matches: {
    id: 'matches', name: 'Matchbox', icon: 'matches',
    blurb: 'Dry matches. Strike one and the dark steps back.',
    read: 'Six matches, dry as bone. Enough for one lamp — and one mistake.',
  },
};

// What Pip says when he tries a thing that cannot work yet. The puzzle
// is solved from the story, not by combining everything with everything:
// wrong pairings answer with a reason, never a shrug.
export const REFUSALS = {
  lampDry: 'The lamp is cold and dry. It needs oil before any flame will take.',
  lampOiledNoFlame: 'The wick is oiled and waiting. It needs a flame — a match.',
  lampLit: 'The lamp is burning. The beam is still dim through the salt on the lens.',
  lensClean: 'The lens is clear as creek water. The beam cuts all the way to the horizon.',
  oilOnLens: 'Oil on the lens would only smear it worse. The lens wants a rag, not oil.',
  matchesOnLens: 'A match won’t clean salt off glass. The lens wants a rag.',
  ragOnLamp: 'The wick doesn’t need wiping — it needs oil, then a flame.',
  watchOnLamp: 'The watch can’t light a lamp. It can only tell me how little time is left.',
  noteOnLamp: 'Burning Marlow’s note won’t help anyone. The lamp needs oil and a match.',
  generic: 'That won’t work here.',
};

// Marlow remembers what Pip has done: his lines branch on the same
// flags the puzzle uses, so the second visit is never the first line.
export const MARLOW_LINES = {
  first: [
    ['Marlow', 'There you are, Pip. The great lamp’s gone out — cold as a stone.'],
    ['Marlow', 'The Meridian’s coming in with the tide, and without our light she’ll find the rocks instead of the harbour.'],
    ['Marlow', 'Oil’s upstairs on the shelf. Matches are wherever that cat of mine has fallen asleep. And wipe the salt off the lens, or the beam won’t carry.'],
    ['Pip', 'Oil, matches, and a clean lens. I’ll get her burning, Marlow.'],
  ],
  asked: [
    ['Marlow', 'Oil upstairs, matches under Brine, rag on the lens. Same as I said, lad. The tide won’t wait for either of us.'],
  ],
  oiled: [
    ['Marlow', 'I can smell the oil from down here. Good. Now a flame — strike a match and wake her up.'],
  ],
  lit: [
    ['Marlow', 'She’s lit! But look at that beam — thin as porridge. The lens is still salt-blind. Wipe it, Pip, wipe it clean.'],
  ],
  won: [
    ['Marlow', 'There she is — bright as the day I first lit her, fifty years back. You did it, Pip. The Meridian’s turning for home.'],
    ['Marlow', 'This is my last night as keeper, lad. Tomorrow the lamp minds itself. But tonight — tonight she burned because of you.'],
  ],
};

export const CAT_LINES = {
  asleep: ['Brine is asleep on the rug, curled tight as a knot. Something small and boxy pokes out from under her paw…'],
  moved: ['Brine stretches, yawns, and pads off to the warm stones by the fire. Under her paw: a matchbox.'],
  after: ['Brine watches you from the hearth, tail curled around her paws. She has done her part.'],
};

export const LOG_LINES = [
  ['Logbook', '“Nov 12 — gale from the east, lamp trimmed twice. Nov 30 — Meridian due with the tide. Dec 7 — my last night. The lamp goes to the machine tomorrow, and to Pip tonight.”'],
  ['Logbook', 'The last page is in Marlow’s hand, underlined twice: “A lamp is only a promise. Keep it.”'],
];

// Hotspots: what the cursor names, where it lives, how far Pip must
// walk to reach it, and what it does. `use` names the item that works
// on it; `take` names the item it hands over.
export const HOTSPOTS = {
  cottage: [
    { id: 'marlow', label: 'Talk to Marlow', x: 300, y: 300, r: 90, walkX: 380, kind: 'talk' },
    { id: 'brine', label: 'Pet Brine', x: 640, y: 492, r: 70, walkX: 640, kind: 'cat' },
    { id: 'rag', label: 'Take the rag', x: 1090, y: 300, r: 60, walkX: 1060, kind: 'take', item: 'rag' },
    { id: 'window', label: 'Look out the window', x: 850, y: 250, r: 80, walkX: 850, kind: 'window' },
    { id: 'fire', label: 'Warm hands by the fire', x: 180, y: 420, r: 80, walkX: 250, kind: 'fire' },
    { id: 'stairs', label: 'Climb to the lamp room', x: 1180, y: 420, r: 90, walkX: 1140, kind: 'stairs', to: 'lamp' },
  ],
  lamp: [
    { id: 'lamp', label: 'The great lamp', x: 640, y: 300, r: 130, walkX: 640, kind: 'lamp' },
    { id: 'lens', label: 'Wipe the lens', x: 640, y: 300, r: 130, walkX: 640, kind: 'lens' },
    { id: 'oil', label: 'Take the oil can', x: 180, y: 300, r: 70, walkX: 240, kind: 'take', item: 'oil' },
    { id: 'logbook', label: 'Read the logbook', x: 1090, y: 380, r: 70, walkX: 1040, kind: 'logbook' },
    { id: 'window', label: 'Look out to sea', x: 850, y: 220, r: 90, walkX: 850, kind: 'window' },
    { id: 'stairs', label: 'Go back downstairs', x: 110, y: 460, r: 80, walkX: 150, kind: 'stairs', to: 'cottage' },
  ],
};

export const SHIP_NAMES = ['Meridian'];
export const TITLE_HOOK = 'Relight the lamp before the Meridian reaches the rocks.';
export const TITLE_NUMBERS = '2 rooms · 6 hotspots a room · 1 keeper who remembers · 3-item chain · 1 ship, 1 night';
