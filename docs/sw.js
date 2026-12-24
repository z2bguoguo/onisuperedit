// Cache only editor assets. Save files and local images never enter this cache.
const version='oni-superedit-4'
const assets=['./','index.html','core.mjs','ui.mjs','elements.mjs','skills.mjs','local.mjs','tools.mjs','visual.mjs','world-art.mjs','layers.mjs','terrain.mjs','zh.mjs','stock.mjs','atlas.mjs','LICENSE-bpni.txt','map.mjs','zip.mjs','style.css','NOTICE.md','LICENSE-parser.txt']
const urls=new Set(assets.map(path=>new URL(path,self.registration.scope).href))
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets))))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||(!urls.has(e.request.url)&&!e.request.url.startsWith(self.registration.scope+'icons/')))return
 e.respondWith(fetch(e.request).then(async response=>{
  if(response.ok){const cache=await caches.open(version);await cache.put(e.request,response.clone())}
  return response
 }).catch(()=>caches.open(version).then(c=>c.match(e.request))))
})
