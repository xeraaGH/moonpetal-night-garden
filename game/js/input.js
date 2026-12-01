// Mouse and keyboard: every click lands somewhere the renderer drew, so input asks the
// renderer where the point is and the state what it means. A bed click plants, waters,
// picks or composts, depending on the tool in hand and what the bed holds.
import { CROP_ORDER } from './crops.js';
import { STAGE_H, STAGE_W, hitAt } from './render.js';
import { buySeed, compostBed, endDay, dismissSummary, harvestBed, plantSeed, seasonId, spreadCompost, waterBed } from './state.js';
import { soundDay, soundError, soundHarvest, soundPlant, soundSpoil, soundWater, unlockAudio } from './audio.js';

export function createInput(canvas, game, renderer, onRestart) {
  function toStage(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE_W,
      y: ((event.clientY - rect.top) / rect.height) * STAGE_H,
    };
  }

  function clickBed(index) {
    const bed = game.beds[index];
    if (!bed) return;
    if (bed.spoiled) {
      if (compostBed(game, index)) soundSpoil();
      else soundError();
      return;
    }
    if (game.tool === 'compost') {
      if (spreadCompost(game, index)) soundPlant();
      else soundError();
      return;
    }
    if (bed.crop) {
      if (harvestBed(game, index)) soundHarvest();
      else if (waterBed(game, index)) soundWater();
      return;
    }
    if (plantSeed(game, index)) soundPlant();
    else soundError();
  }

  function clickPoint(x, y) {
    unlockAudio();
    const hit = hitAt(game, x, y);
    if (!hit) return;
    if (hit.kind === 'summary') {
      if (game.seasonOver) onRestart();
      else dismissSummary(game);
      return;
    }
    if (game.summary) return;
    if (hit.kind === 'bed') clickBed(hit.index);
    else if (hit.kind === 'seed') game.selectedSeed = hit.id;
    else if (hit.kind === 'buy') {
      if (buySeed(game, hit.id)) soundPlant();
      else soundError();
    } else if (hit.kind === 'tool') game.tool = hit.id;
    else if (hit.kind === 'endday') {
      endDay(game);
      soundDay();
    }
  }

  canvas.addEventListener('click', (event) => {
    const p = toStage(event);
    clickPoint(p.x, p.y);
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = toStage(event);
    renderer.setMouse(p.x, p.y);
    const hit = hitAt(game, p.x, p.y);
    game.hoverBed = hit && hit.kind === 'bed' ? hit.index : -1;
  });

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (game.summary) {
      if (key === 'enter' || key === ' ') {
        event.preventDefault();
        if (game.seasonOver) onRestart();
        else dismissSummary(game);
      }
      if (key === 'r' && game.seasonOver) onRestart();
      return;
    }
    const seedIndex = Number.parseInt(key, 10) - 1;
    if (seedIndex >= 0 && seedIndex < CROP_ORDER.length) {
      game.selectedSeed = CROP_ORDER[seedIndex];
      return;
    }
    if (key === 'w') game.tool = 'water';
    else if (key === 'c') game.tool = 'compost';
    else if (key === 'enter' || key === ' ') {
      event.preventDefault();
      endDay(game);
      soundDay();
    }
  });
}
