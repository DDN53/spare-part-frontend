import api from './api';

const getCategories = async () => {
  const res = await api.get('/categories');
  return { success: true, data: res.data?.data || res.data };
};

export default { getCategories };