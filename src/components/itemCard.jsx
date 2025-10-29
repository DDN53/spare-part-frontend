import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/itemCard.css';
import authService from '../services/authService';

const ItemCard = ({ item, onAddToCart, showActions = true, loading = false }) => {
  // skeleton mode
  if (loading) {
    return (
      <div className="item-card item-card-skeleton">
        <div className="item-image">
          <div className="sk-image skeleton" />
        </div>

        <div className="item-content">
          <div className="skeleton sk-title" />
          <div className="skeleton sk-desc" />

          <div className="item-footer">
            <div className="item-price">
              <div className="skeleton sk-price" />
            </div>

            <div className="item-rating">
              <div className="skeleton sk-rating" />
            </div>

            <div className="item-bottom-actions">
              <div className="skeleton sk-btn" />
              <div className="skeleton sk-btn" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!item) return null;

  const avg = Math.round(item.averageRating ?? 0);
  const reviewCount = item.reviewCount ?? 0;

  // currency display only (do not affect calculations)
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

  // new helper for duration label
  const formatDurationLabel = (d) => {
    if (!d && d !== 0) return null;
    if (d == 1) return '1 Month';
    if (d % 12 === 0) {
      const years = d / 12;
      return `${years} ${years === 1 ? 'Year' : 'Years'}`;
    }
    return `${d} Months`;
  };

  return (
    <div className="item-card">
      <div className="item-image">
        <img src={item.bannerLink} alt={item.name} />
        {item.discount > 0 && (
          <span className="discount-badge">-{item.discount}%</span>
        )}
      </div>

      <div className="item-content">
        <h3>{item.name} ({formatDurationLabel(item.duration)})</h3>
        <p className="item-description">{(item.shortDescription || '').slice(0, 50) + ((item.shortDescription || '').length > 50 ? '...' : '')}</p>

        {/* Footer pushed to bottom */}
        <div className="item-footer">
          <div className="item-price">
            {item.discount > 0 && (
              <span className="original-price">{fmt(item.originalPrice)}</span>
            )}
            <span className="current-price">{fmt(item.price)}</span>
          </div>

          <div className="item-rating">
            <span className="stars">
              {[...Array(5)].map((_, i) => (
                <i
                  key={i}
                  className={`star ${i < avg ? 'filled' : ''}`}
                >
                  ★
                </i>
              ))}
            </span>
            <span className="rating-count">({reviewCount})</span>
          </div>

          {showActions && (
            <div className="item-bottom-actions">
              <Link to={`/items/${item._id}`} className="btn btn-outline-primary">
                View Details
              </Link>
              {typeof onAddToCart === 'function' ? (
                <button
                  onClick={() => onAddToCart(item._id)}
                  className="btn btn-primary"
                >
                  Add to Cart
                </button>
              ) : (
                <Link to={`/items/${item._id}`} className="btn btn-primary">
                  Explore
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ItemCard;