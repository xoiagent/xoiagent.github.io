// Phần chạy nền của trang chat trên điện thoại.
//   1. Giữ một bản của trang để mở được cả khi mạng yếu. Có mạng thì luôn lấy bản mới nhất.
//   2. Nhận thông báo khi trang đã đóng. Trình duyệt mở khóa lời báo rồi mới đưa vào đây.
const KHO = 'chat-dien-thoai';
const TEP = ['./', 'manifest.webmanifest', 'icon-192.png', 'badge-96.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(KHO).then((c) => c.addAll(TEP.map((u) => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), goc = new URL('./', location.href).pathname, trang = [goc, goc + 'index.html'].includes(u.pathname);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !(trang || TEP.includes(u.pathname.slice(goc.length)))) return;
  e.respondWith((async () => {
    const c = await caches.open(KHO), khoa = trang ? './' : e.request;
    const san = await c.match(khoa, { ignoreSearch: true });
    const moi = fetch(trang ? new Request('./', { cache: 'no-cache' }) : e.request).then(async (r) => { if (r.ok && !r.redirected) await c.put(khoa, r.clone()); return r; });
    if (!san) return moi;
    const cham = new Promise((r) => setTimeout(() => r(san), 4000)); // GitHub trả lời chậm quá thì dùng bản đang có
    return Promise.race([moi.then((r) => (r.ok ? r : san), () => san), cham]);
  })());
});

self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* gói lạ: vẫn phải hiện một thông báo, kẻo trình duyệt cắt quyền */ }
  const so = /^[a-z2-7]{16}$/.test(d.so) ? d.so : '';
  e.waitUntil(self.registration.showNotification(String(d.t || 'Tin mới').slice(0, 120), {
    body: String(d.b || 'Mở trang chat để xem.').slice(0, 400), tag: 'chat-agent-' + so, renotify: true, icon: 'icon-192.png', badge: 'badge-96.png', lang: 'vi', data: { so },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const so = e.notification.data?.so || '';
  e.waitUntil((async () => {
    const ds = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), c = ds.find((x) => new URL(x.url).pathname === new URL('./', location.href).pathname) || ds[0];
    if (!c) return self.clients.openWindow('./' + (so ? '#mo=' + so : ''));
    await c.focus(); c.postMessage({ mo: so });
  })());
});
