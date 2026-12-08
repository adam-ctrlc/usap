/** Desktop/phone notifications while usap is in a background tab. */

export const notificationsSupported = () => typeof window !== "undefined" && "Notification" in window;

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!notificationsSupported()) return "denied";
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
}

/** Shows a notification only when the page is hidden: when you're looking at the chat there's nothing to tell. */
export async function notify(title: string, body: string, tag: string) {
  if (!notificationsSupported() || Notification.permission !== "granted" || !document.hidden) return;
  const options: NotificationOptions = { body, tag, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png" };
  try {
    // Phones only allow notifications through the service worker.
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) return await registration.showNotification(title, options);
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // Notifications are a nice-to-have; never let them break the chat.
  }
}
