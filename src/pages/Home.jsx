import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Zap, Wallet, Gift, Bell, Headphones } from 'lucide-react';
import '../styles/Home.css';
import ShoppingCartImg from '../assets/images/ShoppingCart.png';
import PROMOKEN_APK from '../assets/App/PROMOKEN.apk';

function Home() {
  const navigate = useNavigate();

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

  return (
    <div className="home">
      <div className="container">

        {/* Hero */}
        <section className="hero">
          <div className="hero-content">
            <div>
              <h1>Grow faster with trusted, on‑demand services</h1>
              <p>
                Discover curated services with transparent pricing, secure payments,
                referral rewards, and real‑time order updates. Everything you need, in one place.
              </p>
              <div className="hero-cta">
                <button className="btn btn-primary hero-btn" onClick={() => navigate('/items')}>
                  Browse services
                </button>
                {/* <Link to="/orders" className="btn btn-outline-primary">View orders</Link>
                <Link to="/profile" className="btn btn-outline-primary">Referral & profile</Link> */}
              </div>

              <div className="stats-row">
                <div className="stat">
                  <div className="value">Fast</div>
                  <div className="label">Checkout</div>
                </div>
                <div className="stat">
                  <div className="value">Secure</div>
                  <div className="label">Verified payments</div>
                </div>
                <div className="stat">
                  <div className="value">Rewards</div>
                  <div className="label">Referral points</div>
                </div>
                <div className="stat">
                  <div className="value">Help</div>
                  <div className="label">Support</div>
                </div>
              </div>
            </div>

            <img
              src={ShoppingCartImg}
              alt="Your services shopping cart"
              className="hero-visual"
            />
          </div>
        </section>

        {/* Features */}
        <section className="features-section">
          <h2 className="section-title">Why choose PROMOKEN</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon"><ShieldCheck size={22} /></div>
              <div>
                <h3>Secure payments</h3>
                <p>Protected checkout and admin verification for peace of mind.</p>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon"><Zap size={22} /></div>
              <div>
                <h3>Instant processing</h3>
                <p>Orders move to processing fast and complete with live updates.</p>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon"><Wallet size={22} /></div>
              <div>
                <h3>Transparent pricing</h3>
                <p>Clear costs in your preferred currency (USD, INR, LKR).</p>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon"><Gift size={22} /></div>
              <div>
                <h3>Referral rewards</h3>
                <p>Share your code and earn points when friends join.</p>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon"><Bell size={22} /></div>
              <div>
                <h3>Notifications</h3>
                <p>Get alerts when payments verify or orders progress.</p>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon"><Headphones size={22} /></div>
              <div>
                <h3>Support</h3>
                <p>Helpful assistance whenever you need it.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Quick categories (links to Services with filters if desired) */}
        {/* <section className="categories-section">
          <h2 className="section-title">Get started quickly</h2>
          <div className="categories-grid">
            <Link to="/items" className="category-card">
              <div className="category-icon"><Zap size={20} /></div>
              <div>
                <h3>All services</h3>
                <p>Explore the full catalog</p>
              </div>
              <span className="btn btn-outline-primary">Browse</span>
            </Link>

            <Link to="/orders" className="category-card">
              <div className="category-icon"><ShieldCheck size={20} /></div>
              <div>
                <h3>Track orders</h3>
                <p>Processing and history</p>
              </div>
              <span className="btn btn-outline-primary">Track</span>
            </Link>

            <Link to="/profile" className="category-card">
              <div className="category-icon"><Gift size={20} /></div>
              <div>
                <h3>Referral</h3>
                <p>Create or share your code</p>
              </div>
              <span className="btn btn-outline-primary">Open</span>
            </Link>

            <Link to="/profile" className="category-card">
              <div className="category-icon"><Wallet size={20} /></div>
              <div>
                <h3>Currency</h3>
                <p>Choose USD, INR or LKR</p>
              </div>
              <span className="btn btn-outline-primary">Set</span>
            </Link>
          </div>
        </section> */}

        {/* Call to action */}
        <section className="featured-section">
          <div className="text-center">
            <h2 className="section-title">Ready to get started?</h2>
            <p className="mt-4" style={{ color: 'var(--muted)' }}>
              Browse services, place an order, and receive real‑time updates as it progresses.
            </p>
            <div className="hero-cta" style={{ justifyContent: 'center', marginTop: 14 }}>
              <button className="btn btn-primary" onClick={() => navigate('/items')}>
                Explore services
              </button>
              <button
                className="btn android-app-download"
                onClick={handleDownloadApk}
                type="button"
                aria-label="Download PROMOKEN Android app"
              >
                Android App
              </button>
              <button className="btn" onClick={() => navigate('/faq')}>
                FAQ
              </button>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}

export default Home;