import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import couponService from '../services/couponService';
import categoryService from '../services/categoryService';
import itemService from '../services/itemService';
import NavBar from '../components/NavBar';
import Toast from '../../components/Toast';
import '../styles/UpdateItem.css';

const CreateCoupon = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    code: '',
    type: 'Percentage',
    amount: '',
    expiresAt: '',
    remainingUsers: '',
    validCategory: '',
    validItem: '',
    active: true,
  });
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingCategories, setFetchingCategories] = useState(false);
  const [fetchingItems, setFetchingItems] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const navTimeoutRef = useRef(null);
    
  useEffect(() => {
      return () => {
        if (navTimeoutRef.current) {
          clearTimeout(navTimeoutRef.current);
        }
      };
    }, []);

  useEffect(() => {
    const loadCategories = async () => {
      setFetchingCategories(true);
      try {
        const res = await categoryService.getCategories();
        if (res?.success) setCategories(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        setToast({ open: true, message: err.message || 'Failed to load categories', type: 'error' });
      }
      setFetchingCategories(false);
    };
    loadCategories();
  }, []);

  useEffect(() => {
    // load items for selected category
    const loadItems = async () => {
      const cat = form.validCategory;
      if (!cat) {
        setItems([]);
        return;
      }
      setFetchingItems(true);
      try {
        const res = await itemService.getItems({ category: cat });
        if (res?.success) setItems(Array.isArray(res.data) ? res.data : []);
        else setItems([]);
      } catch (err) {
        setToast({ open: true, message: err.message || 'Failed to load items', type: 'error' });
        setItems([]);
      }
      setFetchingItems(false);
    };
    loadItems();
  }, [form.validCategory]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleCategorySelect = (e) => {
    setForm(prev => ({ ...prev, validCategory: e.target.value || '' , validItem: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const payload = {
      name: form.name.trim(),
      code: (form.code || '').trim().toUpperCase(),
      type: form.type === 'Fixed' ? 'Fixed' : 'Percentage',
      amount: Number(form.amount) || 0,                // was value
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      remainingUsers:                                  // was usageLimit
        form.remainingUsers === '' ? undefined : Number(form.remainingUsers),
      validCategory: form.validCategory || null,
      validItem: form.validItem || null,
      // active is not part of the backend schema; omit it
    };

    try {
      const res = await couponService.createCoupon(payload);
      if (res?.success) {
        setToast({ open: true, message: 'Coupon created successfully', type: 'success' });
        navTimeoutRef.current = setTimeout(() => {
          navigate('/admin/coupons');
        }, 1500);
      } else {
        setToast({ open: true, message: res?.message || 'Failed to create coupon', type: 'error' });
      }
    } catch (err) {
      setToast({ open: true, message: err.response?.data?.message || err.message || 'Network error', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-page">
      <NavBar />
      <div className="container">
        <div className="page-header">
          <h2>Create Coupon</h2>
        </div>
        <form className="card filter-card" onSubmit={handleSubmit}>
          {error && <div className="alert alert-danger">{error}</div>}

          <div className="filter-grid">
            <div className="filter-group">
              <label className="form-label">Name</label>
              <input name="name" className="form-control" value={form.name} onChange={handleChange} required />
            </div>

            <div className="filter-group">
              <label className="form-label">Code</label>
              <input name="code" className="form-control" value={form.code} onChange={handleChange} required />
            </div>

            <div className="filter-group">
              <label className="form-label">Type</label>
              <select name="type" className="form-control" value={form.type} onChange={handleChange}
                style={{ minHeight: '40px' }}
              >
                <option value="Percentage">Percentage</option>
                <option value="Fixed">Fixed</option>
              </select>
            </div>

            <div className="filter-group">
              <label className="form-label">Amount</label>
              <input name="amount" type="number" step="0.01" className="form-control" value={form.amount} onChange={handleChange} required />
            </div>

            <div className="filter-group">
              <label className="form-label">Expires At</label>
              <input name="expiresAt" type="date" className="form-control" value={form.expiresAt} onChange={handleChange} />
            </div>

            <div className="filter-group">
              <label className="form-label">Remaining Uses (leave blank for unlimited)</label>
              <input name="remainingUsers" type="number" className="form-control" value={form.remainingUsers} onChange={handleChange} min="0" />
            </div>

            <div className="filter-group">
              <label className="form-label">Valid Category (optional)</label>
              <select
                name="validCategory"
                className="form-control"
                value={form.validCategory}
                onChange={handleCategorySelect}
                style={{ minHeight: '40px' }}
              >
                <option value="">-- Any category --</option>
                {categories.map(cat => (
                  <option key={cat._id || cat.id} value={cat._id || cat.id}>
                    {cat.name || cat.title || (cat._id || cat.id)}
                  </option>
                ))}
              </select>
              {fetchingCategories && <small>Loading categories…</small>}
            </div>

            <div className="filter-group">
              <label className="form-label">Valid Item (optional)</label>
              <select
                name="validItem"
                className="form-control"
                value={form.validItem}
                onChange={handleChange}
                disabled={!form.validCategory || fetchingItems}
                style={{ minHeight: '40px' }}
              >
                <option value="">{!form.validCategory ? <small className="muted">Select a category to filter items</small> : '-- Any item --'}</option>
                {items.map(it => (
                  <option key={it._id || it.id} value={it._id || it.id}>
                    {it.name || it.title || (it._id || it.id)}
                  </option>
                ))}
              </select>
              {fetchingItems && <small>Loading items…</small>}
            </div>

            <div className="filter-group">
              <label className="form-label">
                <input type="checkbox" name="active" checked={form.active} onChange={handleChange} /> Active
              </label>
            </div>

            <div className="form-actions" style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" type="submit" disabled={loading}>
                {loading ? 'Creating…' : 'Create Coupon'}
              </button>
              <button type="button" className="btn" onClick={() => navigate(-1)}>Cancel</button>
            </div>
          </div>
        </form>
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

export default CreateCoupon;