import { useEffect, useRef, useState } from 'react';
import supportChat from '../services/supportChatService';

export default function useSupportMessages({ userId = null, interval = 3000 } = {}) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const pollingRef = useRef(null);
  const fetchingRef = useRef(false);

  const load = async () => {
    if (!userId && userId !== null) return; // allow null for user-side (service will ignore param)
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const res = await supportChat.getMessages({ userId });
      if (res?.success) {
        // normalize: accept res.messages or res.data etc.
        const msgs = res.messages ?? res.data ?? res.data?.messages ?? [];
        setMessages((prev) => {
          // avoid unnecessary state updates if identical length + last id
          const prevLast = prev[prev.length - 1]?._id;
          const newLast = msgs[msgs.length - 1]?._id;
          if (prev.length === msgs.length && prevLast === newLast) return prev;
          return msgs;
        });
      }
    } catch (e) {
      // ignore network errors
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    // initial load
    load();

    // start polling
    if (interval > 0) {
      pollingRef.current = setInterval(() => {
        load();
      }, interval);
    }
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const sendMessage = async (payload = {}) => {
    setSending(true);
    try {
      const res = await supportChat.sendMessage({ ...payload, userId });
      if (res?.success && res.message) {
        setMessages((prev) => [...prev, res.message]);
      } else {
        // attempt a refresh if send was successful server-side but response shape differed
        await load();
      }
      return res;
    } finally {
      setSending(false);
    }
  };

  const markMessageRead = async (id) => {
    try {
      const res = await supportChat.markMessageRead(id);
      if (res?.success) {
        setMessages((prev) => prev.map((m) => (m._id === id ? { ...m, read: true } : m)));
      }
      return res;
    } catch (e) {
      return null;
    }
  };

  return {
    messages,
    loading,
    sending,
    sendMessage,
    markMessageRead,
    refresh: load,
  };
}