// Shows our own page, with the contact details, when the shop cannot be reached. Everything else is
// left alone: nothing of the shop is kept, so prices and pages are never old.
// To remove it later, replace this file with: self.registration.unregister()
const connectionPage = async (status) => {
  const saved = await caches.match('/connection-problem/');
  return saved && new Response(saved.body, { status, headers: saved.headers });
};

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  // The page is asked for while this worker starts, so it costs no time.
  event.waitUntil(self.registration.navigationPreload?.enable());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  event.respondWith(
    (async () => {
      try {
        const answer = (await event.preloadResponse) || (await fetch(request));
        // The web server is up but the shop behind it is not. Our maintenance page sends Retry-After.
        const isDown =
          [502, 504].includes(answer.status) ||
          (answer.status === 503 && !answer.headers.has('Retry-After'));
        return (isDown && (await connectionPage(answer.status))) || answer;
      } catch (error) {
        const page = await connectionPage(503);
        if (page) return page;
        throw error;
      }
    })()
  );
});
