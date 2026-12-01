// The season calendar and the moon. One year in the garden is 28 days: four seasons of seven
// days, and a moon that waxes and wanes every eight days, so a full moon falls on days 5, 13
// and 21. The calendar is the planning tool: it shows where the season turns, which crop it
// rewards, and when the moon will be bright enough for moonpetal.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', tint: '#7fb069', sky: '#1c2340' },
  { id: 'summer', name: 'Summer', tint: '#e9c46a', sky: '#232a4d' },
  { id: 'autumn', name: 'Autumn', tint: '#e07a4f', sky: '#241f3d' },
  { id: 'winter', name: 'Winter', tint: '#8ecae6', sky: '#141a33' },
];
export const SEASON_LENGTH = DAYS_PER_SEASON * SEASONS.length;
export const MOON_CYCLE = 8;

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Moon phase 0..1 across the 8-day cycle; 0 is new, 0.5 is full. */
export function moonPhase(day) {
  return ((day - 1) % MOON_CYCLE) / MOON_CYCLE;
}

/** How much of the moon is lit, 0..1. Full on day 8 of each cycle. */
export function moonLit(day) {
  const phase = moonPhase(day);
  return Math.round((0.5 - 0.5 * Math.cos(phase * Math.PI * 2)) * 100) / 100;
}

export function isFullMoon(day) {
  return ((day - 1) % MOON_CYCLE) === MOON_CYCLE / 2;
}

export function moonName(day) {
  const lit = moonLit(day);
  const phase = moonPhase(day);
  if (lit < 0.08) return 'New moon';
  if (phase < 0.5) return lit > 0.92 ? 'Full moon' : 'Waxing moon';
  return lit > 0.92 ? 'Full moon' : 'Waning moon';
}

/** Days until the next full moon, counting tonight. */
export function daysToFullMoon(day) {
  const into = (day - 1) % MOON_CYCLE;
  return (MOON_CYCLE / 2 - into + MOON_CYCLE) % MOON_CYCLE;
}
