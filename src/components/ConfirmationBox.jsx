import React, { useEffect, useRef } from 'react';
import '../styles/ConfirmationBox.css';

const ConfirmationBox = ({
  open,
  title = 'Are you sure?',
  message = '',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
  danger = false,
  disableOutsideClose = false,
}) => {
  const confirmRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (!disableOutsideClose) onCancel?.();
      } else if (e.key === 'Enter') {
        if (!loading) onConfirm?.();
      }
    };

    document.addEventListener('keydown', onKey);
    // focus confirm by default
    setTimeout(() => confirmRef.current?.focus(), 0);

    return () => document.removeEventListener('keydown', onKey);
  }, [open, loading, onConfirm, onCancel, disableOutsideClose]);

  if (!open) return null;

  return (
    <div
      className="confirm-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      onClick={() => {
        if (!disableOutsideClose) onCancel?.();
      }}
    >
      <div
        className="confirm-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-header">
          <h3 id="confirm-title">{title}</h3>
        </div>
        {message ? <div className="confirm-body">{message}</div> : null}
        <div className="confirm-actions">
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            ref={confirmRef}
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Please wait…' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationBox;