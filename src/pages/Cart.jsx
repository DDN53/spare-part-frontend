import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import cartService from '../services/cartService';
import authService from '../services/authService';
import checkoutService from '../services/checkoutService';
import { useAuth } from '../hooks/useAuth';
import Toast from '../components/Toast';
import '../styles/Cart.css';

const Cart = () => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState({});
  const [placingOrder, setPlacingOrder] = useState(false);
  const navigate = useNavigate();
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });

  const { user, isAuthenticated } = useAuth();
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

  useEffect(() => {
    if (isAuthenticated) {
      loadCart();
    } else {
      setLoading(false);
      setCartItems([]);
    }
  }, [isAuthenticated]);

  // Listen for auth events
  useEffect(() => {
    const handleAuthExpired = () => {
      // Clear cart data when auth expires
      setCartItems([]);
      setLoading(false);
      // Navigate to login page
      navigate('/auth');
    };

    const handleAuthChanged = () => {
      // Reload cart when auth changes (login/logout)
      const currentUser = authService.getCurrentUser();
      if (currentUser) {
        loadCart();
      } else {
        setCartItems([]);
        setLoading(false);
      }
    };

    window.addEventListener('auth-expired', handleAuthExpired);
    window.addEventListener('auth-changed', handleAuthChanged);

    return () => {
      window.removeEventListener('auth-expired', handleAuthExpired);
      window.removeEventListener('auth-changed', handleAuthChanged);
    };
  }, [navigate]);

  const loadCart = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const result = await cartService.getCart();
      if (result.success) {
        const items = Array.isArray(result.data) ? result.data : [];
        setCartItems(
          items.map(item => ({
            ...item,
            quantity: item.count ?? item.quantity ?? 1,
          }))
        );
      }
    } catch (error) {
      setToast({ open: true, message: 'Error loading cart', type: 'error' });
      // If it's an auth error, the interceptor will handle it
      if (error.response?.status === 401) {
        // Auth error will be handled by interceptor
        return;
      }
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1 || !isAuthenticated) return;

    setUpdating(prev => ({ ...prev, [itemId]: true }));

    try {
      const result = await cartService.updateCartItem(itemId, newQuantity);
      if (result.success) {
        setCartItems(prev =>
          prev.map(item =>
            item._id === itemId
              ? { ...item, quantity: newQuantity, count: newQuantity }
              : item
          )
        );
        window.dispatchEvent(new Event('cart-updated'));
      }
    } catch (error) {
      setToast({ open: true, message: 'Error updating cart item', type: 'error' });
      // Auth errors will be handled by interceptor
    } finally {
      setUpdating(prev => ({ ...prev, [itemId]: false }));
    }
  };

  const removeItem = async (itemId) => {
    if (!isAuthenticated) return;

    try {
      const result = await cartService.removeFromCart(itemId);
      if (result.success) {
        setCartItems(prev => prev.filter(item => item._id !== itemId));
        window.dispatchEvent(new Event('cart-updated'));
        setToast({ open: true, message: 'Item removed from cart', type: 'success' });
      }
    } catch (error) {
      setToast({ open: true, message: 'Error removing cart item', type: 'error' });
      // Auth errors will be handled by interceptor
    }
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((sum, cartItem) => {
      const price = cartItem.item?.price ?? 0;
      const quantity = cartItem.quantity ?? cartItem.count ?? 0;
      return sum + price * quantity;
    }, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const tax = subtotal * 0.04;
    return subtotal + tax;
  };

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate('/');
      return;
    }
    if (!cartItems.length) return;
    
    setPlacingOrder(true);
    try {
      const res = await checkoutService.createOrder({ paymentMethod: 'binance' });
      if (res?.success) {
        setCartItems([]);
        window.dispatchEvent(new Event('cart-updated'));
        navigate(`/orders/${res.data._id}`);
      } else {
        setToast({ open: true, message: res?.message || 'Failed to create order', type: 'error' });
      }
    } catch (err) {
      setToast({ open: true, message: err?.message || 'Checkout error', type: 'error' });
      // Auth errors will be handled by interceptor
      if (err.response?.status !== 401) {
        setToast({ open: true, message: err.message || 'Network error creating order', type: 'error' });
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  // Show login prompt if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="page-header">
            <h1>Shopping Cart</h1>
          </div>
          <div className="empty-cart">
            <h2>Please log in to view your cart</h2>
            <p>You need to be logged in to access your shopping cart.</p>
            <Link to="/auth" className="btn btn-primary">
              Login / Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Loading skeleton (replaces spinner)
  if (loading) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="page-header">
            <h1>Shopping Cart</h1>
            <div className="skeleton sk-header-p" />
          </div>

          <div className="cart-content cart-skeleton">
            <div className="cart-items">
              {[1, 2].map((n) => (
                <div key={n} className="cart-item-skel">
                  <div className="skeleton sk-cart-image" />
                  <div className="cart-item-skel-info">
                    <div className="skeleton sk-cart-item-h1" />
                    <div className="skeleton sk-cart-item-p" />
                  </div>
                  <div className="skeleton sk-item-total" />
                  <div className="skeleton sk-item-qty" />
                  <div className="skeleton sk-item-btn sk-cart-delete-btn" />
                </div>
              ))}
            </div>

            <div className="cart-summary">
              <div className="summary-card">
                <div className="skeleton" style={{ width: '60%', height: 20, marginBottom: 10 }} />
                <div className="skeleton sk-item-total sk-cart-total" />
                <div className="skeleton sk-item-total sk-cart-total" />
                <div className="skeleton sk-item-btn sk-cart-btn" />
                <div className="skeleton sk-item-btn sk-cart-btn" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container">
        <div className="page-header">
          <h1>Shopping Cart</h1>
          <p>{cartItems.length} item(s) in your cart</p>
        </div>

        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <h2>Your cart is empty</h2>
            <p>Looks like you haven't added any premium services to your cart yet.</p>
            <Link to="/items" className="btn btn-primary">
              Browse Premium Services
            </Link>
          </div>
        ) : (
          <div className="cart-content">
            <div className="cart-items">
              {cartItems.map(cartItem => {
                const unitPrice = Number(cartItem.item?.price ?? 0);
                const quantity = cartItem.quantity ?? cartItem.count ?? 0;
                const lineTotal = unitPrice * quantity;
                return (
                  <div key={cartItem._id} className="cart-item">
                    <div className='cart-item-header'>
                      <div className="cart-item-image">
                        <img src={cartItem.item?.logoLink} alt={cartItem.item?.name} />
                      </div>
                      
                      <div className='cart-item-details'>
                        <h3>
                          <Link to={`/items/${cartItem.item._id}`}>
                            {cartItem.item.name}
                          </Link>
                        </h3>
                        <div className="item-price">
                          {fmt(unitPrice)}
                        </div>
                      </div>
                    </div>

                    <div className="item-quantity">
                      <label>Quantity:</label>
                      <div className="quantity-controls">
                        <button 
                          onClick={() => updateQuantity(cartItem._id, cartItem.quantity - 1)}
                          disabled={cartItem.quantity <= 1 || updating[cartItem._id]}
                          className="btn btn-sm btn-outline-secondary"
                        >
                          -
                        </button>
                        <span className="quantity-value">{quantity}</span>
                        <button 
                          onClick={() => updateQuantity(cartItem._id, cartItem.quantity + 1)}
                          disabled={updating[cartItem._id]}
                          className="btn btn-sm btn-outline-secondary"
                        >
                          +
                        </button>
                      </div>

                      <div className="item-total">
                        <button 
                        type="button"
                        onClick={() => removeItem(cartItem._id)}
                        className="btn btn-sm btn-outline-primary"
                        aria-label="Remove item"
                        title="Remove"
                      >
                        <Trash2 size={16} />
                      </button>
                      </div>
                    </div>

                    {/* <div className="item-actions">
                      <button 
                        type="button"
                        onClick={() => removeItem(cartItem._id)}
                        className="btn btn-sm btn-danger"
                        aria-label="Remove item"
                        title="Remove"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div> */}
                  </div>
                );
              })}
            </div>

            <div className="cart-summary">
              <div className="summary-card">
                <h3>Order Summary</h3>
                
                <div className="summary-line">
                  <span>Subtotal:</span>
                  <span>{fmt(calculateSubtotal())}</span>
                </div>
                
                <div className="summary-line">
                  <span>Processing fees:</span>
                  <span>{fmt(calculateSubtotal() * 0.04)}</span>
                </div>
                
                <div className="summary-line total">
                  <span>Total:</span>
                  <span>{fmt(calculateTotal())}</span>
                </div>

                <button
                  className="btn btn-primary btn-lg w-100 checkout-btn"
                  onClick={handleCheckout}
                  disabled={placingOrder || cartItems.length === 0}
                >
                  {placingOrder ? 'Creating Order…' : 'Proceed to Checkout'}
                </button>

                <button
                  className="btn btn-outline-primary btn-lg w-100 cart-shopping-btn"
                  onClick={() => navigate("/items")}
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        )}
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

export default Cart;