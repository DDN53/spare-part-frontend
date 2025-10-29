import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ReCAPTCHA from 'react-google-recaptcha';
import authService from '../services/authService';
import referralService from '../services/referralService';
import Toast from '../components/Toast';
import '../styles/AuthForm.css';

const AuthForm = ({ onSuccess, onClose }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    referralCode: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // reCAPTCHA v2 state
  const [recaptchaToken, setRecaptchaToken] = useState(null);
  const siteKey = process.env.REACT_APP_RECAPTCHA_SITE_KEY || '';
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const navTimeoutRef = useRef(null);

  useEffect(() => {
      return () => {
        if (navTimeoutRef.current) {
          clearTimeout(navTimeoutRef.current);
        }
      };
    }, []);
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email) {
      setToast({ open: true, message: 'Email is required', type: 'error' });
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setToast({ open: true, message: 'Email is invalid', type: 'error' });
    }

    if (!formData.password) {
      setToast({ open: true, message: 'Password is required', type: 'error' });
    } else if (formData.password.length < 6) {
      setToast({ open: true, message: 'Password must be at least 6 characters', type: 'error' });
    }

    if (!isLogin) {
      if (!formData.firstName) {
        setToast({ open: true, message: 'First name is required', type: 'error' });
      }
      if (!formData.lastName) {
        setToast({ open: true, message: 'Last name is required', type: 'error' });
      }
      if (formData.password !== formData.confirmPassword) {
        setToast({ open: true, message: 'Passwords do not match', type: 'error' });
      }
      // referralCode is optional; no validation needed
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    // require reCAPTCHA when site key is configured
    if (siteKey && !recaptchaToken) {
      setToast({ open: true, message: 'Please complete the reCAPTCHA', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      // If registering with a referral code, validate it first (do not proceed if invalid)
      if (!isLogin) {
        const raw = (formData.referralCode || '').trim()
        if (raw) {
          const v = await referralService.validateReferralCode(raw)
          if (!v || !v.success) {
            setToast({ open: true, message: v?.message || 'Invalid referral code', type: 'error' });
            setLoading(false)
            return
          }
        }
      }
      let result;
      if (isLogin) {
        // Accept both (email, password) or object
        result = await authService.login({ email: formData.email, password: formData.password, recaptchaToken });
      } else {
        result = await authService.register({
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
          recaptchaToken
        });
      }

      if (result.success) {
        // If this is a registration and a referral code was provided, apply it
        if (!isLogin) {
          const raw = (formData.referralCode || '').trim();
          if (raw && result.user?._id) {
            try {
              const code = raw.replace(/\s+/g, '').toUpperCase();
              await referralService.useReferralCode({ code, userId: result.user._id });
            } catch (_) {
              // non-blocking: ignore referral errors
            }
          }
        }
         // reset recaptcha token after success
         setRecaptchaToken(null);

         // show success toast and delay navigation so user can see it
         setToast({ open: true, message: isLogin ? 'Logged in successfully' : 'Registered successfully', type: 'success' });
         navTimeoutRef.current = setTimeout(() => {
          onSuccess && onSuccess(result.user);
          onClose && onClose();
          navigate('/items');
         }, 1500);
      } else {
        setToast({ open: true, message: result.message || 'An error occurred', type: 'error' });
      }
    } catch (error) {
      // show server-provided message when available (e.g. "Invalid credentials")
      const message = error?.response?.data?.message || error?.message || 'Network error. Please try again.';
      setToast({ open: true, message, type: 'error' });
    }
    setLoading(false);
  };

  return (
    <div className="auth-form-overlay">
      <div className="auth-form-container">
        <div className="auth-form-header">
          <h2>{isLogin ? 'Login' : 'Register'}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {errors.general && (
            <div className="alert alert-danger">{errors.general}</div>
          )}

          {!isLogin && (
            <>
              <div className="form-group">
                {/* <label className="form-label">First Name</label> */}
                <input
                  type="text"
                  name="firstName"
                  className={`form-control ${errors.firstName ? 'is-invalid' : ''}`}
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder='First Name'
                />
                {errors.firstName && <div className="invalid-feedback">{errors.firstName}</div>}
              </div>

              <div className="form-group">
                {/* <label className="form-label">Last Name</label> */}
                <input
                  type="text"
                  name="lastName"
                  className={`form-control ${errors.lastName ? 'is-invalid' : ''}`}
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder='Last Name'
                />
                {errors.lastName && <div className="invalid-feedback">{errors.lastName}</div>}
              </div>
            </>
          )}

          <div className="form-group">
            {/* <label className="form-label">Email</label> */}
            <input
              type="email"
              name="email"
              className={`form-control ${errors.email ? 'is-invalid' : ''}`}
              value={formData.email}
              onChange={handleChange}
              placeholder='Email'
            />
            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
          </div>

          <div className="form-group">
            {/* <label className="form-label">Password</label> */}
            <input
              type="password"
              name="password"
              className={`form-control ${errors.password ? 'is-invalid' : ''}`}
              value={formData.password}
              onChange={handleChange}
              placeholder={isLogin ? 'Password' : 'Password (At least 6 characters)'}
            />
            {errors.password && <div className="invalid-feedback">{errors.password}</div>}
          </div>

          {!isLogin && (
            <>
              <div className="form-group">
                {/* <label className="form-label">Confirm Password</label> */}
                <input
                  type="password"
                  name="confirmPassword"
                  className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder='Confirm Password'
                />
                {errors.confirmPassword && <div className="invalid-feedback">{errors.confirmPassword}</div>}
              </div>

              <div className="form-group">
                <label className="form-label">Referral code (optional)</label>
                <input
                  type="text"
                  name="referralCode"
                  className={`form-control ${errors.referralCode ? 'is-invalid' : ''}`}
                  placeholder="Have a code? Enter it here"
                  value={formData.referralCode}
                  onChange={(e) => {
                    const v = e.target.value.slice(0, 32);
                    handleChange({ target: { name: 'referralCode', value: v } });
                  }}
                />
                {errors.referralCode && <div className="invalid-feedback">{errors.referralCode}</div>}
              </div>
            </>
          )}

          {/* reCAPTCHA v2 checkbox (render only when site key provided) */}
          {siteKey ? (
            <div className='rechaptcha-container'>
              <ReCAPTCHA
                sitekey={siteKey}
                onChange={(token) => {
                  setRecaptchaToken(token);
                  // clear recaptcha error if present
                  if (errors.general === 'Please complete the reCAPTCHA') {
                    setErrors(prev => ({ ...prev, general: '' }));
                  }
                }}
                onExpired={() => setRecaptchaToken(null)}
              />
            </div>
          ) : null}

          <button 
            type="submit" 
            className="btn btn-primary w-100 mt-3"
            disabled={loading}
          >
            {loading ? 'Please wait...' : (isLogin ? 'Login' : 'Register')}
          </button>

          <div className="auth-form-footer">
            <p>
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button 
                type="button" 
                className="btn-link"
                onClick={() => setIsLogin(!isLogin)}
              >
                {isLogin ? 'Register' : 'Login'}
              </button>
            </p>
          </div>
        </form>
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

export default AuthForm;