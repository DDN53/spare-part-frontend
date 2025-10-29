import api from './api';

const getUserActivity = async () => {
  const res = await api.get('/logs');
  return { success: true, data: res.data?.data || res.data };
};

export default { getUserActivity };