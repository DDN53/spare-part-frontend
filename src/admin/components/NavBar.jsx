import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import cartService from '../services/cartService';
import { DollarSign, ShoppingCart, LogOut } from 'lucide-react';
import '../styles/NavBar.css';

const NavBar = () => {
  // initialize from authService to avoid null access on first render
  const [user, setUser] = useState(authService.getCurrentUser());
  const [cartCount, setCartCount] = useState(0);
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const onRefresh = () => window.location.reload();
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is logged in
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);

    // Get cart count
    updateCartCount();

    // Listen for auth changes
    const handleAuthChange = () => {
      const updatedUser = authService.getCurrentUser();
      setUser(updatedUser);
      updateCartCount();
    };

    window.addEventListener('auth-changed', handleAuthChange);
    window.addEventListener('cart-updated', updateCartCount);

    return () => {
      window.removeEventListener('auth-changed', handleAuthChange);
      window.removeEventListener('cart-updated', updateCartCount);
    };
  }, []);

  const updateCartCount = async () => {
    try {
      const count = await cartService.getCartItemCount();
      setCartCount(count);
    } catch (error) {
      console.error('Error getting cart count:', error);
    }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setCartCount(0);
  };

  const handleAuthSuccess = (userData) => {
    setUser(userData);
    setShowAuthForm(false);
    updateCartCount();
  };

  const handleChangeCurrency = async (currency) => {
    if (!user) {
      setShowAuthForm(true);
      return;
    }
    try {
      const result = await authService.changeCurrency(currency);
      if (result.success && result.user) {
        setUser(result.user);
        onRefresh();
      } else if (result.user) {
        setUser(result.user);
      }
    } catch (err) {
      console.error('Failed to change currency', err);
    }
  };

  const closeMobileMenu = () => setIsMenuOpen(false);

  return (
    <>
      <nav className="navbar">
        <div className="navbar-container">
          <Link to="/admin" className="navbar-brand">
            <span className="navbar-brand-text">Admin Panel</span>
          </Link>

          <button
            className={`navbar-toggle ${isMenuOpen ? 'open' : ''}`}
            onClick={() => setIsMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={isMenuOpen}
          >
            <span></span><span></span><span></span>
          </button>

          <div className={`navbar-menu ${isMenuOpen ? 'active' : ''}`}>
            <div className="navbar-nav">              
              {/* guard with optional chaining to avoid reading property of null */}
              {user?.isAdmin &&
                <>
                  <Link to="/admin" className="nav-link">Dashboard</Link>
                  <Link to="/admin/items" className="nav-link">Items</Link>
                  <Link to="/admin/orders" className="nav-link">Orders</Link>
                  <Link to="/admin/coupons" className="nav-link">Coupons</Link>
                  <Link to="/admin/users" className="nav-link">Users</Link>
                  <Link onClick={handleLogout} className="nav-link">Logout</Link>
                </>
              }
            </div>
          </div>
        </div>
      </nav>

      {isMenuOpen && (
        <>
          <div className="mobile-menu-backdrop" onClick={closeMobileMenu} />
          <div className="mobile-menu admin-panel" role="dialog" aria-modal="true">
            {/* <div className="mobile-menu-header">
              <span>Menu</span>
              <button className="mobile-close" onClick={closeMobileMenu} aria-label="Close menu">×</button>
            </div> */}

            <div className="mobile-menu-body">
              <button
                className="menu-item"
                onClick={() => { navigate('/admin');
                  closeMobileMenu();
                }}
                >
              Dashboard</button>

              {user ? (
                <>
                  <button
                    className="menu-item"
                    onClick={() => { navigate('/admin/items');
                      closeMobileMenu();
                    }}
                    >
                    Items
                  </button>

                  <button
                    className="menu-item"
                    onClick={() => { navigate('/admin/orders');
                      closeMobileMenu();
                    }}
                    >
                  Orders</button>

                  <button
                    className="menu-item"
                    onClick={() => { navigate('/admin/users');
                      closeMobileMenu();
                    }}
                    >
                  Users</button>

                  <button
                    className="menu-item"
                    onClick={() => { navigate('/admin/coupons');
                      closeMobileMenu();
                    }}
                    >
                  Coupons</button>
                </>
              ) : (
                <button className="menu-item primary" onClick={() => { setShowAuthForm(true); closeMobileMenu(); }}>
                  <LogOut size={18} />
                  Login / Register
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default NavBar;