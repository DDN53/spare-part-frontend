import api from './api'

const createReferral = async (code) => {
  try {
    const res = await api.post('/referral', { code })
    return { success: true, referral: res.data?.referral, message: res.data?.message }
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Request failed'
    return { success: false, message }
  }
}

const getReferralByUserId = async (userId) => {
  try {
    const res = await api.get(`/referral/${userId}`)
    return { success: true, referral: res.data?.referral || null }
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Request failed'
    return { success: false, message }
  }
}

const getReferredUsers = async (userId) => {
  try {
    const res = await api.get(`/referral/${userId}`)
    return { success: true, referred: res.data?.referral?.referred || [] }
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Request failed'
    return { success: false, message }
  }
}

const useReferralCode = async ({ code, userId }) => {
  try {
    const res = await api.post('/referral/use', { code, userId })
    return { success: true, referral: res.data?.referral, message: res.data?.message }
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Request failed'
    return { success: false, message }
  }
}

// Validate referral code
const validateReferralCode = async (code) => {
  try {
    const cleaned = (code || '').toString().trim().replace(/\s+/g, '').toUpperCase()
    const res = await api.get(`/referral/code/${encodeURIComponent(cleaned)}`)
    if (res?.data?.success) {
      return { success: true, referral: res.data.referral }
    }
    return { success: false, message: 'Invalid code' }
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Request failed'
    return { success: false, message }
  }
}

export default {
  createReferral,
  getReferralByUserId,
  getReferredUsers,
  useReferralCode,
  validateReferralCode,
}