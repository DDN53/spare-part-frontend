import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MessageSquare, Pencil } from 'lucide-react';
import NavBar from '../components/NavBar';
import checkoutService from '../services/checkoutService';
import Toast from '../../components/Toast';
import ConfirmationBox from '../../components/ConfirmationBox';
import '../styles/AdminOrderDetails.css';

const fmtMoney = (v) => {
  const n = Number(v ?? 0);
  return isNaN(n) ? '—' : `$${n.toFixed(2)}`;
};

const AdminOrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [itemMeta, setItemMeta] = useState({});
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });

  // Confirmation state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingChange, setPendingChange] = useState(null); // { field, toValue, fromValue }

  const loadOrder = async () => {
    setLoading(true);
    try {
      const resp = await checkoutService.getOrderByIdAdmin(id);
      if (resp.success) {
        setOrder(resp.data || null);
      } else {
        setOrder(null);
      }
    } catch (err) {
      setToast({ open: true, message: 'Failed to load order', type: 'error' });
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const itemsCount = useMemo(() => {
    if (!order?.items) return 0;
    return order.items.reduce((s, it) => s + (it.count || it.quantity || 0), 0);
  }, [order]);

  const handleUpdateField = async (field, value) => {
    if (!order) return;
    const prev = order;
    setUpdating(true);
    try {
      const res = await checkoutService.updateOrder(order._id, { [field]: value });
      if (!res || res.success === false) {
        setToast({ open: true, message: 'Failed to update status', type: 'error' });
        setOrder(prev);
        return;
      }
      if (res.data && res.data._id) {
        setOrder(res.data);
        setToast({ open: true, message: 'Status updated successfully', type: 'success' });
      } else {
        // fallback optimistic if no body returned
        setOrder({ ...prev, [field]: value });
      }
    } catch (err) {
      setToast({ open: true, message: 'Failed to update status', type: 'error' });
      setOrder(prev);
    } finally {
      setUpdating(false);
    }
  };

  const openConfirm = (field, toValue) => {
    if (!order) return;
    const fromValue = order[field];
    setPendingChange({ field, toValue, fromValue });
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

  if (!order) {
    return (
      <div className="admin-page">
        <NavBar />
        <div className="container">
          <div className="card">
            <div className="card-body">
              <p style={{ color: 'var(--muted)' }}>Order not found.</p>
              <button className="btn" onClick={() => navigate(-1)}>Back</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const created = order.createdAt ? new Date(order.createdAt).toLocaleString() : '—';
  const user = order.userId && typeof order.userId === 'object' ? order.userId : null;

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

  const getItemDuration = (it) => {
    // priority: snapshot duration -> embedded item.duration -> fetched meta duration -> fallback
    return (
      it?.duration ||
      (it?.item && typeof it.item === 'object' ? it.item.duration : null) ||
      (itemMeta[getItemId(it)]?.duration) ||
      '—'
    );
  };

  return (
    <div className="admin-page">
      <NavBar />
      <div className="container">
        <div className="page-header">
          <div className="page-header-title">
            <h1>Order #{String(order._id).slice(-6).toUpperCase()}</h1>
            <p>Created {created} • {itemsCount} item(s)</p>
          </div>
        </div>

        <div className="card admin-items-card">
          <div className="card-body">
            <div className="admin-two-col">
              <section className="admin-col">
                <h3>Customer</h3>
                <div className="kv">
                  <div className="k">Name</div>
                  <div className="v">
                    {user
                      ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || '—'
                      : '—'}
                    <button 
                      className="icon-btn detail-btn" 
                      title="Message user"
                      onClick={() => navigate(`/admin/support/${user?._id}`)}
                    >
                      <MessageSquare size={16} />
                    </button>
                    <button 
                      className="icon-btn detail-btn" 
                      title="Edit user"
                      onClick={() => navigate(`/admin/users/${user?._id}`)}
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                </div>
                <div className="kv">
                  <div className="k">Email</div>
                  <div className="v">{user?.email || order.billingEmail || '—'}</div>
                </div>
                <div className="kv">
                  <div className="k">User ID</div>
                  <div className="v" style={{ fontFamily: 'monospace' }}>
                    {user?._id || (typeof order.userId === 'string' ? order.userId : '—')}
                  </div>
                </div>
              </section>

              <section className="admin-col">
                <h3>Payment</h3>
                <div className="kv">
                  <div className="k">Method</div>
                  <div className="v" style={{ textTransform: 'capitalize' }}>
                    {order.paymentMethod || '—'}
                  </div>
                </div>
                <div className="kv">
                  <div className="k">Payment Status</div>
                  <div className="v">
                    <select
                      className="form-control"
                      style={{ minWidth: 140, minHeight: 40, fontSize: 13 }}
                      value={order.paymentStatus ?? 'pending'}
                      disabled={updating}
                      onChange={(e) => openConfirm('paymentStatus', e.target.value)}
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="verified">Verified</option>
                      <option value="failed">Failed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>
                </div>
                <div className="kv">
                  <div className="k">Order Status</div>
                  <div className="v">
                    <select
                      className="form-control"
                      style={{ minWidth: 140, minHeight: 40, fontSize: 13 }}
                      value={order.orderStatus ?? 'pending'}
                      disabled={updating}
                      onChange={(e) => openConfirm('orderStatus', e.target.value)}
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              </section>
            </div>

            <hr style={{ margin: '16px 0' }} />

            <h3>Items</h3>
            <div className="admin-table-wrap">
              <table className="admin-items-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th style={{ textAlign: 'right' }}>Unit Price</th>
                    <th style={{ textAlign: 'right' }}>Qty</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td>
                        <div className="row-item-title">
                          {getItemName(it)} (
                          {getItemDuration(it) === '12' && <span>1 year</span>}
                          {getItemDuration(it) === '1' ? <span>1 month</span> : <span>{getItemDuration(it)} months</span>}
                          )
                          <button 
                            className="icon-btn detail-btn" 
                            title="Edit Item"
                            onClick={() => {
                              const itemId = it?.item && typeof it.item === 'object' ? it.item._id : it?.item;
                              if (itemId) navigate(`/admin/items/update/${itemId}`);
                            }}
                          >
                            <Pencil size={16} />
                          </button>
                        </div>
                        <div className="row-item-sub" style={{ color: 'var(--muted)', fontSize: 12 }}>
                          ID: {typeof it.item === 'object' ? it.item._id : String(it.item)}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>{fmtMoney(it.price)}</td>
                      <td style={{ textAlign: 'right' }}>{it.count ?? it.quantity ?? 0}</td>
                      <td style={{ textAlign: 'right' }}>{fmtMoney(it.subtotal)}</td>
                    </tr>
                  ))}
                  {(order.items || []).length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)', padding: 16 }}>
                        No items
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'right' }}>Discount</td>
                    <td style={{ textAlign: 'right' }}>
                      -{fmtMoney(order.discountAmount ?? 0)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'right', fontWeight: 600 }}>Total</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>
                      {fmtMoney(order.totalAmount ?? order.amount ?? 0)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button className="btn" onClick={() => navigate(-1)}>Back</button>
              <Link className="btn btn-outline-primary" to="/admin/orders">All Orders</Link>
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
        loading={updating}
        disableOutsideClose={false}
        onCancel={() => {
          setConfirmOpen(false);
          setPendingChange(null);
        }}
        onConfirm={async () => {
          if (pendingChange) {
            const { field, toValue } = pendingChange;
            await handleUpdateField(field, toValue);
          }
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

export default AdminOrderDetails;