// The screenshot scenes behind ?shot=cover|plant|harvest|moon. Each one sets a real game
// state — the same fields a player would reach by playing — so the frame is what the game
// genuinely looks like on that day, with the same seed every time.
import { createGame } from './state.js';

function setBed(game, index, crop, grown, moisture, nutrients, ripeDays = 0, spoiled = false) {
  const bed = game.beds[index];
  bed.crop = crop;
  bed.grown = grown;
  bed.ripeDays = ripeDays;
  bed.spoiled = spoiled;
  bed.soil.moisture = moisture;
  bed.soil.nutrients = nutrients;
}

function stockSeeds(game, counts) {
  for (const [id, n] of Object.entries(counts)) game.seeds[id] = n;
}

/** Day 1, spring: the first planting. Two seeds in, one sprouting, the can in hand. */
function stagePlant(game) {
  setBed(game, 0, 'sprout', 1, 85, 80);
  setBed(game, 1, 'carrot', 0, 90, 80);
  setBed(game, 2, 'tomato', 0, 70, 80);
  game.selectedSeed = 'carrot';
  game.tool = 'water';
  game.message = 'First night in the garden. Plant, water, and let the moon work.';
  return { mouse: { x: 480, y: 300 } };
}

/** Day 10, summer: the cover. Every bed busy, crops at every stage, two ripe and glowing,
    the seed box full, the basket started, the calendar showing summer's tomato bonus. */
function stageCover(game) {
  game.day = 10;
  game.coins = 214;
  game.compost = 2;
  game.harvest = { carrot: 3, tomato: 2, sprout: 4 };
  game.totalEarned = 148;
  game.totalHarvested = 9;
  setBed(game, 0, 'moonpetal', 4, 72, 64);
  setBed(game, 1, 'tomato', 4, 88, 70, 0);
  setBed(game, 2, 'carrot', 3, 60, 74, 0);
  setBed(game, 3, 'pepper', 3, 78, 66);
  setBed(game, 4, 'melon', 5, 55, 58, 0);
  setBed(game, 5, 'tomato', 2, 82, 76);
  setBed(game, 6, 'sprout', 2, 90, 80, 0);
  setBed(game, 7, 'carrot', 1, 68, 80);
  setBed(game, 8, 'moonpetal', 2, 75, 70);
  setBed(game, 9, 'pepper', 5, 62, 60);
  setBed(game, 10, 'melon', 2, 84, 72);
  setBed(game, 11, 'sprout', 0, 95, 80);
  stockSeeds(game, { sprout: 5, carrot: 4, tomato: 3, melon: 2, pepper: 2, moonpetal: 1 });
  game.selectedSeed = 'tomato';
  game.tool = 'water';
  game.message = 'Summer, day 10. The tomatoes are ready, the moonpetal is climbing.';
  return { mouse: { x: 700, y: 300 } };
}

/** Day 15, autumn: harvest morning. Four beds ripe and gold, the basket heavy with melons. */
function stageHarvest(game) {
  game.day = 15;
  game.coins = 386;
  game.compost = 3;
  game.harvest = { carrot: 6, tomato: 5, melon: 3, sprout: 8, pepper: 2 };
  game.totalEarned = 342;
  game.totalHarvested = 24;
  setBed(game, 0, 'melon', 5, 70, 55, 0);
  setBed(game, 1, 'pepper', 6, 66, 50, 0);
  setBed(game, 2, 'tomato', 4, 80, 62, 0);
  setBed(game, 3, 'carrot', 2, 74, 70);
  setBed(game, 4, 'moonpetal', 5, 60, 58);
  setBed(game, 5, 'melon', 5, 58, 52, 0);
  setBed(game, 6, 'sprout', 1, 88, 78);
  setBed(game, 7, 'pepper', 2, 72, 68);
  setBed(game, 8, 'carrot', 3, 76, 64, 0);
  setBed(game, 9, 'tomato', 1, 84, 76);
  setBed(game, 10, 'melon', 3, 70, 66);
  setBed(game, 11, null, 0, 45, 40);
  stockSeeds(game, { sprout: 6, carrot: 3, tomato: 2, melon: 4, pepper: 1, moonpetal: 2 });
  game.selectedSeed = 'melon';
  game.tool = 'water';
  game.message = 'Autumn, day 15. Four beds ready — pick them before they spoil.';
  return { mouse: { x: 250, y: 300 } };
}

/** Day 13, full moon: the moonpetal blooms. Three glowing moonpetals under a full moon,
    the rest of the garden holding its breath. */
function stageMoon(game) {
  game.day = 13;
  game.coins = 148;
  game.compost = 1;
  game.harvest = { carrot: 4, tomato: 3, sprout: 5 };
  game.totalEarned = 196;
  game.totalHarvested = 12;
  setBed(game, 0, 'moonpetal', 7, 80, 60, 0);
  setBed(game, 1, 'moonpetal', 7, 76, 58, 0);
  setBed(game, 2, 'tomato', 3, 70, 66);
  setBed(game, 3, 'moonpetal', 7, 82, 62, 0);
  setBed(game, 4, 'carrot', 2, 74, 70);
  setBed(game, 5, 'pepper', 4, 68, 64);
  setBed(game, 6, 'moonpetal', 5, 72, 66);
  setBed(game, 7, 'melon', 4, 66, 60);
  setBed(game, 8, 'sprout', 2, 86, 78);
  setBed(game, 9, 'tomato', 2, 78, 72);
  setBed(game, 10, 'carrot', 1, 80, 76);
  setBed(game, 11, 'pepper', 1, 76, 74);
  stockSeeds(game, { sprout: 4, carrot: 3, tomato: 3, melon: 2, pepper: 2, moonpetal: 3 });
  game.selectedSeed = 'moonpetal';
  game.tool = 'water';
  game.message = 'Full moon, day 13. The moonpetal opens — pick it tonight, it is worth double in winter.';
  return { mouse: { x: 480, y: 300 } };
}

export function stageShot(name) {
  const game = createGame();
  if (name === 'plant') return { game, ...stagePlant(game) };
  if (name === 'harvest') return { game, ...stageHarvest(game) };
  if (name === 'moon') return { game, ...stageMoon(game) };
  return { game, ...stageCover(game) };
}
