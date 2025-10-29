import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import itemService from '../services/itemService';
import categoryService from '../services/categoryService';
import api from '../services/api';
import AddCategory from '../components/AddCategory';
import NavBar from '../components/NavBar';
import Toast from '../../components/Toast';
import '../styles/UpdateItem.css';

const defaultForm = {
  name: '',
  category: '',
  duration: '',
  price: '',
  oldPrice: '',
  accountType: 'Provided',
  description: '',
  logoLink: '',
  bannerLink: '',
};

const UpdateItem = () => {
  const { id } = useParams();
  const isEdit = useMemo(() => Boolean(id), [id]);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);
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
    const boot = async () => {
      setLoading(true);
      try {
        // Load categories
        const catRes = await categoryService.getCategories();
        if (catRes.success) setCategories(Array.isArray(catRes.data) ? catRes.data : []);

        if (isEdit) {
          // Load item details
          const itemRes = await itemService.getItemById(id);
          if (itemRes.success && itemRes.data) {
            const it = itemRes.data;
            setForm({
              name: it.name ?? '',
              category: it.category?._id ?? it.category ?? '',
              duration: it.duration ?? '',
              price: it.price ?? '',
              oldPrice: it.oldPrice ?? it.originalPrice ?? '',
              accountType: it.accountType ?? 'Provided',
              description: it.description ?? it.shortDescription ?? '',
              logoLink: it.logoLink ?? '',
              bannerLink: it.bannerLink ?? '',
            });
          }
        }
      } catch (e) {
        console.error(e);
        setToast({ open: true, message: 'Failed to load data.', type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    boot();
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    if (!form.name.trim()) return 'Name is required';
    if (!form.category) return 'Category is required';
    if (!form.duration.trim()) return 'Duration is required';
    if (form.price === '' || isNaN(Number(form.price))) return 'Valid price is required';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const msg = validate();
    if (msg) {
      setToast({ open: true, message: msg, type: 'error' });
      return;
    }
    setSubmitting(true);
    setError('');

    const payload = {
      name: form.name.trim(),
      category: form.category,
      duration: form.duration.trim(),
      price: Number(form.price),
      oldPrice: form.oldPrice === '' ? null : Number(form.oldPrice),
      accountType: form.accountType,
      description: form.description?.trim() || null,
      logoLink: form.logoLink?.trim() || null,
      bannerLink: form.bannerLink?.trim() || null,
    };

    try {
      if (isEdit) {
        await api.put(`/admin/items/${id}`, payload);
        setToast({ open: true, message: 'Item updated successfully', type: 'success' });
      } else {
        await api.post('/admin/items', payload);
        setToast({ open: true, message: 'Item saved successfully', type: 'success' });
      }
      navTimeoutRef.current = setTimeout(() => {
        navigate('/admin/items', { replace: true });
      }, 1500);
    } catch (err) {
      console.error(err);
      setToast({ open: true, message: err?.response?.data?.message || 'Failed to save item', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCategoryCreated = (created) => {
    if (!created) return;
    setCategories((prev) => [created, ...prev]);
    setForm((prev) => ({ ...prev, category: created._id }));
  };

  if (loading) {
    return (
      <div className="admin-page">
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
          <h1>{isEdit ? 'Update Item' : 'Create Item'}</h1>
          <p>{isEdit ? 'Modify item details' : 'Add a new item to your catalog'}</p>
        </div>

        <form className="card filter-card" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}

          <div className="filter-grid">
            <div className="filter-group">
              <label htmlFor="name">Name<span className="req">*</span></label>
              <input
                id="name"
                name="name"
                className="form-control"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Netflix Premium"
              />
            </div>

            
            <div className="filter-group">
              <label htmlFor="category">Category<span className="req">*</span></label>
              <div className="category-group">
                <div className="inline">
                  <select
                    id="category"
                    name="category"
                    className="form-control"
                    value={form.category}
                    onChange={handleChange}
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={() => setShowAddCategory(true)}
                  >
                    New Category
                  </button>
                </div>
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="duration">Duration (months)<span className="req">*</span></label>
              <input
                type='number'
                id="duration"
                name="duration"
                className="form-control"
                value={form.duration}
                onChange={handleChange}
                placeholder="e.g. 1 month"
              />
            </div>

            <div className="filter-group">
              <label htmlFor="accountType">Account Type</label>
              <select
                id="accountType"
                name="accountType"
                className="form-control"
                value={form.accountType}
                onChange={handleChange}
              >
                <option value="Shared">Shared</option>
                <option value="Provided">Provided</option>
                <option value="Personal">Personal</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="price">Price ($)<span className="req">*</span></label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                className="form-control"
                value={form.price}
                onChange={handleChange}
                placeholder="e.g. 9.99"
              />
            </div>

            <div className="filter-group">
              <label htmlFor="oldPrice">Old Price ($)</label>
              <input
                id="oldPrice"
                name="oldPrice"
                type="number"
                min="0"
                step="0.01"
                className="form-control"
                value={form.oldPrice}
                onChange={handleChange}
                placeholder="e.g. 12.99"
              />
            </div>

            <div className="filter-group full">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                rows={4}
                className="form-control"
                value={form.description}
                onChange={handleChange}
                placeholder="Short description of the service"
              />
            </div>

            <div className="filter-group">
              <label htmlFor="logoLink">Logo URL</label>
              <input
                id="logoLink"
                name="logoLink"
                className="form-control"
                value={form.logoLink}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>

            <div className="filter-group">
              <label htmlFor="bannerLink">Banner URL</label>
              <input
                id="bannerLink"
                name="bannerLink"
                className="form-control"
                value={form.bannerLink}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => navigate(-1)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (isEdit ? 'Saving...' : 'Creating...') : (isEdit ? 'Save Changes' : 'Create Item')}
            </button>
          </div>
        </form>
      </div>

      {showAddCategory && (
        <AddCategory
          open={showAddCategory}
          onClose={() => setShowAddCategory(false)}
          onCreated={handleCategoryCreated}
        />
      )}

      <Toast
        open={toast.open}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />
    </div>
  );
};

export default UpdateItem;