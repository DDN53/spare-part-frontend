import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import checkoutService from '../services/checkoutService';
import couponService from '../services/couponService';
import authService from '../services/authService';
import itemService from '../services/itemService';
import '../styles/OrderDetails.css';
import Toast from '../components/Toast';
import ConfirmationBox from '../components/ConfirmationBox';

// Add logos (adjust file names/extensions to match your assets)
import stripeLogo from '../assets/logos/StripeLogo.png';
import paypalLogo from '../assets/logos/PayPalLogo.png';
import binanceLogo from '../assets/logos/BinanceLogo.jpg';
import googlePayLogo from '../assets/logos/GooglePayLogo.jpg';
import applePayLogo from '../assets/logos/ApplePayLogo.jpg';
import visaLogo from '../assets/logos/VisaLogo.png';
import bankLogo from '../assets/logos/BankLogo.jpg';
import BitcoinLogo from '../assets/logos/BitcoinLogo.png';

const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  // display-only currency (calculations remain in USD)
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

  // payment + coupon state
  const [paymentMethod, setPaymentMethod] = useState('binance');
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState('');

  // cache item meta: { [itemId]: { name, category } }
  const [itemMeta, setItemMeta] = useState({});

  // toast state
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  // cancel confirmation
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [canceling, setCanceling] = useState(false);
  
  // helpers
  const getItemId = (it) =>
    it?.item && typeof it.item === 'object' ? it.item._id : it?.item || it?.productId;

  const getItemName = (it) => {
    // priority: snapshot name -> embedded item.name -> fetched meta name -> fallback
    return (
      it?.name ||
      (it?.item && typeof it.item === 'object' ? it.item.name : null) ||
      (itemMeta[getItemId(it)]?.name) ||
      'Item'
    );
  };

  const getItemLogo = (it) => {
    // return null when no logo available (avoids broken image)
    return (
      it?.logoLink ||
      (it?.item && typeof it.item === 'object' ? it.item.logoLink : null) ||
      (itemMeta[getItemId(it)]?.logoLink) ||
      null
    );
  };

  useEffect(() => {
    const load = async () => {
      try {
        const res = await checkoutService.getOrderById(id);
        if (res?.success) {
          const ord = res.data;
          setOrder(ord);
          setPaymentMethod(ord?.paymentMethod || 'stripe');

          // prefetch item meta (name, category, logoLink)
          const arr = Array.isArray(ord?.items) ? ord.items : [];
          const ids = Array.from(
            new Set(
              arr
                .map((it) => getItemId(it))
                .filter(Boolean)
            )
          );
          const toFetch = ids.filter((itemId) => !itemMeta[itemId]);
          if (toFetch.length) {
            const results = await Promise.allSettled(toFetch.map((i) => itemService.getItemById(i)));
            const next = {};
            results.forEach((r, idx) => {
              const id = toFetch[idx];
              const ok = r.status === 'fulfilled' && r.value?.success;
              const doc = ok ? (r.value.data || {}) : null;
              if (doc && doc._id) next[id] = {
                name: doc.name || 'Item',
                category: doc.category || null,
                logoLink: doc.logoLink || null, // <- include logoLink
              };
            });
            if (Object.keys(next).length) setItemMeta((prev) => ({ ...prev, ...next }));
          }
        }
      } catch (e) {
        setToast({
          open: true,
          message: 'Failed to load order: ' + e.message,
          type: 'error'
        });
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const items = useMemo(() => (Array.isArray(order?.items) ? order.items : []), [order]);
  const subtotal = useMemo(
    () => items.reduce((s, it) => s + Number(it.subtotal || 0), 0),
    [items]
  );
  const processingFees = useMemo(() => subtotal * 0.0, [subtotal]);
  const preDiscountTotal = subtotal + processingFees;

  // Compute discount according to Coupon model:
  // - coupon.type: 'Percentage' or 'Fixed'
  // - coupon.amount: number
  // - coupon.validCategory: ObjectId (apply only to items in this category)
  // - coupon.validItem: ObjectId (apply only to that item; fixed is one-time)
  const discountAmount = useMemo(() => {
    if (!coupon) return 0;

    const type = coupon.type; // 'Percentage' | 'Fixed'
    const amount = Number(coupon.amount || 0);
    if (amount <= 0) return 0;

    const cValidCategory = coupon.validCategory ? String(coupon.validCategory) : null;
    const cValidItem = coupon.validItem ? String(coupon.validItem) : null;

    // Build eligible set/sum
    if (cValidItem) {
      // Find the matching item (if present)
      const match = items.find((it) => String(getItemId(it)) === cValidItem);
      if (!match) return 0;

      if (type === 'Percentage') {
        // apply % on that item's subtotal (quantity included)
        const base = Number(match.subtotal || 0);
        return Number((base * (amount / 100)).toFixed(2));
      } else {
        // Fixed: apply once for that item (one time), cap by one unit price and by total
        const unitPrice = Number(match.price || 0);
        const cap = Math.max(0, Math.min(amount, unitPrice, preDiscountTotal));
        return Number(cap.toFixed(2));
      }
    }

    if (cValidCategory) {
      // Sum of subtotals for items within that category
      const eligibleSubtotal = items.reduce((s, it) => {
        const id = getItemId(it);
        const cat = id ? itemMeta[id]?.category : null;
        if (cat && String(cat) === cValidCategory) {
          return s + Number(it.subtotal || 0);
        }
        return s;
      }, 0);

      if (eligibleSubtotal <= 0) return 0;

      if (type === 'Percentage') {
        return Number((eligibleSubtotal * (amount / 100)).toFixed(2));
      } else {
        // Fixed: apply once, cap by eligible subtotal and by total
        const cap = Math.max(0, Math.min(amount, eligibleSubtotal, preDiscountTotal));
        return Number(cap.toFixed(2));
      }
    }

    // No specific item/category: apply to all items
    if (type === 'Percentage') {
      return Number((subtotal * (amount / 100)).toFixed(2));
    } else {
      // Fixed: cap by total
      const cap = Math.max(0, Math.min(amount, preDiscountTotal));
      return Number(cap.toFixed(2));
    }
  }, [coupon, items, itemMeta, preDiscountTotal, subtotal]);

  const displayedTotal = preDiscountTotal - discountAmount;

  const handleApplyCoupon = async () => {
    if (!couponCode || couponCode.trim() === '') {
      setToast({ open: true, message: 'Enter coupon code', type: 'error' });
      return;
    }
    setApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await couponService.getCoupon(couponCode.trim());
      if (!res?.success) {
        setCoupon(null);
        setToast({
          open: true,
          message: res?.message || 'Invalid coupon',
          type: 'error',
        });
      } else {
        // backend returns the coupon document with fields per models/Coupon.js
        const data = res.data || res?.data;
        // persist coupon id to order on backend
        if (order?._id) {
          const applyRes = await checkoutService.applyCoupon(order._id, data._id);
          if (!applyRes?.success) {
            setToast({
              open: true,
              message: applyRes?.message || 'Failed to apply coupon to order',
              type: 'error',
            });
            setCoupon(null);
          } else {
            // update local order state so other UI uses the coupon id if needed
            setOrder((prev) => ({ ...(prev || {}), coupon: data._id }));
            setCoupon(data);
            setCouponError('');
            // show toast when coupon code is applied successfully
            setToast({
              open: true,
              message: 'Coupon code applied successfully.',
              type: 'success',
            });
          }
        } else {
          // no order id (shouldn't happen), just set coupon locally
          setCoupon(data);
          setCouponError('');
        }
      }
    } catch (err) {
      setCoupon(null);
      setToast({
              open: true,
              message: err?.message || 'Failed to validate coupon',
              type: 'error',
            });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleClearCoupon = () => {
    setCoupon(null);
    setCouponCode('');
    setCouponError('');
  };

  const handleProceedToPayment = async () => {
    if (!order?._id) return;

    // Only these methods use the PaymentDetails page
    if (!['bank', 'binance', 'crypto'].includes(paymentMethod)) {
      setToast({ open: true, message: 'This payment method is not handled on this page.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      // persist chosen payment method on the order before navigating
      const res = await checkoutService.updatePaymentMethod(order._id, paymentMethod);
      if (!res?.success) {
        setToast({ open: true, message: res?.message || 'Failed to save payment method', type: 'error' });
        return;
      }
      // update local order state with saved paymentMethod
      setOrder((prev) => ({ ...(prev || {}), paymentMethod: paymentMethod }));

      navigate('/payment', {
        state: {
          orderId: order._id,
          paymentMethod,
          // send discount to ensure consistent client-side calc
          discountAmount,
        },
      });
    } catch (err) {
      setToast({ open: true, message: err?.message || 'Failed to save payment method', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Open confirmation dialog
  const handleCancelOrder = useCallback(() => {
    if (!order?._id) return;
    setShowCancelConfirm(true);
  }, [order?._id]);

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
      setShowCancelConfirm(false);
      setLoading(false);
    }
  }, [order?._id]);

  if (loading) {
    return (
      <div className="order-details-page">
        <div className="container">
          <div className="page-header">
            <div className="skeleton sk-header-h1" />
            <div className="skeleton sk-header-p" />
          </div>

          <div className="order-content order-content-skel">
            {/* Items skeleton */}
            <div className="order-items">
              {[1, 2, 3].map((i) => (
                <div key={i} className="order-item order-item-skel">
                  <div className="order-item-details sk-order-item-details">
                    <div className="skeleton sk-item-image" />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                      <div className="skeleton sk-item-title" />
                      <div className="skeleton sk-item-sub" />
                    </div>
                  </div>

                  <div className="skeleton sk-item-qty" />
                  <div className="skeleton sk-item-total" />
                </div>
              ))}
            </div>

            {/* Payment methods skeleton */}
            <div className="summary-card payment-methods-card payment-methods-skel">
              <h3><div className="skeleton sk-payment-heading" /></h3>
              <div className="payment-methods payment-methods-skel-list">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="skeleton sk-payment-method" />
                ))}
              </div>
            </div>

            {/* Summary skeleton */}
            <div className="summary-card summary-skel">
              <h3><div className="skeleton sk-summary-heading" /></h3>

              <div className="skeleton sk-summary-line-60" />
              <div className="skeleton sk-summary-line-40" />
              <div className="skeleton sk-summary-total" />

              <div>
                <div className="skeleton sk-action-btn" />
                <div className="skeleton sk-action-btn" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="container">
        <div className="page-header">
          <h1>Order not found</h1>
        </div>
        <Link to="/orders" className="btn btn-outline-primary">Back to Orders</Link>
      </div>
    );
  }

  const created = order.createdAt ? new Date(order.createdAt) : null;

  // Available payment methods displayed as selectable boxes
  const PAYMENT_METHODS = [
    { id: 'binance', name: 'Binance Pay', logo: binanceLogo, feeAmount: 0, feePercent: 0, disabled: false },
    { id: 'crypto', name: 'Cryptocurrency', logo: BitcoinLogo, feeAmount: 0, feePercent: 0, disabled: false },
    { id: 'bank', name: 'Bank Transfer', logo: bankLogo, feeAmount: 0, feePercent: 0, disabled: false },
    { id: 'stripe', name: 'Stripe', logo: stripeLogo, feeAmount: 2.9, feePercent: 0, disabled: true },
    { id: 'paypal', name: 'PayPal', logo: paypalLogo, feeAmount: 0, feePercent: 0, disabled: true },
    { id: 'googlepay', name: 'Google Pay', logo: googlePayLogo, feeAmount: 0, feePercent: 0, disabled: true },
    { id: 'applepay', name: 'Apple Pay', logo: applePayLogo, feeAmount: 0, feePercent: 0, disabled: true },
    { id: 'visa', name: 'Visa', logo: visaLogo, feeAmount: 0, feePercent: 0, disabled: true },
  ];

  return (
    <div className="order-details-page">
      <div className="container">
        <div className="page-header">
          <h1>Order #{order._id?.slice(-6).toUpperCase()}</h1>
          <p>{created ? created.toLocaleString() : '—'}</p>
        </div>

        <div className="order-content">
          <div className="order-items">
            {items.map((it, idx) => {
              const keyId = getItemId(it) || idx;
              const logo = getItemLogo(it);
              return (
                <div key={`${keyId}-${idx}`} className="order-item" style={{ gridTemplateColumns: '1fr auto auto' }}>
                  <div className="order-item-details">
                    {logo && (
                      <img src={logo} alt={`${getItemName(it)} logo`} className="item-logo" />
                    )}
                    <h3 style={{ margin: 0 }}>{getItemName(it)}</h3>
                    <p style={{ margin: 0, color: 'var(--muted)' }}>Unit: {fmt(it.price)}</p>
                    <p style={{ margin: 0, color: 'var(--muted)' }}>Qty: <span className="quantity-value">{it.count ?? it.quantity ?? 1}</span></p>
                  </div>
                  <div className="item-total">{fmt(it.subtotal)}</div>
                </div>
              );
            })}
          </div>

          <div className="summary-card payment-methods-card">
            <h3>Payment method</h3>
            <div className="payment-methods">
              {PAYMENT_METHODS.map(pm => (
                <button
                  key={pm.id}
                  type="button"
                  className={`payment-method ${paymentMethod === pm.id ? 'selected' : ''}`}
                  onClick={() => setPaymentMethod(pm.id)}
                  aria-pressed={paymentMethod === pm.id}
                  disabled={pm.disabled}
                >
                  <img src={pm.logo} alt={`${pm.name} logo`} className="payment-logo" />
                  <span className="payment-name">{pm.name} {pm.disabled && <span className="payment-unavailable">(unavailable)</span>}</span>

                  {/* show green "0 fees" label for Binance */}
                  {pm.id === 'binance' && (
                    <span className="payment-badge" aria-hidden="true">0 fees</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="summary-card">
            <h3>Summary</h3>

            <div className="summary-line">
              <span>Subtotal:</span>
              <span>{fmt(subtotal)}</span>
            </div>

            <div className="summary-line">
              <span>Processing fees:</span>
              <span>{fmt(processingFees)}</span>
            </div>

            {coupon ? (
              <div className="summary-line">
                <span>
                  Coupon ({coupon.code}) {coupon.type === 'Percentage' ? `${coupon.amount}%` : fmt(coupon.amount)}
                  {coupon.validItem ? ' • item only' : coupon.validCategory ? ' • category' : ''}
                </span>
                <span>-{fmt(discountAmount)}</span>
              </div>
            ) : null}

            <div className="summary-line total">
              <span>Total:</span>
              <span>{fmt(displayedTotal)}</span>
            </div>

            {order?.paymentStatus === 'pending' ? (
              <div className="pending-actions">
                <div className="form-group" style={{ marginTop: 8 }}>
                  <label className="form-label">Coupon code</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="form-control"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Enter coupon code"
                    />
                    {!coupon ? (
                      <button className="btn btn-primary" onClick={handleApplyCoupon} disabled={applyingCoupon}>
                        {applyingCoupon ? 'Applying…' : 'Apply'}
                      </button>
                    ) : (
                      <button className="btn btn-outline-primary" onClick={handleClearCoupon}>Remove</button>
                    )}
                  </div>
                  {couponError && <div className="invalid-feedback" style={{ display: 'block' }}>{couponError}</div>}
                  {coupon && (
                    <small style={{ color: 'var(--muted)', display: 'block', marginTop: 6 }}>
                      Coupon ready - {coupon.type === 'Percentage' ? `${coupon.amount}% off` : `${fmt(coupon.amount)} off`}
                    </small>
                  )}
                </div>

                <button
                  className="btn btn-primary btn-lg w-100 checkout-btn"
                  onClick={handleProceedToPayment}
                >
                  Proceed to Payment
                </button>

                <button
                  className="btn btn-outline-primary w-100 cart-shopping-btn"
                  onClick={handleCancelOrder}
                  disabled={order?.paymentStatus === 'cancelled' || order?.paymentStatus === 'paid'}
                >
                  {order?.paymentStatus === 'cancelled' ? 'Order cancelled' : 'Cancel order'}
                </button>
              </div>
            ) : (
              <div className="alert alert-info" role="alert" style={{ marginTop: 12 }}>
                This order is {order?.paymentStatus}. No further actions are possible.
              </div>
            )}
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
  
export default OrderDetails;