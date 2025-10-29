import api from './api';

const createCoupon = async (payload) => {
  try {
    const res = await api.post('/coupons', payload);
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
    const res = await api.get(`/coupons/${encodeURIComponent(code)}`);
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
};