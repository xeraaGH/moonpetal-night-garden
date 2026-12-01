// shots.mjs — drives headless Chromium over CDP (Node stdlib WebSocket only): loads each
// ?shot= scene, waits for window.__shotReady, checks for console errors, and saves a JPEG
// screenshot. Run with chromium listening on --remote-debugging-port=9222 and a static
// server for game/ on :8123.
import { writeFileSync } from 'node:fs';

const PORT = 9222;
const BASE = 'http://127.0.0.1:8123';
const OUT = process.argv[2] || '/home/hatch/workspace/makefun/builds/best-gardening-game-20261201-2200-e1/screenshots';
const scenes = [
  ['1-cover.jpg', 'cover'],
  ['2-plant.jpg', 'plant'],
  ['3-harvest.jpg', 'harvest'],
  ['4-moon.jpg', 'moon'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getTarget() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page;
    } catch (_e) { /* not up yet */ }
    await sleep(500);
  }
  throw new Error('no CDP page target after 15s');
}

const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let nextId = 1;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) rej(new Error(JSON.stringify(msg.error)));
    else res(msg.result);
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push('EXCEPTION: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 500));
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push('CONSOLE ERROR: ' + msg.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 500));
  }
};

function send(method, params) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params: params || {} }));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

for (const [file, scene] of scenes) {
  consoleErrors.length = 0;
  await send('Page.navigate', { url: `${BASE}/index.html?shot=${scene}` });
  let ready = false;
  for (let i = 0; i < 20; i++) {
    await sleep(300);
    const r = await send('Runtime.evaluate', { expression: '!!window.__shotReady', returnByValue: true });
    if (r.result && r.result.value) { ready = true; break; }
  }
  console.log(file, 'ready:', ready);
  const state = await send('Runtime.evaluate', {
    expression: `({day: window.__game.day, coins: window.__game.coins, planted: window.__game.beds.filter(b=>b.crop).length, ripe: window.__game.beds.filter(b=>b.crop&&b.grown>=({sprout:2,carrot:3,tomato:4,melon:5,pepper:6,moonpetal:7})[b.crop]).length})`,
    returnByValue: true,
  });
  console.log(file, 'state:', JSON.stringify(state.result.value));
  if (consoleErrors.length) console.log(file, 'ERRORS:', consoleErrors.join(' | '));
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(`${OUT}/${file}`, Buffer.from(shot.data, 'base64'));
  console.log(file, 'saved');
}
ws.close();
console.log('done');
