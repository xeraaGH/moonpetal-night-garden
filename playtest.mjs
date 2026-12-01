// playtest.mjs — smoke-tests the live game over CDP: loads the garden with no ?shot,
// clicks a seed row, plants in bed 1, waters it, ends the day, and reports the state.
// Run with chromium on :9222 and the game server on :8123.
const PORT = 9222;
const BASE = 'http://127.0.0.1:8123';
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
const errors = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) rej(new Error(JSON.stringify(msg.error)));
    else res(msg.result);
  }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(msg.params.exceptionDetails).slice(0, 300));
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value || a.description || '').join(' '));
};
function send(method, params) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params: params || {} }));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}
async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  return r.result ? r.result.value : undefined;
}
async function click(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(150);
}

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${BASE}/index.html` });
await sleep(1500);
console.log('loaded, game?', await evalJs('!!window.__game'));
// Click the carrot seed row (sidebar, y ~ 150+46+21=217), then bed 1 centre (~136,171).
await click(1100, 217);
console.log('selected seed:', await evalJs('window.__game.selectedSeed'));
await click(136, 171);
console.log('bed 1 crop:', await evalJs('window.__game.beds[0].crop'), 'seeds left:', await evalJs('window.__game.seeds.carrot'));
// Water bed 1 (tool is water by default): click it again.
await click(136, 171);
console.log('bed 1 moisture:', await evalJs('window.__game.beds[0].soil.moisture'));
// End the day via the button (138, 744), then dismiss the summary with Enter.
await click(138, 744);
console.log('summary?', await evalJs('!!window.__game.summary'), 'day now:', await evalJs('window.__game.day'));
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
await sleep(200);
console.log('summary dismissed?', await evalJs('window.__game.summary === null'));
console.log('errors:', errors.length ? errors.join(' | ') : 'none');
ws.close();
console.log('done');
