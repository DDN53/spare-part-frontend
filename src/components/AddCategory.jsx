import React, { useState } from 'react';
import categoryService from '../services/categoryService';
import '../styles/AddCategory.css';

const AddCategory = ({ open, onClose, onCreated }) => {
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await categoryService.createCategory({ name: name.trim() });
      const created = res?.data || res?.category || res; // accommodate service shape
      if (!created || !created._id) throw new Error('Invalid response');
      onCreated?.(created);
      onClose?.();
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || 'Failed to create category');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="add-category-modal">
      <div className="backdrop" onClick={() => !submitting && onClose?.()} />
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="add-cat-title">
        <div className="dialog-header">
          <h2 id="add-cat-title">New Category</h2>
          <button className="icon-btn" onClick={() => !submitting && onClose?.()} aria-label="Close">✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}
          <div className="form-group">
            <label htmlFor="cat-name">Name</label>
            <input
              id="cat-name"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Streaming"
              disabled={submitting}
            />
          </div>

          <div className="actions">
            <button type="button" className="btn" onClick={() => onClose?.()} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddCategory;