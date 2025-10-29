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

// Admin: list all orders
const getAllOrders = async (params = {}) => {
  try {
    const res = await api.get('/admin/orders', { params });
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

// Admin: get orders for a specific user
const getOrdersForUser = async (userId) => {
  try {
    const res = await api.get('/admin/orders', { params: { userId } });
    // server returns { success: true, data: orders }
    const data = res.data?.data ?? res.data;
    return { success: true, data: Array.isArray(data) ? data : [] };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

// Admin: get single order by id
const getOrderByIdAdmin = async (id) => {
  try {
    const res = await api.get(`/admin/orders/${encodeURIComponent(id)}`);
    const data = res.data?.data ?? res.data;
    return { success: true, data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

// Admin: update order (paymentStatus and/or orderStatus)
const updateOrder = async (id, payload = {}) => {
  try {
    const res = await api.patch(`/admin/orders/${encodeURIComponent(id)}`, payload);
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
    const res = await api.get('/checkout'); // list current user's orders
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

const markPaid = async (id) => {
  try {
    const res = await api.patch(`/checkout/${encodeURIComponent(id)}/mark-paid`);
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error',
    };
  }
};

export default { createOrder, getOrders, getOrderById, getAllOrders, getOrdersForUser, getOrderByIdAdmin, updateOrder, markPaid };