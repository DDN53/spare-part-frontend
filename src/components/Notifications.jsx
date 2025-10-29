import React, { useEffect, useState, useRef } from 'react';
import { Check } from 'lucide-react';
import notificationService from '../services/notificationService';
import '../styles/Notifications.css';

const Notifications = ({ onUnreadChange }) => {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const mountedRef = useRef(true);

  const emitChanged = () => {
    try {
      window.dispatchEvent(new Event('notifications-changed'));
    } catch {}
  };

  const load = async () => {
    setLoading(true);
    const res = await notificationService.list({ limit: 50, skip: 0 });
    if (!mountedRef.current) return;
    if (res.success) {
      setItems(res.notifications || []);
      setUnread(res.unread || 0);
      onUnreadChange && onUnreadChange(res.unread || 0);
    }
    setLoading(false);
  };

  useEffect(() => {
    mountedRef.current = true;
    load();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const markOneRead = async (id) => {
    const res = await notificationService.markRead(id);
    if (res.success) {
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      setUnread((u) => {
        const next = Math.max(0, u - 1);
        onUnreadChange && onUnreadChange(next);
        return next;
      });
      emitChanged();
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    const res = await notificationService.markAllRead();
    setMarkingAll(false);
    if (res.success) {
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnread(0);
      onUnreadChange && onUnreadChange(0);
      emitChanged();
    }
  };

  return (
    <div className="notifications">
      <div className="notifications-header">
        <div className="title">Notifications</div>
        <button
          type="button"
          className="link-btn"
          onClick={markAllRead}
          disabled={markingAll || unread === 0}
          title="Mark all as read"
        >
          Mark all read
        </button>
      </div>

      {loading ? (
        <ul className="notifications-list notifications-skeleton" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((i) => (
            <li key={i} className="notification-item">
              <div className="dot skeleton sk-dot" />
              <div className="content">
                <div className="skeleton sk-line" />
                <div className="skeleton sk-line small" />
              </div>
            </li>
          ))}
        </ul>
      ) : items.length === 0 ? (
        <div className="notifications-empty">No notifications</div>
      ) : (
        <ul className="notifications-list">
          {items.map((n) => (
            <li key={n._id} className={`notification-item ${n.read ? '' : 'unread'}`}>
              <div className={`dot ${n.type || 'info'}`} />
              <div className="content">
                <div className="message">{n.message}</div>
              </div>
              {!n.read && (
                <button
                  type="button"
                  className="link-btn small"
                  onClick={() => markOneRead(n._id)}
                  title="Mark as read"
                  aria-label="Mark as read"
                >
                  <Check size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Notifications;