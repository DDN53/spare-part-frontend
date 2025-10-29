import api from './api';

const getItems = async (params = {}) => {
  const res = await api.get('/items', { params });
  return { success: true, data: res.data?.data || res.data };
};

const getFeaturedItems = async () => {
  const res = await api.get('/items', { params: { featured: true } });
  return { success: true, data: res.data?.data || res.data };
};

const getItemById = async (id) => {
  const res = await api.get(`/items/${id}`);
  return { success: true, data: res.data?.data || res.data };
};

// Add item (used by UpdateItem.jsx)
const createItem = async (payload) => {
  try {
    const res = await api.post('/items', payload);
    return { success: true, data: res.data?.data || res.data };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message };
  }
};

const updateItem = async (id, payload) => {
  try {
    const res = await api.put(`/items/${id}`, payload);
    return { success: true, data: res.data?.data || res.data };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message };
  }
};

const deleteItem = async (id) => {
  try {
    const res = await api.delete(`/items/${id}`);
    return { success: true, data: res.data?.data || res.data };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message };
  }
};

export default { getItems, getFeaturedItems, getItemById, createItem, updateItem, deleteItem };