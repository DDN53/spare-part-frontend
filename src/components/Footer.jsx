import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/Footer.css';
import PROMOKEN_APK from '../assets/App/PROMOKEN.apk';

const Footer = () => {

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
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-section">
            <h4>PROMOKEN</h4>
            <p>Your trusted source for premium services at unbeatable prices.</p>
            {/* <div className="social-links">
              <a href="#" className="social-link">Facebook</a>
              <a href="#" className="social-link">Twitter</a>
              <a href="https://instagram.com/trxworldlk" className="social-link">Instagram</a>
            </div> */}
          </div>

          {/* <div className="footer-section">
            <h5>Quick Links</h5>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/items">Premium Services</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div> */}

          <div className="footer-section">
            <h5>Customer Support</h5>
            <ul className="footer-links">
              <li><Link to="/faq">FAQ</Link><Link to="/support">Help Center</Link></li>
              <li><button className='btn android-app-download' onClick={handleDownloadApk}>Download APK</button></li>
              {/* <li><Link to="/returns">Returns</Link></li>
              <li><Link to="/shipping">Shipping Info</Link></li> */}
            </ul>
          </div>

          {/* <div className="footer-section">
            <h5>Legal</h5>
            <ul className="footer-links">
              <li><Link to="/privacy">Privacy Policy</Link></li>
              <li><Link to="/terms">Terms of Service</Link></li>
              <li><Link to="/refund">Refund Policy</Link></li>
            </ul>
          </div> */}
        </div>

        <div className="footer-bottom">
          <p>&copy; 2025 PROMOKEN. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;