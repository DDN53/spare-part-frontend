import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import checkoutService from '../services/checkoutService';
import { Copy, Check } from 'lucide-react';
import '../styles/PaymentDetails.css';
import Toast from '../components/Toast';
import ConfirmationBox from '../components/ConfirmationBox';

// QR images (ensure these assets exist; adjust paths if needed)
import BankQR from '../assets/QRcodes/BankQR.png';
import BinancePayQR from '../assets/QRcodes/BinancePayQR.jpg';
import CryptoQR from '../assets/QRcodes/CryptoQR.png';

const PaymentDetails = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { orderId, paymentMethod = 'bank', discountAmount = 0 } = location.state || {};

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState(null);
  const [updatingPaid, setUpdatingPaid] = useState(false);
  const [paidEnabled, setPaidEnabled] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [showConfirm, setShowConfirm] = useState(false);
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const navTimeoutRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      if (!orderId) {
        setLoading(false);
        return;
      }
      try {
        const res = await checkoutService.getOrderById(orderId);
        if (res?.success) setOrder(res.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [orderId]);

  // Enable "Mark as PAID" after a 60s countdown and show remaining seconds
  useEffect(() => {
    if (loading) return;
    // reset state when order changes
    setPaidEnabled(false);
    setCountdown(60);

    let mounted = true;
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          if (mounted) setPaidEnabled(true);
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [loading, orderId]);

  useEffect(() => {
    return () => {
      if (navTimeoutRef.current) {
        clearTimeout(navTimeoutRef.current);
      }
    };
  }, []);

  const bank = useMemo(() => ({
    bankName: 'Hatton National Bank',
    accountNumber: '012020189931',
    accountName: 'B A G Priyanjana',
    branch: 'Bandarawela',
    currency: 'LKR',
    qr: BankQR,
  }), []);

  const binance = useMemo(() => ({
    binanceID: '92873928',
    accountName: 'trxworldlk',
    currency: 'USD',
    qr: BinancePayQR,
  }), []);

  const crypto = useMemo(() => ({
    address: '0x5b07941680e58340225bb748cef6b8ae2fcfd379',
    networks: 'BASE / ARB / ERC20 / BEP20 / OP / MATIC',
    tokens: 'USDT, USDC, ETH, BNB',
    currency: 'USD',
    qr: CryptoQR,
  }), []);

  // Compute amount from order (Subtotal + 4% fees - discountAmount)
  const items = useMemo(() => (Array.isArray(order?.items) ? order.items : []), [order]);
  const subtotal = useMemo(
    () => items.reduce((s, it) => s + Number(it.subtotal || 0), 0),
    [items]
  );
  const processingFees = useMemo(() => subtotal * 0.0, [subtotal]);
  const toPay = useMemo(
    () => Math.max(0, (subtotal + processingFees) - Number(discountAmount || 0)),
    [subtotal, processingFees, discountAmount]
  );

  const fmtUSD = (n) => `${Number(n || 0).toFixed(2)}`;
  const parseRate = (val, fallback = 1) => {
    const n = parseFloat(val);
    return Number.isFinite(n) ? n : fallback;
  };
  const lkrRate = parseRate(process.env.REACT_APP_LKR, 305);
  const inrRate = parseRate(process.env.REACT_APP_INR, 89);

  const fmtLKR = (n) => `${Math.round(Number(n || 0) * lkrRate)}`;
  const fmtINR = (n) => `${Math.round(Number(n || 0) * inrRate)}`;

  const copyToClipboard = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value || '');
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {}
  };

  const handleMarkPaid = async () => {
    if (!orderId) return;
    setUpdatingPaid(true);
    try {
      // determine discount to persist: prefer value passed via location.state, fallback to order.discountAmount
      const discountToApply = Number(discountAmount ?? order?.discountAmount ?? 0) || 0;
      const res = await checkoutService.markPaid(orderId, { discountAmount: discountToApply });
      if (res?.success) {
        setToast({ open: true, message: 'Order marked as PAID', type: 'success' });
        navTimeoutRef.current = setTimeout(() => {
          setShowConfirm(false);
        }, 500);
        navTimeoutRef.current = setTimeout(() => {
          navigate(`/orders/details/${orderId}`);
        }, 1500);
      } else {
        setToast({ open: true, message: res?.message || 'Failed to mark as paid', type: 'error' });
      }
    } catch (e) {
      setToast({ open: true, message: 'Failed to mark as paid', type: 'error' });
    } finally {
      setUpdatingPaid(false);
    }
  };

  const isBank = paymentMethod === 'bank';
  const isBinance = paymentMethod === 'binance';
  const isCrypto = paymentMethod === 'crypto';

  if (loading) {
    return (
      <div className="payment-details-page">
        <div className="container payment-details-container">
          <div className="page-header">
            <h1>Payment Details</h1>
            <div className="skeleton sk-header-p" />
          </div>

          <div className="payment-details-grid">
            <div className="bank-card">
              <div className="skeleton sk-payment-heading" style={{ marginBottom: 12 }} />

              <div className="bank-rows-skel">
                <div className="bank-row-skel">
                  <div className="skeleton sk-bank-label" />
                  <div className="skeleton sk-bank-value" />
                  <div className="skeleton sk-copy-btn" />
                </div>

                <div className="bank-row-skel">
                  <div className="skeleton sk-bank-label" />
                  <div className="skeleton sk-bank-value" />
                  <div className="skeleton sk-copy-btn" />
                </div>

                <div className="bank-row-skel">
                  <div className="skeleton sk-bank-label" />
                  <div className="skeleton sk-bank-value" />
                  <div className="skeleton sk-copy-btn" />
                </div>

                <div className="bank-row-skel">
                  <div className="skeleton sk-bank-label" />
                  <div className="skeleton sk-bank-value" />
                  <div className="skeleton sk-copy-btn" />
                </div>
              </div>

              <div className="payment-actions-skel" style={{ marginTop: 14 }}>
                <div className="skeleton sk-payment-btn" />
                <div className="skeleton sk-payment-btn" style={{ marginTop: 10 }} />
              </div>
            </div>

            <div className="qr-card">
              <div className="skeleton sk-payment-heading" style={{ marginBottom: 12 }} />
              <div className="skeleton sk-qr-image" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!orderId || !order) {
    return (
      <div className="payment-details-page">
        <div className="container payment-details-container">
          <div className="page-header">
            <h1>Payment Details</h1>
            <p>Order not found.</p>
          </div>
          <Link to="/orders" className="btn btn-outline-primary">Back to Orders</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="payment-details-page">
      <div className="container payment-details-container">
        <div className="page-header">
          <h1>Payment Details</h1>
          <p>ORDER #{String(orderId).slice(-6).toUpperCase()}</p>
        </div>

        <div className="payment-details-grid">
          <div className="bank-card">
            {isBank && <h3>Bank transfer</h3>}
            {isBinance && <h3>Binance Pay</h3>}
            {isCrypto && <h3>Crypto transfer</h3>}

            {isBank && (
              <>
                <div className="bank-row">
                  <div className="bank-label">Bank</div>
                  <div className="bank-value monospace">{bank.bankName}</div>
                  <button
                    className="copy-btn"
                    aria-label="Copy bank name"
                    onClick={() => copyToClipboard(bank.bankName, 'bank')}
                    title={copiedField === 'bank' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'bank' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Account name</div>
                  <div className="bank-value monospace">{bank.accountName}</div>
                  <button
                    className="copy-btn"
                    aria-label="Copy account name"
                    onClick={() => copyToClipboard(bank.accountName, 'acctName')}
                    title={copiedField === 'acctName' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'acctName' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Account number</div>
                  <div className="bank-value monospace">{bank.accountNumber}</div>
                  <button
                    className="copy-btn"
                    aria-label="Copy account number"
                    onClick={() => copyToClipboard(bank.accountNumber, 'acctNo')}
                    title={copiedField === 'acctNo' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'acctNo' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Branch</div>
                  <div className="bank-value monospace">{bank.branch}</div>
                  <button
                    className="copy-btn"
                    aria-label="Copy branch"
                    onClick={() => copyToClipboard(bank.branch, 'branch')}
                    title={copiedField === 'branch' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'branch' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Amount</div>
                  <div className="bank-value monospace"><strong>Rs. {fmtLKR(toPay)}</strong></div>
                  <button
                    className="copy-btn"
                    aria-label="Copy amount"
                    onClick={() => copyToClipboard(fmtLKR(toPay), 'amount')}
                    title={copiedField === 'amount' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'amount' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Reference</div>
                  <div className="bank-value monospace">ORDER {String(orderId).slice(-6).toUpperCase()}</div>
                  <button
                    className="copy-btn"
                    aria-label="Copy reference"
                    onClick={() => copyToClipboard(`ORDER ${String(orderId).slice(-6).toUpperCase()}`, 'reference')}
                    title={copiedField === 'reference' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'reference' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
              </>
            )}

            {isBinance && (
              <>
                <div className="bank-row">
                  <div className="bank-label">Binance ID</div>
                  <div className="bank-value monospace">{binance.binanceID}</div>
                  <button
                    className="copy-btn"
                    aria-label="Copy binance id"
                    onClick={() => copyToClipboard(binance.binanceID, 'binanceID')}
                    title={copiedField === 'binanceID' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'binanceID' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Account name</div>
                  <div className="bank-value monospace">{binance.accountName}</div>
                  <button
                    className="copy-btn"
                    aria-label="Copy binance account name"
                    onClick={() => copyToClipboard(binance.accountName, 'binanceName')}
                    title={copiedField === 'binanceName' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'binanceName' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Amount</div>
                  <div className="bank-value monospace"><strong>${fmtUSD(toPay)}</strong></div>
                  <button
                    className="copy-btn"
                    aria-label="Copy amount"
                    onClick={() => copyToClipboard(fmtUSD(toPay), 'amount')}
                    title={copiedField === 'amount' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'amount' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Note</div>
                  <div className="bank-value monospace">ORDER {String(orderId).slice(-6).toUpperCase()}</div>
                  <button
                    className="copy-btn"
                    aria-label="Copy note"
                    onClick={() => copyToClipboard(`ORDER ${String(orderId).slice(-6).toUpperCase()}`)}
                    title={copiedField === 'note' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'note' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
              </>
            )}

            {isCrypto && (
              <>
                <div className="bank-row">
                  <div className="bank-label">Wallet</div>
                  <div className="bank-value monospace">{crypto.address}</div>
                  <button
                    className="copy-btn"
                    aria-label="Copy wallet address"
                    onClick={() => copyToClipboard(crypto.address, 'wallet')}
                    title={copiedField === 'wallet' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'wallet' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Networks</div>
                  <div className="bank-value">{crypto.networks}</div>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Tokens</div>
                  <div className="bank-value">{crypto.tokens}</div>
                </div>
                <div className="bank-row">
                  <div className="bank-label">Amount</div>
                  <div className="bank-value monospace"><strong>${fmtUSD(toPay)}</strong></div>
                  <button
                    className="copy-btn"
                    aria-label="Copy amount"
                    onClick={() => copyToClipboard(fmtUSD(toPay), 'amount')}
                    title={copiedField === 'amount' ? 'Copied' : 'Copy'}
                  >
                    {copiedField === 'amount' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
                  </button>
                </div>
              </>
            )}

            <div className='payment-actions'>
              
              <button
                className="btn btn-primary btn-lg w-100 payment-btn"
                onClick={() => setShowConfirm(true)}
                disabled={updatingPaid || order?.paymentStatus === 'paid' || !paidEnabled}
              >
                {order?.paymentStatus === 'paid'
                  ? 'Already PAID'
                  : updatingPaid
                    ? 'Updating…'
                    : (!paidEnabled ? `Mark as PAID (${countdown}s)` : 'Mark as PAID')
                }
              </button>

              <button
                onClick={() => navigate(`/orders/${orderId}`)}
                className="btn btn-outline-primary w-100 cart-shopping-btn"
              >
                Back to order
              </button>
            </div>
          </div>

          <div className="qr-card">
            <h3>Scan QR</h3>
            <div className="qr-wrapper">
              <img
                src={isBank ? bank.qr : isBinance ? binance.qr : crypto.qr}
                alt="Payment QR code"
                className="qr-image"
              />
            </div>
            {/* <button
              className="btn btn-outline-primary"
              onClick={() => {
                const text = isBank
                  ? `${bank.bankName}\n${bank.accountName}\n${bank.accountNumber}\n${bank.branch}\nAmount: ${fmtUSD(toPay)}`
                  : isBinance
                  ? `Binance ID: ${binance.binanceID}\nAccount: ${binance.accountName}\nAmount: ${fmtUSD(toPay)}`
                  : `Wallet: ${crypto.address}\nNetwork: ${crypto.network}\nAmount: ${fmtUSD(toPay)}`;
                copyToClipboard(text, 'qr');
              }}
              title={copiedField === 'qr' ? 'Copied' : 'Copy details'}
              aria-label="Copy payment details"
            >
              {copiedField === 'qr' ? <Check size={16} color='gray' /> : <Copy size={16} color='gray' />}
            </button>
            <div className="qr-note">
              <small className="muted">Scan the QR in your app to pay. If not supported, copy the details instead.</small>
            </div> */}
          </div>
        </div>
      </div>

      <Toast
        open={toast.open}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />

      {/* Confirmation dialog */}
      <ConfirmationBox
        open={showConfirm}
        title="Mark order as PAID?"
        message={`You are about to mark this order as PAID.
          Order: #${String(orderId).slice(-6).toUpperCase()}
          Amount: ${isBank ? 'Rs. ' + fmtLKR(toPay) : '$' + fmtUSD(toPay)}
          \nMake sure you have completed the payment.`}
        confirmText="Yes, mark as PAID"
        cancelText="Cancel"
        onConfirm={handleMarkPaid}
        onCancel={() => setShowConfirm(false)}
        loading={updatingPaid}
        danger={false}
      />
    </div>
  );
};

export default PaymentDetails;