import api, { setAuthToken } from './api';

// Helper: normalize emailVerified to strict boolean
const normalizeEmailVerified = (val) => {
  return val === true || val === 'true' || val === 1 || val === '1';
};

const saveUser = (user) => {
  if (user) {
    const normalized = { ...user, emailVerified: normalizeEmailVerified(user.emailVerified) };
    localStorage.setItem('user', JSON.stringify(normalized));
  }
  else localStorage.removeItem('user');
};

const emitAuthChanged = () => {
  window.dispatchEvent(new Event('auth-changed'));
};

const normalizeAuthResponse = (data) => {
  // Accept various backend shapes
  const token = data?.token || data?.data?.token;
  let user = data?.user || data?.data?.user || data?.data || data?.profile || null;
  if (user) {
    user = { ...user, emailVerified: normalizeEmailVerified(user.emailVerified) };
  }
  const success = data?.success !== false && !!(token || user);
  return { success, token, user, message: data?.message };
};

const register = async (payload) => {
  const res = await api.post('/auth/register', payload);
  const out = normalizeAuthResponse(res.data);
  if (out.token) setAuthToken(out.token);
  if (out.user) saveUser(out.user);
  emitAuthChanged();
  return out;
};

const login = async (emailOrPayload, password) => {
  const payload =
    typeof emailOrPayload === 'string'
      ? { email: emailOrPayload, password }
      : emailOrPayload;

  const res = await api.post('/auth/login', payload);
  const out = normalizeAuthResponse(res.data);
  if (out.token) setAuthToken(out.token);
  if (out.user) saveUser(out.user);
  emitAuthChanged();
  return out;
};

const logout = async () => {
  try {
    await api.post('/auth/logout');
  } catch (error) {
    console.warn('Logout request failed:', error.message);
  }
  
  setAuthToken(null);
  saveUser(null);
  emitAuthChanged();
  return { success: true };
};

const me = async () => {
  const res = await api.get('/auth/me');
  let user = res.data?.data || res.data?.user || res.data;
  if (user) {
    user = { ...user, emailVerified: normalizeEmailVerified(user.emailVerified) };
    saveUser(user);
    emitAuthChanged();
  }
  return { success: true, user };
};

const getCurrentUser = () => {
  try {
    const raw = localStorage.getItem('user');
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed) return null;
    return { ...parsed, emailVerified: normalizeEmailVerified(parsed.emailVerified) };
  } catch {
    return null;
  }
};

const changePassword = async (oldPasswordOrPayload, maybeNewPassword) => {
  const payload =
    typeof oldPasswordOrPayload === 'object'
      ? oldPasswordOrPayload
      : { oldPassword: oldPasswordOrPayload, newPassword: maybeNewPassword };
  try {
    const res = await api.post('/auth/change-password', payload);
    // Normalize response: backend may return { message } or { success }
    return { success: res.data?.success !== false, ...(res.data || {}) };
  } catch (err) {
    // Prefer server-provided message when available
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message, error: err };
  }
};

const changeCurrency = async (currency) => {
  const res = await api.post('/auth/change-currency', { currency });
  const data = res.data || {};
  // If backend returns updated user in data.user or data.data
  const user = data?.user || data?.data || data;
  if (user) {
    saveUser(user);
    emitAuthChanged();
  }
  return { success: res.data?.success !== false, user, message: res.data?.message };
};

// Add updateProfile: try server, fallback to localStorage update so UI refreshes even if backend endpoint missing.
const updateProfile = async (payload) => {
  try {
    // try a sensible endpoint; some backends use /auth/update or /auth/profile — try /auth/update first
    const res = await api.post('/auth/update', payload).catch(() => null);
    if (res && res.data) {
      const user = res.data?.user || res.data?.data || res.data;
      if (user) {
        saveUser(user);
        emitAuthChanged();
        return { success: true, user };
      }
      return { success: res.data?.success !== false, message: res.data?.message, user: user || null };
    }
  } catch (err) {
    console.warn('updateProfile server request failed', err?.message || err);
  }

  // fallback: update local user and emit change so UI updates
  try {
    const current = getCurrentUser() || {};
    const merged = { ...current, ...payload };
    saveUser(merged);
    emitAuthChanged();
    return { success: true, user: merged, message: 'Updated locally' };
  } catch (e) {
    return { success: false, message: 'Failed to update profile' };
  }
};

const toggleDarkMode = async (value) => {
  // value optional — if provided, will set that boolean, otherwise backend flips current value
  const payload = typeof value === 'boolean' ? { darkMode: value } : {}
  const res = await api.post('/auth/dark-mode', payload)
  const data = res.data || {}
  const user = data?.user || data?.data || data
  if (user) {
    saveUser(user)
    emitAuthChanged()
  }
  return { success: res.data?.success !== false, user, message: res.data?.message }
}

export const sendEmailVerificationCode = async () => {
  try {
    const res = await api.post('/auth/send-verify-code');
    return { success: res.data?.success !== false, ...(res.data || {}) };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message };
  }
};

export const verifyEmailCode = async (code) => {
  try {
    const res = await api.post('/auth/verify-email', { code });
    const data = res.data || {};
    const user = data.user || data.data;
    if (user) {
      saveUser(user);
      emitAuthChanged();
    }
    return { success: data?.success !== false, user, message: data?.message };
  } catch (err) {
    const message = err?.response?.data?.message || err?.message || 'Network error';
    return { success: false, message };
  }
};

export default {
  register,
  login,
  logout,
  me,
  getCurrentUser,
  changePassword,
  changeCurrency,
  updateProfile,
  toggleDarkMode,
  sendEmailVerificationCode,
  verifyEmailCode
};