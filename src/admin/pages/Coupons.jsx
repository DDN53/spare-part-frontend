import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import couponService from '../services/couponService';
import itemService from '../services/itemService';
import categoryService from '../services/categoryService';
import NavBar from '../components/NavBar';
import Toast from '../../components/Toast';
import ConfirmationBox from '../../components/ConfirmationBox';
import '../styles/AllItems.css';

const Coupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [itemMeta, setItemMeta] = useState({});
  const [categoryMeta, setCategoryMeta] = useState({});
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null); // { id, name }
  const [filters, setFilters] = useState({
    q: '',
    type: '',
    active: '',
  });

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const res = await couponService.getAllCoupons();
      setCoupons(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setToast({ open: true, message: 'Failed to load coupons', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleFilterChange = (field) => (e) => {
    setFilters((prev) => ({ ...prev, [field]: e.target.value }));
  };
  const clearFilters = () => setFilters({ q: '', type: '', active: '' });

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return coupons.filter((c) => {
      if (q && !(String(c.name || '').toLowerCase().includes(q) || String(c.code || '').toLowerCase().includes(q))) return false;
      if (filters.type && c.type !== filters.type) return false;
      if (filters.active !== '') {
        const isActive = typeof c.isActive === 'function' ? c.isActive() : computeActive(c);
        if ((filters.active === 'true' && !isActive) || (filters.active === 'false' && isActive)) return false;
      }
      return true;
    });
  }, [coupons, filters]);

  const computeActive = (c) => {
    try {
      const notExpired = !c.expiresAt || new Date(c.expiresAt).getTime() > Date.now();
      const remainingOk = c.remainingUsers == null || Number(c.remainingUsers) > 0;
      return notExpired && remainingOk;
    } catch {
      return false;
    }
  };

  const fmtAmount = (c) => {
    if (c.type === 'Percentage') return `${Number(c.amount ?? 0)}%`;
    return `$${Number(c.amount ?? 0).toFixed(2)}`;
    };
  const fmtDate = (v) => (v ? new Date(v).toLocaleDateString() : '—');
  const fmtRemaining = (v) => (v == null ? '∞' : String(v));

  const openConfirmDelete = (id, name) => {
    setPendingDelete({ id, name });
    setConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete?.id) return;
    setConfirmLoading(true);
    try {
      const res = await couponService.deleteCoupon(pendingDelete.id);
      if (res?.success === false) {
        setToast({ open: true, message: res.message || 'Failed to delete coupon', type: 'error' });
      } else {
        setToast({ open: true, message: 'Coupon deleted', type: 'success' });
        setCoupons((prev) => prev.filter((x) => x._id !== pendingDelete.id));
      }
    } catch (err) {
      setToast({ open: true, message: 'Failed to delete coupon', type: 'error' });
    } finally {
      setConfirmLoading(false);
      setConfirmOpen(false);
      setPendingDelete(null);
    }
  };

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

  // Load item metadata for coupons that reference a validItem by ID
  useEffect(() => {
    if (!Array.isArray(coupons) || coupons.length === 0) return;
    const ids = new Set();
    for (const c of coupons) {
      const v = c?.validItem;
      if (!v) continue;
      if (typeof v === 'object') {
        if (v.name) continue; // already have name
        if (v._id) ids.add(String(v._id));
      } else {
        ids.add(String(v));
      }
    }
    const missing = [...ids].filter((id) => !itemMeta[id]);
    if (missing.length === 0) return;
    let cancel = false;
    (async () => {
      try {
        const results = await Promise.allSettled(
          missing.map((id) =>
            itemService.getItemById(id).then((res) => ({ id, res }))
          )
        );
        const map = {};
        for (const r of results) {
          if (r.status === 'fulfilled') {
            const { id, res } = r.value;
            const data = res?.data || res?.item || res; // support different shapes
            const item = data?.data || data; // unwrap if { data: {...} }
            if (item && item._id) {
              map[id] = { name: item.name || `Item ${String(id).slice(-6)}` };
            }
          }
        }
        if (!cancel && Object.keys(map).length) {
          setItemMeta((prev) => ({ ...prev, ...map }));
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancel = true;
    };
  }, [coupons, itemMeta]);

  // Load category metadata for coupons that reference a validCategory by ID
  useEffect(() => {
    if (!Array.isArray(coupons) || coupons.length === 0) return;
    const ids = new Set();
    for (const c of coupons) {
      const v = c?.validCategory;
      if (!v) continue;
      if (typeof v === 'object') {
        if (v.name) continue; // already have name
        if (v._id) ids.add(String(v._id));
      } else {
        ids.add(String(v));
      }
    }
    const missing = [...ids].filter((id) => !categoryMeta[id]);
    if (missing.length === 0) return;
    let cancel = false;
    (async () => {
      try {
        const results = await Promise.allSettled(
          missing.map((id) =>
            categoryService.getCategoryById(id).then((res) => ({ id, res }))
          )
        );
        const map = {};
        for (const r of results) {
          if (r.status === 'fulfilled') {
            const { id, res } = r.value;
            const data = res?.data || res;
            const cat = data?.data || data;
            if (cat && (cat._id || cat.id)) {
              map[id] = { name: cat.name || `Category ${String(id).slice(-6)}` };
            }
          }
        }
        if (!cancel && Object.keys(map).length) {
          setCategoryMeta((prev) => ({ ...prev, ...map }));
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancel = true;
    };
  }, [coupons, categoryMeta]);

  const getValidCategoryName = (v) => {
    if (!v) return null;
    if (typeof v === 'object') {
      return v.name || categoryMeta[String(v._id || '')]?.name || v._id || '—';
    }
    return categoryMeta[String(v)]?.name || v;
  };

  const getValidItemName = (v) => {
    if (!v) return null;
    if (typeof v === 'object') {
      return v.name || itemMeta[String(v._id || '')]?.name || v._id || '—';
    }
    // v is an ID string
    return itemMeta[String(v)]?.name || v;
  };

  if (loading) {
    return (
      <div className="admin-page container">
        <div className="loading-container">
          <div className="spinner" />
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
            <h1>Coupons</h1>
            <p>
              {filtered.length} of {coupons.length} coupon(s)
            </p>
          </div>
          <div className="page-header-actions">
            <Link to="/admin/coupons/create" className="btn admin-btn btn-primary">Add +</Link>
          </div>
        </div>

        {/* Filters (reuse AllItems styles) */}
        <section className="filters-card filters-inline">
          <div className="filters-row filters-row-top">
            <div className="filter-group span-2">
              <label htmlFor="q">Search</label>
              <input
                id="q"
                className="form-control"
                type="text"
                placeholder="Search by name or code"
                value={filters.q}
                onChange={handleFilterChange('q')}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="type">Type</label>
              <select
                id="type"
                className="form-control"
                value={filters.type}
                onChange={handleFilterChange('type')}
              >
                <option value="">All</option>
                <option value="Percentage">Percentage</option>
                <option value="Fixed">Fixed</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="active">Status</label>
              <select
                id="active"
                className="form-control"
                value={filters.active}
                onChange={handleFilterChange('active')}
              >
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            <div className="filter-actions" style={{ marginLeft: 'auto' }}>
              <button className="btn btn-outline-primary" onClick={clearFilters} type="button">
                Clear
              </button>
            </div>
          </div>
        </section>

        <div className="card admin-items-card">
          <div className="card-body">
            <div className="admin-table-wrap">
              <table className="admin-items-table">
                <thead>
                  <tr>
                    <th>Coupon</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Expires</th>
                    <th>Remaining</th>
                    <th>Valid For</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => {
                    const validItemName = getValidItemName(c.validItem);
                    const validCatName = getValidCategoryName(c.validCategory);
                    const validFor = validItemName
                      ? `Item: ${validItemName}`
                      : validCatName
                      ? `Category: ${validCatName}`
                      : 'Any';
                    const isActive = computeActive(c);
                    return (
                      <tr key={c._id}>
                        <td className="admin-item-name">
                          <div className="admin-item-name-wrap">
                            <div>
                              <div className="admin-row-item-title">
                                {c.name || '—'} {isActive ? '' : <span className="strikethrough">(inactive)</span>}
                              </div>
                              <div className="admin-row-item-sub">{c.code}</div>
                            </div>
                          </div>
                        </td>
                        <td>{c.type}</td>
                        <td>{fmtAmount(c)}</td>
                        <td>{fmtDate(c.expiresAt)}</td>
                        <td>{fmtRemaining(c.remainingUsers)}</td>
                        <td>{validFor}</td>
                        <td className="admin-actions-cell">
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="icon-btn danger"
                              title="Delete"
                              aria-label="Delete coupon"
                              onClick={() => openConfirmDelete(c._id, c.name)}
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                        No coupons match your filters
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
        title="Delete coupon"
        message={`Delete "${pendingDelete?.name || 'this coupon'}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        danger
        loading={confirmLoading}
        onCancel={() => {
          setConfirmOpen(false);
          setPendingDelete(null);
        }}
        onConfirm={handleConfirmDelete}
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

export default Coupons;