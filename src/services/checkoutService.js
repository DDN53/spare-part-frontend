import api from './api';

const createOrder = async (payload = {}) => {
  try {
    const res = await api.post('/checkout', payload);
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

const getOrders = async () => {
  try {
    const res = await api.get('/checkout');
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

const getOrderById = async (id) => {
  try {
    const res = await api.get(`/checkout/${encodeURIComponent(id)}`);
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

// Cancel an order (mark paymentStatus = 'cancelled')
const cancelOrder = async (orderId) => {
  try {
    const res = await api.patch(`/checkout/${encodeURIComponent(orderId)}/cancel`);
    // backend returns { success: true, data: order }
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

// Mark order as paid
const markPaid = async (id, payload = {}) => {
  try {
    // send optional payload (e.g. { discountAmount: 10 })
    const res = await api.patch(`/checkout/${encodeURIComponent(id)}/mark-paid`, payload);
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

// Apply coupon to an order (persist coupon id)
const applyCoupon = async (orderId, couponId) => {
  try {
    const res = await api.patch(`/checkout/${encodeURIComponent(orderId)}/apply-coupon`, { couponId });
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

// Update payment method for an order
const updatePaymentMethod = async (orderId, paymentMethod) => {
  try {
    const res = await api.patch(`/checkout/${encodeURIComponent(orderId)}/payment-method`, { paymentMethod });
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

export default { createOrder, getOrders, getOrderById, cancelOrder, markPaid, applyCoupon, updatePaymentMethod };