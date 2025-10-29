import api from './api';

const createCategory = async (payload) => {
  try {
    const res = await api.post('/admin/categories', payload);
    const data = res?.data?.data ?? res?.data?.category ?? res?.data;
    return { success: true, data };
  } catch (err) {
    return { success: false, message: err.response?.data?.message || err.message || 'Network error' };
  }
};

const getCategories = async () => {
  try {
    const res = await api.get('/admin/categories');
    // support multiple server shapes:
    // { data: [...] }  OR { data: { categories: [...] } } OR [...]
    let out = res?.data?.data ?? res?.data?.categories ?? res?.data;
    if (out && out.categories) out = out.categories;
    if (!Array.isArray(out)) out = Array.isArray(res?.data) ? res.data : [];
    return { success: true, data: out };
  } catch (err) {
    return { success: false, message: err.response?.data?.message || err.message || 'Network error' };
  }
};

const getCategoryById = async (id) => {
  try {
    const res = await api.get(`/admin/categories/${encodeURIComponent(id)}`);
    const data = res?.data?.data ?? res?.data;
    return { success: true, data };
  } catch (err) {
    return { success: false, message: err.response?.data?.message || err.message || 'Network error' };
  }
};

export default { createCategory, getCategories, getCategoryById };