// Local smoke test via headless Edge DevTools; no browser automation dependency.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const tabs=await(await fetch('http://127.0.0.1:9222/json')).json();
const target=tabs.find(t=>t.type==='page');
const socket=new WebSocket(target.webSocketDebuggerUrl);
await new Promise(resolve=>socket.addEventListener('open',resolve,{once:true}));
let nextId=0;const pending=new Map(),errors=[];
socket.addEventListener('message',event=>{const message=JSON.parse(event.data);if(message.id){const promise=pending.get(message.id);pending.delete(message.id);if(message.error)promise.reject(new Error(message.error.message));else promise.resolve(message.result);}else if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.text);});
function cdp(method,params={}){return new Promise((resolve,reject)=>{const id=++nextId;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result?.value;}
async function until(expression,timeout=25000){const start=Date.now();while(Date.now()-start<timeout){if(await evaluate(`Boolean(${expression})`))return;await new Promise(r=>setTimeout(r,200));}throw new Error('Timed out: '+expression);}
const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
const fillNote=value=>evaluate(`(()=>{const input=document.querySelector('#date-note');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,${JSON.stringify(value)});input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
const shot=async name=>{const result=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(`test-results/${name}.png`,Buffer.from(result.data,'base64'));};
try{
await cdp('Runtime.enable');await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false});
await cdp('Page.navigate',{url:'http://localhost:5173/'});await until(`document.querySelector('.confirm-button')`);
await new Promise(r=>setTimeout(r,1200));
assert.equal(await evaluate(`document.documentElement.scrollWidth <= innerWidth`),true,'desktop has no horizontal overflow');
await shot('desktop');
const qaId='qa-'+crypto.randomUUID();fs.writeFileSync('test-results/qa-id.txt',qaId);
await evaluate(`localStorage.setItem('noel2026-visitor',${JSON.stringify(qaId)})`);
await cdp('Page.reload');await new Promise(r=>setTimeout(r,1500));await until(`document.querySelector('.confirm-button')`);
assert.equal(await evaluate(`document.querySelector('#date-note').placeholder`),'có note gì thì ghi đây nèee');
assert.equal(await evaluate(`Boolean(document.querySelector('#date-note').compareDocumentPosition(document.querySelector('.confirm-button')) & Node.DOCUMENT_POSITION_FOLLOWING)`),true,'note is above confirm button');
await fillNote('Tớ muốn uống cacao nóng nhé.\nHẹn cậu lúc 7 giờ!');
await click('[aria-label="Chọn ngày 22 tháng 12"]');
assert.equal(await evaluate(`document.querySelector('[aria-label="Chọn ngày 22 tháng 12"]').getAttribute('aria-pressed')`),'true');
await click('.confirm-button');await until(`document.querySelector('.success-modal')`,35000);
assert.equal(await evaluate(`document.querySelector('.success-date strong').textContent`),'22');
assert.match(await evaluate(`document.querySelector('.success-storage').textContent`),/Firebase/);
await click('.modal-close');
await click('[aria-label="Chọn ngày 24 tháng 12"]');await fillNote('Đổi sang 24 nha <3');await click('.confirm-button');await until(`document.querySelector('.success-modal')`,35000);await click('.modal-close');
await click('.secret-trigger');
await evaluate(`(()=>{const input=document.querySelector('#secret');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'wrong');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
await evaluate(`document.querySelector('form').requestSubmit()`);await until(`document.querySelector('.error')`);
assert.equal(await evaluate(`!!document.querySelector('.results-body')`),false,'wrong password does not display data');
await evaluate(`(()=>{const input=document.querySelector('#secret');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'onalex');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
await evaluate(`document.querySelector('form').requestSubmit()`);await until(`document.querySelector('.history li')`,25000);
assert.equal(await evaluate(`document.querySelector('.result-highlight strong').textContent.startsWith('24')`),true,'latest choice updated');
assert.equal(await evaluate(`document.querySelectorAll('.history li').length >= 2`),true,'history contains both selections');
assert.equal(await evaluate(`document.querySelector('.result-note p').textContent`),'Đổi sang 24 nha <3','latest note persists to Firebase');
assert.equal(await evaluate(`[...document.querySelectorAll('.history-note')].some(p=>p.textContent==='Tớ muốn uống cacao nóng nhé.\\nHẹn cậu lúc 7 giờ!')`),true,'history retains original multiline note');
await shot('results');await click('.modal-close');
await cdp('Page.reload');await new Promise(r=>setTimeout(r,1000));await until(`document.querySelector('#date-note')`);
assert.equal(await evaluate(`document.querySelector('#date-note').value`),'Đổi sang 24 nha <3','note restored after reload');
await fillNote('');await click('.confirm-button');await until(`document.querySelector('.success-modal')`,35000);await click('.modal-close');
assert.equal(await evaluate(`JSON.parse(localStorage.getItem('noel2026-responses-v1'))[0].note`),'','can clear a saved note');
await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await new Promise(r=>setTimeout(r,500));assert.equal(await evaluate(`document.documentElement.scrollWidth <= innerWidth`),true,'mobile has no horizontal overflow');
for(const day of [20,21,22,23,24]){await click(`[aria-label="Chọn ngày ${day} tháng 12"]`);assert.equal(await evaluate(`document.querySelector('[aria-label="Chọn ngày ${day} tháng 12"]').getAttribute('aria-pressed')`),'true');}
await shot('mobile');
await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:740,deviceScaleFactor:1,mobile:true});
assert.equal(await evaluate(`document.documentElement.scrollWidth <= innerWidth`),true,'320px has no horizontal overflow');
await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
await cdp('Page.reload');await new Promise(r=>setTimeout(r,1000));await until(`document.querySelector('.date-bauble')`);
assert.equal(await evaluate(`getComputedStyle(document.querySelector('.date-bauble')).animationName`),'none','respects reduced motion');
assert.deepEqual(errors,[],'no browser runtime exceptions');
console.log('PASS: note placeholder/position, Firebase note save/update/history, restore/clear note, desktop/mobile/320px, dates/password/reduced motion, zero runtime exceptions.');
}finally{socket.close();}
