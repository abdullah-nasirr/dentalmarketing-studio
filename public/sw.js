/* Service worker for the studio inbox only. It caches nothing; its one job is to show a
   notification when the site tells this device that a new enquiry has arrived. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  e.waitUntil(self.registration.showNotification('New enquiry', {
    body: 'Someone just sent a request through dentalmarketing.studio. Tap to open the inbox.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'dms-enquiry',
    renotify: true,
    data: { url: '/admin' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if (new URL(c.url).pathname.startsWith('/admin')) return c.focus(); }
    return self.clients.openWindow('/admin');
  }));
});
