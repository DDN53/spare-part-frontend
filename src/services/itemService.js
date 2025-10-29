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

export default { getItems, getFeaturedItems, getItemById };