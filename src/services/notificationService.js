import api from './api';

const list = async ({ unreadOnly = false, limit = 100, skip = 0 } = {}) => {
  try {
    const params = { limit, skip };
    if (unreadOnly) params.unreadOnly = 1;
    const res = await api.get('/notifications', { params });
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message, error: err };
  }
};

const markRead = async (id) => {
  try {
    const res = await api.post(`/notifications/${id}/read`);
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message, error: err };
  }
};

const markAllRead = async () => {
  try {
    const res = await api.post('/notifications/mark-all-read');
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message, error: err };
  }
};

// Admin: create arbitrary notification for a user
const create = async (payload) => {
  try {
    const res = await api.post('/notifications', payload);
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message, error: err };
  }
};

// Event helpers (mainly for admin tooling)
const eventReferralUsed = async ({ referrerId, newUserId, code }) => {
  try {
    const res = await api.post('/notifications/events/referral-used', { referrerId, newUserId, code });
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message, error: err };
  }
};

const eventPaymentVerified = async ({ userId, orderId }) => {
  try {
    const res = await api.post('/notifications/events/payment-verified', { userId, orderId });
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message, error: err };
  }
};

const eventOrderStatus = async ({ userId, orderId, status }) => {
  try {
    const res = await api.post('/notifications/events/order-status', { userId, orderId, status });
    return { success: true, ...(res.data || {}) };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message, error: err };
  }
};

export default {
  list,
  markRead,
  markAllRead,
  create,
  eventReferralUsed,
  eventPaymentVerified,
  eventOrderStatus,
};