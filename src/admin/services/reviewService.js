import api from './api';

const normalizeReview = (review) => ({
  ...review,
  rating: review.stars ?? review.rating ?? 0,
  comment: review.description ?? review.comment ?? '',
});

const getReviewsByItem = async (itemId) => {
  const res = await api.get('/reviews', { params: { item: itemId } });
  const data = res.data?.data ?? res.data ?? [];
  return { success: true, data: data.map(normalizeReview) };
};

const createReview = async (payload) => {
  const res = await api.post('/reviews', payload);
  return { success: true, data: res.data?.data ?? res.data };
};

const deleteReview = async (id) => {
  const res = await api.delete(`/reviews/${id}`);
  return { success: true, data: res.data?.data ?? res.data };
};

export default {
  getReviewsByItem,
  createReview,
  deleteReview,
};