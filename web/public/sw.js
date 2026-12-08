// usap service worker: makes the app installable and lets notifications open the chat.
// No offline caching: a live chat needs the network anyway.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const chat = windows.find((w) => new URL(w.url).pathname.startsWith("/chat")) ?? windows[0];
      return chat ? chat.focus() : self.clients.openWindow("/chat");
    }),
  );
});
