import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import cartService from '../services/cartService';
import notificationService from '../services/notificationService';
import supportChatService from '../services/supportChatService';
import AuthForm from './AuthForm';
import { DollarSign, ShoppingCart, Bell, User, Box, ClipboardList, LifeBuoy, LogOut, LogIn, Sun, Moon, Shield, MessagesSquare, Download } from 'lucide-react';
import '../styles/NavBar.css';
import Notifications from './Notifications';
import Cart from '../pages/Cart';
import Toast from './Toast';
import PromokenLogo from '../assets/logos/PromokenLogo.png';
import PROMOKEN_APK from '../assets/App/PROMOKEN.apk';

const NavBar = () => {
  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false); // mobile-only menu
  const [unreadCount, setUnreadCount] = useState(0);
  const [supportUnread, setSupportUnread] = useState(0);
  const cartFetchingRef = useRef(false);
  const supportFetchingRef = useRef(false);
  const onRefresh = () => window.location.reload();
  const navigate = useNavigate();
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });

  const handleDownloadApk = async () => {
    try {
      // Fetch the built asset (import gives the correct URL)
      const res = await fetch(PROMOKEN_APK, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Failed to fetch APK');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      // create a temporary anchor to trigger download (not used in JSX)
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'PROMOKEN.apk';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed', err);
    }
  };

  useEffect(() => {
    const fetchUser = async () => {
      const u = authService.getCurrentUser();
      if (u) {
        setUser(u);
        updateCartCount();
        refreshUnreadCount();
        updateSupportUnread();
      }
    };
    fetchUser();
    const handleAuthChange = () => {
      const u = authService.getCurrentUser();
      setUser(u);
      if (!u) {
        setCartCount(0);
        setUnreadCount(0);
        setSupportUnread(0);
      } else {
        updateCartCount();
        refreshUnreadCount();
        updateSupportUnread();
      }
    };

    const handleCartChange = () => {
      // listen for global cart changes (dispatch with: window.dispatchEvent(new Event('cart-changed')))
      updateCartCount();
    };

    window.addEventListener('auth-changed', handleAuthChange);
    window.addEventListener('cart-changed', handleCartChange);
    // close mobile menu when resizing to desktop
    const onResize = () => {
      if (window.innerWidth > 900 && isMenuOpen) setIsMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('auth-changed', handleAuthChange);
      window.removeEventListener('cart-changed', handleCartChange);
      window.removeEventListener('resize', onResize);
    };
  }, [isMenuOpen]);

  // Apply or remove .light-mode class on <html> based on user.darkMode
  useEffect(() => {
    if (user?.darkMode === false) {
      document.documentElement.classList.add('light-mode');
    } else {
      document.documentElement.classList.remove('light-mode');
    }
  }, [user?.darkMode]);

  const closeMobileMenu = () => setIsMenuOpen(false);

  const updateCartCount = async () => {
    try {
      if (cartFetchingRef.current) return;
      cartFetchingRef.current = true;
      const count = await cartService.getCartItemCount();
      setCartCount(count);
    } catch (error) {
      setToast({ open: true, message: 'Failed to get cart count', type: 'error' });
    } finally {
      cartFetchingRef.current = false;
    }
  };

  const refreshUnreadCount = async () => {
    try {
      if (!authService.getCurrentUser()) {
        setUnreadCount(0);
        return;
      }
      const res = await notificationService.list({ unreadOnly: true, limit: 1, skip: 0 });
      if (res?.success) setUnreadCount(res.unread || 0);
    } catch (err) {
      // ignore
    }
  };

  // support unread helpers: poll while logged in
  const updateSupportUnread = async () => {
    try {
      if (!authService.getCurrentUser()) {
        setSupportUnread(0);
        return;
      }
      if (supportFetchingRef.current) return;
      supportFetchingRef.current = true;
      const res = await supportChatService.getUnreadCount();
      if (res?.success) setSupportUnread(Number(res.count || 0));
    } catch (err) {
      // ignore
    } finally {
      supportFetchingRef.current = false;
    }
  };

  useEffect(() => {
    // Depend only on user id to avoid re-creating intervals when user object changes
    const userId = user?._id || user?.id || null;
    const CART_POLL_MS = 30_000;    // poll cart every 30s
    const SUPPORT_POLL_MS = 30_000; // poll support unread every 30s
    let ivCart = null;
    let ivSupport = null;

    if (userId) {
      // initial fetch
      updateCartCount();
      updateSupportUnread();

      ivCart = setInterval(() => {
        updateCartCount();
      }, CART_POLL_MS);

      ivSupport = setInterval(() => {
        updateSupportUnread();
      }, SUPPORT_POLL_MS);
    }

    return () => {
      if (ivCart) clearInterval(ivCart);
      if (ivSupport) clearInterval(ivSupport);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  // Only navigate to the notifications page on small screens (mobile)
  const handleNotifClick = () => {
    try {
      if (window.innerWidth <= 900) {
        closeMobileMenu();
        navigate('/notifications');
      }
      // on larger screens, the dropdown/menu should be used (no navigation)
    } catch (e) {
      // fallback: navigate
      closeMobileMenu();
      navigate('/notifications');
    }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setCartCount(0);
    setUnreadCount(0);
    closeMobileMenu();
    navigate('/');
  };

  const handleAuthSuccess = (userData) => {
    setUser(userData);
    setShowAuthForm(false);
    updateCartCount();
    refreshUnreadCount();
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
      closeMobileMenu();
    } catch (err) {
      setToast({ open: true, message: 'Failed to change currency', type: 'error' });
    }
  };

  // toggle dark mode for current user (falls back to showing auth form if not logged in)
  const handleToggleDarkMode = async () => {
    if (!user) {
      setShowAuthForm(true);
      return;
    }
    try {
      const res = await authService.toggleDarkMode(!user.darkMode);
      const updatedUser = res?.user || (res?.data && (res.data.user || res.data));
      if (updatedUser) {
        setUser(updatedUser);
      }
    } catch (err) {
      setToast({ open: true, message: 'Failed to toggle dark mode', type: 'error' });
    }
  };

  return (
    <>
      <nav className="navbar">
        <div className="navbar-container">
          <Link to="/" className="navbar-brand" onClick={closeMobileMenu}>
            <img src={PromokenLogo} alt="PROMOKEN logo" className="navbar-logo" />
            <span className="navbar-brand-text">PROMOKEN</span>
          </Link>

          {user? (
            <button
              className={`navbar-toggle ${isMenuOpen ? 'open' : ''}`}
              onClick={() => setIsMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={isMenuOpen}
            >
              <span></span><span></span><span></span>
            </button>
          ) : (
            <button
            className="btn-primary navbar-login-btn"
            onClick={() => setShowAuthForm(true)}
          >
            Login
          </button>
          )}
          
            

          {/* Desktop menu only */}
          <div className="navbar-menu">
            <div className="navbar-nav">
              <Link to="/items" className="nav-link">Services</Link>

              {user ? (
                <>
                  <Link to="/orders" className="nav-link">Orders</Link>
                  {/* <Link to="/support" className="nav-link">Support</Link> */}
                  {/* show support unread badge */}
                  {/* <Link to="/support" className="nav-link">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      Support
                    </span>
                    {supportUnread > 0 && <span className="cart-badge" style={{ marginLeft: 8 }}>{supportUnread > 5 ? '5+' : supportUnread}</span>}
                  </Link> */}

                  <div className="nav-dropdown notif-dropdown">
                    <button
                      className="btn btn-outline-primary notif-btn"
                      title="Support"
                      onClick={() => {navigate('/support'); }}
                    >
                      <MessagesSquare />Support
                      {supportUnread > 0 && <span className="cart-badge">{supportUnread > 5 ? '5+' : supportUnread}</span>}
                    </button>
                  </div>

                  <div className="nav-dropdown notif-dropdown">
                    <button
                      className="btn btn-outline-primary notif-btn"
                      title="Notifications"
                      onClick={handleNotifClick}
                    >
                      <Bell />
                      {unreadCount > 0 && <span className="cart-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
                    </button>
                    <div className="dropdown-menu">
                      <Notifications onUnreadChange={(n) => setUnreadCount(n)} />
                    </div>
                  </div>

                  <Link to="/cart" className="btn btn-primary cart-link">
                    <ShoppingCart style={{ marginRight: '10px' }} />
                    Cart
                    {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
                  </Link>

                  <div className="nav-dropdown">
                    <button className="btn btn-outline-primary">
                      <DollarSign />
                      {user.currency || 'USD'}
                    </button>
                    <div className="dropdown-menu">
                      <button className="dropdown-item" onClick={() => handleChangeCurrency('USD')}>USD</button>
                      <button className="dropdown-item" onClick={() => handleChangeCurrency('INR')}>INR</button>
                      <button className="dropdown-item" onClick={() => handleChangeCurrency('LKR')}>LKR</button>
                    </div>
                  </div>

                  <div className="nav-dropdown">
                    <div>
                      <div className="navbar-avatar avatar-circle">
                        {user.firstName?.[0]}{user.lastName?.[0]}
                      </div>
                    </div>
                    <div className="dropdown-menu">
                      {user.isAdmin && (
                        <button onClick={() => navigate('/admin')} className="dropdown-item">
                          <span className="dropdown-icon-label">
                            <Shield size={18} />
                            <span>Admin</span>
                          </span>
                        </button>
                      )}
                      <button className="dropdown-item" onClick={handleToggleDarkMode}>
                        <span className="dropdown-icon-label">
                          {user?.darkMode ? <Moon size={18} /> : <Sun size={18} />}
                          <span>Dark mode: {user?.darkMode ? 'ON' : 'OFF'}</span>
                        </span>
                      </button>
                      <button onClick={() => navigate('/profile')} className="dropdown-item">
                        <span className="dropdown-icon-label">
                          <User size={18} />
                          <span>Profile</span>
                        </span>
                      </button>
                      <button type="button" onClick={handleLogout} className="dropdown-item">
                        <span className="dropdown-icon-label">
                          <LogOut size={18} />
                          <span>Logout</span>
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <button className="btn btn-primary" onClick={() => setShowAuthForm(true)}>Login / Register</button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile-only dropdown menu (separate from desktop menu) */}
      {isMenuOpen && (
        <>
          <div className="mobile-menu-backdrop" onClick={closeMobileMenu} />
          <div className="mobile-menu" role="dialog" aria-modal="true">
            {/* <div className="mobile-menu-header">
              <span>Menu</span>
              <button className="mobile-close" onClick={closeMobileMenu} aria-label="Close menu">×</button>
            </div> */}

            <div className="mobile-menu-body">
              <button
                className="menu-item"
                onClick={() => { navigate('/items');
                  closeMobileMenu();
                }}
                >
                <Box size={18} />
              Services</button>

              {user ? (
                <>
                  <button
                    className="menu-item"
                    onClick={() => { navigate('/cart');
                      closeMobileMenu();
                    }}
                    >
                    <ShoppingCart size={18} />
                    Cart
                    {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
                  </button>

                  <button
                    className="menu-item"
                    onClick={() => { navigate('/orders');
                      closeMobileMenu();
                    }}
                    >
                    <ClipboardList size={18} />
                  Orders</button>

                  <button
                    className="menu-item"
                    onClick={() => { navigate('/support');
                      closeMobileMenu();
                    }}
                    >
                    <LifeBuoy size={18} />
                  Support
                  {supportUnread > 0 && <span className="cart-badge" style={{ marginLeft: 8 }}>{supportUnread > 99 ? '99+' : supportUnread}</span>}
                </button>

                  <button className="menu-item" onClick={handleNotifClick}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Bell size={18} />
                      Notifications
                      {unreadCount > 0 && <span className="cart-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
                    </span>
                  </button>

                  <button
                    className="menu-item"
                    onClick={() => { navigate('/profile');
                      closeMobileMenu();
                    }}
                    >
                    <User size={18} />
                  Profile</button>

                  {user.isAdmin && (
                    <button
                      onClick={() => { navigate('/admin');
                      closeMobileMenu()
                    }}
                      className="menu-item">
                      <Shield size={18} />
                    Admin</button>
                  )}

                  <div className="menu-section">
                    <div className="menu-section-title">Currency</div>
                    <div className="menu-row">
                      <button className="menu-chip" onClick={() => handleChangeCurrency('USD')}>USD</button>
                      <button className="menu-chip" onClick={() => handleChangeCurrency('INR')}>INR</button>
                      <button className="menu-chip" onClick={() => handleChangeCurrency('LKR')}>LKR</button>
                    </div>
                  </div>

                  {/* {user.isAdmin && (
                    <button className="menu-item" onClick={() => { closeMobileMenu(); navigate('/admin/items'); }}>
                      <Shield size={18} />
                      Admin Panel
                    </button>
                  )} */}

                  <button className="menu-item" onClick={handleToggleDarkMode}>
                    {user?.darkMode ? <Moon size={18} /> : <Sun size={18} />}
                    Dark mode: {user?.darkMode ? 'ON' : 'OFF'}
                  </button>

                  <button type="button" className="menu-item app" onClick={handleDownloadApk}>
                    <Download size={18} />
                    Install Android App
                  </button>

                  <button type="button" className="menu-item danger" onClick={handleLogout}>
                    <LogOut size={18} />
                    Logout
                  </button>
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

      {showAuthForm && (
        <AuthForm onSuccess={handleAuthSuccess} onClose={() => setShowAuthForm(false)} />
      )}

      <Toast
        open={toast.open}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />
    </>
  );
};

export default NavBar;