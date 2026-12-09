/// <reference lib="webworker" />
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { registerRoute, setCatchHandler } from 'workbox-routing';
import { NetworkOnly } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope;

// Precache ONLY static build assets (JS, CSS, icons) and /offline.html.
// index.html, authenticated pages, and API/storage responses are intentionally excluded.
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Never cache Supabase Auth, PostgreSQL REST API, Realtime, or Private Storage signed URLs
registerRoute(
  ({ url }) =>
    url.hostname.endsWith('.supabase.co') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/storage/'),
  new NetworkOnly()
);

// Never cache HTML navigation routes for authenticated views; use NetworkOnly + offline.html fallback
registerRoute(
  ({ request }) => request.mode === 'navigate',
  new NetworkOnly()
);

setCatchHandler(async ({ request }) => {
  if (request.mode === 'navigate') {
    const offlinePage = await matchPrecache('/offline.html');
    if (offlinePage) return offlinePage;
  }
  return Response.error();
});

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
