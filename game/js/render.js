// Every pixel of the night garden, drawn in code: the walled beds, the crops at each stage,
// the moon, the seed and harvest boxes, the season calendar, and the day's summary. The
// canvas is a fixed 1280x800 stage; CSS scales it to the window. Hit regions live here too,
// so input and drawing never disagree about where a bed is.
import { CROP_ORDER, CROPS, SEASON_BONUS, growthStage, sellPrice } from './crops.js';
import { DAYS_PER_SEASON, SEASONS, dayInSeason, daysToFullMoon, moonLit, moonName, seasonOf } from './calendar.js';
import { soilShade } from './soil.js';
import { bedCrop, bedIsRipe, bedStage, seasonGrade } from './state.js';

export const STAGE_W = 1280;
export const STAGE_H = 800;

const BED_W = 216;
const BED_H = 158;
const BED_GAP_X = 14;
const BED_GAP_Y = 16;
const BEDS_X = 28;
const BEDS_Y = 92;

const SIDE_X = 968;
const SIDE_W = 288;

export function layout() {
  const beds = [];
  for (let i = 0; i < 12; i += 1) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    beds.push({
      x: BEDS_X + col * (BED_W + BED_GAP_X),
      y: BEDS_Y + row * (BED_H + BED_GAP_Y),
      w: BED_W,
      h: BED_H,
    });
  }
  const seedRows = CROP_ORDER.map((id, i) => ({
    id,
    x: SIDE_X,
    y: 146 + i * 46,
    w: SIDE_W,
    h: 42,
  }));
  return {
    beds,
    seedRows,
    tools: [
      { id: 'water', x: SIDE_X, y: 432, w: 138, h: 44, label: 'Watering can (W)' },
      { id: 'compost', x: SIDE_X + 150, y: 432, w: 138, h: 44, label: 'Compost (C)' },
    ],
    endDay: { x: BEDS_X, y: 716, w: 220, h: 56 },
    calendar: { x: SIDE_X, y: 540, w: SIDE_W, h: 220 },
  };
}

/** Hit test: what the point lands on, or null. */
export function hitAt(game, x, y) {
  const L = layout();
  if (game.summary) return { kind: 'summary' };
  for (let i = 0; i < L.beds.length; i += 1) {
    const b = L.beds[i];
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return { kind: 'bed', index: i };
  }
  for (const row of L.seedRows) {
    if (x >= row.x && x < row.x + row.w && y >= row.y && y < row.y + row.h) {
      const buy = x > row.x + row.w - 52;
      return { kind: buy ? 'buy' : 'seed', id: row.id };
    }
  }
  for (const tool of L.tools) {
    if (x >= tool.x && x < tool.x + tool.w && y >= tool.y && y < tool.y + tool.h) return { kind: 'tool', id: tool.id };
  }
  const e = L.endDay;
  if (x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h) return { kind: 'endday' };
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMoon(ctx, x, y, r, lit) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f4ead0';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,26,51,0.92)';
  const shadowX = x + r * (1 - lit) * 1.6 - r * 0.8;
  ctx.arc(shadowX, y, r * 0.96, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(244,234,208,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawStars(ctx, seed) {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  ctx.fillStyle = '#dfe6ff';
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * STAGE_W;
    const y = rand() * 84;
    const r = rand() * 1.4 + 0.4;
    ctx.globalAlpha = 0.25 + rand() * 0.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** One plant at one growth stage, rooted at (x, y) on the soil line. */
function drawPlant(ctx, crop, stage, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  if (stage === 0) {
    ctx.fillStyle = '#d9c9a3';
    ctx.beginPath();
    ctx.arc(-4, -2, 3, 0, Math.PI * 2);
    ctx.arc(4, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (stage === 5) {
    ctx.strokeStyle = '#8a6b46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -14, -16, -12);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -12, 14, -8);
    ctx.stroke();
    ctx.fillStyle = '#6d5638';
    ctx.beginPath();
    ctx.arc(-16, -12, 4, 0, Math.PI * 2);
    ctx.arc(14, -8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const height = stage === 1 ? 16 : stage === 2 ? 30 : stage === 3 ? 40 : 46;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(3, -height / 2, 0, -height);
  ctx.stroke();
  const leaf = (lx, ly, flip) => {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 10, 4.5, flip * 0.6, 0, Math.PI * 2);
    ctx.fill();
  };
  leaf(-9, -height * 0.45, -1);
  leaf(9, -height * 0.6, 1);
  if (stage >= 2) {
    leaf(-11, -height * 0.75, -1);
    leaf(11, -height * 0.85, 1);
  }
  if (stage === 3) {
    ctx.fillStyle = crop.fruit;
    for (const [bx, by] of [[-7, -height - 2], [6, -height - 6], [0, -height - 10]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 4) {
    if (crop.id === 'moonpetal') {
      ctx.save();
      ctx.shadowColor = '#cdd8ff';
      ctx.shadowBlur = 16;
      ctx.fillStyle = crop.fruit;
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 9, -height - 4 + Math.sin(a) * 9, 6, 9, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff6c9';
      ctx.beginPath();
      ctx.arc(0, -height - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = crop.fruit;
      const spots = crop.id === 'melon'
        ? [[-12, -height + 2, 11], [12, -height + 6, 10], [0, -height - 8, 11]]
        : [[-10, -height + 4, 7], [10, -height + 2, 7], [0, -height - 8, 8]];
      for (const [fx, fy, fr] of spots) {
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-12, -height, 2.5, 0, Math.PI * 2);
      ctx.arc(8, -height - 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7fb3d5';
  ctx.strokeStyle = '#4a7ba6';
  ctx.lineWidth = 2;
  roundRect(ctx, -16, -10, 32, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.lineTo(-30, -14);
  ctx.lineTo(-30, -6);
  ctx.lineTo(-16, 4);
  ctx.closePath();
  ctx.fillStyle = '#7fb3d5';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9fd0f0';
  ctx.beginPath();
  ctx.arc(-31, -12, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9fd0f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, -8);
  ctx.quadraticCurveTo(28, -8, 28, 2);
  ctx.stroke();
  ctx.fillStyle = '#a8d8ff';
  for (const [dx, dy] of [[-34, -2], [-30, 6], [-26, 12]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBed(ctx, game, bed, rect, index, hovered) {
  ctx.save();
  ctx.fillStyle = '#2a3358';
  roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 12);
  ctx.fill();
  ctx.fillStyle = soilShade(bed.soil.moisture);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let r = 0; r < 3; r += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + 34 + r * 44);
    ctx.lineTo(rect.x + rect.w - 10, rect.y + 34 + r * 44);
    ctx.stroke();
  }
  const crop = bedCrop(bed);
  const cx = rect.x + rect.w / 2;
  const soilLine = rect.y + rect.h - 42;
  if (crop) {
    const stage = bedStage(bed);
    drawPlant(ctx, crop, stage, cx - 34, soilLine, 1.15);
    drawPlant(ctx, crop, stage, cx + 34, soilLine, 1.15);
    drawPlant(ctx, crop, stage, cx, soilLine - 6, 1.3);
  }
  if (bedIsRipe(bed)) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 9);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('READY — click to pick', cx, rect.y + 20);
  } else if (bed.spoiled) {
    ctx.fillStyle = '#ffb08a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPOILED — compost it', cx, rect.y + 20);
  } else if (crop) {
    ctx.fillStyle = 'rgba(232,228,216,0.85)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const left = crop.days - bed.grown;
    ctx.fillText(`${crop.name} · ${left} night${left === 1 ? '' : 's'} left`, cx, rect.y + 20);
  } else {
    ctx.fillStyle = 'rgba(232,228,216,0.5)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Bed ${index + 1} — empty`, cx, rect.y + 20);
  }
  const barY = rect.y + rect.h - 22;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, rect.x + 10, barY, rect.w - 20, 5, 2);
  ctx.fill();
  ctx.fillStyle = '#5aa9e6';
  roundRect(ctx, rect.x + 10, barY, (rect.w - 20) * (bed.soil.moisture / 100), 5, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, rect.x + 10, barY + 8, rect.w - 20, 5, 2);
  ctx.fill();
  ctx.fillStyle = '#8fce6a';
  roundRect(ctx, rect.x + 10, barY + 8, (rect.w - 20) * (bed.soil.nutrients / 100), 5, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(232,228,216,0.75)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`water ${bed.soil.moisture}`, rect.x + 10, rect.y + rect.h - 30);
  ctx.textAlign = 'right';
  ctx.fillText(`soil ${bed.soil.nutrients}`, rect.x + rect.w - 10, rect.y + rect.h - 30);
  if (hovered) {
    ctx.strokeStyle = '#e8e4d8';
    ctx.lineWidth = 2;
    roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSeeds(ctx, game) {
  const L = layout();
  ctx.save();
  ctx.fillStyle = '#e8e4d8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEED BOX — click to plant', SIDE_X, 132);
  for (const row of L.seedRows) {
    const crop = CROPS[row.id];
    const selected = game.selectedSeed === row.id;
    const bonus = SEASON_BONUS[seasonOf(game.day).id] === row.id;
    ctx.fillStyle = selected ? '#3a4a7d' : '#232c52';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2;
      roundRect(ctx, row.x + 1, row.y + 1, row.w - 2, row.h - 2, 8);
      ctx.stroke();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 18, row.y + 21, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e4d8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(crop.name + (bonus ? ' ★' : ''), row.x + 34, row.y + 18);
    ctx.fillStyle = 'rgba(232,228,216,0.7)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${crop.days}d · sell ${sellPrice(crop, seasonOf(game.day).id)}c`, row.x + 34, row.y + 35);
    ctx.fillStyle = '#e8e4d8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${game.seeds[row.id]}`, row.x + row.w - 58, row.y + 26);
    ctx.fillStyle = '#8fce6a';
    roundRect(ctx, row.x + row.w - 48, row.y + 8, 40, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#14210f';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+${crop.seedCost}c`, row.x + row.w - 28, row.y + 26);
  }
  ctx.restore();
}

function drawHarvest(ctx, game) {
  ctx.save();
  ctx.textAlign = 'left';
  const ids = CROP_ORDER.filter((id) => (game.harvest[id] ?? 0) > 0);
  if (ids.length === 0) {
    ctx.fillStyle = 'rgba(232,228,216,0.6)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('HARVEST: nothing picked yet — ripe crops glow gold.', SIDE_X, 506);
    ctx.restore();
    return;
  }
  // Two short lines, wrapped at the sidebar's edge so nothing is cut off.
  const lines = ['HARVEST: '];
  for (const id of ids) {
    const piece = `${CROPS[id].name} ×${game.harvest[id]}`;
    const last = lines[lines.length - 1];
    const joined = last === 'HARVEST: ' ? last + piece : `${last} · ${piece}`;
    ctx.font = 'bold 13px system-ui, sans-serif';
    if (ctx.measureText(joined).width > SIDE_W && lines.length < 2) lines.push(piece);
    else lines[lines.length - 1] = joined;
  }
  ctx.fillStyle = '#e8e4d8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, SIDE_X, 500 + i * 18));
  ctx.restore();
}

function drawTools(ctx, game) {
  const L = layout();
  ctx.save();
  for (const tool of L.tools) {
    const selected = game.tool === tool.id;
    ctx.fillStyle = selected ? '#3a4a7d' : '#232c52';
    roundRect(ctx, tool.x, tool.y, tool.w, tool.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2;
      roundRect(ctx, tool.x + 1, tool.y + 1, tool.w - 2, tool.h - 2, 8);
      ctx.stroke();
    }
    if (tool.id === 'water') drawWateringCan(ctx, tool.x + 24, tool.y + 24, 0.8);
    else {
      ctx.fillStyle = '#8a6b46';
      ctx.beginPath();
      ctx.arc(tool.x + 24, tool.y + 26, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5fae4e';
      ctx.beginPath();
      ctx.arc(tool.x + 20, tool.y + 18, 4, 0, Math.PI * 2);
      ctx.arc(tool.x + 29, tool.y + 20, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8e4d8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(tool.id === 'water' ? 'Watering can' : 'Compost (C)', tool.x + 44, tool.y + 20);
    ctx.fillStyle = 'rgba(232,228,216,0.7)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(tool.id === 'water' ? 'W · click a bed' : `compost ×${game.compost}`, tool.x + 44, tool.y + 36);
  }
  ctx.restore();
}

function drawCalendar(ctx, game) {
  const L = layout();
  const cal = L.calendar;
  ctx.save();
  ctx.fillStyle = '#232c52';
  roundRect(ctx, cal.x, cal.y, cal.w, cal.h, 10);
  ctx.fill();
  ctx.fillStyle = '#e8e4d8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEASON CALENDAR', cal.x + 12, cal.y + 24);
  const lit = moonLit(game.day);
  drawMoon(ctx, cal.x + cal.w - 30, cal.y + 26, 13, lit);
  ctx.fillStyle = 'rgba(232,228,216,0.8)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(moonName(game.day), cal.x + cal.w - 52, cal.y + 30);
  const cell = 32;
  const x0 = cal.x + 12;
  const y0 = cal.y + 44;
  for (let s = 0; s < 4; s += 1) {
    const season = SEASONS[s];
    ctx.fillStyle = season.tint;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(season.name.slice(0, 3), x0, y0 + s * 26 + 13);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const cx = x0 + 44 + d * cell;
      const cy = y0 + s * 26;
      const current = day === game.day;
      const past = day < game.day;
      ctx.fillStyle = current ? '#ffd94d' : past ? '#3a4368' : '#2a3358';
      roundRect(ctx, cx, cy, 30, 20, 5);
      ctx.fill();
      ctx.fillStyle = current ? '#1a1a2e' : '#e8e4d8';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(day), cx + 15, cy + 14);
    }
  }
  const bonusNow = CROPS[SEASON_BONUS[seasonOf(game.day).id]];
  ctx.fillStyle = 'rgba(232,228,216,0.85)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const toFull = daysToFullMoon(game.day);
  ctx.fillText(toFull === 0 ? 'Full moon tonight.' : `Full moon in ${toFull} night${toFull === 1 ? '' : 's'}.`, x0, y0 + 4 * 26 + 16);
  ctx.fillText('Moonpetal only grows by moonlight.', x0, y0 + 4 * 26 + 36);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`This season ${seasonOf(game.day).name} pays double for ${bonusNow.name}.`, x0, y0 + 4 * 26 + 56);
  ctx.restore();
}

function drawSummary(ctx, game) {
  const s = game.summary;
  ctx.save();
  ctx.fillStyle = 'rgba(10,13,28,0.72)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const w = 560;
  const h = s.lastDay ? 380 : 300;
  const x = (STAGE_W - w) / 2;
  const y = (STAGE_H - h) / 2;
  ctx.fillStyle = '#1e2747';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(s.lastDay ? 'The season is done' : `Night ${s.day} ends — ${s.season}, day ${s.dayInSeason}`, STAGE_W / 2, y + 48);
  ctx.fillStyle = '#e8e4d8';
  ctx.font = '17px system-ui, sans-serif';
  const r = s.report;
  let line = y + 92;
  ctx.fillText(`Harvested ${r.harvested} crop${r.harvested === 1 ? '' : 's'} · earned ${r.earned} coins`, STAGE_W / 2, line);
  line += 30;
  ctx.fillText(`${r.grew} crop${r.grew === 1 ? '' : 's'} grew · ${r.spoiled} spoiled`, STAGE_W / 2, line);
  line += 34;
  ctx.fillStyle = 'rgba(232,228,216,0.75)';
  ctx.font = '14px system-ui, sans-serif';
  for (const note of r.notes) {
    ctx.fillText(note, STAGE_W / 2, line);
    line += 22;
  }
  if (s.lastDay) {
    line += 12;
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`Total earned: ${game.totalEarned} coins · ${game.totalHarvested} crops picked`, STAGE_W / 2, line);
    line += 30;
    ctx.fillStyle = '#e8e4d8';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(seasonGrade(game), STAGE_W / 2, line);
    line += 34;
  }
  ctx.fillStyle = '#8fce6a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(s.lastDay ? 'Press R to plant again' : 'Press Enter or click to keep gardening', STAGE_W / 2, y + h - 24);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const state = { mouse: { x: -1, y: -1, down: false } };

  function draw(game) {
    const season = seasonOf(game.day);
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    drawStars(ctx, 12345 + game.day);
    drawMoon(ctx, 1180, 44, 22, moonLit(game.day));

    ctx.fillStyle = '#e8e4d8';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MOONPETAL', 28, 44);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232,228,216,0.75)';
    ctx.fillText('a night garden — plant by moonlight, pick by lamplight', 248, 42);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`${game.coins} coins`, 1080, 40);
    ctx.fillStyle = '#e8e4d8';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`Day ${game.day} / 28 · ${season.name} ${dayInSeason(game.day)}/7`, 1080, 66);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232,228,216,0.75)';
    ctx.fillText(`${moonName(game.day)} · ${Math.round(moonLit(game.day) * 100)}% lit`, 1080, 86);

    const L = layout();
    game.beds.forEach((bed, i) => {
      drawBed(ctx, game, bed, L.beds[i], i, game.hoverBed === i);
    });

    drawSeeds(ctx, game);
    drawTools(ctx, game);
    drawCalendar(ctx, game);
    drawHarvest(ctx, game);

    const e = L.endDay;
    ctx.fillStyle = '#8fce6a';
    roundRect(ctx, e.x, e.y, e.w, e.h, 10);
    ctx.fill();
    ctx.fillStyle = '#14210f';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('End Day  (Enter)', e.x + e.w / 2, e.y + 36);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(232,228,216,0.8)';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(game.message, BEDS_X, 706);
    ctx.fillStyle = 'rgba(232,228,216,0.55)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('1–6 pick a seed · click a bed to plant · W watering can · C compost · Enter ends the day · ripe crops glow gold', 264, 742);

    if (game.tool === 'water' && state.mouse.x >= 0 && !game.summary) {
      drawWateringCan(ctx, state.mouse.x, state.mouse.y - 6, 1);
    }

    if (game.summary) drawSummary(ctx, game);
  }

  return {
    draw,
    setMouse(x, y) {
      state.mouse.x = x;
      state.mouse.y = y;
    },
  };
}
