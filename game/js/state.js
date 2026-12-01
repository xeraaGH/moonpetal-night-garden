// The game state and the rules that move it. A bed holds one crop, its grown days, its soil
// and, once ripe, how many days it has waited. Days end in one place: endDay dries the soil,
// grows what can grow, spoils what waited too long, and reports the day in a summary.
import { CROPS, growthStage, moonpetalGrows, sellPrice } from './crops.js';
import { SEASON_LENGTH, dayInSeason, isFullMoon, moonLit, seasonOf } from './calendar.js';
import { depleteSoil, drySoil, feedSoil, freshSoil, soilCanGrow, waterSoil } from './soil.js';

export const BED_COUNT = 12;
export const START_COINS = 60;

/** A day's report: what was harvested, what it earned, what spoiled, and what the season did. */
export function emptyDayReport() {
  return { harvested: 0, earned: 0, spoiled: 0, grew: 0, stalled: 0, notes: [] };
}

export function createGame() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) {
    beds.push({ crop: null, grown: 0, ripeDays: 0, spoiled: false, soil: freshSoil() });
  }
  const seeds = {};
  for (const id of Object.keys(CROPS)) seeds[id] = 2;
  return {
    day: 1,
    coins: START_COINS,
    seeds,
    harvest: {},
    compost: 1,
    beds,
    tool: 'water',
    selectedSeed: 'carrot',
    dayReport: emptyDayReport(),
    summary: null,
    seasonOver: false,
    totalEarned: 0,
    totalHarvested: 0,
    hoverBed: -1,
    message: 'Pick a seed, plant it, water it. The moon does the rest.',
  };
}

export function seasonId(game) {
  return seasonOf(game.day).id;
}

export function bedCrop(bed) {
  return bed.crop ? CROPS[bed.crop] : null;
}

export function bedIsRipe(bed) {
  const crop = bedCrop(bed);
  return crop !== null && !bed.spoiled && bed.grown >= crop.days;
}

export function bedStage(bed) {
  const crop = bedCrop(bed);
  if (!crop) return -1;
  if (bed.spoiled) return 5;
  return growthStage(crop, bed.grown);
}

export function buySeed(game, cropId) {
  const crop = CROPS[cropId];
  if (!crop || game.coins < crop.seedCost) return false;
  game.coins -= crop.seedCost;
  game.seeds[cropId] += 1;
  game.message = `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
  return true;
}

export function plantSeed(game, bedIndex) {
  const bed = game.beds[bedIndex];
  const crop = CROPS[game.selectedSeed];
  if (!bed || bed.crop || !crop) return false;
  if (game.seeds[crop.id] < 1) {
    game.message = `No ${crop.name} seeds left — buy more in the seed box.`;
    return false;
  }
  game.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.grown = 0;
  bed.ripeDays = 0;
  bed.spoiled = false;
  game.message = `${crop.name} is in bed ${bedIndex + 1}. Water it tonight.`;
  return true;
}

export function waterBed(game, bedIndex) {
  const bed = game.beds[bedIndex];
  if (!bed) return false;
  waterSoil(bed.soil);
  game.message = `Bed ${bedIndex + 1} drinks. Moisture ${bed.soil.moisture}.`;
  return true;
}

export function harvestBed(game, bedIndex) {
  const bed = game.beds[bedIndex];
  if (!bed || !bedIsRipe(bed)) return false;
  const crop = CROPS[bed.crop];
  const price = sellPrice(crop, seasonId(game));
  game.coins += price;
  game.totalEarned += price;
  game.totalHarvested += 1;
  game.harvest[crop.id] = (game.harvest[crop.id] ?? 0) + 1;
  game.dayReport.harvested += 1;
  game.dayReport.earned += price;
  depleteSoil(bed.soil);
  bed.crop = null;
  bed.grown = 0;
  bed.ripeDays = 0;
  game.message = `Picked a ${crop.name} for ${price} coins. The bed is poorer for it.`;
  return true;
}

export function compostBed(game, bedIndex) {
  const bed = game.beds[bedIndex];
  if (!bed || !bed.spoiled) return false;
  feedSoil(bed.soil);
  game.compost += 1;
  bed.crop = null;
  bed.grown = 0;
  bed.ripeDays = 0;
  bed.spoiled = false;
  game.message = `Spoiled crop turned to compost. Bed ${bedIndex + 1} is fed again.`;
  return true;
}

/** Use compost from the store on a tired bed, no spoiled crop needed. */
export function spreadCompost(game, bedIndex) {
  const bed = game.beds[bedIndex];
  if (!bed || game.compost < 1) return false;
  game.compost -= 1;
  feedSoil(bed.soil);
  game.message = `Compost on bed ${bedIndex + 1}. Nutrients ${bed.soil.nutrients}.`;
  return true;
}

function growOneBed(game, bed, report) {
  const crop = bedCrop(bed);
  if (!crop || bed.spoiled) return;
  if (bedIsRipe(bed)) {
    bed.ripeDays += 1;
    if (bed.ripeDays > 2) {
      bed.spoiled = true;
      report.spoiled += 1;
      report.notes.push(`${crop.name} spoiled in its bed. Compost it.`);
    }
    return;
  }
  if (crop.id === 'moonpetal' && !moonpetalGrows(moonLit(game.day))) {
    report.stalled += 1;
    return;
  }
  if (!soilCanGrow(bed.soil)) {
    report.stalled += 1;
    return;
  }
  bed.grown += 1;
  report.grew += 1;
}

/** Close the day: dry the soil, grow what can grow, spoil what waited, and write the summary. */
export function endDay(game) {
  if (game.seasonOver) return game.summary;
  const report = emptyDayReport();
  for (const bed of game.beds) {
    drySoil(bed.soil);
    growOneBed(game, bed, report);
  }
  const fullMoon = isFullMoon(game.day);
  if (fullMoon) report.notes.push('Full moon tonight — moonpetal drinks the light.');
  if (report.stalled > 0) report.notes.push(`${report.stalled} crop${report.stalled > 1 ? 's' : ''} stalled: dry soil, poor soil, or a dim moon.`);
  game.dayReport = report;
  const lastDay = game.day >= SEASON_LENGTH;
  game.summary = {
    day: game.day,
    season: seasonOf(game.day).name,
    dayInSeason: dayInSeason(game.day),
    report,
    fullMoon,
    lastDay,
  };
  if (lastDay) {
    game.seasonOver = true;
  } else {
    game.day += 1;
  }
  return game.summary;
}

export function dismissSummary(game) {
  game.summary = null;
}

export function seasonGrade(game) {
  if (game.totalEarned >= 700) return 'Moonkeeper — the garden glows, and so does the ledger.';
  if (game.totalEarned >= 450) return 'Head Gardener — steady hands, full baskets.';
  if (game.totalEarned >= 250) return 'Keen Sprout — the garden liked you. It could like you more.';
  return 'First Season — the soil is learning your name.';
}
