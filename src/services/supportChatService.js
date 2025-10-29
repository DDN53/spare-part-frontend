import api from './api';

// Send a message. For admins, include userId to target a user's chat.
export const sendMessage = async ({ message, item, order, userId } = {}) => {
  try {
    const res = await api.post('/support-chat/message', { message, item, order, userId });
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const messageErr = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message: messageErr, error: err };
  }
};

// Get chat messages (admins can pass { userId })
export const getMessages = async (params = {}) => {
  try {
    const res = await api.get('/support-chat', { params });
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const messageErr = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message: messageErr, error: err };
  }
};

// Mark a single message as read
export const markMessageRead = async (messageId) => {
  try {
    const res = await api.post(`/support-chat/messages/${messageId}/read`);
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const messageErr = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message: messageErr, error: err };
  }
};

// Get unread message count (admins may pass userId)
export const getUnreadCount = async (userId) => {
  try {
    const params = userId ? { userId } : {};
    const res = await api.get('/support-chat/unread-count', { params });
    return { success: true, count: Number(res.data?.count ?? 0) };
  } catch (err) {
    const messageErr = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message: messageErr, error: err };
  }
};

export default {
  sendMessage,
  getMessages,
  markMessageRead,
  getUnreadCount,
};