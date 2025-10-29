import React, { useState, useEffect } from 'react';
import reviewService from '../services/reviewService';
import api from '../services/api';
import '../styles/UpdateReview.css';

const Star = ({ filled, onClick, onMouseEnter, onMouseLeave }) => (
  <button
    type="button"
    className={`ur-star ${filled ? 'filled' : ''}`}
    onClick={onClick}
    onMouseEnter={onMouseEnter}
    onMouseLeave={onMouseLeave}
    aria-label={filled ? 'selected star' : 'star'}
  >
    ★
  </button>
);

const UpdateReview = ({ review = null, itemId = null, onClose, onSaved }) => {
  const [rating, setRating] = useState(review?.rating ?? 5);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setRating(review?.rating ?? 5);
    setComment(review?.comment ?? '');
  }, [review]);

  const validate = () => {
    const e = {};
    if (!rating || rating < 1 || rating > 5) e.rating = 'Please select a rating';
    if (!comment || comment.trim().length < 3) e.comment = 'Please enter at least 3 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = {
        stars: rating,
        description: comment.trim(),
        item: itemId ?? review?.item
      };

      let res;
      if (review && review._id) {
        // try update via API; fallback to create if backend differs
        res = await api.put(`/reviews/${review._id}`, payload);
        // normalise response to match reviewService.createReview return shape
        const data = res.data?.data ?? res.data;
        onSaved && onSaved(data);
      } else {
        const result = await reviewService.createReview(payload);
        if (result.success) {
          onSaved && onSaved(result.data);
        } else {
          setErrors({ general: result.message || 'Unable to save review' });
        }
      }

      onClose && onClose();
    } catch (err) {
      setErrors({ general: err.response?.data?.message ?? 'Network error' });
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!review || !review._id) return;
    if (!window.confirm('Delete this review?')) return;
    setLoading(true);
    try {
      const result = await reviewService.deleteReview(review._id);
      if (result.success) {
        onSaved && onSaved(null);
        onClose && onClose();
      } else {
        setErrors({ general: result.message || 'Unable to delete review' });
      }
    } catch (err) {
      setErrors({ general: 'Network error' });
    }
    setLoading(false);
  };

  return (
    <div className="ur-overlay" role="dialog" aria-modal="true">
      <div className="ur-container">
        <div className="ur-header">
          <h1>{review ? 'Edit Review' : 'Add Review'}</h1>
          <button className="ur-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <form className="ur-form" onSubmit={handleSubmit}>
          {errors.general && <div className="ur-alert">{errors.general}</div>}

          <div className="form-group">
            <label className="form-label">Rating</label>
            <div className="ur-stars" onMouseLeave={() => setHover(0)}>
              {[1,2,3,4,5].map((s) => (
                <Star
                  key={s}
                  filled={ (hover || rating) >= s }
                  onClick={() => setRating(s)}
                  onMouseEnter={() => setHover(s)}
                />
              ))}
            </div>
            {errors.rating && <div className="invalid-feedback">{errors.rating}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">Comment</label>
            <textarea
              name="comment"
              className={`form-control ${errors.comment ? 'is-invalid' : ''}`}
              rows="5"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            {errors.comment && <div className="invalid-feedback">{errors.comment}</div>}
          </div>

          <div className="ur-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : (review ? 'Update Review' : 'Add Review')}
            </button>

            {review && review._id ? (
              <button type="button" className="btn btn-outline-primary" onClick={handleDelete} disabled={loading}>
                Delete
              </button>
            ) : (
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateReview;