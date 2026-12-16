// Run with a test-only headless Edge on debug port 9222.
// node scripts/verify-music.mjs [URL] [--expect-autoplay]
import fs from 'node:fs';
import assert from 'node:assert/strict';
const tabs = await (await fetch('http://127.0.0.1:9222/json')).json();
const socket = new WebSocket(tabs.find(x => x.type === 'page').webSocketDebuggerUrl);
await new Promise(r => socket.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(), errors = [];
socket.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
});
const command = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
async function evaluate(expression) { const r = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
async function until(expression, timeout = 25000) { const start = Date.now(); while (Date.now() - start < timeout) { if (await evaluate(`Boolean(${expression})`)) return; await new Promise(r => setTimeout(r, 200)); } throw new Error('Timed out: ' + expression); }
async function click(selector) {
  const point = await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  await command('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
  await command('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
}
try {
  await command('Runtime.enable'); await command('Page.enable');
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await command('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await command('Page.navigate', { url: process.argv[2] || 'http://localhost:5173/' });
  await until('document.querySelector("audio")');
  assert.equal(await evaluate('!!document.querySelector(".sound-button,.music-dock,iframe")'), false);
  assert.equal(await evaluate('document.querySelector("audio").controls'), false);
  assert.equal(await evaluate('document.querySelector("audio").autoplay'), true);
  assert.equal(await evaluate('document.querySelector("audio").loop'), true);
  assert.equal(await evaluate('document.querySelector("audio").hidden'), true);
  assert.equal(await evaluate('!!document.querySelector("script[src*=iframe_api]")'), false);
  await until('document.querySelector("audio").readyState >= 2');
  const before = await evaluate('(()=>{const a=document.querySelector("audio");return {src:a.currentSrc,duration:a.duration,paused:a.paused,volume:a.volume,error:a.error?.code}})()');
  assert.match(before.src, /\/music\/de-danh-cho-em\.mp3$/);
  assert.ok(before.duration > 200 && before.duration < 600, 'full-length track decodes');
  assert.equal(before.error, undefined);
  assert.equal(before.volume, .28);
  if (process.argv.includes('--expect-autoplay')) {
    await until('!document.querySelector("audio").paused');
    console.log('PASS: autoplay starts without interaction when browser allows.');
  } else {
    console.log('Initial autoplay state:', before.paused ? 'blocked by browser' : 'playing');
    await click('.date-bauble');
    await until('!document.querySelector("audio").paused');
  }
  const firstTime = await evaluate('document.querySelector("audio").currentTime');
  await new Promise(r => setTimeout(r, 800));
  assert.ok(await evaluate('document.querySelector("audio").currentTime') > firstTime, 'audio is actually progressing');
  await evaluate('(()=>{const a=document.querySelector("audio");a.currentTime=a.duration-.15;})()');
  await until('document.querySelector("audio").currentTime < 3 && !document.querySelector("audio").paused');
  await command('Emulation.setDeviceMetricsOverride', { width: 320, height: 740, deviceScaleFactor: 1, mobile: true });
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
  assert.deepEqual(errors, []);
  console.log('PASS: full MP3 decodes and plays, gesture fallback, 28% volume, repeat at track end, no player UI, mobile 320px, zero page runtime exceptions.');
} finally { socket.close(); }
