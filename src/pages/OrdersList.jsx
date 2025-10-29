import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import checkoutService from '../services/checkoutService';
import authService from '../services/authService';
import Toast from '../components/Toast';
import '../styles/OrdersList.css';

const OrdersList = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [orderFilter, setOrderFilter] = useState('all');
  const navigate = useNavigate();
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });

  const user = (authService?.getCurrentUser && authService.getCurrentUser()) || null;
  const currency = user?.currency || 'USD';
  const parseRate = (val, fallback = 1) => {
    const n = parseFloat(val);
    return Number.isFinite(n) ? n : fallback;
  };
  const lkrRate = parseRate(process.env.REACT_APP_LKR, 1);
  const inrRate = parseRate(process.env.REACT_APP_INR, 1);
  const rate = currency === 'LKR' ? lkrRate : currency === 'INR' ? inrRate : 1;
  const symbol = currency === 'LKR' ? 'Rs' : currency === 'INR' ? '₹' : '$';
  const fmt = (val) => `${symbol}${(Number(val ?? 0) * rate).toFixed(2)}`;

  useEffect(() => {
    const load = async () => {
      try {
        const res = await checkoutService.getOrders();
        if (res?.success) {
          const list = Array.isArray(res.data) ? res.data : [];
          setOrders(list);
        }
      } catch (e) {
        setToast({ open: true, message: 'Error loading orders', type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchesPayment = paymentFilter === 'all' || String(o.paymentStatus) === paymentFilter;
      const matchesOrder = orderFilter === 'all' || String(o.orderStatus) === orderFilter;
      return matchesPayment && matchesOrder;
    });
  }, [orders, paymentFilter, orderFilter]);

  if (loading) {
    return (
      <div className="orders-page">
        <div className="container">
          <div className="page-header">
            <h1>Your Orders</h1>
            <div className="skeleton sk-header-p"/>
          </div>

          <div className="items-content">
            <aside className="filters-sidebar">
              <div className="skeleton sk-filter-section" />
              <div className="skeleton sk-form-control" />
              <div className="skeleton sk-filter-section" />
              <div className="skeleton sk-form-control" />
            </aside>

            <main className="items-main">
              <div className="items-header">
                <div className="skeleton sk-items-header" />
              </div>

              <div className="cart-items">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="order-row-skeleton">
                    <div className="order-skel-left">
                      <div className="skeleton sk-cart-item-h1" />
                      <div className="skeleton sk-cart-item-p" />
                      <div className="skeleton sk-cart-item-p" />
                      <div className="skeleton sk-cart-item-p" />
                    </div>
                    <div className="item-total">
                      <div className="skeleton sk-item-total" />
                    </div>
                    <div className="item-actions">
                      <div className="skeleton sk-item-btn" />
                    </div>
                  </div>
                ))}
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <div className="container">
        <div className="page-header">
          <h1>Your Orders</h1>
          <p>{filteredOrders.length} order(s)</p>
        </div>

        <div className="items-content">
          <aside className="filters-sidebar">
            <div className="filter-section">
              <h3>Payment Status</h3>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="form-control"
              >
                <option value="all">All</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="verified">Verified</option>
                <option value="refunded">Refunded</option>
                <option value="cancelled">Cancelled</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div className="filter-section">
              <h3>Order Status</h3>
              <select
                value={orderFilter}
                onChange={(e) => setOrderFilter(e.target.value)}
                className="form-control"
              >
                <option value="all">All</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </aside>

          {/* Orders List */}
          <main className="items-main">
            {filteredOrders.length === 0 ? (
              <div className="empty-cart">
                <h2>No orders yet</h2>
                <p>Place your first order to see it here.</p>
                <Link to="/items" className="btn btn-primary">Browse Services</Link>
              </div>
            ) : (
              <>
                <div className="items-header">
                  <p>{filteredOrders.length} orders found</p>
                </div>

                <div className="cart-items">
                  {filteredOrders.map((o) => {
                    const created = o.createdAt ? new Date(o.createdAt) : null;
                    const itemsCount = Array.isArray(o.items)
                      ? o.items.reduce((s, it) => s + (it.count || it.quantity || 0), 0)
                      : 0;

                    return (
                      <div key={o._id} className="cart-item" style={{ gridTemplateColumns: '1fr auto auto', alignItems: 'center' }}>
                        <div>
                          <h3 style={{ margin: '0 0 6px' }}>Order #{o._id?.slice(-6).toUpperCase()}</h3>
                          <p style={{ margin: 0, color: 'var(--muted)' }}>
                            {created ? created.toLocaleString() : '—'} • {itemsCount} item(s)
                          </p>
                          <p style={{ margin: 0, color: 'var(--muted)' }}>
                            Payment:
                            <p className={`status-badge ${o?.paymentStatus}`}>
                              {o?.paymentStatus === 'paid' ? 'Paid (pending verification)' :
                              o?.paymentStatus === 'pending' ? 'Payment Pending' :
                              o?.paymentStatus === 'verified' ? 'Payment Verified' :
                              o?.paymentStatus === 'failed' ? 'Payment Failed' :
                              o?.paymentStatus === 'cancelled' ? 'Payment Cancelled' :
                              o?.paymentStatus === 'refunded' ? 'Payment Refunded' :
                              'Unknown'}
                            </p>
                          </p>
                          <p style={{ margin: 0, color: 'var(--muted)' }}>
                            Order status:
                            <p className={`status-badge ${o?.orderStatus}`}>
                              {o?.orderStatus === 'processing' ? 'Order Processing' :
                              o?.orderStatus === 'pending' ? 'Order Pending' :
                              o?.orderStatus === 'completed' ? 'Order Completed' :
                              o?.orderStatus === 'failed' ? 'Order Cancelled' :
                              'Unknown'}
                            </p>
                          </p>
                          <p style={{ margin: 0, color: 'var(--text)' }}>Total: {fmt(o.totalAmount)}</p>
                        </div>
                        <div className="">
                          <button
                            className="btn btn-outline-primary"
                            onClick={() => navigate(`/orders/details/${o._id}`)}
                          >
                            View
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </main>
        </div>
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

export default OrdersList;