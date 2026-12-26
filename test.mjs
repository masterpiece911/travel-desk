import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
execFileSync(process.execPath,['build.mjs']);
const {default:worker}=await import('./dist/server/index.mjs');
const request=(path,opts)=>new Request('https://example.invalid'+path,opts);
test('fictional demo is current and private response headers are retained',async()=>{
 const r=await worker.fetch(request('/itinerary.json'),{}); const data=await r.json();
 assert.equal(data.demo,true);assert.equal(data.items.length,7);assert.ok(Date.parse(data.items[0].start)>Date.now());
 assert.match(r.headers.get('Cache-Control'),/private/);assert.match(r.headers.get('X-Robots-Tag'),/noindex/);
 const h=await worker.fetch(request('/'),{});const html=await h.text();
 assert.ok(html.includes('TILL NEXT EVENT'));assert.ok(html.includes('Demo Airlines'));assert.ok(!html.includes('__TRAVEL_DESK_DATA__'));assert.equal(h.headers.get('X-Travel-Desk'),'itinerary');
 const js=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];await import('node:fs/promises').then(f=>f.writeFile('dist/client-check.mjs',js));execFileSync(process.execPath,['--check','dist/client-check.mjs']);
});
test('service worker, app manifest, icons and unused ticket routes',async()=>{
 for(const p of ['/sw.js','/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png'])assert.equal((await worker.fetch(request(p),{})).status,200);
 assert.equal((await worker.fetch(request('/ticket-import/example.pdf'),{})).status,404);
 assert.equal((await worker.fetch(request('/live-status',{method:'POST',headers:{origin:'https://example.invalid','x-travel-desk-live':'scheduled'}}),{})).status,404);
});
test('live updates match exact id, service, route and time; provider fields not invented',async()=>{
 const data=await (await worker.fetch(request('/itinerary.json'),{})).json();const i=data.items[0];
 const db=new Map();const env={TICKETS:{get:async k=>db.has(k)?{json:async()=>JSON.parse(db.get(k))}:null,put:async(k,v)=>db.set(k,v)}};
 const valid={id:i.id,date:i.date,scheduledStart:i.start,service:'DM123',from:i.from,to:i.to,source:'OAG',state:'unknown'};
 const post=(body,extra={})=>worker.fetch(request('/live-status',{method:'POST',headers:{'Content-Type':'application/json','x-travel-desk-live':'scheduled',...extra},body:JSON.stringify(body)}),env);
 assert.equal((await post({...valid,service:'DM12'})).status,400);
 assert.equal((await post(valid,{'oai-authenticated-user-id':'visitor'})).status,404);
 assert.equal((await post(valid)).status,200);const live=await (await worker.fetch(request('/live-status'),env)).json();assert.equal(live[i.id].state,'unknown');assert.equal(live[i.id].gate,undefined);
 assert.equal((await post({...valid,state:'delayed',gate:'A1'})).status,200);
 const ignored=await (await post(valid)).json();assert.equal(ignored.stored,false);
});
test('countdown calculates all four units and does not tick cancelled or departed legs',async()=>{
 const code=await readFile('index.html','utf8');const f=code.slice(code.indexOf('function countdownFlaps('),code.indexOf('let departureTarget='));
 const calc=new Function('travel','freshObservation','operationalStart',f+';return countdownFlaps')(()=>true,i=>i.live,i=>i.start);
 const end=Date.now()+7*86400000+17*3600000+5*60000+9000,i={start:new Date(end).toISOString()};
 assert.equal(calc(i,end-1000).digits,'00000001');assert.equal(calc(i,end-86400000).digits,'01000000');assert.equal(calc(i,end),null);assert.equal(calc({...i,live:{state:'cancelled'}},end-1000),null);
});
test('standalone artifact contains only fictional data and disables network/push paths',async()=>{
 execFileSync(process.execPath,['artifact.mjs']);
 const html=await readFile('dist/demo.html','utf8');
 assert.ok(html.includes('"artifact":true'));assert.ok(html.includes('"demo":true'));assert.ok(html.includes('if(data.artifact||document.hidden'));assert.ok(html.includes('if(!data.artifact&&"serviceWorker"'));
 assert.ok(!html.includes('__TRAVEL_DESK_DATA__'));
 const js=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];await import('node:fs/promises').then(f=>f.writeFile('dist/artifact-check.mjs',js));execFileSync(process.execPath,['--check','dist/artifact-check.mjs']);
});
test('itinerary schema accepts fictional input and rejects malformed data',async()=>{
 const {demo}=await import('./demo.mjs');const {validateItinerary}=await import('./validate.mjs');
 const data=demo();assert.equal(validateItinerary(data),data);
 const alter=(patch)=>({...data,items:[{...data.items[0],...patch},...data.items.slice(1)]});
 assert.throws(()=>validateItinerary(alter({type:'spaceship'})),/unrecognized/);
 assert.throws(()=>validateItinerary(alter({date:'2030-02-30'})),/invalid calendar day/);
 assert.throws(()=>validateItinerary(alter({start:'2030-01-01T12:00:00'})),/permitted types/);
 assert.throws(()=>validateItinerary(alter({launch:'javascript:alert(1)'})),/invalid string format/);
 assert.throws(()=>validateItinerary(alter({bookingReference:'do-not-store'})),/unexpected field/);
 assert.throws(()=>validateItinerary(alter({id:data.items[1].id})),/duplicate id/);
 assert.throws(()=>validateItinerary(alter({end:'2000-01-01T12:00:00Z'})),/end precedes start/);
 assert.throws(()=>validateItinerary({...data,mapLegs:[['unknown','a','b',0]]}),/unknown event id/);
});
