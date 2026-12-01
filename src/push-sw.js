
self.addEventListener('push', (event) => {
  let data = {};

  if (event.data) {
    const message = event.data.text();

    try {
      data = JSON.parse(message);
    } catch {
      data = {
        title: 'TedBus',
        body: message
      };
    }
  }

  event.waitUntil(
    self.registration.showNotification(
      data.title || 'TedBus',
      {
        body: data.body || ''
      }
    )
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    clients.openWindow('/notifications')
  );
});
