const CACHE='summer-drill-v4';
const ASSETS=['./','./index.html','./css/style.css','./js/app.js','./manifest.webmanifest','./icon.svg','./questions/grade2-japanese.json','./questions/grade2-math.json','./questions/grade2-english.json','./questions/grade4-japanese.json','./questions/grade4-math.json','./questions/grade4-english.json'];
self.addEventListener('install',event=>{self.skipWaiting();event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  event.respondWith(fetch(event.request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));return response}).catch(()=>caches.match(event.request)));
});
