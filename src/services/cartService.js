import api from './api';

const unwrap = (res) => res.data?.data ?? res.data ?? null;

const getCart = async () => {
  const res = await api.get('/cart');
  const data = unwrap(res);
  const items = Array.isArray(data) ? data : data?.items ?? [];
  return { success: true, data: items };
};

const addToCart = async (itemId, count = 1) => {
  const res = await api.post('/cart', { item: itemId, count });
  return { success: true, data: unwrap(res) };
};

const updateCartItem = async (cartItemId, count) => {
  const res = await api.put(`/cart/${cartItemId}`, { count });
  return { success: true, data: unwrap(res) };
};

const removeFromCart = async (cartItemId) => {
  const res = await api.delete(`/cart/${cartItemId}`);
  return { success: true, data: unwrap(res) };
};

const getCartItemCount = async () => {
  const { data } = await getCart();
  return data.reduce((sum, entry) => sum + (entry.count ?? entry.quantity ?? 0), 0);
};

export default {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  getCartItemCount,
};