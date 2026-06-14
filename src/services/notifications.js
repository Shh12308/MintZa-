// src/services/notifications.js

async function updateBadge(unreadCount) {
  await Badge.set({ count: unreadCount });
}
