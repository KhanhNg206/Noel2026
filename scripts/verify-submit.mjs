// Requires localhost:5173 and a test-only Edge DevTools session on port 9222.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const tabs = await (await fetch('http://127.0.0.1:9222/json')).json();
const socket = new WebSocket(tabs.find(x => x.type === 'page').webSocketDebuggerUrl);
await new Promise(r => socket.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
socket.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } });
const command = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
async function evaluate(expression) { const r = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
async function until(expression, timeout = 20000) { const start = Date.now(); while (Date.now() - start < timeout) { if (await evaluate(`Boolean(${expression})`)) return; await new Promise(r => setTimeout(r, 50)); } throw new Error('Timed out: ' + expression); }
try {
  await command('Page.enable');
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await command('Page.navigate', { url: 'http://localhost:5173/' });
  await until('document.querySelector(".confirm-button")');
  const qaId = fs.readFileSync('test-results/qa-id.txt', 'utf8');
  await evaluate(`localStorage.setItem('noel2026-visitor',${JSON.stringify(qaId)});document.querySelector('[aria-label="Chọn ngày 24 tháng 12"]').click()`);
  await until('document.querySelector(".confirm-button").textContent.includes("Gửi cho Khanh Ngggg")');
  await evaluate(`(()=>{const input=document.querySelector('#date-note');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'QA fast submit note');input.dispatchEvent(new Event('input',{bubbles:true}));window.__originalFetch=window.fetch;window.__commitCount=0;window.fetch=async(...args)=>{if(String(args[0]).includes('documents:commit')){window.__commitCount++;await new Promise(resolve=>window.__releaseCommit=resolve);}return window.__originalFetch(...args);};})()`);
  await evaluate('window.__clickedAt=performance.now();document.querySelector(".confirm-button").click()');
  await until('window.__releaseCommit');
  assert.equal(await evaluate('document.querySelector(".confirm-button").disabled'), true);
  assert.equal(await evaluate('!!document.querySelector(".spinner")'), true);
  assert.equal(await evaluate('!!document.querySelector(".success-modal")'), false, 'no success before server confirmation');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("noel2026-responses-v1"))[0].note === "QA fast submit note"'), false, 'no saved cache before acknowledgment');
  await evaluate('document.querySelector(".confirm-button").click()');
  assert.equal(await evaluate('window.__commitCount'), 1, 'duplicate click ignored');
  await evaluate('window.__releaseCommit()');
  await until('document.querySelector(".success-modal")');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("noel2026-responses-v1"))[0].note'), 'QA fast submit note');
  assert.equal(await evaluate('performance.getEntriesByType("resource").some(r=>r.name.includes("firebase_firestore"))'), false, 'submit does not load realtime SDK');
  const actual = await evaluate(`(async()=>{const {firebaseConfig:c}=await import('/src/config/firebase.js');const response=await window.__originalFetch('https://firestore.googleapis.com/v1/projects/'+c.projectId+'/databases/(default)/documents/christmasInvitations2026/mot-mua-noel-co-cau/responses/'+${JSON.stringify(qaId)}+'?key='+c.apiKey);return (await response.json()).fields;})()`);
  assert.equal(actual.day.integerValue, '24');
  assert.equal(actual.note.stringValue, 'QA fast submit note');
  assert.ok(actual.updatedAt.timestampValue, 'server timestamp retained');
  await evaluate('document.querySelector(".modal-close").click();document.querySelector(\'[aria-label="Chọn ngày 23 tháng 12"]\').click();window.fetch=(...args)=>String(args[0]).includes("documents:commit")?Promise.resolve(new Response("{}",{status:403})):window.__originalFetch(...args)');
  await evaluate('document.querySelector(".confirm-button").click()');
  await until('document.querySelector(".selection-panel .error")');
  assert.equal(await evaluate('!!document.querySelector(".success-modal")'), false);
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("noel2026-responses-v1"))[0].day'), 24, 'failed save does not overwrite last saved selection');
  await evaluate('window.fetch=window.__originalFetch');
  await command('Network.enable');
  await command('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await evaluate('document.querySelector(".confirm-button").click()');
  await until('document.querySelector(".selection-panel .error").textContent.includes("kết nối lại")');
  assert.equal(await evaluate('!!document.querySelector(".success-modal")'), false);
  console.log('PASS: custom button text retained, immediate loading, one atomic request, no early success, real note/day/timestamp saved, no realtime SDK on submit, permission/offline errors keep saved data intact.');
} finally {
  await command('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  socket.close();
}
