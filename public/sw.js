/*
 * TalkSync service worker
 * - Makes the app installable and open instantly (cached app shell)
 * - Shows notifications on Android (phones don't allow `new Notification()`)
 *
 * Never caches API calls, uploads or sockets: only this site's own files.
 */
const CACHE = "talksync-v1";
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.method !== "GET") return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;           // API, Cloudinary, fonts…
    if (url.pathname.startsWith("/api") || url.pathname.startsWith("/socket.io")) return;

    // Pages: always try the network first so updates show up; offline → cached app
    if (req.mode === "navigate") {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    const copy = res.clone();
                    caches.open(CACHE).then((c) => c.put("/", copy));
                    return res;
                })
                .catch(() => caches.match("/"))
        );
        return;
    }

    // Built files have a hash in their name, so a cached copy is always correct
    if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/")) {
        event.respondWith(
            caches.match(req).then((hit) => hit || fetch(req).then((res) => {
                if (res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE).then((c) => c.put(req, copy));
                }
                return res;
            }))
        );
    }
});

// Tapping a notification opens (or focuses) the app
self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
            const win = wins.find((w) => "focus" in w);
            return win ? win.focus() : self.clients.openWindow("/");
        })
    );
});
