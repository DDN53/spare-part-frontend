import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle, Info } from 'lucide-react';
import '../styles/Toast.css';

const Toast = ({
  open,
  message = '',
  type = 'success', // 'success' | 'error' | 'info'
  duration = 3000,
  onClose,
}) => {
  const timerRef = useRef();
  const [rendered, setRendered] = useState(open);
  const [anim, setAnim] = useState(open ? 'show' : 'hide');

  // Handle auto close
  useEffect(() => {
    if (!open) return;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onClose?.();
    }, duration);
    return () => clearTimeout(timerRef.current);
  }, [open, duration, onClose]);

  // Manage mount/unmount with animation
  useEffect(() => {
    if (open) {
      setRendered(true);
      requestAnimationFrame(() => setAnim('show'));
    } else if (rendered) {
      setAnim('hide');
      const t = setTimeout(() => setRendered(false), 220); // match toastOut duration
      return () => clearTimeout(t);
    }
  }, [open, rendered]);

  if (!rendered) return null;

  const Icon = type === 'success' ? CheckCircle2 : type === 'error' ? XCircle : Info;

  return (
    <div className={`toast-overlay ${anim}`}>
      <div className="toast-region" role="status" aria-live="polite">
        <div className={`toast ${type} ${anim}`}>
          <div className="toast-content">
            <Icon size={18} className="toast-icon" aria-hidden="true" />
            <span className="toast-message">{message}</span>
            <button
              type="button"
              className="toast-close"
              onClick={onClose}
              aria-label="Close notification"
            >
              ×
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Toast;