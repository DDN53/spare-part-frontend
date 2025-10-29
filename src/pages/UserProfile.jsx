import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import pointsService from '../services/pointsService';
import referralService from '../services/referralService';
import AddRefCode from '../components/AddRefCode';
import Toast from '../components/Toast';
import ConfirmationBox from '../components/ConfirmationBox';
import '../styles/UserProfile.css';

const UserProfile = () => {
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    phoneCode: '',
    phoneNumber: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('profile');
  const navigate = useNavigate();

  // Points / referral UI state
  const [pointsLoading, setPointsLoading] = useState(false);
  const [pointsEntries, setPointsEntries] = useState([]);
  const [pointsTotal, setPointsTotal] = useState(0);
  const [orderPoints, setOrderPoints] = useState(0);
  const [referralPoints, setReferralPoints] = useState(0);

  const [referral, setReferral] = useState(null);
  const [referredUsers, setReferredUsers] = useState([]);
  const [referralLoading, setReferralLoading] = useState(false);

  // show modal to create referral code
  const [showAddRefModal, setShowAddRefModal] = useState(false);

  const [showProfileConfirm, setShowProfileConfirm] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const navTimeoutRef = useRef(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const currentUser = authService.getCurrentUser();
      if (currentUser) {
        // parse phone into code + number if possible
        let phoneCode = '';
        let phoneNumber = '';
        if (currentUser.phone) {
          const raw = String(currentUser.phone).trim();
          if (raw.includes('-')) {
            const parts = raw.split('-');
            const codePart = (parts[0] || '').replace(/[^\d+]/g, '');
            phoneCode = codePart.replace('+', '');
            phoneNumber = parts.slice(1).join('-').replace(/[^\d]/g, '');
          } else {
            const digits = raw.replace(/[^\d]/g, '');
            const m = digits.match(/^(\d{1,3})(\d{6,})$/);
            if (m) {
              phoneCode = m[1];
              phoneNumber = m[2];
            } else {
              phoneCode = digits.length > 9 ? digits.slice(0, digits.length - 9) : '';
              phoneNumber = digits.slice(-9) || digits;
            }
          }
        }

        setUser(currentUser);
        setFormData({
          firstName: currentUser.firstName || '',
          lastName: currentUser.lastName || '',
          email: currentUser.email || '',
          phoneCode,
          phoneNumber,
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });

        setPointsTotal(currentUser.points ?? 0);
        // ensure points/referral are loaded before hiding page skeleton
        try {
          await loadPointsAndReferral(currentUser._id);
        } catch (e) {
          // ignore - loadPointsAndReferral handles its own errors
        }
      }
      setLoading(false);
    })();
  }, []);

  // listen for referral-changed event (also triggered by AddRefCode)
  useEffect(() => {
    if (!user?._id) return;
    const handler = () => loadPointsAndReferral(user._id);
    window.addEventListener('referral-changed', handler);
    return () => window.removeEventListener('referral-changed', handler);
  }, [user?._id]);

  const loadPointsAndReferral = async (userId) => {
    if (!userId) return;
    setPointsLoading(true);
    setReferralLoading(true);

    try {
      // Refresh user from server to get latest points value
      try {
        const meRes = await authService.me();
        // authService.me() may return different shapes: { success, user }, { data }, or user object
        const serverUser = meRes?.user ?? meRes?.data ?? meRes;
        if (serverUser && serverUser._id) {
          setUser(serverUser);
          setPointsTotal(serverUser.points ?? 0);
        }
      } catch (e) {
        setToast({ open: true, message: 'Failed to refresh user data', type: 'error' });
        // Use local user points as fallback
        setPointsTotal(user?.points ?? 0);
      }

      // load points ledger (recent entries)
      try {
        const pts = await pointsService.getMyPoints({ page: 1, limit: 50 });
        if (pts.success) {
          setPointsEntries(pts.entries || []);
          // Use server-returned total points if available, otherwise use refreshed user points
          setPointsTotal(pts.totalPoints ?? (user?.points ?? 0));
          
          // compute breakdown by source
          const orderPts = (pts.entries || [])
            .filter((e) => e.source === 'order')
            .reduce((s, e) => s + (Number(e.points) || 0), 0);
          const refPts = (pts.entries || [])
            .filter((e) => e.source === 'referral')
            .reduce((s, e) => s + (Number(e.points) || 0), 0);
          setOrderPoints(orderPts);
          setReferralPoints(refPts);
        }
      } catch (e) {
        setToast({ open: true, message: 'Failed to load points ledger', type: 'error' });
        setPointsEntries([]);
        setOrderPoints(0);
        setReferralPoints(0);
      }

      // load referral doc & referred users
      try {
        const refRes = await referralService.getReferralByUserId(userId);
        if (refRes.success && refRes.referral) {
          setReferral(refRes.referral);
        } else {
          setReferral(null);
        }
      } catch (e) {
        setToast({ open: true, message: 'Failed to load referral info', type: 'error' });
        setReferral(null);
      }

      try {
        const referredRes = await referralService.getReferredUsers(userId);
        if (referredRes.success) {
          setReferredUsers(referredRes.referred || []);
        } else {
          setReferredUsers([]);
        }
      } catch (e) {
        setToast({ open: true, message: 'Failed to load referred users', type: 'error' });
        setReferredUsers([]);
      }
    } finally {
      setPointsLoading(false);
      setReferralLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    // prevent non-digits in phone fields
    if ((name === 'phoneCode' || name === 'phoneNumber') && value && !/^\d*$/.test(value)) {
      return;
    }
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear errors when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateProfileForm = () => {
    const newErrors = {};
    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.email.trim()) {
      setToast({ open: true, message: 'Email is required', type: 'error' });
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setToast({ open: true, message: 'Email is invalid', type: 'error' });
    }
    // validate phone (optional) - if any of code or number provided require both
    if (formData.phoneCode || formData.phoneNumber) {
      if (!formData.phoneCode) newErrors.phoneCode = 'Country code required';
      if (!formData.phoneNumber) newErrors.phoneNumber = 'Phone number required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePasswordForm = () => {
    const newErrors = {};
    if (!formData.currentPassword) newErrors.currentPassword = 'Current password is required';
    if (!formData.newPassword) newErrors.newPassword = 'New password is required';
    else if (formData.newPassword.length < 6) newErrors.newPassword = 'Password must be at least 6 characters';
    if (formData.newPassword !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      const firstMsg = newErrors.currentPassword || newErrors.newPassword || newErrors.confirmPassword;
      setToast({ open: true, message: firstMsg, type: 'error' });
      return false;
    }
    return true;
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!validatePasswordForm()) return;
    setShowPasswordConfirm(true);
  };

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    if (!validateProfileForm()) return;
    setShowProfileConfirm(true);
  };

  const performProfileUpdate = async () => {
     setLoading(true);
     try {
       // combine phone fields into format: +{code}-{number}
       let phone = undefined;
       if (formData.phoneCode || formData.phoneNumber) {
         const code = String(formData.phoneCode || '').replace(/[^\d]/g, '');
         const number = String(formData.phoneNumber || '').replace(/[^\d]/g, '');
         if (code && number) {
           phone = `+${code}-${number}`;
         }
       }
       const payload = {
         firstName: formData.firstName,
         lastName: formData.lastName,
         email: formData.email
       };
       if (phone !== undefined) payload.phone = phone;
       const result = await authService.updateProfile(payload);
       if (result.success) {
         setUser(result.user);
         // Update form fields in case backend normalized phone (expecting +code-number)
         let phoneCode = formData.phoneCode;
         let phoneNumber = formData.phoneNumber;
         if (result.user?.phone) {
           const raw = String(result.user.phone).trim();
           if (raw.includes('-')) {
             const parts = raw.split('-');
             const codePart = (parts[0] || '').replace(/[^\d+]/g, '');
             phoneCode = codePart.replace('+', '');
             phoneNumber = parts.slice(1).join('-').replace(/[^\d]/g, '');
           } else {
             const digits = raw.replace(/[^\d]/g, '');
             const m = digits.match(/^(\d{1,3})(\d{6,})$/);
             if (m) {
               phoneCode = m[1];
               phoneNumber = m[2];
             } else {
               phoneCode = digits.length > 9 ? digits.slice(0, digits.length - 9) : phoneCode;
               phoneNumber = digits.slice(-9) || phoneNumber;
             }
           }
         }
         setFormData(prev => ({
           ...prev,
           phoneCode,
           phoneNumber
         }));
         setToast({ open: true, message: 'Profile updated successfully!', type: 'success' });
         setTimeout(() => setSuccess(''), 3000);
       } else {
         setToast({ open: true, message: result.message || 'Error updating profile', type: 'error' });
       }
     } catch (error) {
       setToast({ open: true, message: 'Network error. Please try again.', type: 'error' });
     }
     setLoading(false);
  };

  const performPasswordUpdate = async () => {
     setLoading(true);
     try {
       const result = await authService.changePassword(
         formData.currentPassword,
         formData.newPassword
       );
       if (result.success) {
         setFormData(prev => ({
           ...prev,
           currentPassword: '',
           newPassword: '',
           confirmPassword: ''
         }));
         setToast({ open: true, message: 'Password updated successfully!', type: 'success' });
         setTimeout(() => setToast({ open: false }), 3000);
       } else {
         setToast({ open: true, message: result.message || 'Error updating password', type: 'error' });
       }
     } catch (error) {
       setToast({ open: true, message: 'Network error. Please try again.', type: 'error' });
     }
     setLoading(false);
  };

  if (loading) {
    return (
      <div className="container">
        <div className="page-header">
          <h1>Account Settings</h1>
          <p>Manage your account information and preferences</p>
        </div>

        <div className="profile-content profile-skel">
          <aside className="profile-sidebar profile-sidebar-skel">
            <div className="skeleton sk-avatar-circle skeleton--circle" />
            <div className="skeleton sk-avatar-name" />
            <div className="skeleton sk-avatar-email" />
            <nav className="profile-nav">
              <div className="skeleton sk-nav-item" />
              <div className="skeleton sk-nav-item" />
              <div className="skeleton sk-nav-item" />
              <div className="skeleton sk-nav-item" />
            </nav>
          </aside>

          <main className="profile-main profile-main-skel">
            <div className="skeleton sk-section-h" />
            <div className="form-skel">
              <div className="skeleton sk-form-row" />
              <div className="skeleton sk-form-row" />
              <div className="skeleton sk-form-row" />
              <div className="skeleton sk-btn-wide" />
            </div>

            <section className="points-tab points-tab-skel">
              <div className="skeleton sk-points-total" />
              <div className="points-cards">
                <div className="skeleton sk-stat-card" />
                <div className="skeleton sk-stat-card" />
                <div className="skeleton sk-stat-card" />
              </div>
            </section>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container">
        <div className="page-header">
          <h1>Account Settings</h1>
          <p>Manage your account information and preferences</p>
        </div>

        <div className="profile-content">
          <div className="profile-sidebar">
            <div className="profile-avatar">
              <div className="avatar-circle">
                {user.firstName?.[0]}{user.lastName?.[0]}
              </div>
              <h3>{user.firstName} {user.lastName}</h3>
              <p>{user.email}</p>
            </div>

            <nav className="profile-nav">
              <button 
                className={`payment-method ${activeTab === 'profile' ? 'selected' : ''}`}
                onClick={() => setActiveTab('profile')}
              >
                Profile Information
              </button>
              <button 
                className={`payment-method ${activeTab === 'points' ? 'selected' : ''}`}
                onClick={() => {
                  setActiveTab('points');
                  // reload when user opens points tab
                  loadPointsAndReferral(user?._id);
                }}
              >
                Points & Referrals ✨
              </button>
              <button 
                className={`payment-method ${activeTab === 'password' ? 'selected' : ''}`}
                onClick={() => setActiveTab('password')}
              >
                Change Password
              </button>
              <button 
                className={`payment-method ${activeTab === 'orders' ? 'selected' : ''}`}
                onClick={() => navigate('/orders')}
              >
                Order History
              </button>
            </nav>
          </div>

          <div className="profile-main">
            {success && (
              <div className="alert alert-success">{success}</div>
            )}

            {errors.general && (
              <div className="alert alert-danger">{errors.general}</div>
            )}

            {activeTab === 'profile' && (
              <div className="profile-tab">
                <h2>Profile Information</h2>
                <form onSubmit={handleProfileSubmit}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input
                        type="text"
                        name="firstName"
                        className={`form-control ${errors.firstName ? 'is-invalid' : ''}`}
                        value={formData.firstName}
                        onChange={handleChange}
                      />
                      {errors.firstName && (
                        <div className="invalid-feedback">{errors.firstName}</div>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        name="lastName"
                        className={`form-control ${errors.lastName ? 'is-invalid' : ''}`}
                        value={formData.lastName}
                        onChange={handleChange}
                      />
                      {errors.lastName && (
                        <div className="invalid-feedback">{errors.lastName}</div>
                      )}
                    </div>
                  </div>

                  {/* <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      disabled={true}
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      value={formData.email}
                      onChange={handleChange}
                    />
                    {errors.email && (
                      <div className="invalid-feedback">{errors.email}</div>
                    )}
                  </div> */}

                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <div className="phone-row">
                      <input
                        type="text"
                        name="phoneCode"
                        className={`form-control phone-code ${errors.phoneCode ? 'is-invalid' : ''}`}
                        placeholder="Code (e.g. 94)"
                        value={formData.phoneCode}
                        onChange={handleChange}
                        maxLength={4}
                      />
                      <input
                        type="text"
                        name="phoneNumber"
                        className={`form-control phone-number ${errors.phoneNumber ? 'is-invalid' : ''}`}
                        placeholder="Number (e.g. 712345678)"
                        value={formData.phoneNumber}
                        onChange={handleChange}
                        maxLength={15}
                      />
                    </div>
                    {errors.phoneCode && (
                      <div className="invalid-feedback">{errors.phoneCode}</div>
                    )}
                    {errors.phoneNumber && (
                      <div className="invalid-feedback">{errors.phoneNumber}</div>
                    )}
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={loading}
                  >
                    {loading ? 'Updating...' : 'Update Profile'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'points' && (
              <div className="points-tab">
                <h2>Your Points</h2>

                <div className="alert mb-1">
                  <strong>Total points:</strong>{' '}
                  {pointsLoading ? 'Loading…' : (Number(pointsTotal || 0)).toLocaleString()}
                </div>

                <div className="profile-main-card">
                  <div className="stat-cards">
                    <div className="stat-card">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Points from orders</div>
                      <div style={{ fontSize: 18, fontWeight: 700 }}>
                        {pointsLoading ? '…' : orderPoints.toLocaleString()}
                      </div>
                    </div>
                    <div className="stat-card">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Points from referrals</div>
                      <div style={{ fontSize: 18, fontWeight: 700 }}>
                        {pointsLoading ? '…' : referralPoints.toLocaleString()}
                      </div>
                    </div>
                    <div className="stat-card">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Referral code</div>
                      <div style={{ fontSize: 16, fontWeight: 700 }}>
                        {referralLoading ? '…' : (referral?.code || '—')}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
                        Referred: {referralLoading ? '…' : referredUsers.length}
                      </div>

                      {/* Show create button when no referral code exists */}
                      {!referralLoading && !referral?.code && (
                        <div className="mt-2">
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => setShowAddRefModal(true)}
                          >
                            Create code
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <section className="points-activity" style={{ marginBottom: '1rem' }}>
                  <h4>Recent points activity</h4>
                  {pointsLoading ? (
                    <div>Loading…</div>
                  ) : (
                    <>
                      {pointsEntries.length === 0 ? (
                        <div>No points activity yet.</div>
                      ) : (
                        <div className="points-cards">
                          {pointsEntries.map((e) => (
                            <div key={e._id} className={`point-card ${e.source || ''}`}>
                              <div className="pc-top">
                                <div className="pc-date">{new Date(e.createdAt).toLocaleDateString()}</div>
                                <div className="pc-source">{e.source}</div>
                              </div>
                              <div className="pc-body">
                                <div className="pc-amount">${Number(e.amount || 0).toFixed(2)}</div>
                                <div className="pc-points">+{Number(e.points || 0).toLocaleString()}</div>
                              </div>
                              {e.note && <div className="pc-note">{e.note}</div>}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </section>

                {/* <section>
                  <h4>Referred users ({referredUsers.length})</h4>
                  {referralLoading ? (
                    <div>Loading…</div>
                  ) : (
                    <>
                      {referredUsers.length === 0 ? (
                        <div>No referred users yet. Share your referral code to earn points when they make purchases!</div>
                      ) : (
                        <ul className="referred-list">
                          {referredUsers.map((ru) => (
                            <li key={ru._id} className="referred-user-row">
                              <strong>{ru.firstName} {ru.lastName}</strong>
                              <div className="muted small">{ru.email}</div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </section> */}
              </div>
            )}

            {activeTab === 'password' && (
              <div className="password-tab">
                <h2>Change Password</h2>
                <form onSubmit={handlePasswordSubmit}>
                  <div className="form-group">
                    <label className="form-label">Current Password</label>
                    <input
                      type="password"
                      name="currentPassword"
                      className={`form-control ${errors.currentPassword ? 'is-invalid' : ''}`}
                      value={formData.currentPassword}
                      onChange={handleChange}
                    />
                    {errors.currentPassword && (
                      <div className="invalid-feedback">{errors.currentPassword}</div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input
                      type="password"
                      name="newPassword"
                      className={`form-control ${errors.newPassword ? 'is-invalid' : ''}`}
                      value={formData.newPassword}
                      onChange={handleChange}
                    />
                    {errors.newPassword && (
                      <div className="invalid-feedback">{errors.newPassword}</div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Confirm New Password</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                      value={formData.confirmPassword}
                      onChange={handleChange}
                    />
                    {errors.confirmPassword && (
                      <div className="invalid-feedback">{errors.confirmPassword}</div>
                    )}
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={loading}
                  >
                    {loading ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="orders-tab">
                <h2>Order History</h2>
                <p>Your order history will be displayed here.</p>
              </div>
            )}
          </div>
        </div>

        {/* AddRefCode modal */}
        {showAddRefModal && (
          <AddRefCode
            onClose={() => setShowAddRefModal(false)}
            onCreated={(newReferral) => {
              if (newReferral) {
                setReferral(newReferral);
                // refresh counts/points
                loadPointsAndReferral(user?._id);
              }
              setShowAddRefModal(false);
            }}
          />
        )}
      </div>

      <Toast
        open={toast.open}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />

      <ConfirmationBox
        open={showProfileConfirm}
        title="Save profile changes?"
        message="Are you sure you want to update your profile details?"
        confirmText="Yes, update profile"
        cancelText="Cancel"
        onConfirm={() => {
          setShowProfileConfirm(false);
          performProfileUpdate();
        }}
        onCancel={() => setShowProfileConfirm(false)}
        loading={loading}
      />

      <ConfirmationBox
        open={showPasswordConfirm}
        title="Change password?"
        message="Are you sure you want to change your password?"
        confirmText="Yes, change password"
        cancelText="Keep current password"
        onConfirm={() => {
          setShowPasswordConfirm(false);
          performPasswordUpdate();
        }}
        onCancel={() => setShowPasswordConfirm(false)}
        loading={loading}
        danger={true}
      />
    </div>
  );
};

export default UserProfile;