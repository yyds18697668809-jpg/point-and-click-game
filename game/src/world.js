// Wick & Tide — the rules and the state: two rooms, one lamp, one
// ship, and a keeper who remembers. This file owns every decision the
// game makes; the painter only shows what it says.

import { FLOOR_Y, HOTSPOTS, ITEMS, MARLOW_LINES, CAT_LINES, LOG_LINES, REFUSALS, SHIP_STEPS } from './config.js';

export function newGame(seed = 1) {
  return {
    seed,
    screen: 'title', // title | play | won
    scene: 'cottage', // cottage | lamp
    // Pip, the apprentice: where he stands, where he is walking to,
    // and what he will do when he gets there.
    pip: { x: 640, y: FLOOR_Y, targetX: null, facing: 1, walking: false, pending: null },
    inventory: ['note', 'watch'],
    selected: null, // the item currently picked up in the hand
    flags: {
      metMarlow: false,
      catMoved: false,
      hasOil: false,
      hasMatches: false,
      hasRag: false,
      lampOiled: false,
      lampLit: false,
      lensClean: false,
      logRead: false,
      fireWarmed: false,
    },
    shipStep: 0, // 0..SHIP_STEPS: the Meridian creeps closer per solved step
    dialogue: [], // queued [speaker, line] pairs, shown one at a time
    dialogueLine: null, // the line on screen now, or null
    toast: null, // short floating feedback, e.g. "+ Oil Can"
    toastUntil: 0,
    stepsTaken: 0, // solved puzzle steps, shown on the victory panel
    startedAt: 0, // performance.now() when play began, for the timer
    elapsedMs: 0,
    hover: null, // hotspot id under the cursor
    hoverItem: null, // inventory slot under the cursor
    selectedItem: null,
    won: false,
  };
}

// ---- dialogue -------------------------------------------------------

export function say(game, speaker, line) {
  game.dialogue.push([speaker, line]);
  if (!game.dialogueLine) nextDialogueLine(game);
}

export function sayMany(game, lines) {
  for (const [speaker, line] of lines) game.dialogue.push([speaker, line]);
  if (!game.dialogueLine) nextDialogueLine(game);
}

export function nextDialogueLine(game) {
  game.dialogueLine = game.dialogue.shift() ?? null;
  // 0 means "show the whole line at once" (a click completed it).
  game.dialogueStartedAt = game.dialogueLine ? performance.now() : 0;
}

// Advance the dialogue, or dismiss the line on screen. Returns true
// when a line was showing (so the click is consumed). A first click
// finishes a line still typing; a second click moves on.
export function advanceDialogue(game) {
  if (!game.dialogueLine) return false;
  const full = game.dialogueLine[1];
  // dialogueStartedAt 0 means a click already completed this line:
  // it is fully shown, so the next click moves on.
  const shown = game.dialogueStartedAt === 0
    ? full.length
    : Math.min(full.length, Math.floor((performance.now() - game.dialogueStartedAt) / 16));
  if (shown < full.length) {
    game.dialogueStartedAt = 0;
    return true;
  }
  nextDialogueLine(game);
  return true;
}

// ---- inventory ------------------------------------------------------

export function hasItem(game, id) {
  return game.inventory.includes(id);
}

export function giveItem(game, id) {
  if (!hasItem(game, id)) game.inventory.push(id);
  game.toast = `+ ${ITEMS[id].name}`;
  game.toastUntil = performance.now() + 1800;
}

export function takeItem(game, id) {
  game.inventory = game.inventory.filter((x) => x !== id);
  if (game.selectedItem === id) game.selectedItem = null;
}

// The ship creeps one notch closer each time a puzzle step is solved:
// the tide is the game's clock, and it never leaves the player waiting
// on a timer — progress, not patience, moves it.
export function advanceShip(game) {
  game.shipStep = Math.min(SHIP_STEPS, game.shipStep + 1);
  game.stepsTaken += 1;
}

// ---- the puzzle -----------------------------------------------------

// Pip arrives at a hotspot: do what that hotspot does. Every branch
// answers in words, and a wrong pairing says why it cannot work.
export function activateHotspot(game, spot) {
  const f = game.flags;
  switch (spot.kind) {
    case 'talk': {
      if (game.won) { sayMany(game, MARLOW_LINES.won); break; }
      if (f.lampLit) { sayMany(game, MARLOW_LINES.lit); break; }
      if (f.lampOiled) { sayMany(game, MARLOW_LINES.oiled); break; }
      if (f.metMarlow) { sayMany(game, MARLOW_LINES.asked); break; }
      f.metMarlow = true;
      sayMany(game, MARLOW_LINES.first);
      break;
    }
    case 'cat': {
      if (!f.catMoved) {
        f.catMoved = true;
        say(game, 'Pip', CAT_LINES.moved[0]);
        giveItem(game, 'matches');
        f.hasMatches = true;
        advanceShip(game);
      } else {
        say(game, 'Pip', CAT_LINES.after[0]);
      }
      break;
    }
    case 'take': {
      if (spot.item === 'rag' && !f.hasRag) {
        f.hasRag = true;
        giveItem(game, 'rag');
        say(game, 'Pip', 'A clean rag, hung by the door. Marlow said the lens wants wiping — this is the tool for it.');
      } else if (spot.item === 'oil' && !f.hasOil) {
        f.hasOil = true;
        giveItem(game, 'oil');
        say(game, 'Pip', 'The oil can — heavy and full. The lamp drinks this.');
        advanceShip(game);
      } else {
        say(game, 'Pip', 'I already have that.');
      }
      break;
    }
    case 'window': {
      const left = SHIP_STEPS - game.shipStep;
      if (game.scene === 'lamp') {
        say(game, 'Pip', left > 0
          ? `Out past the rocks, the Meridian's running lights crawl closer — ${left} ${left === 1 ? 'notch' : 'notches'} of dark water left before the rocks. The lamp has to burn.`
          : 'The Meridian is almost on the rocks. There is no more time to look — only to light.');
      } else {
        say(game, 'Pip', left > 0
          ? `Rain on the glass, and past it the Meridian's lights, ${left} ${left === 1 ? 'notch' : 'notches'} out from the rocks. She is counting on our lamp.`
          : 'The Meridian is almost on the rocks. The lamp has to burn — now.');
      }
      break;
    }
    case 'fire': {
      if (!f.fireWarmed) {
        f.fireWarmed = true;
        say(game, 'Pip', 'Warm hands, cold nose. The fire pops and settles. Marlow hums an old harbour tune, off-key and unbothered.');
      } else {
        say(game, 'Pip', 'The fire pops and settles. Warm enough. The lamp is the cold thing that matters.');
      }
      break;
    }
    case 'logbook': {
      const line = f.logRead ? LOG_LINES[1] : LOG_LINES[0];
      f.logRead = true;
      say(game, line[0], line[1]);
      break;
    }
    case 'lamp': {
      if (f.lampLit) { say(game, 'Pip', REFUSALS.lampLit); break; }
      if (!f.lampOiled) { say(game, 'Pip', REFUSALS.lampDry); break; }
      say(game, 'Pip', REFUSALS.lampOiledNoFlame);
      break;
    }
    case 'lens': {
      if (!f.lampLit) { say(game, 'Pip', 'The lens is salt-blind, but there is no light to carry yet. Oil and a flame first.'); break; }
      if (f.lensClean) { say(game, 'Pip', REFUSALS.lensClean); break; }
      say(game, 'Pip', 'Salt cakes the lens white. It wants a rag, not a hand.');
      break;
    }
    case 'stairs': {
      game.scene = spot.to;
      game.pip.x = spot.to === 'lamp' ? 150 : 1140;
      game.pip.targetX = null;
      game.pip.pending = null;
      game.hover = null;
      break;
    }
    default:
      say(game, 'Pip', REFUSALS.generic);
  }
}

// Use the selected inventory item on a hotspot. Returns true when the
// pairing did something, so the painter and the sounds can answer.
export function useItemOn(game, itemId, spot) {
  const f = game.flags;
  if (spot.kind === 'lamp') {
    if (itemId === 'oil' && !f.lampOiled) {
      f.lampOiled = true;
      takeItem(game, 'oil');
      say(game, 'Pip', 'The wick drinks the oil, dark and slow. Now it needs a flame.');
      advanceShip(game);
      return 'pour';
    }
    if (itemId === 'matches' && f.lampOiled && !f.lampLit) {
      f.lampLit = true;
      takeItem(game, 'matches');
      say(game, 'Pip', 'The match catches — and the great lamp wakes, gold spilling over the room.');
      // The ship does not advance on the lighting: she is one notch
      // out, and the lens still has to be wiped before she arrives.
      game.stepsTaken += 1;
      return 'ignite';
    }
    if (itemId === 'matches' && !f.lampOiled) { say(game, 'Pip', REFUSALS.lampDry); return 'refuse'; }
    if (itemId === 'rag') { say(game, 'Pip', REFUSALS.ragOnLamp); return 'refuse'; }
    if (itemId === 'watch') { say(game, 'Pip', REFUSALS.watchOnLamp); return 'refuse'; }
    if (itemId === 'note') { say(game, 'Pip', REFUSALS.noteOnLamp); return 'refuse'; }
    if (f.lampLit) { say(game, 'Pip', REFUSALS.lampLit); return 'refuse'; }
  }
  if (spot.kind === 'lens') {
    if (itemId === 'rag' && f.lampLit && !f.lensClean) {
      f.lensClean = true;
      takeItem(game, 'rag');
      say(game, 'Pip', 'The rag comes away grey with salt — and the beam snaps sharp, bright as a drawn sword, all the way to the horizon.');
      winGame(game);
      return 'wipe';
    }
    if (itemId === 'rag' && !f.lampLit) { say(game, 'Pip', 'The lens is salt-blind, but there is no light to carry yet. Oil and a flame first.'); return 'refuse'; }
    if (itemId === 'oil') { say(game, 'Pip', REFUSALS.oilOnLens); return 'refuse'; }
    if (itemId === 'matches') { say(game, 'Pip', REFUSALS.matchesOnLens); return 'refuse'; }
    if (f.lensClean) { say(game, 'Pip', REFUSALS.lensClean); return 'refuse'; }
  }
  if (spot.kind === 'window' && itemId === 'watch') {
    const left = SHIP_STEPS - game.shipStep;
    say(game, 'Pocket Watch', left > 0
      ? `Half past the hour, and the Meridian ${left} ${left === 1 ? 'notch' : 'notches'} out from the rocks. The tide keeps its own time.`
      : 'The hour is nearly up. The Meridian is almost on the rocks.');
    return 'read';
  }
  if (spot.kind === 'cat' && itemId === 'matches') {
    say(game, 'Pip', 'Brine has already done her part — the matches are mine now.');
    return 'refuse';
  }
  say(game, 'Pip', REFUSALS.generic);
  return 'refuse';
}

// Read an inventory item (the note, the watch, and anything else with
// a line to say). Returns true when the item had something to say.
export function readItem(game, itemId) {
  const item = ITEMS[itemId];
  if (!item || !item.read) return false;
  say(game, item.name, item.read);
  return true;
}

export function winGame(game) {
  game.won = true;
  game.elapsedMs = performance.now() - game.startedAt;
  // The victory panel waits for the last dialogue line to clear, so
  // the player reads the beam line first.
  game.screen = 'won-pending';
}

export function hotspotsFor(game) {
  return HOTSPOTS[game.scene];
}

export function hotspotAt(game, x, y) {
  for (const spot of hotspotsFor(game)) {
    const dx = x - spot.x;
    const dy = y - spot.y;
    if (dx * dx + dy * dy <= spot.r * spot.r) return spot;
  }
  return null;
}

// The lamp hotspot and the lens hotspot share one circle on screen;
// the hand decides: a rag in hand means the lens, anything else the lamp.
export function resolveHotspot(game, spot) {
  if (!spot) return null;
  if (spot.id === 'lamp' || spot.id === 'lens') {
    if (game.selectedItem === 'rag') return HOTSPOTS.lamp.find((s) => s.id === 'lens');
    return HOTSPOTS.lamp.find((s) => s.id === 'lamp');
  }
  return spot;
}
