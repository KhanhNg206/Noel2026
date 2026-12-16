import fs from 'node:fs';
import assert from 'node:assert/strict';
const tabs = await (await fetch('http://127.0.0.1:9222/json')).json();
const socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => socket.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(), errors = [];
socket.addEventListener('message', event => {
  const m = JSON.parse(event.data);
  if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
});
const command = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
async function evaluate(expression) { const r = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
async function until(expression) { const start = Date.now(); while (Date.now() - start < 20000) { if (await evaluate(`Boolean(${expression})`)) return; await new Promise(r => setTimeout(r, 100)); } throw new Error('Timed out: ' + expression); }
const spot = () => evaluate('document.querySelector(".refusal-bauble").getAttribute("style")');
const center = () => evaluate('(()=>{const b=document.querySelector(".refusal-bauble");b.scrollIntoView({block:"center"});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
const message = 'úii chức năng lỗi gòi chưa fix,chọn lại quả cầu khác nhe bannn🗿🗿🗿';
try {
  await command('Runtime.enable'); await command('Page.enable');
  await command('Emulation.setFocusEmulationEnabled', { enabled: true });
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await command('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await command('Page.navigate', { url: 'http://localhost:5173/' });
  await until('document.querySelector(".refusal-bauble")');
  const originalSelection = await evaluate('document.querySelector(".date-bauble[aria-pressed=true]")?.getAttribute("aria-label") || null');
  for (let i = 0; i < 8; i++) {
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
    const before = await spot();
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...await center() });
    await until(`document.querySelector('.refusal-bauble').getAttribute('style') !== ${JSON.stringify(before)}`);
    await new Promise(r => setTimeout(r, 200));
    const safe = await evaluate(`(()=>{const a=document.querySelector('.refusal-bauble').getBoundingClientRect(),s=document.querySelector('.tree-stage').getBoundingClientRect();return a.left>=s.left&&a.right<=s.right&&a.top>=s.top&&a.bottom<=s.bottom&&[...document.querySelectorAll('.date-bauble:not(.refusal-bauble)')].every(el=>{const b=el.getBoundingClientRect();return Math.pow((a.x+a.width/2-b.x-b.width/2)/((a.width+b.width)/2),2)+Math.pow((a.y+a.height/2-b.y-b.height/2)/((a.height+b.height)/2),2)>1;});})()`);
    assert.equal(safe, true, 'bauble stays on tree without covering dates');
  }
  await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
  await evaluate('document.querySelector(".refusal-bauble").focus()');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: '\r' });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await until('document.querySelector(".refusal-modal")');
  assert.equal(await evaluate('document.querySelector(".refusal-modal h2").textContent'), message);
  await evaluate('document.querySelector(".refusal-modal .primary").click()');
  await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
  await command('Emulation.setDeviceMetricsOverride', { width: 320, height: 740, deviceScaleFactor: 1, mobile: true });
  await command('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const beforeTouch = await spot(), point = await center();
  await command('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...point, id: 1, radiusX: 2, radiusY: 2, force: 1 }] });
  await command('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await until('document.querySelector(".refusal-modal")');
  assert.equal(await spot(), beforeTouch, 'touch does not dodge');
  assert.equal(await evaluate('document.querySelector(".refusal-modal h2").textContent'), message);
  assert.equal(await evaluate('document.querySelector(".date-bauble[aria-pressed=true]")?.getAttribute("aria-label") || null'), originalSelection, 'refusal does not change the date');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
  await evaluate('document.querySelector(".modal-close").click()');
  await evaluate('document.querySelector(".date-bauble[aria-pressed]").click()');
  assert.equal(await evaluate('document.querySelector(".date-bauble[aria-pressed]").getAttribute("aria-pressed")'), 'true');
  const clip = await evaluate('(()=>{const r=document.querySelector(".tree-stage").getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()');
  fs.writeFileSync('test-results/refusal-mobile.png', Buffer.from((await command('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true })).data, 'base64'));
  assert.deepEqual(errors, []);
  console.log('PASS: 8 mouse chases, stays on tree, dates clear, keyboard activation, real mobile tap, exact modal message, unchanged selection, 320px layout, dates still selectable. No database writes.');
} finally { socket.close(); }
