/*
 * Service worker Agenda Pimpinan.
 * - Aset build (/build, /icons, /images) disimpan di cache agar aplikasi cepat dibuka.
 * - Halaman & data selalu diambil dari server (agenda harus terbaru); bila offline,
 *   tampil pesan sederhana.
 * - Menerima push notification (pengingat pagi untuk TU).
 */
const CACHE = 'agenda-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
        await self.clients.claim();
    })());
});

const OFFLINE_HTML = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Offline · Agenda Pimpinan</title><body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f8fafc;color:#0f172a">
<div style="text-align:center;padding:24px"><h1 style="font-size:20px">Tidak ada koneksi internet</h1>
<p style="color:#64748b">Agenda pimpinan perlu koneksi agar selalu terbaru. Silakan coba lagi.</p>
<button onclick="location.reload()" style="margin-top:8px;padding:10px 18px;border:0;border-radius:10px;background:#1d4ed8;color:#fff;font-weight:600">Coba lagi</button></div></body></html>`;

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Aset statis: cache dulu, lalu perbarui di latar.
    if (/^\/(build|icons|images)\//.test(url.pathname)) {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE);
            const hit = await cache.match(req);
            const fresh = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
            return hit || fresh;
        })());
        return;
    }

    // Navigasi halaman: selalu dari jaringan; pesan offline bila gagal.
    if (req.mode === 'navigate') {
        event.respondWith(fetch(req).catch(() => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    }
});

self.addEventListener('push', (event) => {
    let data = {};
    try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data?.text() }; }
    event.waitUntil(self.registration.showNotification(data.title || 'Agenda Pimpinan', {
        body: data.body || '',
        icon: '/icons/icon-192.png?v=3',
        badge: '/icons/icon-192.png?v=3',
        tag: data.tag || 'agenda',
        renotify: true,
        data: { url: data.url || '/dashboard' },
    }));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const target = new URL(event.notification.data?.url || '/dashboard', self.location.origin).href;
    event.waitUntil((async () => {
        const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const same = wins.find((w) => w.url.startsWith(self.location.origin));
        if (same) { await same.focus(); return same.navigate(target); }
        return self.clients.openWindow(target);
    })());
});
