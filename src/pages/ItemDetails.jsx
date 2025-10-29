import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import itemService from '../services/itemService';
import cartService from '../services/cartService';
import reviewService from '../services/reviewService';
import authService from '../services/authService';
import AuthForm from '../components/AuthForm';
import UpdateReview from '../components/UpdateReview';
import Toast from '../components/Toast';
import '../styles/ItemDetails.css';

const ItemDetails = () => {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [user, setUser] = useState(null);
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [activeTab, setActiveTab] = useState('description');
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });

  // review modal state
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  
  useEffect(() => {
    loadItemDetails();
    loadReviews();
  }, [id]);
  
  useEffect(() => {
      // Check if user is logged in
      const currentUser = authService.getCurrentUser();
      setUser(currentUser);
  
      // Listen for auth changes
      const handleAuthChange = () => {
        const updatedUser = authService.getCurrentUser();
        setUser(updatedUser);
      };
  
      window.addEventListener('auth-changed', handleAuthChange);
  
      return () => {
        window.removeEventListener('auth-changed', handleAuthChange);
      };
    }, []);

  const formatItem = (item) => {
    const price = item.price ?? 0;
    const originalPrice = item.originalPrice ?? item.oldPrice ?? null;
    const discount =
      originalPrice && originalPrice > price
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0;

    return {
      ...item,
      price,
      originalPrice,
      discount,
      shortDescription: item.shortDescription || item.description || '',
      description: item.description || '',
      averageRating: item.averageRating ?? 0,
      reviewCount: item.reviewCount ?? 0,
    };
  };

  const loadItemDetails = async () => {
    try {
      const result = await itemService.getItemById(id);
      if (result.success && result.data) {
        setItem(formatItem(result.data));
      } else {
        setItem(null);
      }
    } catch (error) {
      setToast({ open: true, message: 'Error loading item details', type: 'error' });
    }
    setLoading(false);
  };

  const loadReviews = async () => {
    try {
      const result = await reviewService.getReviewsByItem(id);
      if (result.success) {
        setReviews(Array.isArray(result.data) ? result.data : []);
      }
    } catch (error) {
      setToast({ open: true, message: 'Error loading reviews', type: 'error' });
    }
  };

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

  const handleAddToCart = async () => {
    try {
      const result = await cartService.addToCart(id, quantity);
      if (result.success) {
        window.dispatchEvent(new Event('cart-updated'));
        setToast({ open: true, message: 'Item added to cart successfully!', type: 'success' });
      } else {
        setToast({ open: true, message: result.message || 'Error adding item to cart', type: 'error' });
      }
    } catch (error) {
      setToast({ open: true, message: 'Please login to add items to cart', type: 'error' });
    }
  };

  const handleAuthSuccess = (userData) => {
    setUser(userData);
    setShowAuthForm(false);
  };

  const handleOpenReview = (review = null) => {
    if (!user) {
      setShowAuthForm(true);
      return;
    }
    setEditingReview(review);
    setShowReviewModal(true);
  };

  const handleSavedReview = (saved) => {
    // refresh reviews after add/update/delete
    loadReviews();
  };
  
  if (loading) {
    return (
      <div className="item-details-page">
        <div className="container">
          
          <div className="item-details item-details-skeleton">
            <div className="item-images">
              <div className="main-image skeleton sk-image-large" />
            </div>

            <div className="item-info">
              <div className="skeleton" style={{ width: '60%', height: 22, marginBottom: 10 }} />
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
                <div className="skeleton" style={{ width: 100, height: 18 }} />
                <div className="skeleton" style={{ width: 60, height: 14 }} />
              </div>

              <div className="skeleton" style={{ width: 180, height: 36, marginBottom: 12 }} />
              <div className="skeleton" style={{ width: '42%', height: 18, marginBottom: 12 }} />

              <div style={{ display: 'flex', gap: 10 }}>
                <div className="skeleton" style={{ width: 140, height: 40, borderRadius: 10 }} />
                <div className="skeleton" style={{ width: 140, height: 40, borderRadius: 10 }} />
              </div>
            </div>
          </div>

          <div className="item-tabs-skel" style={{ marginTop: 16 }}>
            <div className="skeleton" style={{ width: 160, height: 18, marginBottom: 10 }} />
            <div className="skeleton" style={{ width: '100%', height: 120, borderRadius: 12 }} />
          </div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="container">
        <div className="alert alert-danger">Item not found</div>
      </div>
    );
  }

  return (
    <div className="item-details-page" style={{ position: 'relative' }}>
      <div className="container">
        <div className="item-details stretch-columns">
           <div className="item-images">
             <div className="main-image">
               <img src={item.bannerLink} alt={item.name} loading="lazy" />
                 {item.discount > 0 && (
                   <span className="discount-badge">-{item.discount}%</span>
                 )}
               </div>
             </div>
 
             <div className="item-info">
              {/* {item.duration !== undefined && item.duration !== null && (
                <div className="duration-label">
                  {formatDurationLabel(item.duration)}
                </div>
              )} */}
            <h1>{item.name} {formatDurationLabel(item.duration)}</h1>
            <div className="item-rating">
              <span className="stars">
                {[...Array(5)].map((_, i) => (
                  <i 
                    key={i} 
                    className={`star ${i < Math.floor(item.averageRating) ? 'filled' : ''}`}
                  >★</i>
                ))}
              </span>
              <span className="rating-text">
                {(item.averageRating ?? 0).toFixed(1)} ({item.reviewCount})
              </span>
            </div>

            {/* price + actions grouped so CSS can reorder on mobile */}
            <div className="meta-actions">
             <div className="item-details-price">
               {item.discount > 0 && (
                 <span className="original-price">${item.originalPrice}</span>
               )}
               <span className="current-price">${item.price}</span>
               {item.discount > 0 && (
                 <span className="savings">
                   Save ${(Number(item.originalPrice ?? 0) - Number(item.price ?? 0)).toFixed(2)}
                 </span>
               )}
             </div>

             <div className="item-actions item-actions--row">
               <div className="quantity-selector">
                 <label>Quantity:</label>
                 <div className="quantity-controls">
                   <button
                     onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                     disabled={quantity <= 1}
                     className="btn btn-sm btn-outline-secondary"
                     aria-label="Decrease quantity"
                   >
                     -
                   </button>
                   <span className="quantity-value">{quantity}</span>
                   <button
                     onClick={() => setQuantity(prev => prev + 1)}
                     className="btn btn-sm btn-outline-secondary"
                     aria-label="Increase quantity"
                   >
                     +
                   </button>
                 </div>
               </div>

               {user ? (
                 <button 
                   onClick={handleAddToCart}
                   className="btn btn-primary btn-lg add-to-cart-btn"
                 >
                   Add to Cart - ${(item.price * quantity).toFixed(2)}
                 </button>
               ) : (
                 <button 
                   onClick={() => setShowAuthForm(true)}
                   className="btn btn-primary btn-lg add-to-cart-btn"
                 >
                   Login / Register
                 </button>
               )}
             </div>
            </div>

            <div className="item-features">
              <div className="feature">
                <i className="feature-icon">✓</i>
                <span>Fast Delivery</span>
              </div>
              <div className="feature">
                <i className="feature-icon">✓</i>
                <span>Lowest price</span>
              </div>
            </div>
          </div>
        </div>

        <div className="item-tabs">
          <div className="tab-headers">
            <button 
              className={`tab-header ${activeTab === 'description' ? 'active' : ''}`}
              onClick={() => setActiveTab('description')}
            >
              Description
            </button>
            <button 
              className={`tab-header ${activeTab === 'reviews' ? 'active' : ''}`}
              onClick={() => setActiveTab('reviews')}
            >
              Reviews ({reviews.length})
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'description' && (
              <div className="description-tab">
                <h3>Product Description</h3>
                {item.description ? (
                  // If description contains HTML tags, render as HTML.
                  // Otherwise render as plain text preserving line breaks.
                  (/<\/?[a-z][\s\S]*>/i).test(item.description) ? (
                    <div dangerouslySetInnerHTML={{ __html: item.description }} />
                  ) : (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{item.description}</div>
                  )
                ) : (
                  <div className="muted">No description available.</div>
                )}
                <div className="item-meta">
                  <p><strong>Validity period:</strong> {formatDurationLabel(item.duration)}</p>
                  <p><strong>Account type:</strong> {item.accountType || 'N/A'}</p>
                  <p><strong>Market price:</strong> ${item.originalPrice ?? 'N/A'}</p>
                  {/* <p><strong>Created date:</strong> {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'N/A'}</p> */}
                  <p><strong>Last updated:</strong> {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : 'N/A'}</p>
                </div>
                
                {item.features && item.features.length > 0 && (
                  <div className="features-list">
                    <h4>Features:</h4>
                    <ul>
                      {item.features.map((feature, index) => (
                        <li key={index}>{feature}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="reviews-tab">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3>Customer Reviews</h3>
                  {user ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => handleOpenReview(null)}
                    >
                      Add a Review
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={() => setShowAuthForm(true)}
                    >
                      Login to review
                    </button>
                  )}
                </div>
                {reviews.length > 0 ? (
                  <div className="reviews-list">
                    {reviews.map(review => (
                      <div key={review._id} className="review-item">
                        <div className="review-header">
                          <div className="review-rating">
                            {[...Array(5)].map((_, i) => (
                              <i 
                                key={i} 
                                className={`star ${i < review.rating ? 'filled' : ''}`}
                              >★</i>
                            ))}
                          </div>
                          <div className="review-author">
                            {review.user ? `by ${review.user.firstName} ${review.user.lastName}` : 'by Anonymous'}
                          </div>
                          <div className="review-date">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </div>

                          {/* show Update button for user's own review */}
                          {user && review.user && user._id === review.user._id && (
                            <div style={{ marginLeft: 12 }}>
                              {/* <button
                                type="button"
                                className="btn btn-outline-primary"
                                onClick={() => handleOpenReview(review)}
                              >
                                Update
                              </button> */}
                            </div>
                          )}
                        </div>
                        <p className="review-comment">{review.comment}</p>
                      </div>
                    ))} 
                  </div>
                ) : (
                  <p>No reviews yet. Be the first to review this item!</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showAuthForm && (
        <AuthForm 
          onSuccess={handleAuthSuccess}
          onClose={() => setShowAuthForm(false)}
        />
      )}

      {showReviewModal && (
        <UpdateReview
          review={editingReview}
          itemId={item._id}
          onClose={() => { setShowReviewModal(false); setEditingReview(null); }}
          onSaved={(saved) => { handleSavedReview(saved); }}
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

export default ItemDetails;