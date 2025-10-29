import api from './api';

const createCoupon = async (payload) => {
  try {
    const res = await api.post('/admin/coupons', payload);
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error'
    };
  }
};

const getCoupon = async (code) => {
  try {
    const res = await api.get(`/admin/coupons/${encodeURIComponent(code)}`);
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error'
    };
  }
};

// Admin: list all coupons
const getAllCoupons = async (params = {}) => {
  try {
    const res = await api.get('/admin/coupons', { params });
    const data = res.data?.data ?? res.data;
    return { success: true, data: Array.isArray(data) ? data : [] };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error'
    };
  }
};

// Admin: delete coupon
const deleteCoupon = async (id) => {
  try {
    const res = await api.delete(`/admin/coupons/${encodeURIComponent(id)}`);
    return res.data ?? { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Network error'
    };
  }
};

export default {
  createCoupon,
  getCoupon,
  getAllCoupons,
  deleteCoupon,
};