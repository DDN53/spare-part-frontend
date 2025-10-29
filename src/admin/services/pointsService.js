import api from './api'

const addPointsForOrder = async ({ orderId, amount, userId } = {}) => {
  try {
    // include optional userId (admin may credit other user)
    const body = { orderId, amount }
    if (userId) body.userId = userId

    const res = await api.post('/points/order', body)
    return {
      success: true,
      pointsAdded: res.data?.pointsAdded,
      totalPoints: res.data?.totalPoints,
      entry: res.data?.entry,
      message: res.data?.message,
    }
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Request failed'
    return { success: false, message }
  }
}

const addReferralPoints = async ({ referrerId, orderId, amount }) => {
  try {
    const res = await api.post('/points/referral', { referrerId, orderId, amount })
    return {
      success: true,
      pointsAdded: res.data?.pointsAdded,
      totalPoints: res.data?.totalPoints,
      entry: res.data?.entry,
      message: res.data?.message,
    }
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Request failed'
    return { success: false, message }
  }
}

const getMyPoints = async ({ page = 1, limit = 20 } = {}) => {
  try {
    const res = await api.get('/points/me', { params: { page, limit } })
    return {
      success: true,
      totalPoints: res.data?.totalPoints ?? 0,
      entries: res.data?.entries || [],
      page: res.data?.page || page,
      limit: res.data?.limit || limit,
      totalCount: res.data?.totalCount || 0,
    }
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Request failed'
    return { success: false, message }
  }
}

const getUserPoints = async (userId, { page = 1, limit = 20 } = {}) => {
  try {
    const res = await api.get(`/points/${userId}`, { params: { page, limit } })
    return {
      success: true,
      totalPoints: res.data?.totalPoints ?? 0,
      entries: res.data?.entries || [],
      page: res.data?.page || page,
      limit: res.data?.limit || limit,
      totalCount: res.data?.totalCount || 0,
    }
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Request failed'
    return { success: false, message }
  }
}

export default {
  addPointsForOrder,
  addReferralPoints,
  getMyPoints,
  getUserPoints,
}