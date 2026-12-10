// Service worker mínimo: permite instalar EKKO como app. Siempre pide la versión más nueva al servidor.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
