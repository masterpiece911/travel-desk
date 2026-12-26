
const CACHE="travel-desk-offline-v1", ROOT="/";
const valid=r=>r.ok&&!r.redirected&&r.headers.get("X-Travel-Desk")==="itinerary";
async function save(r){const c=await caches.open(CACHE);await c.put(ROOT,r.clone());return r}
async function clear(){await caches.delete(CACHE)}
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const response=await fetch(ROOT,{cache:"no-store",credentials:"same-origin"});
  if(!valid(response))throw new Error("Authorized itinerary unavailable");
  await save(response);await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(k=>k.startsWith("travel-desk-offline-")&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=="GET"||event.request.mode!=="navigate"||url.origin!==self.location.origin||!["/","/index.html"].includes(url.pathname))return;
  event.respondWith((async()=>{
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),3500);
    try{
      const response=await fetch(event.request,{signal:controller.signal});
      if(valid(response)){await save(response);return response}
      if(response.status===401||response.status===403||response.redirected||response.status<500){await clear();return response}
      return (await caches.match(ROOT,{cacheName:CACHE}))||response;
    }catch{
      return (await caches.match(ROOT,{cacheName:CACHE}))||new Response("Travel Desk needs one successful online visit before offline use.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}})
    }finally{clearTimeout(timer)}
  })());
});

self.addEventListener("push",event=>{event.waitUntil((async()=>{
 let p={};try{p=event.data?.json()||{}}catch{}
 // Native notification must always be shown for a delivered push.
 await self.registration.showNotification(p.title||"Travel Desk",{body:p.body||"You have a travel update.",tag:p.tag||"travel",icon:"/icon-192.png",data:{url:"/"}});
})())});
self.addEventListener("notificationclick",event=>{event.notification.close();event.waitUntil((async()=>{
 const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});
 for(const c of clients){if(new URL(c.url).origin===self.location.origin){await c.focus();return}}
 await self.clients.openWindow("/");
})())});
