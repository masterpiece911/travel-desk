const HTML = __HTML_LITERAL__;
const DATA = __DATA_LITERAL__;
const SW = __SW_LITERAL__;
const MANIFEST = __MANIFEST_LITERAL__;
const ICONS = __ICONS_LITERAL__;
const headers={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex,nofollow'};
const reply=(body,status=200,extra={})=>new Response(body,{status,headers:{...headers,...extra}});
const json=(value,status=200)=>reply(JSON.stringify(value),status,{'Content-Type':'application/json; charset=utf-8'});
import {pushRoute} from './push.mjs';
const LIVE_PREFIX='live-status/v1/';
const LIVE_TYPES=new Set(['rail','flight','bus','car','ferry']);
const LIVE_SOURCES=new Set(['OAG','DB OpenBoards','DB Info','TCDD']);
const LIVE_STATES=new Set(['unknown','scheduled','on_time','delayed','cancelled','boarding','departed','landed','diverted']);
const liveKey=i=>LIVE_PREFIX+encodeURIComponent(i.id)+'/'+encodeURIComponent(i.date)+'.json';
const serviceMatches=(title,service)=>typeof service==='string'&&service.length<=24&&service.trim().length>2&&[...String(title).toUpperCase().matchAll(/\b[A-Z0-9]{1,4}\s?\d{1,6}\b/g)].some(m=>m[0].replace(/\s+/g,'')===service.toUpperCase().replace(/\s+/g,''));
function normalizeLiveUpdate(body,data,now=Date.now()){
 if(!body||typeof body!=='object'||Array.isArray(body))return null;
 const i=data.items.find(i=>i.id===body.id&&i.date===body.date&&i.start===body.scheduledStart&&LIVE_TYPES.has(i.type));
 if(!i||!serviceMatches(i.title,body.service)||body.from!==i.from||body.to!==i.to||!LIVE_SOURCES.has(body.source)||!LIVE_STATES.has(body.state))return null;
 if((body.source==='OAG'&&i.type!=='flight')||(body.source!=='OAG'&&i.type==='flight'))return null;
 const bottom=Date.parse(i.start)-86400000,top=Date.parse(i.end||i.start)+2*86400000;
 const result={id:i.id,date:i.date,scheduledStart:i.start,service:body.service,from:i.from,to:i.to,source:body.source,state:body.state,checkedAt:new Date(now).toISOString()};
 for(const key of ['estimatedDeparture','actualDeparture','estimatedArrival','actualArrival']){
  const val=body[key];if(val==null||val==='')continue;
  if(typeof val!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(val)||!Number.isFinite(Date.parse(val))||Date.parse(val)<bottom||Date.parse(val)>top)return null;
  result[key]=val;
 }
 if(body.reportedAt!=null){if(typeof body.reportedAt!=='string'||!Number.isFinite(Date.parse(body.reportedAt))||Date.parse(body.reportedAt)>now+300000)return null;result.reportedAt=new Date(body.reportedAt).toISOString()}
 for(const key of ['gate','terminal','platform']){
  const val=body[key];if(val==null||val==='')continue;if(typeof val!=='string'||!/^[-A-Za-z0-9 .]{1,20}$/.test(val))return null;result[key]=val.trim();
 }
 return result;
}
async function getLiveStatuses(env,data){
 if(!env.TICKETS)return {};
 const all=data.items.filter(i=>LIVE_TYPES.has(i.type)&&i.start&&Date.parse(i.end||i.start)>Date.now()-2*86400000).slice(0,50);
 const pairs=await Promise.all(all.map(async i=>{try{const obj=await env.TICKETS.get(liveKey(i)),value=obj?await obj.json():null;return value&&value.scheduledStart===i.start&&value.date===i.date?[i.id,value]:null}catch{return null}}));
 return Object.fromEntries(pairs.filter(Boolean));
}
async function liveStatusRoute(req,env,data){
 if(req.method==='GET')return json(await getLiveStatuses(env,data));
 // This endpoint belongs to the private site. Visitors (including owner),
 // cross-origin requests, and non-scheduled requests cannot write. The
 // authenticated Sites service access token is consumed by dispatch.
 if(req.method!=='POST'||(req.headers.get('oai-authenticated-user-id')||req.headers.get('oai-authenticated-user-email'))||req.headers.get('origin')||req.headers.get('x-travel-desk-live')!=='scheduled')return json({error:'Not found'},404);
 if(!env.TICKETS)return json({error:'Unavailable'},503);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON required'},415);
 try{
  if(Number(req.headers.get('content-length')||0)>4096)return json({error:'Too large'},413);
  const raw=await req.text();if(raw.length>4096)return json({error:'Too large'},413);
  const update=normalizeLiveUpdate(JSON.parse(raw),data);if(!update)return json({error:'Invalid or mismatched journey status'},400);
  const key=liveKey(update),previous=await env.TICKETS.get(key),old=previous?await previous.json():null;
  // Ignore older provider snapshots rather than regress an actual observation.
  if(old?.reportedAt&&update.reportedAt&&Date.parse(update.reportedAt)<Date.parse(old.reportedAt))return json({stored:false,previous:old});
  // A failed or schedule-only observation must never erase confirmed operational data.
  const hasOperational=u=>u&&(u.state!=='unknown'&&u.state!=='scheduled'||['actualDeparture','actualArrival','estimatedDeparture','estimatedArrival','gate','terminal','platform'].some(k=>u[k]));
  if(hasOperational(old)&&!hasOperational(update))return json({stored:false,previous:old});
  await env.TICKETS.put(key,JSON.stringify(update));return json({stored:true,previous:old,status:update});
 }catch{return json({error:'Invalid request or storage unavailable'},400)}
}

export default {async fetch(request,env) {
  const path=new URL(request.url).pathname;
  if(path.startsWith('/push/'))return pushRoute(request,env,DATA);
  if(path==='/live-status')return liveStatusRoute(request,env,DATA);
  if(path==='/sw.js'&&(request.method==='GET'||request.method==='HEAD'))return reply(request.method==='HEAD'?null:SW,200,{'Content-Type':'application/javascript; charset=utf-8','Service-Worker-Allowed':'/'});
  if(path==='/manifest.webmanifest'&&(request.method==='GET'||request.method==='HEAD'))return reply(request.method==='HEAD'?null:JSON.stringify(MANIFEST),200,{'Content-Type':'application/manifest+json; charset=utf-8','Cache-Control':'public, max-age=3600'});
  if(Object.hasOwn(ICONS,path)&&(request.method==='GET'||request.method==='HEAD'))return reply(request.method==='HEAD'?null:Uint8Array.from(atob(ICONS[path]),c=>c.charCodeAt(0)),200,{'Content-Type':'image/png','Cache-Control':'public, max-age=3600'});
  if(path==='/'||path==='/index.html') {if(request.method!=='GET'&&request.method!=='HEAD')return reply('Method not allowed',405);const status=await getLiveStatuses(env,DATA);return reply(request.method==='HEAD'?null:HTML.replace('__TRAVEL_DESK_DATA__',()=>JSON.stringify({...DATA,liveStatus:status}).replace(/</g,'\\u003c')),200,{'X-Travel-Desk':'itinerary','Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'self' https://chatgpt.com; base-uri 'none'; object-src 'none'"});}
  if(path==='/itinerary.json'){if(request.method!=='GET')return reply('Method not allowed',405);return json(DATA);}
  return reply('Not found',404);
}};
