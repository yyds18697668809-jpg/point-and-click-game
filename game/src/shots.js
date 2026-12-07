// Wick & Tide — staged screenshot scenes. Every scene is built by
// calling the same functions a player triggers (take, talk, pour,
// strike, wipe), never by drawing a fake frame: what the screenshot
// shows is a real game state the rules produced.
//
// ?shot=title   the title screen over the cottage at night
// ?shot=cover   the lamp room, lamp oiled, matches in hand, Pip at the lamp
// ?shot=cottage Marlow mid-story, Brine asleep on the rug
// ?shot=victory the lamp lit, the lens clean, the Meridian safe
//
// main.js asks readyWhen(game) every frame and sets
// window.__shotReady when the scene has settled.

import { HOTSPOTS } from './config.js';
import { activateHotspot, useItemOn, advanceDialogue, say } from './world.js';

function beginPlay(game, scene, pipX) {
  game.screen = 'play';
  game.scene = scene;
  game.startedAt = performance.now();
  game.pip.x = pipX;
  game.pip.targetX = null;
  game.pip.pending = null;
  game.dialogue = [];
  game.dialogueLine = null;
}

function lineFullyShown(game) {
  const line = game.dialogueLine;
  if (!line) return false;
  const shown = Math.min(line[1].length, Math.floor((performance.now() - game.dialogueStartedAt) / 16));
  return shown >= line[1].length;
}

function clearDialogue(game) {
  let guard = 0;
  while (game.dialogueLine && guard++ < 40) advanceDialogue(game);
}

const SCENES = {
  title(game) {
    game.screen = 'title';
    game.scene = 'cottage';
    game.pip.x = 640;
    game.shotReadyAt = performance.now() + 700;
    return () => performance.now() >= game.shotReadyAt;
  },

  cover(game) {
    beginPlay(game, 'lamp', 560);
    // The real chain, in order: rag, cat, oil, then pour the oil.
    activateHotspot(game, HOTSPOTS.cottage.find((s) => s.id === 'rag'));
    activateHotspot(game, HOTSPOTS.cottage.find((s) => s.id === 'brine'));
    activateHotspot(game, HOTSPOTS.lamp.find((s) => s.id === 'oil'));
    useItemOn(game, 'oil', HOTSPOTS.lamp.find((s) => s.id === 'lamp'));
    // Keep only the pour line on screen, matches in hand, lamp ringed.
    game.dialogueLine = null;
    game.dialogue = [];
    say(game, 'Pip', 'The wick drinks the oil, dark and slow. Now it needs a flame.');
    game.selectedItem = 'matches';
    const lamp = HOTSPOTS.lamp.find((s) => s.id === 'lamp');
    game.hover = lamp;
    game.hoverLabel = 'Use the matches on the great lamp';
    game.mouseX = lamp.x + 40;
    game.mouseY = lamp.y - 120;
    game.shotReadyAt = performance.now() + 2200;
    return () => lineFullyShown(game) && performance.now() >= game.shotReadyAt;
  },

  cottage(game) {
    beginPlay(game, 'cottage', 430);
    activateHotspot(game, HOTSPOTS.cottage.find((s) => s.id === 'marlow'));
    const marlow = HOTSPOTS.cottage.find((s) => s.id === 'marlow');
    game.hover = marlow;
    game.hoverLabel = 'Talk to Marlow';
    game.mouseX = marlow.x + 30;
    game.mouseY = marlow.y - 110;
    game.shotReadyAt = performance.now() + 2200;
    return () => lineFullyShown(game) && performance.now() >= game.shotReadyAt;
  },

  victory(game) {
    beginPlay(game, 'lamp', 560);
    activateHotspot(game, HOTSPOTS.cottage.find((s) => s.id === 'rag'));
    activateHotspot(game, HOTSPOTS.cottage.find((s) => s.id === 'brine'));
    activateHotspot(game, HOTSPOTS.lamp.find((s) => s.id === 'oil'));
    useItemOn(game, 'oil', HOTSPOTS.lamp.find((s) => s.id === 'lamp'));
    useItemOn(game, 'matches', HOTSPOTS.lamp.find((s) => s.id === 'lamp'));
    useItemOn(game, 'rag', HOTSPOTS.lamp.find((s) => s.id === 'lens'));
    clearDialogue(game);
    game.screen = 'won';
    game.wonShownAt = performance.now();
    game.hover = null;
    game.hoverLabel = null;
    game.selectedItem = null;
    game.toast = null;
    return () => performance.now() - game.wonShownAt > 900;
  },
};

export function stageShot(game, name) {
  const stage = SCENES[name] || SCENES.cover;
  return stage(game);
}
