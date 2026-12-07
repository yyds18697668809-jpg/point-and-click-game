// Wick & Tide — mouse and keyboard. The cursor says what answers
// back: hover a hotspot and it names itself; pick up an item and the
// cursor carries it. Clicking a hotspot walks Pip there first, then
// the thing happens — walking and using answer at once.

import { FLOOR_Y, WALK_SPEED, HOTSPOTS } from './config.js';
import {
  advanceDialogue, activateHotspot, useItemOn, readItem, hotspotAt, resolveHotspot,
} from './world.js';
import { ensureAudio, setMuted, isMuted, sfx, startSea } from './audio.js';
import { burstSparks, floatText } from './particles.js';

export function attachInput(canvas, game, hooks) {
  const toGame = (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
  };

  function refreshHover(x, y) {
    game.mouseX = x;
    game.mouseY = y;
    // inventory first: the strip is the player's hand
    game.hoverItem = null;
    for (const slot of game.inventorySlots || []) {
      if (x >= slot.x && x <= slot.x + slot.w && y >= slot.y && y <= slot.y + slot.h) {
        game.hoverItem = slot.id;
        break;
      }
    }
    const raw = game.screen === 'play' || game.screen === 'won-pending' ? hotspotAt(game, x, y) : null;
    const spot = resolveHotspot(game, raw);
    game.hover = spot;
    if (spot) {
      if (spot.id === 'lens') game.hoverLabel = 'Wipe the lens';
      else if (spot.id === 'lamp' && game.selectedItem) game.hoverLabel = `Use ${itemName(game.selectedItem)} on the great lamp`;
      else game.hoverLabel = spot.label;
    } else game.hoverLabel = null;
    canvas.style.cursor = game.hoverItem ? 'pointer' : game.hover ? 'pointer' : 'default';
  }

  function itemName(id) {
    return { note: "the note", watch: "the watch", rag: "the rag", oil: "the oil can", matches: "the matches" }[id] || id;
  }

  canvas.addEventListener('mousemove', (e) => {
    const { x, y } = toGame(e);
    refreshHover(x, y);
  });

  canvas.addEventListener('click', (e) => {
    ensureAudio();
    startSea();
    const { x, y } = toGame(e);
    if (game.screen === 'title') {
      hooks.startGame();
      return;
    }
    if (game.screen === 'won') {
      hooks.restart();
      return;
    }
    // a dialogue line eats the click first: finish it, then move on
    if (game.dialogueLine) {
      advanceDialogue(game);
      sfx.click();
      return;
    }
    // inventory: pick an item up, or put it back down
    if (game.hoverItem) {
      const id = game.hoverItem;
      if (game.selectedItem === id) game.selectedItem = null;
      else {
        game.selectedItem = id;
        sfx.click();
      }
      return;
    }
    const raw = hotspotAt(game, x, y);
    const spot = resolveHotspot(game, raw);
    if (spot) {
      walkToHotspot(game, spot);
      return;
    }
    // open floor: just walk there
    if (y > FLOOR_Y - 120 && y < FLOOR_Y + 60) {
      game.pip.targetX = Math.max(60, Math.min(1220, x));
      game.pip.pending = null;
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    ensureAudio();
    if (game.hoverItem) {
      readItem(game, game.hoverItem);
      sfx.page();
    } else if (game.selectedItem) {
      game.selectedItem = null;
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      setMuted(!isMuted());
      game.audioMuted = isMuted();
      return;
    }
    if (game.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      ensureAudio();
      hooks.startGame();
      return;
    }
    if (game.screen === 'won' && (e.key === 'Enter' || e.key === ' ')) {
      hooks.restart();
      return;
    }
    if (game.screen !== 'play' && game.screen !== 'won-pending') return;
    if (game.dialogueLine) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        advanceDialogue(game);
        sfx.click();
      }
      return;
    }
    if (e.key === 'r' || e.key === 'R') { hooks.restart(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      cycleHotspot(game);
      return;
    }
    if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
      const spot = nearestHotspot(game);
      if (spot) walkToHotspot(game, spot);
      return;
    }
    const step = 34;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      game.pip.targetX = Math.max(60, game.pip.x - step);
      game.pip.pending = null;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      game.pip.targetX = Math.min(1220, game.pip.x + step);
      game.pip.pending = null;
    }
  });

  return { refreshHover };
}

// Walk to the hotspot, then do its thing when Pip arrives.
export function walkToHotspot(game, spot) {
  game.pip.targetX = Math.max(60, Math.min(1220, spot.walkX));
  game.pip.pending = spot;
}

function nearestHotspot(game) {
  let best = null;
  let bestD = Infinity;
  for (const spot of HOTSPOTS[game.scene]) {
    const d = Math.abs(spot.walkX - game.pip.x);
    if (d < bestD) { bestD = d; best = spot; }
  }
  return best;
}

function cycleHotspot(game) {
  const spots = HOTSPOTS[game.scene];
  const current = game.hover ? spots.indexOf(game.hover) : -1;
  const next = spots[(current + 1) % spots.length];
  game.hover = next;
  game.hoverLabel = next.label;
  game.pip.targetX = Math.max(60, Math.min(1220, next.walkX));
}

// Called by the main loop when Pip reaches his destination: do the
// pending thing now, so walking and using answer at once.
export function arriveAtDestination(game) {
  const spot = game.pip.pending;
  if (!spot) return;
  game.pip.pending = null;
  if (game.selectedItem) {
    const result = useItemOn(game, game.selectedItem, spot);
    if (result === 'pour') { sfx.pour(); }
    else if (result === 'ignite') {
      sfx.strike();
      setTimeout(() => sfx.ignite(), 120);
      burstSparks(game.particles, spot.x, spot.y, '#ffd27a', 30);
      floatText(game.particles, spot.x, spot.y - 130, 'The lamp wakes!');
    } else if (result === 'wipe') {
      sfx.wipe();
      burstSparks(game.particles, spot.x, spot.y, '#fff3c4', 20);
    } else if (result === 'refuse') sfx.refuse();
    else sfx.click();
    game.selectedItem = null;
    return;
  }
  if (spot.kind === 'take') {
    activateHotspot(game, spot);
    sfx.pickup();
    return;
  }
  if (spot.kind === 'cat') {
    const moved = !game.flags.catMoved;
    activateHotspot(game, spot);
    if (moved) sfx.meow();
    else sfx.click();
    return;
  }
  if (spot.kind === 'stairs') {
    activateHotspot(game, spot);
    sfx.stairs();
    return;
  }
  if (spot.kind === 'logbook') {
    activateHotspot(game, spot);
    sfx.page();
    return;
  }
  activateHotspot(game, spot);
  sfx.click();
}

export { WALK_SPEED };
