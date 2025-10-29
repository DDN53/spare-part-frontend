import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import Toast from '../components/Toast';
import '../styles/EmailUnverified.css';

const EmailUnverified = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  // store digits separately
  const [codeDigits, setCodeDigits] = useState(Array(6).fill(''));
  const inputsRef = useRef([]);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState('');
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const navTimeoutRef = useRef(null);

  // resend cooldown state (seconds)
  const [resendCooldown, setResendCooldown] = useState(0);
  const cooldownTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (navTimeoutRef.current) {
        clearTimeout(navTimeoutRef.current);
      }
      if (cooldownTimerRef.current) {
        clearInterval(cooldownTimerRef.current);
      }
    };
  }, []);

  if (!user) {
    navigate('/auth', { replace: true });
    return null;
  }

  const focusInput = (idx) => {
    const el = inputsRef.current[idx];
    if (el) el.focus();
  };

  const handleSendCode = async () => {
    // prevent sending while on cooldown
    if (resendCooldown > 0) return;
    setSending(true);
    setMessage('');
    const res = await authService.sendEmailVerificationCode();
    setSending(false);
    if (res.success) {
      setToast({ open: true, message: 'Verification code sent to your email.', type: 'success' });
      // start 60s cooldown
      setResendCooldown(60);
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
      cooldownTimerRef.current = setInterval(() => {
        setResendCooldown((s) => {
          if (s <= 1) {
            clearInterval(cooldownTimerRef.current);
            cooldownTimerRef.current = null;
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      setToast({ open: true, message: res.message || 'Failed to send code.', type: 'error' });
    }
  };

  const handleVerify = async () => {
    const combined = codeDigits.join('');
    if (combined.length !== 6) {
      setToast({ open: true, message: 'Enter the full 6-digit code.', type: 'error' });
      return;
    }
    setVerifying(true);
    setMessage('');
    const res = await authService.verifyEmailCode(combined);
    setVerifying(false);
    if (res.success) {
      setToast({ open: true, message: 'Email verified. Redirecting...', type: 'success' });
      // clear cooldown timer if any
      if (cooldownTimerRef.current) {
        clearInterval(cooldownTimerRef.current);
        cooldownTimerRef.current = null;
      }
      navTimeoutRef.current = setTimeout(() => {
        navigate('/items', { replace: true });
      }, 1500);
    } else {
      setToast({ open: true, message: res.message || 'Invalid or expired code.', type: 'error' });
    }
  };

  const handleDigitChange = (e, idx) => {
    const raw = e.target.value || '';
    const digits = raw.replace(/\D/g, '');
    if (!digits && raw === '') {
      // user cleared input
      setCodeDigits((prev) => {
        const next = [...prev];
        next[idx] = '';
        return next;
      });
      return;
    }

    setCodeDigits((prev) => {
      const next = [...prev];
      for (let i = 0; i < digits.length && idx + i < 6; i++) {
        next[idx + i] = digits[i];
      }
      return next;
    });

    // focus next empty input after inserted characters
    const nextPos = Math.min(6, idx + digits.length);
    if (nextPos < 6) {
      focusInput(nextPos);
    }
  };

  const handleKeyDown = (e, idx) => {
    if (e.key === 'Backspace') {
      if (codeDigits[idx]) {
        // clear current
        setCodeDigits((prev) => {
          const next = [...prev];
          next[idx] = '';
          return next;
        });
      } else if (idx > 0) {
        // move to previous and clear it
        focusInput(idx - 1);
        setCodeDigits((prev) => {
          const next = [...prev];
          next[idx - 1] = '';
          return next;
        });
        e.preventDefault();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      focusInput(idx - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      focusInput(idx + 1);
      e.preventDefault();
    } else if (/^[0-9]$/.test(e.key)) {
      // allow digit; let onChange handle moving focus
    }
  };

  const handlePaste = (e, idx) => {
    e.preventDefault();
    const paste = (e.clipboardData || window.clipboardData).getData('text') || '';
    const digits = paste.replace(/\D/g, '').slice(0, 6 - idx).split('');
    if (digits.length === 0) return;
    setCodeDigits((prev) => {
      const next = [...prev];
      for (let i = 0; i < digits.length; i++) {
        next[idx + i] = digits[i];
      }
      return next;
    });
    const nextPos = Math.min(6, idx + digits.length);
    if (nextPos < 6) focusInput(nextPos);
  };

  // if (!user.emailUnverified) {
  //   navigate('/items', { replace: true });
  //   return null;
  // }

  return (
    <div className="verify-page">
      <div className="container">
        {user?.emailVerified ? (
          <div className="verify-card">
            <div className="verify-header">
              <h1>Your email is already verified.</h1>
              <button className="btn btn-primary" onClick={() => navigate('/items', { replace: true })}>
                Browse services
              </button>
            </div>
          </div>
        ) : (
          <div className="verify-card">
            <div className="verify-header">
              <h1>Your email is not verified</h1>
              <p>Please verify your email to continue using PROMOKEN.</p>

              <div className="actions">
                <button
                  className="btn btn-outline-primary btn-lg w-100 payment-btn"
                  onClick={handleSendCode}
                  disabled={sending || resendCooldown > 0}
                  aria-live="polite"
                >
                  {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : (sending ? 'Sending…' : 'Send code')}
                </button>
              </div>
              <label htmlFor="code" className="form-label">Enter verification code</label>
            </div>

            <div className="verify-form">
              <div className="code-inputs" aria-label="6 digit verification code">
                {Array.from({ length: 6 }).map((_, i) => (
                  <input
                    key={i}
                    ref={(el) => (inputsRef.current[i] = el)}
                    className="form-control code-input"
                    inputMode="numeric"
                    pattern="\d*"
                    maxLength={6}
                    value={codeDigits[i]}
                    onChange={(e) => handleDigitChange(e, i)}
                    onKeyDown={(e) => handleKeyDown(e, i)}
                    onPaste={(e) => handlePaste(e, i)}
                    aria-label={`Digit ${i + 1}`}
                  />
                ))}
              </div>

              <div className="verify-header">
                <button className="btn btn-primary" onClick={handleVerify} disabled={verifying || codeDigits.join('').length !== 6}>
                  {verifying ? 'Verifying…' : 'Verify'}
                </button>
              </div>
            </div>

            {message && <div className="verify-message">{message}</div>}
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

export default EmailUnverified;