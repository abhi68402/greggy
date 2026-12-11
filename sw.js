// Greggy service worker: always tries the newest app files first, falls back to the saved copy offline.
const V='gymlog-v29';
const CORE=['./','index.html','styles.css','app.js','data.js','body.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
const LIB='https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all([...CORE.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>r.ok&&c.put(u,r))),c.add(LIB).catch(()=>{})])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  const mine=u.origin===location.origin,lib=u.hostname==='cdnjs.cloudflare.com'||u.hostname==='cdn.jsdelivr.net'||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(!mine&&!lib)return; // YouTube and others go straight to the network
  if(lib){e.respondWith(caches.open(V).then(async c=>(await c.match(e.request))||fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r})));return}
  const isImg=/\.(jpg|png|svg)$/.test(u.pathname)&&u.pathname.includes('/form/');
  if(isImg){e.respondWith(caches.open(V).then(async c=>(await c.match(e.request))||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r})));return}
  // App files: network first (skipping the browser's 10-minute cache), saved copy if offline or slow.
  e.respondWith(caches.open(V).then(async c=>{
    const key=e.request.mode==='navigate'?'./':e.request;
    const net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(key,r.clone());return r});
    const slow=new Promise(res=>setTimeout(res,4000));
    try{const r=await Promise.race([net,slow.then(async()=>(await c.match(key))||net)]);return r}
    catch(x){return (await c.match(key))||Response.error()}
  }));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws)if('focus' in w)return w.focus();return clients.openWindow('./')}))});
