import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import itemService from '../services/itemService';
import api from '../services/api';
import NavBar from '../components/NavBar';
import categoryService from '../services/categoryService';
import Toast from '../../components/Toast';
import '../styles/AllItems.css';
import ConfirmationBox from '../../components/ConfirmationBox';

const AllItems = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({
    q: '',
    category: '',
    accountType: '',
    durationMin: '',
    durationMax: '',
    priceMin: '',
    priceMax: '',
    soldMin: '',
    soldMax: '',
    ratingMin: '',
    ratingMax: '',
  });
  const navigate = useNavigate();
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null); // { id, name }

  const fmtPrice = (v) => (v == null ? '—' : `$${Number(v).toFixed(2)}`);

  const loadItems = async () => {
    try {
      const res = await itemService.getItems();
      setItems(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setToast({ open: true, message: 'Failed to load items', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      if (categoryService?.getCategories) {
        const res = await categoryService.getCategories();
        const list = res?.data || res;
        setCategories(Array.isArray(list) ? list : []);
      } else {
        const res = await api.get('/categories');
        const list = res?.data?.data || res?.data;
        setCategories(Array.isArray(list) ? list : []);
      }
    } catch (err) {
      setToast({ open: true, message: 'Failed to load categories', type: 'error' });
    }
  };

  useEffect(() => {
    loadItems();
    loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (field) => (e) => {
    setFilters((prev) => ({ ...prev, [field]: e.target.value }));
  };
  const clearFilters = () =>
    setFilters({
      q: '',
      category: '',
      accountType: '',
      durationMin: '',
      durationMax: '',
      priceMin: '',
      priceMax: '',
      soldMin: '',
      soldMax: '',
      ratingMin: '',
      ratingMax: '',
    });

  const uniqueAccountTypes = useMemo(() => {
    const set = new Set(items.map((i) => i.accountType).filter(Boolean));
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const num = (v) => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
    const q = filters.q.trim().toLowerCase();
    const dMin = num(filters.durationMin);
    const dMax = num(filters.durationMax);
    const pMin = num(filters.priceMin);
    const pMax = num(filters.priceMax);
    const sMin = num(filters.soldMin);
    const sMax = num(filters.soldMax);
    const rMin = num(filters.ratingMin);
    const rMax = num(filters.ratingMax);

    return items.filter((it) => {
      // search by name
      if (q && !(String(it.name || '').toLowerCase().includes(q))) return false;

      // category (supports object or id/string)
      if (filters.category) {
        const catId = typeof it.category === 'object' && it.category ? (it.category._id || it.category.id) : it.category;
        const catMatch =
          String(catId || '').toLowerCase() === String(filters.category).toLowerCase() ||
          (typeof it.category === 'object' && it.category?.name && it.category.name.toLowerCase() === String(filters.category).toLowerCase());
        if (!catMatch) return false;
      }

      // account type
      if (filters.accountType && String(it.accountType || '') !== filters.accountType) return false;

      // duration minutes
      const dur = Number(it.duration ?? it.serviceDuration ?? 0);
      if (dMin != null && dur < dMin) return false;
      if (dMax != null && dur > dMax) return false;

      // price
      const price = Number(it.price ?? 0);
      if (pMin != null && price < pMin) return false;
      if (pMax != null && price > pMax) return false;

      // sold
      const sold = Number(it.sold ?? 0);
      if (sMin != null && sold < sMin) return false;
      if (sMax != null && sold > sMax) return false;

      // rating
      const rating = Number(it.rating ?? 0);
      if (rMin != null && rating < rMin) return false;
      if (rMax != null && rating > rMax) return false;

      return true;
    });
  }, [items, filters]);

  const openConfirmDelete = (id, name) => {
    setPendingDelete({ id, name });
    setConfirmOpen(true);
  };

  return (
    <div className="admin-page">
      <NavBar />
      <div className="container">
        <div className="page-header">
          <div className="page-header-title">
            <h1>All Items</h1>
            <p>
              {filteredItems.length} of {items.length} item(s)
            </p>
          </div>

          <div className="page-header-actions">
            <Link to="/admin/items/add" className="btn admin-btn btn-primary">Add +</Link>
          </div>
        </div>

        {/* Filters section - split into two rows: top = search + dropdowns, bottom = min/max controls */}
        <section className="filters-card filters-inline">
          <div className="filters-row filters-row-top">
            <div className="filter-group span-2">
              <label htmlFor="q">Search</label>
              <input
                id="q"
                className="form-control"
                type="text"
                placeholder="Search by name"
                value={filters.q}
                onChange={handleFilterChange('q')}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                className="form-control"
                value={filters.category}
                onChange={handleFilterChange('category')}
              >
                <option value="">All</option>
                {categories.map((c) => (
                  <option key={c._id || c.id || c.name} value={c._id || c.id || c.name}>
                    {c.name || c._id || c.id}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="accountType">Account Type</label>
              <select
                id="accountType"
                className="form-control"
                value={filters.accountType}
                onChange={handleFilterChange('accountType')}
              >
                <option value="">All</option>
                {uniqueAccountTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-actions" style={{ marginLeft: 'auto' }}>
              <button className="btn btn-outline-primary" onClick={clearFilters} type="button">
                Clear
              </button>
            </div>
          </div>

          <div className="filters-row filters-row-bottom" aria-hidden={false}>
            <div className="filter-group">
              <label>Duration (min)</label>
              <div className="minmax">
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Min"
                  value={filters.durationMin}
                  onChange={handleFilterChange('durationMin')}
                />
                <span className="sep">-</span>
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Max"
                  value={filters.durationMax}
                  onChange={handleFilterChange('durationMax')}
                />
              </div>
            </div>

            <div className="filter-group">
              <label>Price</label>
              <div className="minmax">
                <input
                  className="form-control"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  placeholder="Min"
                  value={filters.priceMin}
                  onChange={handleFilterChange('priceMin')}
                />
                <span className="sep">-</span>
                <input
                  className="form-control"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  placeholder="Max"
                  value={filters.priceMax}
                  onChange={handleFilterChange('priceMax')}
                />
              </div>
            </div>

            <div className="filter-group">
              <label>Sold</label>
              <div className="minmax">
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Min"
                  value={filters.soldMin}
                  onChange={handleFilterChange('soldMin')}
                />
                <span className="sep">-</span>
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Max"
                  value={filters.soldMax}
                  onChange={handleFilterChange('soldMax')}
                />
              </div>
            </div>

            <div className="filter-group">
              <label>Rating</label>
              <div className="minmax">
                <input
                  className="form-control"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="5"
                  placeholder="Min"
                  value={filters.ratingMin}
                  onChange={handleFilterChange('ratingMin')}
                />
                <span className="sep">-</span>
                <input
                  className="form-control"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="5"
                  placeholder="Max"
                  value={filters.ratingMax}
                  onChange={handleFilterChange('ratingMax')}
                />
              </div>
            </div>
          </div>
        </section>

        <div className="card admin-items-card">
          <div className="card-body">
            <div className="admin-table-wrap">
              <table className="admin-items-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Category</th>
                    <th>Duration</th>
                    <th>Price</th>
                    <th>Account Type</th>
                    <th>Sold</th>
                    <th>Rating</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((it) => {
                    const categoryName =
                      typeof it.category === 'object' && it.category
                        ? it.category.name || it.category._id || '—'
                        : it.category || '—';
                    return (
                      <tr key={it._id}>
                        <td className="admin-item-name">
                          <div className="admin-item-name-wrap">
                            {it.logoLink ? (
                              <img src={it.logoLink} alt={it.name} className="admin-row-item-logo" />
                            ) : (
                              <div className="admin-row-item-logo placeholder" aria-hidden="true" />
                            )}
                            <div>
                              <div className="admin-row-item-title">{it.name || '—'}</div>
                              {it.description ? (
                                <div className="admin-row-item-sub" title={it.description}>
                                  {it.description.length > 50
                                    ? `${it.description.slice(0, 50)}…`
                                    : it.description}
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td>{categoryName}</td>
                        <td>{it.duration ?? it.serviceDuration ?? '—'}</td>
                        <td>{fmtPrice(it.price)}</td>
                        <td>{it.accountType || '—'}</td>
                        <td>{it.sold ?? 0}</td>
                        <td>{it.rating ?? '—'}</td>
                        <td className="admin-actions-cell">
                          <div className="admin-row-actions">
                            <Link
                              to={`/items/${it._id}`}
                              className="icon-btn"
                              title="View"
                              aria-label="View"
                            >
                              <Eye size={18} />
                            </Link>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Edit"
                              aria-label="Edit"
                              onClick={() => navigate(`/admin/items/update/${it._id}`)}
                            >
                              <Pencil size={18} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              title="Delete"
                              aria-label="Delete"
                              onClick={() => openConfirmDelete(it._id, it.name)}
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                        No items match your filters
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
        title="Delete item"
        message={`Delete "${pendingDelete?.name || 'this item'}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        danger
        loading={confirmLoading}
        onCancel={() => {
          setConfirmOpen(false);
          setPendingDelete(null);
        }}
        onConfirm={async () => {
          if (!pendingDelete?.id) return;
          setConfirmLoading(true);
          try {
            await api.delete(`/admin/items/${encodeURIComponent(pendingDelete.id)}`);
            setItems((prev) => prev.filter((it) => it._id !== pendingDelete.id));
            setToast({ open: true, message: 'Item deleted', type: 'success' });
          } catch (err) {
            setToast({ open: true, message: 'Failed to delete item', type: 'error' });
          } finally {
            setConfirmLoading(false);
            setConfirmOpen(false);
            setPendingDelete(null);
          }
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

export default AllItems;