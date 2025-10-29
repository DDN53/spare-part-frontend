import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NavBar from '../components/NavBar';
import api from '../services/api';
import checkoutService from '../services/checkoutService';
import Toast from '../../components/Toast';
import '../styles/AllItems.css';
import '../styles/AdminDashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });

  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [o, u, it, cat, cp] = await Promise.allSettled([
          checkoutService.getAllOrders(),
          api.get('/admin/users'),
          api.get('/admin/items'),
          api.get('/admin/categories'),
          api.get('/admin/coupons'),
        ]);

        // Orders
        if (o.status === 'fulfilled') {
          const d = o.value?.data ?? o.value;
          const list = d?.data ?? d;
          setOrders(Array.isArray(list) ? list : []);
        } else setOrders([]);

        // Users
        if (u.status === 'fulfilled') {
          const d = u.value?.data;
          const list = d?.data ?? d;
          setUsers(Array.isArray(list) ? list : []);
        } else setUsers([]);

        // Items
        if (it.status === 'fulfilled') {
          const d = it.value?.data;
          const list = d?.data ?? d;
          setItems(Array.isArray(list) ? list : []);
        } else setItems([]);

        // Categories
        if (cat.status === 'fulfilled') {
          const d = cat.value?.data;
          let list = d?.data ?? d?.categories ?? d;
          if (!Array.isArray(list) && Array.isArray(d)) list = d;
          setCategories(Array.isArray(list) ? list : []);
        } else setCategories([]);

        // Coupons
        if (cp.status === 'fulfilled') {
          const d = cp.value?.data;
          const list = d?.data ?? d;
          setCoupons(Array.isArray(list) ? list : []);
        } else setCoupons([]);
      } catch (e) {
        setToast({ open: true, message: 'Failed to load dashboard data', type: 'error' });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = useMemo(() => {
    const paidSet = new Set(['paid', 'verified']);
    const now = Date.now();
    const cutoff30 = now - 30 * 24 * 60 * 60 * 1000;

    let totalRevenue = 0;
    let totalRevenue30 = 0;
    let paidCount = 0;

    let pendingPayments = 0;
    let processingOrders = 0;
    let completedOrders = 0;

    for (const o of orders) {
      const amt = Number(o.totalAmount ?? o.amount ?? 0);
      const created = o.createdAt ? new Date(o.createdAt).getTime() : 0;
      const ps = String(o.paymentStatus ?? '').toLowerCase();
      const os = String(o.orderStatus ?? '').toLowerCase();

      if (ps === 'pending') pendingPayments++;
      if (os === 'processing') processingOrders++;
      if (os === 'completed') completedOrders++;

      if (paidSet.has(ps)) {
        totalRevenue += amt;
        paidCount++;
        if (created >= cutoff30) totalRevenue30 += amt;
      }
    }

    const avgOrder = paidCount ? totalRevenue / paidCount : 0;

    const recentOrders = [...orders]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 5);
    
    return {
      totalRevenue,
      totalRevenue30,
      avgOrder,
      pendingPayments,
      processingOrders,
      completedOrders,
      recentOrders,
    };
  }, [orders]);

  const fmtMoney = (v) => {
    const n = Number(v ?? 0);
    return isNaN(n) ? '—' : `$${n.toFixed(2)}`;
  };

  const getCustomer = (o) => {
    const u = o?.userId && typeof o.userId === 'object' ? o.userId : null;
    if (!u) return { name: '—', email: o?.billingEmail || '—' };
    const name = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || '—';
    return { name, email: u.email || '—' };
  };

  return (
    <div className="admin-page">
      <NavBar />
      <div className="container">
        <div className="page-header">
          <div className="page-header-title">
            <h1>Dashboard</h1>
            <p>Overview of your store performance</p>
          </div>
          <div className="page-header-actions">
            <Link className="btn btn-outline-primary" to="/admin/orders">View Orders</Link>
            <Link className="btn btn-outline-primary" to="/admin/items">Manage Items</Link>
            <Link className="btn btn-outline-primary" to="/admin/users">Manage Users</Link>
          </div>
        </div>

        {loading ? (
          <div className="loading-container"><div className="spinner" /></div>
        ) : (
          <>
            <section className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-label">Revenue (All-time)</div>
                <div className="kpi-value">{fmtMoney(stats.totalRevenue)}</div>
                <div className="kpi-sub">Avg order: {fmtMoney(stats.avgOrder)}</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">Revenue (30 days)</div>
                <div className="kpi-value">{fmtMoney(stats.totalRevenue30)}</div>
                <div className="kpi-sub">Last 30 days</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">Orders</div>
                <div className="kpi-value">{orders.length}</div>
                <div className="kpi-tags">
                  <span className="tag tag-pending">{stats.pendingPayments} pending</span>
                  <span className="tag tag-processing">{stats.processingOrders} processing</span>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">Users</div>
                <div className="kpi-value">{users.length}</div>
                <div className="kpi-sub">Registered accounts</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">Items</div>
                <div className="kpi-value">{items.length}</div>
                <div className="kpi-sub">{categories.length} categories</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">Coupons</div>
                <div className="kpi-value">{coupons.length}</div>
                <div className="kpi-sub">Active coupons</div>
              </div>
            </section>

            <section className="card admin-items-card dash-section">
              <div className="card-body">
                <div className="dash-section-header">
                  <h3>Recent Orders</h3>
                  <button className="btn" onClick={() => navigate('/admin/orders')}>All Orders</button>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-items-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Created</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Order</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentOrders.map((o) => {
                        const created = o.createdAt ? new Date(o.createdAt).toLocaleString() : '—';
                        const { name, email } = getCustomer(o);
                        return (
                          <tr key={o._id}>
                            <td>
                              <div className="row-item-title">#{String(o._id).slice(-6).toUpperCase()}</div>
                            </td>
                            <td>
                              <div className="row-item-title">{name}</div>
                              <div className="row-item-sub" style={{ color: 'var(--muted)' }}>{email}</div>
                            </td>
                            <td style={{ color: 'var(--muted)', fontSize: 13 }}>{created}</td>
                            <td style={{ fontWeight: 600 }}>{fmtMoney(o.totalAmount ?? o.amount ?? 0)}</td>
                            <td>
                              <span className={`pill pill-${String(o.paymentStatus || 'pending').toLowerCase()}`}>
                                {String(o.paymentStatus || 'pending')}
                              </span>
                            </td>
                            <td>
                              <span className={`pill pill-${String(o.orderStatus || 'pending').toLowerCase()}`}>
                                {String(o.orderStatus || 'pending')}
                              </span>
                            </td>
                            <td className="admin-actions-cell">
                              <div className="admin-row-actions">
                                <Link to={`/admin/orders/${o._id}`} className="icon-btn" title="View">⟶</Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {stats.recentOrders.length === 0 && (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 16 }}>
                            No recent orders
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      <Toast
        open={toast.open}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />
    </div>
  );
};

export default AdminDashboard;