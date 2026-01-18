import { useState, useEffect } from 'react';

/**
 * A custom hook to fetch and manage user notifications.
 * @returns {{notifications: Array, notificationCount: number, markAsRead: Function}} - Notifications state and functions.
 */
export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    // Simulate fetching notifications
    const fetchNotifications = async () => {
      await new Promise(resolve => setTimeout(resolve, 500));
      const fakeNotifications = [
        { id: '1', text: 'New video from Channel A', read: false },
        { id: '2', text: 'Your video has 1000 views!', read: false },
        { id: '3', text: 'Channel B uploaded a new video', read: true },
      ];
      setNotifications(fakeNotifications);
      setNotificationCount(fakeNotifications.filter(n => !n.read).length);
    };
    fetchNotifications();
  }, []);

  const markAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setNotificationCount(0);
  };

  return { notifications, notificationCount, markAsRead };
}
