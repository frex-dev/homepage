const PREFIX='mmc-map-studio-offline-';
const CACHE=PREFIX+"848d59089f54c536";
const FILES=["bushFan.png", "bushLeaf.png", "bushPalm.png", "everTree.png", "fanTree.png", "fantom.png", "flagBlue.png", "flagOrange.png", "flagStationBlue.png", "flagStationOrange.png", "head13.png", "icon-192.png", "icon-512.png", "index.html", "manifest.json", "obelisk.png", "palmTree.png", "tile64Desert.png", "tile64Jungle.png", "tile64Moon.png", "tile64Snow.png"];
const BASE=self.registration.scope;
const urls=FILES.map(p=>new URL(p,BASE).href);
const editor=new URL('index.html',BASE).href;
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);try{await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));}catch(e){await caches.delete(CACHE);throw e}})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const key of await caches.keys()){if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key)}await self.clients.claim()})())});
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET')return;const url=new URL(req.url);if(url.origin!==self.location.origin||!url.href.startsWith(BASE))return;url.search='';url.hash='';const isEditor=req.mode==='navigate'&&(url.href===BASE||url.href===editor);if(!isEditor&&!urls.includes(url.href))return;event.respondWith((async()=>{const cache=await caches.open(CACHE);const hit=await cache.match(isEditor?editor:url.href);return hit||fetch(req)})())});
