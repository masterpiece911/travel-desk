// Web Push (RFC 8291/8188/8292), using the Worker Web Crypto APIs.
const enc=new TextEncoder(), bytes=s=>enc.encode(s);
const join=(...parts)=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){out.set(p,i);i+=p.length}return out};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
const subtle=crypto.subtle;
const hash=async s=>b64(await subtle.digest('SHA-256',bytes(s)));
async function hkdf(secret,salt,info,size){
 const key=await subtle.importKey('raw',secret,'HKDF',false,['deriveBits']);
 return new Uint8Array(await subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},key,size*8));
}
export async function encryptPush(sub,payload){
 const uaPublic=un64(sub.keys.p256dh),auth=un64(sub.keys.auth);
 const uaKey=await subtle.importKey('raw',uaPublic,{name:'ECDH',namedCurve:'P-256'},false,[]);
 const pair=await subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const serverPublic=new Uint8Array(await subtle.exportKey('raw',pair.publicKey));
 const shared=new Uint8Array(await subtle.deriveBits({name:'ECDH',public:uaKey},pair.privateKey,256));
 const ikm=await hkdf(shared,auth,join(bytes('WebPush: info\0'),uaPublic,serverPublic),32);
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const cek=await hkdf(ikm,salt,bytes('Content-Encoding: aes128gcm\0'),16);
 const nonce=await hkdf(ikm,salt,bytes('Content-Encoding: nonce\0'),12);
 const key=await subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
 const plaintext=join(bytes(JSON.stringify(payload)),Uint8Array.of(2));
 if(plaintext.length>3993)throw Error('Push payload too long');
 const cipher=new Uint8Array(await subtle.encrypt({name:'AES-GCM',iv:nonce,tagLength:128},key,plaintext));
 const header=new Uint8Array(5);new DataView(header.buffer).setUint32(0,4096);header[4]=serverPublic.length;
 return join(salt,header,serverPublic,cipher);
}
async function vapid(env,endpoint){
 const key=await subtle.importKey('jwk',JSON.parse(env.PUSH_VAPID_PRIVATE),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const head=b64(bytes(JSON.stringify({typ:'JWT',alg:'ES256'})));
 const claims=b64(bytes(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+12*3600,sub:env.PUSH_VAPID_SUBJECT})));
 const token=head+'.'+claims;
 const sig=b64(await subtle.sign({name:'ECDSA',hash:'SHA-256'},key,bytes(token)));
 return 'vapid t='+token+'.'+sig+', k='+env.PUSH_VAPID_PUBLIC;
}
const PREFIX='push/v1/';
const allowedHost=h=>h==='web.push.apple.com'||h.endsWith('.push.apple.com')||h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com';
async function validSubscription(s){
 try{
  if(!s||typeof s.endpoint!=='string'||s.endpoint.length>2048||!s.keys||typeof s.keys.p256dh!=='string'||typeof s.keys.auth!=='string')return false;
  const u=new URL(s.endpoint);
  if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!allowedHost(u.hostname))return false;
  if(!/^[A-Za-z0-9_-]+$/.test(s.keys.p256dh)||!/^[A-Za-z0-9_-]+$/.test(s.keys.auth))return false;
  const p=un64(s.keys.p256dh),a=un64(s.keys.auth);if(p.length!==65||p[0]!==4||a.length!==16)return false;
  await subtle.importKey('raw',p,{name:'ECDH',namedCurve:'P-256'},false,[]);return true;
 }catch{return false}
}
async function send(env,sub,payload,ttl=1800){
 if(!await validSubscription(sub))return 410;
 const body=await encryptPush(sub,payload);
 const r=await fetch(sub.endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
 headers:{Authorization:await vapid(env,sub.endpoint),'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:String(ttl),Urgency:'normal'},body});
 return r.status;
}
const out=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex,nofollow'}});
const configured=env=>!!(env.TICKETS&&env.PUSH_VAPID_PUBLIC&&env.PUSH_VAPID_PRIVATE&&env.PUSH_VAPID_SUBJECT);
const read=async(env,k)=>{const obj=await env.TICKETS.get(k);return obj?obj.json():null};
const write=(env,k,value)=>env.TICKETS.put(k,JSON.stringify(value));
const upcoming=(data,now)=>data.items.filter(i=>i.start&&Date.parse(i.start)>now&&['rail','flight','ferry','bus','car','rental'].includes(i.type));
const snapshot=(data,now)=>Object.fromEntries(upcoming(data,now).map(i=>[i.id,{start:i.start,from:i.from,to:i.to,end:i.end,title:i.title}]));
export function dueAlerts(data,now){
 const alerts=[];
 for(const i of upcoming(data,now)){
  const start=Date.parse(i.start),delta=start-now,lead=i.type==='flight'?3*3600000:2*3600000;
  if(delta<=lead){
   const time=i.depart||new Date(i.start).toISOString();
   alerts.push({id:'departure:'+i.id+':'+i.start,expires:start,title:'Upcoming '+(i.type==='flight'?'flight':i.type==='rail'?'train':'journey'),body:[i.from&&i.to?i.from+' → '+i.to:i.title,time].filter(Boolean).join(' · ')});
  }
  const checkin=Date.parse(i.checkinOpens||'');
  if(i.type==='flight'&&Number.isFinite(checkin)&&now>=checkin&&now<=checkin+2*3600000){
   alerts.push({id:'checkin:'+i.id+':'+i.checkinOpens,expires:checkin+2*3600000,title:'Check-in is open',body:i.title+(i.from&&i.to?' · '+i.from+' → '+i.to:'')});
  }
 }
 return alerts;
}
function changed(old,next,now){
 if(!old)return false;
 for(const [id,item] of Object.entries(old)){
  if(Date.parse(item.start)<=now)continue;
  if(!next[id]||JSON.stringify(next[id])!==JSON.stringify(item))return true;
 }
 return Object.keys(next).some(id=>!old[id]);
}
function payload(title,body,tag){return {title,body,tag,url:'/'};}
async function dispatch(env,data,now){
 let accepted=0,failed=0,expired=0,devices=0,cursor;
 const current=snapshot(data,now),due=dueAlerts(data,now);
 do{
  const list=await env.TICKETS.list({prefix:PREFIX,limit:100,cursor});
  for(const {key} of list.objects){
   let s=await read(env,key);if(!s)continue;devices++;
   if(!await validSubscription(s.subscription)){await env.TICKETS.delete(key);expired++;continue}
   const events=[...due];
   if(changed(s.snapshot,current,now)){
    const fp=await hash(JSON.stringify(current));
    events.unshift({id:'change:'+fp,expires:now+3600000,title:'Itinerary updated',body:'Open Travel Desk to see what changed.'});
   }
   let alive=true,allOkay=true;
   s.sent=Object.fromEntries(Object.entries(s.sent||{}).filter(([,t])=>t>now-7*86400000));
   for(const event of events){
    if(s.sent[event.id])continue;
    try{
     const status=await send(env,s.subscription,payload(event.title,event.body,event.id),Math.max(60,Math.min(3600,Math.floor((event.expires-now)/1000))));
     if(status===404||status===410){await env.TICKETS.delete(key);expired++;alive=false;break}
     if(status>=200&&status<300){s.sent[event.id]=now;accepted++}
     else{failed++;allOkay=false}
    }catch{failed++;allOkay=false}
   }
   if(alive){if(allOkay)s.snapshot=current;await write(env,key,s)}
  }
  cursor=list.truncated?list.cursor:undefined;
 }while(cursor);
 return {devices,accepted,failed,expired};
}
export async function pushRoute(request,env,data){
 const path=new URL(request.url).pathname,method=request.method;
 if(!configured(env))return out({error:'Notifications unavailable'},503);
 const identity=request.headers.get('oai-authenticated-user-id');
 // Dispatch is capability-limited: only the private Site's unattended service caller
 // (no visitor identity), never arbitrary message text or a recipient supplied by a caller.
 if(path==='/push/dispatch'){
  if(method!=='POST'||identity||request.headers.get('origin')||request.headers.get('x-travel-desk-dispatch')!=='scheduled')return out({error:'Not found'},404);
  return out(await dispatch(env,data,Date.now()));
 }
 if(!identity)return out({error:'Sign in first'},401);
 if(path==='/push/config'&&method==='GET')return out({publicKey:env.PUSH_VAPID_PUBLIC});
 if(method!=='POST'||request.headers.get('origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json'))return out({error:'Not allowed'},405);
 try{
  if(Number(request.headers.get('content-length')||0)>8192)return out({error:'Too large'},413);
  const raw=await request.text();if(raw.length>8192)return out({error:'Too large'},413);
  const body=JSON.parse(raw),sub=body.subscription;
  if(!await validSubscription(sub))return out({error:'Unsupported push subscription'},400);
  const key=PREFIX+await hash(identity+'\0'+sub.endpoint),existing=await read(env,key);
  if(path==='/push/subscribe'){
    const clean={endpoint:sub.endpoint,keys:{p256dh:sub.keys.p256dh,auth:sub.keys.auth}};
    await write(env,key,{subscription:clean,registered:existing?.registered||Date.now(),snapshot:existing?.snapshot||snapshot(data,Date.now()),sent:existing?.sent||{},lastTest:existing?.lastTest||0});
    return out({enabled:true});
  }
  if(path==='/push/disable'){await env.TICKETS.delete(key);return out({enabled:false})}
  if(path==='/push/status')return out({enabled:!!existing});
  if(path==='/push/test'){
   if(!existing)return out({error:'Enable alerts first'},404);
   if(Date.now()-existing.lastTest<30000)return out({error:'Try again in 30 seconds'},429);
   existing.lastTest=Date.now();await write(env,key,existing);
   const status=await send(env,existing.subscription,payload('Travel Desk','Your travel alerts are working.','test'),300);
   if(status===404||status===410){await env.TICKETS.delete(key);return out({error:'Subscription expired; enable again'},410)}
   return status>=200&&status<300?out({accepted:true}):out({error:'Push service rejected the test',status},502);
  }
  return out({error:'Not found'},404);
 }catch{return out({error:'Notification request failed'},500)}
}
