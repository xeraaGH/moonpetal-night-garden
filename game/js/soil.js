// Soil: what a bed remembers from one day to the next. Moisture falls every night and gates
// growth — a thirsty bed stalls. Nutrients fall only when a crop is pulled out, and compost
// puts them back. A spoiled crop is not waste: the compost tool turns it into the compost the
// next planting needs.
export const MOISTURE_MAX = 100;
export const MOISTURE_DRY_PER_DAY = 25;
export const MOISTURE_WATER_ADD = 45;
export const MOISTURE_GROW_MIN = 30;
export const NUTRIENTS_MAX = 100;
export const NUTRIENTS_GROW_MIN = 10;
export const NUTRIENTS_PER_HARVEST = 20;
export const NUTRIENTS_PER_COMPOST = 50;
export const SPOIL_AFTER_DAYS = 2;

export function freshSoil() {
  return { moisture: 60, nutrients: 80 };
}

export function waterSoil(soil) {
  soil.moisture = Math.min(MOISTURE_MAX, soil.moisture + MOISTURE_WATER_ADD);
}

export function drySoil(soil) {
  soil.moisture = Math.max(0, soil.moisture - MOISTURE_DRY_PER_DAY);
}

export function soilCanGrow(soil) {
  return soil.moisture >= MOISTURE_GROW_MIN && soil.nutrients >= NUTRIENTS_GROW_MIN;
}

export function feedSoil(soil) {
  soil.nutrients = Math.min(NUTRIENTS_MAX, soil.nutrients + NUTRIENTS_PER_COMPOST);
}

export function depleteSoil(soil) {
  soil.nutrients = Math.max(0, soil.nutrients - NUTRIENTS_PER_HARVEST);
}

/** Dry soil shows pale and cracked; wet soil shows dark and rich. */
export function soilShade(moisture) {
  const t = moisture / MOISTURE_MAX;
  const r = Math.round(74 + (46 - 74) * t);
  const g = Math.round(52 + (32 - 52) * t);
  const b = Math.round(34 + (22 - 34) * t);
  return `rgb(${r},${g},${b})`;
}
