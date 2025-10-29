import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import NavBar from '../components/NavBar';
import api from '../services/api';
import checkoutService from '../services/checkoutService';
import pointsService from '../services/pointsService';
import '../styles/AllItems.css';
import ConfirmationBox from '../../components/ConfirmationBox';
import Toast from '../../components/Toast';

const AllOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    q: '',
    paymentMethod: '',
    paymentStatus: '',
    orderStatus: '',
  });

  // Confirmation state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [pendingChange, setPendingChange] = useState(null); // { orderId, field, toValue, fromValue }
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });

  const loadOrders = async () => {
    try {
      // Call admin-specific endpoint to get ALL orders with populated user data
      const res = await api.get('/admin/orders'); // Use correct admin endpoint

      // Handle response structure
      let list = [];
      if (res?.data?.success && Array.isArray(res.data.data)) {
        list = res.data.data;
      } else if (Array.isArray(res?.data)) {
        list = res.data;
      } else if (res?.success && Array.isArray(res.data)) {
        list = res.data;
      }

      setOrders(list);
    } catch (err) {
      setToast({ open: true, message: 'Failed to load orders', type: 'error' });
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleFilterChange = (field) => (e) => {
    setFilters((prev) => ({ ...prev, [field]: e.target.value }));
  };
  const clearFilters = () =>
    setFilters({
      q: '',
      paymentMethod: '',
      paymentStatus: '',
      orderStatus: '',
    });

  // apply filters to orders
  const filteredOrders = useMemo(() => {
    const q = (filters.q || '').trim().toLowerCase();
    const pm = (filters.paymentMethod || '').trim().toLowerCase();
    const ps = (filters.paymentStatus || '').trim().toLowerCase();
    const os = (filters.orderStatus || '').trim().toLowerCase();

    if (!q && !pm && !ps && !os) return orders;

    const matchesQ = (o) => {
      if (!q) return true;
      const id = String(o._id || '').toLowerCase();
      const txn = String(o.transactionId || '').toLowerCase();
      const name = ((o.userId && o.userId.firstName) || '') + ' ' + ((o.userId && o.userId.lastName) || '');
      const email = (o.userId && o.userId.email) || o.billingEmail || '';
      return (
        id.includes(q) ||
        txn.includes(q) ||
        name.toLowerCase().includes(q) ||
        email.toLowerCase().includes(q)
      );
    };

    return orders.filter((o) => {
      if (!matchesQ(o)) return false;
      if (pm && String(o.paymentMethod || '').toLowerCase() !== pm) return false;
      if (ps && String(o.paymentStatus || '').toLowerCase() !== ps) return false;
      if (os && String(o.orderStatus || '').toLowerCase() !== os) return false;
      return true;
    });
  }, [orders, filters]);

  const count = filteredOrders.length;
  const fmtMoney = (v) => {
    const n = Number(v ?? 0);
    return isNaN(n) ? '—' : `$${n.toFixed(2)}`;
  };

  const getCustomerName = (order) => {
    if (order?.userId && typeof order.userId === 'object') {
      const user = order.userId;
      return `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || 'Unknown User';
    }
    if (order?.billingName) return order.billingName;
    if (order?.customer?.name) return order.customer.name;
    return 'Unknown User';
  };

  const getCustomerEmail = (order) => {
    if (order?.userId && typeof order.userId === 'object') {
      return order.userId.email || '—';
    }
    return order?.billingEmail || order?.customer?.email || '—';
  };

  const itemsCount = (o) =>
    Array.isArray(o?.items) ? o.items.reduce((s, it) => s + (it.count || it.quantity || 0), 0) : 0;

  const handleUpdateStatus = async (orderId, field, value) => {
    const prev = orders;
    // Optimistic update
    setOrders((p) => p.map((o) => (o._id === orderId ? { ...o, [field]: value } : o)));

    try {
      // Use admin service to update order status
      const res = await checkoutService.updateOrder(orderId, { [field]: value });
      if (!res || res.success === false) {
        setToast({ open: true, message: res?.message || 'Failed to update status', type: 'error' });
      }

      // If paymentStatus changed to 'verified', award points for the order
      if (field === 'paymentStatus' && value === 'verified') {
        try {
          const orderObj = prev.find((o) => o._id === orderId) || {};
          const amount = Number(orderObj.totalAmount ?? orderObj.amount ?? 0);
          const uid =
            orderObj.userId && typeof orderObj.userId === 'object'
              ? orderObj.userId._id
              : orderObj.userId;

          if (amount > 0 && uid) {
            const ptsRes = await pointsService.addPointsForOrder({
              orderId,
              amount,
              userId: uid,
            });
            if (!ptsRes || ptsRes.success === false) {
              setToast({ open: true, message: ptsRes?.message || 'Failed to award points', type: 'error' });
            } else {
              setToast({ open: true, message: 'Points awarded successfully', type: 'success' });
            }
          }
        } catch (pe) {
          setToast({ open: true, message: 'Error awarding points for order', type: 'error' });
        }
      }
      setToast({ open: true, message: 'Order updated successfully', type: 'success' });
    } catch (err) {
      setToast({ open: true, message: 'Failed to update order', type: 'error' });
      setOrders(prev);
    }
  };

  const openConfirm = (orderId, field, toValue, fromValue) => {
    setPendingChange({ orderId, field, toValue, fromValue });
    setConfirmOpen(true);
  };

  const confirmTitle = 'Confirm status change';
  const confirmMessage = (() => {
    if (!pendingChange) return '';
    const label = pendingChange.field === 'paymentStatus' ? 'payment status' : 'order status';
    const from = String(pendingChange.fromValue ?? 'pending');
    const to = String(pendingChange.toValue);
    return `Change ${label} from "${from}" to "${to}"?`;
  })();
  const confirmDanger = !!pendingChange && ['failed', 'cancelled', 'refunded'].includes(String(pendingChange.toValue));

  if (loading) {
    return (
      <div className="admin-page">
        <NavBar />
        <div className="container">
          <div className="loading-container">
            <div className="spinner" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <NavBar />
      <div className="container">
        <div className="page-header">
          <div className="page-header-title">
            <h1>All Orders</h1>
            <p>{count} of {orders.length} order(s)</p>
          </div>
        </div>

        {/* filters section */}
        <section className="filters-card filters-inline">
          <div className="filters-row filters-row-top">
            <div className="filter-group span-2">
              <label htmlFor="q">Search</label>
              <input
                id="q"
                className="form-control"
                type="text"
                placeholder="Search by name or order ID"
                value={filters.q}
                onChange={handleFilterChange('q')}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="paymentMethod">Payment Method</label>
              <select
                id="paymentMethod"
                className="form-control"
                value={filters.paymentMethod}
                onChange={handleFilterChange('paymentMethod')}
              >
                <option value="">All</option>
                <option value="binance">Binance Pay</option>
                <option value="stripe">Stripe</option>
                <option value="crypto">Cryptocurrency</option>
                <option value="bank">Bank Transfer</option>
                <option value="paypal">PayPal</option>
                <option value="googlepay">Google Pay</option>
                <option value="applepay">Apple Pay</option>
                <option value="visa">Visa</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="paymentStatus">Payment Status</label>
              <select
                id="paymentStatus"
                className="form-control"
                value={filters.paymentStatus}
                onChange={handleFilterChange('paymentStatus')}
              >
                <option value="">All</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="verified">Verified</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="orderStatus">Order Status</label>
              <select
                id="orderStatus"
                className="form-control"
                value={filters.orderStatus}
                onChange={handleFilterChange('orderStatus')}
              >
                <option value="">All</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </section>

        <div className="card admin-items-card">
          <div className="card-body">
            <div className="admin-table-wrap">
              <table className="admin-items-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    {/* <th>Items</th> */}
                    <th>Created</th>
                    <th>Payment Method</th>
                    <th>Total</th>
                    <th>Payment Status</th>
                    <th>Order Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => {
                    const created = o.createdAt ? new Date(o.createdAt).toLocaleString() : '—';
                    
                    return (
                      <tr key={o._id}>
                        <td>
                          <div className="row-item-title">#{String(o._id).slice(-6).toUpperCase()}</div>
                          <div className="row-item-sub" style={{ color: 'var(--muted)' }}>
                          </div>
                        </td>
                        
                        <td>
                          <div className="row-item-title">{getCustomerName(o)}</div>
                          <div className="row-item-sub" style={{ color: 'var(--muted)', fontSize: '12px' }}>
                            {getCustomerEmail(o)}
                          </div>
                        </td>
                        
                        {/* <td>{itemsCount(o)}</td> */}
                        <td style={{ color: 'var(--muted)', fontSize: '13px' }}>{created}</td>
                        <td style={{ textTransform: 'capitalize' }}>{o.paymentMethod || '—'}</td>
                        <td style={{ fontWeight: '600' }}>{fmtMoney(o.totalAmount ?? o.amount ?? 0)}</td>
                        
                        <td>
                          <select
                            className="form-control"
                            style={{ minWidth: '90px', minHeight: '40px', fontSize: '13px' }}
                            value={o.paymentStatus ?? 'pending'}
                            onChange={(e) => openConfirm(o._id, 'paymentStatus', e.target.value, o.paymentStatus ?? 'pending')}
                          >
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="verified">Verified</option>
                            <option value="failed">Failed</option>
                            <option value="cancelled">Cancelled</option>
                            <option value="refunded">Refunded</option>
                          </select>
                        </td>

                        <td>
                          <select
                            className="form-control"
                            style={{ minWidth: '100px', minHeight: '40px', fontSize: '13px' }}
                            value={o.orderStatus ?? 'processing'}
                            onChange={(e) => openConfirm(o._id, 'orderStatus', e.target.value, o.orderStatus ?? 'pending')}
                          >
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>

                        <td className="actions-cell">
                          <div className="row-actions">
                            <Link to={`/admin/orders/${o._id}`} className="icon-btn" title="View Order" aria-label="View">
                              <Eye size={16} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', color: 'var(--muted)', padding: '24px' }}>
                        No orders found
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
        title={confirmTitle}
        message={confirmMessage}
        confirmText="Update"
        cancelText="Cancel"
        danger={confirmDanger}
        loading={confirmLoading}
        onCancel={() => {
          setConfirmOpen(false);
          setPendingChange(null);
        }}
        onConfirm={async () => {
          if (!pendingChange) return;
          setConfirmLoading(true);
          await handleUpdateStatus(pendingChange.orderId, pendingChange.field, pendingChange.toValue);
          setConfirmLoading(false);
          setConfirmOpen(false);
          setPendingChange(null);
        }}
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

export default AllOrders;