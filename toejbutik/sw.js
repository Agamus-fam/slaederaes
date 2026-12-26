// Gemmer spillet på telefonen, så det kan spilles uden net. Ny udgave hentes i baggrunden og bruges næste gang.
const C='toejbutik-e2bfcb8780da',F=["./", "app.webmanifest", "ikon-180.png", "ikon-192.png", "ikon-512.png", "lib/environments/RoomEnvironment.js", "lib/geometries/RoundedBoxGeometry.js", "lib/outfit.woff2", "lib/three.core.min.js", "lib/three.module.min.js", "lib/utils/BufferGeometryUtils.js"];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'no-cache'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('toejbutik-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
