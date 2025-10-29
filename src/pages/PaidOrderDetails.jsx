import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import checkoutService from '../services/checkoutService';
import authService from '../services/authService';
import itemService from '../services/itemService';
import ConfirmationBox from '../components/ConfirmationBox';
import Toast from '../components/Toast';
import '../styles/PaidOrderDetails.css';

const PaidOrderDetails = () => {
  const { id: orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [itemMeta, setItemMeta] = useState({});
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const navTimeoutRef = useRef(null);

  // currency / formatting (match OrderDetails)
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
    let active = true;
    const load = async () => {
      try {
        const res = await checkoutService.getOrderById(orderId);
        if (active && res?.success) setOrder(res.data);
      } finally {
        if (active) setLoading(false);
      }
    };
    if (orderId) load();
    return () => { active = false; };
  }, [orderId]);

  // helpers to read item snapshot or fetched meta
  const getItemId = (it) =>
    it?.item && typeof it.item === 'object' ? it.item._id : it?.item || it?.productId;

  const getItemName = (it) => {
    return (
      it?.name ||
      (it?.item && typeof it.item === 'object' ? it.item.name : null) ||
      (itemMeta[getItemId(it)]?.name) ||
      'Item'
    );
  };

  // Open confirmation dialog
    const handleCancelOrder = useCallback(() => {
      if (!order?._id) return;
      setShowCancelConfirm(true);
    }, [order?._id]);

  const getItemLogo = (it) => {
    return (
      it?.logoLink ||
      (it?.item && typeof it.item === 'object' ? it.item.logoLink : null) ||
      (itemMeta[getItemId(it)]?.logoLink) ||
      null
    );
  };

  // prefetch item meta for nicer display (names / logos)
  useEffect(() => {
    if (!order?.items || !Array.isArray(order.items)) return;
    const ids = Array.from(new Set(order.items.map((it) => getItemId(it)).filter(Boolean)));
    const toFetch = ids.filter((i) => !itemMeta[i]);
    if (!toFetch.length) return;
    let active = true;
    (async () => {
      const results = await Promise.allSettled(toFetch.map((i) => itemService.getItemById(i)));
      const next = {};
      results.forEach((r, idx) => {
        const id = toFetch[idx];
        const ok = r.status === 'fulfilled' && r.value?.success;
        const doc = ok ? (r.value.data || {}) : null;
        if (doc && doc._id) {
          next[id] = {
            name: doc.name || 'Item',
            category: doc.category || null,
            logoLink: doc.logoLink || null,
          };
        }
      });
      if (active && Object.keys(next).length) setItemMeta((prev) => ({ ...prev, ...next }));
    })();
    return () => { active = false; };
  }, [order?.items]);

  const items = useMemo(() => Array.isArray(order?.items) ? order.items : [], [order]);
  const createdAt = useMemo(() => order?.createdAt ? new Date(order.createdAt) : null, [order]);

  // Totals (fallback if backend total not present)
  const subtotal = useMemo(() => items.reduce((s, it) => s + Number(it.subtotal ?? (it.price || 0) * (it.quantity || it.count || 1)), 0), [items]);
  const discount = Number(order?.discountAmount || 0);
  const fees = Number(order?.processingFees || 0);
  const total = Number(order?.total ?? (subtotal + fees - discount));

  // Perform cancellation after user confirms
    const confirmCancelOrder = useCallback(async () => {
      if (!order?._id) return;
      setCanceling(true);
      setLoading(true);
      try {
        const res = await checkoutService.cancelOrder(order._id);
        if (res?.success) {
          setOrder((prev) => ({ ...(prev || {}), paymentStatus: 'cancelled' }));
          setToast({ open: true, message: 'Order cancelled', type: 'success' });
        } else {
          setToast({ open: true, message: res?.message || 'Failed to cancel order', type: 'error' });
        }
      } catch (err) {
        setToast({ open: true, message: err?.message || 'Failed to cancel order', type: 'error' });
      } finally {
        setCanceling(false);
        navTimeoutRef.current = setTimeout(() => {
          setShowCancelConfirm(false);
        }, 500);
        setLoading(false);
      }
    }, [order?._id]);

  if (loading) {
    return (
      <div className="paid-order-page">
        <div className="container">
          <div className="page-header">
            <h1>Order Details</h1>
            <div className="skeleton sk-header-p" />
          </div>

          <div className="paid-grid paid-grid-skeleton">
            <div className="paid-card paid-card-skeleton">
              <div className="paid-summary paid-summary-skel">
                <div className="skeleton sk-paid-meta" />
                <div className="skeleton sk-paid-meta-h1" />
                <div className="skeleton sk-paid-meta" />
                <div className="skeleton sk-paid-meta" />
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <div className="skeleton sk-paid-meta-btn" />
                </div>
              </div>
            </div>

            <div className="paid-card paid-card-skeleton">
              <h3 className="section-title"><div className="skeleton" style={{ width: 120, height: 18 }} /></h3>
              <div className="items-list-skel">
                {[1,2,3].map((n) => (
                  <div key={n} className="item-row-skel">
                    <div className="sk-item-main">
                      <div className="skeleton sk-item-image" />
                      <div className="sk-item-details" >
                        <div className="skeleton sk-item-name" />
                        <div className="skeleton sk-item-q" />
                      </div>
                    </div>
                    <div>
                      <div className="skeleton sk-item-price" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="sk-totals">
                <div className="skeleton sk-totals-p" />
                <div className="skeleton sk-totals-p" />
                <div className="skeleton sk-totals-t" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="paid-order-page">
        <div className="container">
          <div className="page-header">
            <h1>Order not found</h1>
            <p>We couldn’t load this order.</p>
          </div>
          <Link to="/orders" className="btn btn-outline-primary">Back to Orders</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="paid-order-page">
      <div className="container">
        <div className="page-header">
          <h1>Order Details</h1>
          <p>
            Order #{String(orderId).slice(-6).toUpperCase()} • {createdAt ? createdAt.toLocaleString() : '—'}
          </p>
        </div>

        <div className="paid-grid">
          <div className="paid-card">
            <div className="paid-summary">
              <div className="paid-amount">
                <div className="label">Total amount</div>
                <div className="value">{fmt(total)}</div>
              </div>
              <div className="paid-meta">
                <div>
                    <span className="muted">
                        Payment status:
                    </span>
                    <span className={`status-badge ${order?.paymentStatus}`}>
                        {order?.paymentStatus === 'paid' ? 'Paid (pending verification)' :
                        order?.paymentStatus === 'pending' ? 'Payment Pending' :
                        order?.paymentStatus === 'verified' ? 'Payment Verified' :
                        order?.paymentStatus === 'failed' ? 'Payment Failed' :
                        order?.paymentStatus === 'cancelled' ? 'Payment Cancelled' :
                        order?.paymentStatus === 'refunded' ? 'Payment Refunded' :
                        'Unknown'}
                    </span>
                </div>

                <div>
                    <span className="muted">
                        Order status:
                    </span>
                    <span className={`status-badge ${order?.orderStatus}`}>
                        {order?.orderStatus === 'processing' ? 'Processing' :
                        order?.orderStatus === 'pending' ? 'Pending' :
                        order?.orderStatus === 'completed' ? 'Completed' :
                        order?.orderStatus === 'failed' ? 'Cancelled' :
                        'Unknown'}
                    </span>
                </div>
                {order?.paymentMethod ? (
                  <div><span className="muted">Payment method:</span> <span className="mono">{order.paymentMethod}</span></div>
                ) : null}
                <div><span className="muted">Order id:</span> <span className="mono">{orderId.slice(-6).toUpperCase()}</span></div>
              </div>
            </div>

            <div className="paid-actions">
                {order?.paymentStatus === 'pending' && (
                  <>
                    <button className="btn btn-primary" onClick={() => navigate(`/orders/${orderId}`)}>Pay now</button>
                    <button
                      className="btn btn-outline-primary"
                      onClick={handleCancelOrder}
                      disabled={order?.paymentStatus === 'cancelled' || order?.paymentStatus === 'paid'}
                    >
                      Cancel order
                    </button>
                  </>
                )}
              <Link to="/orders" className="btn btn-outline-primary">Back to orders</Link>
            </div>
          </div>

          <div className="paid-card">
            <h3 className="section-title">Items</h3>
            <div className="items-list">
              {items.map((it, idx) => (
                <div className="item-row" key={idx}>
                  <div className="item-main" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    {getItemLogo(it) ? <img src={getItemLogo(it)} alt={getItemName(it)} style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover' }} /> : null}
                    <div>
                      <div className="item-name" style={{ fontWeight: 600 }}>{getItemName(it)}</div>
                      <div className="muted small">Qty: {it?.quantity ?? it?.count ?? 1}</div>
                      <div className="muted small">Unit: {fmt(it?.price ?? 0)}</div>
                    </div>
                  </div>
                  <div className="item-price mono">
                    {fmt(Number(it?.subtotal ?? (it?.price || 0) * (it?.quantity ?? it?.count ?? 1)))}
                  </div>
                </div>
              ))}
            </div>

            <div className="totals">
              <div className="total-row">
                <span>Subtotal</span>
                <span className="mono">{fmt(subtotal)}</span>
              </div>
              {fees ? (
                <div className="total-row">
                  <span>Processing fees</span>
                  <span className="mono">{fmt(fees)}</span>
                </div>
              ) : null}
              {discount ? (
                <div className="total-row">
                  <span>Discount</span>
                  <span className="mono">- {fmt(discount)}</span>
                </div>
              ) : null}
              <div className="total-row grand">
                <span>Total amount</span>
                <span className="mono">{fmt(total)}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      <Toast
        open={toast.open}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />

      <ConfirmationBox
        open={showCancelConfirm}
        title="Cancel order?"
        message={`Are you sure you want to cancel order #${order?._id?.slice(-6).toUpperCase() || ''}? This action cannot be undone.`}
        confirmText="Yes, cancel order"
        cancelText="Keep order"
        onConfirm={confirmCancelOrder}
        onCancel={() => setShowCancelConfirm(false)}
        loading={canceling}
        danger={true}
      />
    </div>
  );
};

export default PaidOrderDetails;