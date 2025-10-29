import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import NavBar from '../components/NavBar';
import api from '../services/api';
import checkoutService from '../services/checkoutService';
import '../styles/AllItems.css';
import '../styles/AdminOrderDetails.css';
import Toast from '../../components/Toast';
import ConfirmationBox from '../../components/ConfirmationBox';

const AdminUserDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [points, setPoints] = useState(0);
  const [pointsEntries, setPointsEntries] = useState([]);
  const [referral, setReferral] = useState(null);
  const [referredUsers, setReferredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });

  // confirmation
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const navTimeoutRef = useRef(null);
    
    useEffect(() => {
        return () => {
        if (navTimeoutRef.current) {
            clearTimeout(navTimeoutRef.current);
        }
        };
    }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [uRes, ordRes, ptsRes, refRes, refdRes] = await Promise.allSettled([
        api.get(`/admin/users/${encodeURIComponent(id)}`),
        api.get(`/admin/orders/user/${encodeURIComponent(id)}`),
        api.get(`/admin/points/${encodeURIComponent(id)}`),
        api.get(`/admin/referral/user/${encodeURIComponent(id)}`),
        api.get(`/admin/referral/referred/${encodeURIComponent(id)}`),
      ]);

      // user
      if (uRes.status === 'fulfilled') {
        const data = uRes.value?.data?.data || uRes.value?.data || null;
        setUser(data);
      } else {
        setUser(null);
      }

      // orders
      if (ordRes.status === 'fulfilled') {
        const list = ordRes.value?.data?.data || ordRes.value?.data || [];
        setOrders(Array.isArray(list) ? list : []);
      } else {
        setOrders([]);
      }

      // points
      if (ptsRes.status === 'fulfilled') {
        const d = ptsRes.value?.data || {};
        setPoints(d?.totalPoints ?? 0);
        setPointsEntries(d?.entries || []);
      } else {
        setPoints(0);
        setPointsEntries([]);
      }

      // referral doc
      if (refRes.status === 'fulfilled' && (refRes.value?.data?.success || refRes.value?.data?.referral)) {
        setReferral(refRes.value?.data?.referral || null);
      } else {
        setReferral(null);
      }

      // referred users
      if (refdRes.status === 'fulfilled') {
        const list = refdRes.value?.data?.referred || [];
        setReferredUsers(Array.isArray(list) ? list : []);
      } else {
        setReferredUsers([]);
      }
    } catch (e) {
      setToast({ open: true, message: 'Failed to load user details', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const createdAt = useMemo(() => (user?.createdAt ? new Date(user.createdAt).toLocaleString() : '—'), [user]);
  const updatedAt = useMemo(() => (user?.updatedAt ? new Date(user.updatedAt).toLocaleString() : '—'), [user]);

  const requestUpdate = async (patch) => {
    if (!user) return;
    setUpdating(true);
    try {
      const res = await api.patch(`/admin/users/${encodeURIComponent(user._id)}`, patch);
      const updated = res?.data?.data || res?.data?.user || res?.data || null;
      if (updated) setUser((prev) => ({ ...prev, ...updated }));
      setToast({ open: true, message: 'Updated successfully', type: 'success' });
    } catch (e) {
      setToast({ open: true, message: 'Update failed', type: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  const openConfirmToggle = (field, toValue) => {
    setPendingAction({ type: 'toggle', field, toValue });
    setConfirmOpen(true);
  };

  const openConfirmDelete = () => {
    setPendingAction({ type: 'delete' });
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!pendingAction) return;
    setConfirmLoading(true);
    try {
      if (pendingAction.type === 'delete') {
        await api.delete(`/admin/users/${encodeURIComponent(user._id)}`);
        setToast({ open: true, message: 'User deleted', type: 'success' });
        navTimeoutRef.current = setTimeout(() => {
            navigate('/admin/users', { replace: true });
        }, 1500);
        return;
      }

      if (pendingAction.type === 'toggle') {
        await requestUpdate({ [pendingAction.field]: pendingAction.toValue });
      }
    } catch (e) {
      setToast({ open: true, message: 'Operation failed', type: 'error' });
    } finally {
      setConfirmLoading(false);
      setConfirmOpen(false);
      setPendingAction(null);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <NavBar />
        <div className="container">
          <div className="loading-container"><div className="spinner" /></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-page">
        <NavBar />
        <div className="container">
          <div className="card">
            <div className="card-body">
              <p style={{ color: 'var(--muted)' }}>User not found.</p>
              <button className="btn" onClick={() => navigate(-1)}>Back</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Unnamed User';

  return (
    <div className="admin-page">
      <NavBar />
      <div className="container">
        <div className="page-header">
          <div className="page-header-title">
            <h1>{fullName}</h1>
            <p>User ID: <span style={{ fontFamily: 'monospace' }}>{user._id}</span></p>
          </div>
          <div className="page-header-actions">
            <button className="btn" onClick={() => navigate(-1)}>Back</button>
            <button className="btn btn-outline-primary" onClick={() => navigate(`/admin/support/${user._id}`)}>Message</button>
            <button className="btn btn-danger" onClick={openConfirmDelete}>Delete</button>
          </div>
        </div>

        <div className="card admin-items-card">
          <div className="card-body">
            <div className="admin-two-col">
              <section className="admin-col">
                <h3>Profile</h3>
                <div className="kv">
                  <div className="k">Name</div>
                  <div className="v">{fullName}</div>
                </div>
                <div className="kv">
                  <div className="k">Email</div>
                  <div className="v">{user.email || '—'}</div>
                </div>
                <div className="kv">
                  <div className="k">Phone</div>
                  <div className="v">{user.phone || '—'}</div>
                </div>
                <div className="kv">
                  <div className="k">Email Verified</div>
                  <div className="v">{user.emailVerified ? 'Yes' : 'No'}</div>
                </div>
                <div className="kv">
                  <div className="k">Created</div>
                  <div className="v">{createdAt}</div>
                </div>
                <div className="kv">
                  <div className="k">Updated</div>
                  <div className="v">{updatedAt}</div>
                </div>
              </section>

              <section className="admin-col">
                <h3>Access & Preferences</h3>
                <div className="kv">
                  <div className="k">Admin</div>
                  <div className="v">
                    <select
                      className="form-control"
                      disabled={updating}
                      value={String(!!user.isAdmin)}
                      onChange={(e) => openConfirmToggle('isAdmin', e.target.value === 'true')}
                    >
                      <option value="false">User</option>
                      <option value="true">Admin</option>
                    </select>
                  </div>
                </div>
                <div className="kv">
                  <div className="k">Banned</div>
                  <div className="v">
                    <select
                      className="form-control"
                      disabled={updating}
                      value={String(!!user.isBanned)}
                      onChange={(e) => openConfirmToggle('isBanned', e.target.value === 'true')}
                    >
                      <option value="false">No</option>
                      <option value="true">Yes</option>
                    </select>
                  </div>
                </div>
                <div className="kv">
                  <div className="k">Newsletter</div>
                  <div className="v">
                    <select
                      className="form-control"
                      disabled={updating}
                      value={String(!!user.newsletter)}
                      onChange={(e) => openConfirmToggle('newsletter', e.target.value === 'true')}
                    >
                      <option value="true">Subscribed</option>
                      <option value="false">Unsubscribed</option>
                    </select>
                  </div>
                </div>

                <div className="kv">
                  <div className="k">Points</div>
                  <div className="v" style={{ fontWeight: 700 }}>{(points || 0).toLocaleString()}</div>
                </div>
                {referral?.code && (
                  <div className="kv">
                    <div className="k">Referral Code</div>
                    <div className="v" style={{ fontFamily: 'monospace' }}>{referral.code}</div>
                  </div>
                )}
              </section>
            </div>

            <hr style={{ margin: '16px 0' }} />

            <h3>Referred Users</h3>
            <div className="admin-table-wrap">
              <table className="admin-items-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {referredUsers.map((ru) => {
                    const name = `${ru.firstName || ''} ${ru.lastName || ''}`.trim() || 'User';
                    const reg = ru.createdAt ? new Date(ru.createdAt).toLocaleDateString() : '—';
                    return (
                      <tr key={ru._id}>
                        <td>{name}</td>
                        <td>{ru.email || '—'}</td>
                        <td style={{ color: 'var(--muted)' }}>{reg}</td>
                      </tr>
                    );
                  })}
                  {referredUsers.length === 0 && (
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'center', color: 'var(--muted)', padding: 16 }}>
                        No referred users
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <hr style={{ margin: '16px 0' }} />

            <h3>Orders</h3>
            <div className="admin-table-wrap">
              <table className="admin-items-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Created</th>
                    <th>Payment</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Order</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => {
                    const created = o.createdAt ? new Date(o.createdAt).toLocaleString() : '—';
                    const total = Number(o.totalAmount ?? o.amount ?? 0).toFixed(2);
                    return (
                      <tr key={o._id}>
                        <td>#{String(o._id).slice(-6).toUpperCase()}</td>
                        <td style={{ color: 'var(--muted)', fontSize: 13 }}>{created}</td>
                        <td style={{ textTransform: 'capitalize' }}>{o.paymentMethod || '—'}</td>
                        <td style={{ fontWeight: 600 }}>${total}</td>
                        <td>
                          {(o.paymentStatus || 'pending').replace(/^\w/, (c) => c.toUpperCase())}
                        </td>
                        <td>
                          {(o.orderStatus || 'pending').replace(/^\w/, (c) => c.toUpperCase())}
                        </td>
                        <td className="actions-cell">
                          <div className="row-actions">
                            <Link to={`/admin/orders/${o._id}`} className="btn btn-secondary btn-sm">View</Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 16 }}>
                        No orders
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      </div>

      <ConfirmationBox
        open={confirmOpen}
        title={pendingAction?.type === 'delete' ? 'Delete user' : 'Confirm change'}
        message={
          pendingAction?.type === 'delete'
            ? `Delete "${fullName}"? This action cannot be undone.`
            : `Change ${pendingAction?.field} to "${String(pendingAction?.toValue)}"?`
        }
        confirmText={pendingAction?.type === 'delete' ? 'Delete' : 'Update'}
        cancelText="Cancel"
        danger={pendingAction?.type === 'delete'}
        loading={confirmLoading || updating}
        onCancel={() => { setConfirmOpen(false); setPendingAction(null); }}
        onConfirm={handleConfirm}
      />

      <Toast
        open={toast.open}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />
    </div>
  );
};

export default AdminUserDetails;