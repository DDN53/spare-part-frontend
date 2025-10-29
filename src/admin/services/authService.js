import api, { setAuthToken } from './api';

const saveUser = (user) => {
  if (user) localStorage.setItem('user', JSON.stringify(user));
  else localStorage.removeItem('user');
};

const emitAuthChanged = () => {
  window.dispatchEvent(new Event('auth-changed'));
};

const normalizeAuthResponse = (data) => {
  // Accept various backend shapes
  const token = data?.token || data?.data?.token;
  const user =
    data?.user || data?.data?.user || data?.data || data?.profile || null;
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
  const user = res.data?.data || res.data?.user || res.data;
  if (user) {
    saveUser(user);
    emitAuthChanged();
  }
  return { success: true, user };
};

const getCurrentUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const changePassword = async (oldPasswordOrPayload, maybeNewPassword) => {
  const payload =
    typeof oldPasswordOrPayload === 'object'
      ? oldPasswordOrPayload
      : { oldPassword: oldPasswordOrPayload, newPassword: maybeNewPassword };
  const res = await api.post('/auth/change-password', payload);
  return { success: true, ...(res.data || {}) };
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

export default {
  register,
  login,
  logout,
  me,
  getCurrentUser,
  changePassword,
  changeCurrency,
};