/* App-like speed: the 3D engine, the VR layer, every world module, the vendored three.js, the skies and the key textures are
   precached on the first visit (versioned: bump V to ship a new set), then served instantly and refreshed in the background.
   Models, images and audio are cached on first use. Pages (navigations) always check the network first. Oct 2026. */
const V = 'v165';
const CORE = [
  '/vendor/three/three.module.min.js', '/vendor/three/jsm/webxr/VRButton.js', '/vendor/three/jsm/loaders/GLTFLoader.js', '/vendor/three/jsm/loaders/RGBELoader.js',
  '/vendor/three/jsm/postprocessing/EffectComposer.js', '/vendor/three/jsm/postprocessing/RenderPass.js', '/vendor/three/jsm/postprocessing/ShaderPass.js', '/vendor/three/jsm/postprocessing/UnrealBloomPass.js', '/vendor/three/jsm/postprocessing/OutputPass.js', '/vendor/three/jsm/postprocessing/Pass.js', '/vendor/three/jsm/postprocessing/MaskPass.js',
  '/js/aou-engine.js', '/js/aou-xr.js', '/js/aou-screen.js', '/js/aou-sawcut.js', '/js/aou-arrival2.js', '/js/aou-landings.js', '/js/aou-go.js', '/js/aou-icons.js', '/js/aou-icons2.js', '/js/aou-guide.js', '/js/aou-lifevr.js', '/js/aou-terrain.js', '/js/aou-world.js', '/js/aou-life.js', '/js/aou-lumi.js', '/js/aou-social.js', '/js/aou-estate.js', '/js/aou-plus.js', '/js/aou-build.js', '/js/aou-homekit.js', '/js/aou-conf.js', '/js/aou-sso.js', '/js/aou-config.js', '/js/aou-push.js',
  '/js/aou-balloons.js', '/js/aou-blocks.js', '/js/aou-coaster.js', '/js/aou-family.js', '/js/aou-fire.js', '/js/aou-garden.js', '/js/aou-house.js', '/js/aou-hub.js', '/js/aou-jamoke.js', '/js/aou-kit.js', '/js/aou-lakes.js', '/js/aou-lifetools.js', '/js/aou-plants.js', '/js/aou-ski2.js', '/js/aou-sky.js', '/js/aou-streets.js', '/js/aou-studio.js', '/js/aou-truck.js', '/js/aou-unity.js', '/js/aou-voice.js', '/js/aou-work.js', '/js/aou-orbit3d.js', '/js/aou-party.js',
  '/textures/sky-day-2k.jpg', '/textures/sky-day-1k.hdr', '/textures/sky-sunset-2k.jpg', '/textures/sky-citrus-2k.jpg', '/images/realistic-night-sky-moon-stars-360.avif',
  '/textures/grass.jpg', '/textures/grass-n.jpg', '/textures/asphalt.jpg', '/textures/asphalt-n.jpg', '/textures/concrete.jpg', '/textures/stone.jpg', '/textures/wood.jpg', '/textures/sand.jpg', '/textures/snow.jpg', '/textures/dirt.jpg',
  '/images/allofus-lockup.png', '/images/allofus-mark.svg', '/images/sky.jpg',
];
/* v33: activate at once (push sign-up waits for an active worker); the 3D-world files are precached afterwards in the background */
const precache = async () => { try { const c = await caches.open(V + '-core'); for (const u of CORE) { try { if (await c.match(u)) continue; const r = await fetch(u, { cache: 'no-cache' }); if (r && r.ok) await c.put(u, r); } catch (err) { } } } catch (err) { } };
/* v163: a small offline page for when a page cannot load (installed app with no signal). Stored at install time in its own cache; a failure here never blocks the install. */
const OFFLINE_URL = '/offline/';
const OFFLINE = [OFFLINE_URL, '/images/allofus-emblem.svg', '/images/icons/favicon-32.png'];
const OFFLINE_SET = new Set(OFFLINE.slice(1));
const precacheOffline = async () => { try { const c = await caches.open(V + '-offline'); await Promise.all(OFFLINE.map(async (u) => { try { const r = await fetch(u, { cache: 'no-cache' }); if (r && r.ok) await c.put(u, r); } catch (err) { } })); } catch (err) { } };
const offlinePage = async () => { try { const hit = await caches.match(OFFLINE_URL, { cacheName: V + '-offline' }); if (hit) return hit; } catch (err) { } return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font:16px system-ui,sans-serif;background:#fbf8f2;color:#1b1f3b;text-align:center;padding:40px 16px"><h1>You are offline</h1><p>Check your connection, then try again.</p><button onclick="location.reload()" style="font:700 16px system-ui;padding:12px 20px;border:2px solid #1b1f3b;border-radius:6px;background:#fff;color:#1b1f3b">Try again</button></body>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }); };
self.addEventListener('install', (e) => { e.waitUntil(precacheOffline().then(() => self.skipWaiting())); });
/* v163: the worker is now registered on every page (installable app), so the 3D-world set (about 7.5 MB) is fetched only for people who use the world:
   at activation when a /world/ tab is open, or the first time a world file is requested. Feed-only visitors on phones are spared the download. */
let precacheStarted = false;
const WORLD_TRIGGER = new Set(['/vendor/three/three.module.min.js', '/js/aou-engine.js']); /* files only the 3D world loads */
const precacheOnce = () => { if (precacheStarted) return Promise.resolve(); precacheStarted = true; return precache(); };
const precacheIfWorld = async () => { try { const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); if (all.some((c) => { try { return new URL(c.url).pathname.startsWith('/world/'); } catch (err) { return false; } })) await precacheOnce(); } catch (err) { } };
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(V)).map((k) => caches.delete(k)))).then(() => self.clients.claim())); precacheIfWorld(); });
const cacheFirst = async (req, name) => { const c = await caches.open(name); const hit = await c.match(req); if (hit) return hit; const res = await fetch(req); if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; };
const networkFirst = async (req, name) => { const c = await caches.open(name); try { const res = await fetch(req); if (res && res.ok) c.put(req, res.clone()); return res; } catch (e) { const hit = await c.match(req); if (hit) return hit; throw e; } };
/* precached core: answer from the cache at once, refresh it in the background so the next visit has the newest build */
const swr = async (req, name) => { const c = await caches.open(name); const hit = await c.match(req); const net = fetch(req).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => null); if (hit) return hit; const res = await net; if (res) return res; throw new Error('offline'); };
const CORE_SET = new Set(CORE);
self.addEventListener('fetch', (e) => { const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url);
  /* v163: pages stay network-first (newest build always wins); only when the network fails and no copy of that page is cached, show /offline/ */
  if (r.mode === 'navigate' && u.origin === location.origin) { e.respondWith(networkFirst(r, V + '-code').catch(() => offlinePage())); return; }
  if (u.origin === location.origin && OFFLINE_SET.has(u.pathname)) { e.respondWith(caches.match(r, { cacheName: V + '-offline' }).then((hit) => hit || fetch(r)).catch(() => fetch(r))); return; }
  if (u.origin === location.origin && CORE_SET.has(u.pathname)) { if (!precacheStarted && WORLD_TRIGGER.has(u.pathname)) { try { e.waitUntil(precacheOnce()); } catch (err) { precacheOnce(); } } e.respondWith(swr(r, V + '-core')); return; }
  if (u.origin === location.origin && /^\/vendor\/three\//.test(u.pathname)) { e.respondWith(cacheFirst(r, V + '-core')); return; }
  if (u.origin === location.origin && /\.(glb|gltf|avif|webp|png|jpe?g|svg|woff2?|mp3|hdr)$/i.test(u.pathname)) { e.respondWith(cacheFirst(r, V + '-media')); return; }
  if (u.hostname === 'cdn.jsdelivr.net' && /@supabase\/supabase-js/.test(u.pathname)) { e.respondWith(swr(r, V + '-cdn')); return; }
  if (u.origin === location.origin && (/\.(js|json|css)$/i.test(u.pathname) || r.mode === 'navigate')) { e.respondWith(networkFirst(r, V + '-code')); return; }
});
/* v20: tapping an allofus.one notification (a tag, comment, reaction or connection request) opens it */
self.addEventListener('notificationclick', (e) => { e.notification.close(); let url = (e.notification.data && e.notification.data.url) || '/?v=notif'; try { const nu = new URL(url, self.location.origin); url = nu.origin === self.location.origin ? nu.href : '/?v=notif'; } catch (err) { url = '/?v=notif'; } e.waitUntil((async () => { const all = await clients.matchAll({ type: 'window', includeUncontrolled: true }); const w = all.find(c => c.url.startsWith(self.location.origin)); if (w) { await w.focus(); try { await w.navigate(url); } catch (err) { } return; } await clients.openWindow(url); })()); });
/* v21: Web Push. The sender (_push/send.mjs) posts { title, body, url, tag }; show it and open the right page on tap. */
self.addEventListener('push', (e) => { let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'allofus.one', body: e.data ? e.data.text() : '' }; } const title = d.title || 'allofus.one'; e.waitUntil(self.registration.showNotification(title, { body: d.body || '', icon: '/images/favicon-192.png', badge: '/images/social/allofus-icon-128.png', tag: d.tag || ('aou-' + Date.now()), renotify: false, data: { url: d.url || '/?v=notif' } })); });
