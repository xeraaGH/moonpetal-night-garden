// The six crops of the night garden. Each one carries its own schedule, price and colour, so
// the choice is never just "plant the dearest": a fast sprout pays this week, a slow moonpetal
// pays at the full moon, and the season's bonus crop pays double while its season lasts.
export const CROPS = {
  sprout: {
    id: 'sprout',
    name: 'Quick Sprout',
    days: 2,
    seedCost: 3,
    sell: 6,
    leaf: '#8fce6a',
    fruit: '#b8e986',
    blurb: 'Two days, in and out. Fills a gap, never a fortune.',
  },
  carrot: {
    id: 'carrot',
    name: 'Star Carrot',
    days: 3,
    seedCost: 5,
    sell: 12,
    leaf: '#5fae4e',
    fruit: '#ff9d45',
    blurb: 'Three days under the soil, orange as a struck match.',
  },
  tomato: {
    id: 'tomato',
    name: 'Ember Tomato',
    days: 4,
    seedCost: 8,
    sell: 20,
    leaf: '#4d9e57',
    fruit: '#e8483f',
    blurb: 'Four days. Warm red, worth the wait in summer.',
  },
  melon: {
    id: 'melon',
    name: 'Dew Melon',
    days: 5,
    seedCost: 12,
    sell: 30,
    leaf: '#3f9155',
    fruit: '#7ed491',
    blurb: 'Five days of dew. Heavy, sweet, autumn’s favourite.',
  },
  pepper: {
    id: 'pepper',
    name: 'Lantern Pepper',
    days: 6,
    seedCost: 15,
    sell: 42,
    leaf: '#57a047',
    fruit: '#ffc93c',
    blurb: 'Six days, glowing like the lamps on the wall.',
  },
  moonpetal: {
    id: 'moonpetal',
    name: 'Moonpetal',
    days: 7,
    seedCost: 25,
    sell: 80,
    leaf: '#7d8fd4',
    fruit: '#cdd8ff',
    blurb: 'Seven days, and it only grows while the moon is lit.',
  },
};

export const CROP_ORDER = ['sprout', 'carrot', 'tomato', 'melon', 'pepper', 'moonpetal'];

/** The crop each season pays double for. Plant now, or hold the bed for the bonus. */
export const SEASON_BONUS = {
  spring: 'carrot',
  summer: 'tomato',
  autumn: 'melon',
  winter: 'moonpetal',
};

/** Coins a ripe crop sells for on the given day: double when it is its season's bonus crop. */
export function sellPrice(crop, seasonId) {
  return SEASON_BONUS[seasonId] === crop.id ? crop.sell * 2 : crop.sell;
}

/** Moonpetal only puts on growth while the moon is at least half lit. */
export function moonpetalGrows(moonLit) {
  return moonLit >= 0.5;
}

/** Growth stages shown in the beds: 0 seed, 1 sprout, 2 leafy, 3 budding, 4 ripe. */
export function growthStage(crop, grownDays) {
  if (grownDays <= 0) return 0;
  const frac = grownDays / crop.days;
  if (frac < 0.35) return 1;
  if (frac < 0.65) return 2;
  if (frac < 1) return 3;
  return 4;
}
