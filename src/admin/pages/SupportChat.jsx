import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Send, Plus, ArrowLeft, X, Box, Receipt } from 'lucide-react';
import useSupportMessages from '../../hooks/useSupportMessages';
import authService from '../../services/authService';
import itemService from '../../services/itemService';
import checkoutService from '../services/checkoutService';
import Toast from '../../components/Toast';
import '../../styles/Support.css';

const SupportChat = () => {
  const { userId } = useParams();
  const adminUser = authService.getCurrentUser();
  const meId = adminUser?._id || adminUser?.id;
  const [text, setText] = useState('');
  const { messages, loading, sending, sendMessage, markMessageRead, refresh } = useSupportMessages({ userId });
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const navigate = useNavigate();

  // attachments state
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachStep, setAttachStep] = useState('root'); // 'root' | 'items' | 'orders'
  const [attachLoading, setAttachLoading] = useState(false);
  const [itemsList, setItemsList] = useState([]);
  const [ordersList, setOrdersList] = useState([]);
  const [attachment, setAttachment] = useState(null); // { type: 'item' | 'order', id: string, label: string }
  const attachBtnRef = useRef(null);
  const attachMenuRef = useRef(null);

  const scrollToBottom = (smooth = true) => {
    try {
      bottomRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    } catch {}
  };

  useEffect(() => {
    if (!userId) return;
    inputRef.current?.focus();
    // refresh immediately when userId changes
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    scrollToBottom(true);
  }, [messages.length]);

  // Close attachment menu on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (!attachMenuOpen) return;
      const btn = attachBtnRef.current;
      const menu = attachMenuRef.current;
      if (btn?.contains(e.target) || menu?.contains(e.target)) return;
      setAttachMenuOpen(false);
      setAttachStep('root');
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [attachMenuOpen]);

  const handleSend = async () => {
    const content = (text || '').trim();
    if (!content || sending || !userId) return;
    try {
      const payload = { message: content };
      if (attachment?.type === 'item') payload.item = attachment.id;
      if (attachment?.type === 'order') payload.order = attachment.id;
      const res = await sendMessage(payload);
      if (res?.success) {
        setText('');
        setAttachment(null);
      } else {
        setToast({ open: true, message: res?.message || 'Failed to send message', type: 'error' });
      }
    } catch {
      setToast({ open: true, message: 'Failed to send message', type: 'error' });
    } finally {
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = async (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      await handleSend();
    }
  };

  const markOneRead = (msgId) => markMessageRead(msgId);

  // Attachment helpers
  const openAttachMenu = () => {
    setAttachMenuOpen((o) => !o);
    setAttachStep('root');
  };

  const fetchItems = async () => {
    setAttachLoading(true);
    try {
      const res = await itemService.getItems({ limit: 50 });
      const data = res?.data;
      const arr = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
        ? data.data
        : [];
      setItemsList(arr);
    } catch {
      setItemsList([]);
    } finally {
      setAttachLoading(false);
    }
  };

  const fetchOrders = async () => {
    setAttachLoading(true);
    try {
      const res = await checkoutService.getOrdersForUser(userId);
      const arr = Array.isArray(res?.data) ? res.data : (Array.isArray(res?.data?.data) ? res.data.data : []);
      setOrdersList(arr);
    } catch {
      setOrdersList([]);
    } finally {
      setAttachLoading(false);
    }
  };

  const selectType = async (type) => {
    if (type === 'item') {
      setAttachStep('items');
      await fetchItems();
    } else if (type === 'order') {
      setAttachStep('orders');
      await fetchOrders();
    }
  };

  const chooseItem = (it) => {
    if (!it?._id) return;
    setAttachment({ type: 'item', id: it._id, label: it.name || 'Item' });
    setAttachMenuOpen(false);
    setAttachStep('root');
    inputRef.current?.focus();
  };

  const chooseOrder = (o) => {
    if (!o?._id) return;
    const short = String(o._id).slice(-6).toUpperCase();
    setAttachment({ type: 'order', id: o._id, label: `Order #${short}` });
    setAttachMenuOpen(false);
    setAttachStep('root');
    inputRef.current?.focus();
  };

  const clearAttachment = () => setAttachment(null);

  if (!userId) {
    return (
      <div className="support-page">
        <div className="container">
          <div className="support-card">
            <p>Select a user to start a chat.</p>
            <Link className="btn btn-primary" to="/admin/users">Back to users</Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="support-page">
        <div className="container">
          <div className="support-chat support-chat-skel" role="status" aria-live="polite">
            <div className="chat-header">
              <div className="chat-title">Chat with user</div>
              <div className="chat-subtitle">Loading…</div>
            </div>
            <div className="chat-body">
              <ul className="messages messages-skel">
                {Array.from({ length: 2 }).map((_, i) => (
                  <li key={i} className="msg msg-skel msg-right">
                    <div className="skeleton sk-message-line" />
                  </li>
                ))}
                {Array.from({ length: 3 }).map((_, i) => (
                  <li key={i} className="msg msg-skel msg-left">
                    <div className="skeleton sk-message-line" />
                  </li>
                ))}
              </ul>
            </div>
            <div className="chat-input">
              <div className="input-row">
                <button type="button" className="attach-btn" disabled>
                  <Plus size={18} />
                </button>
                <textarea className="input" placeholder="Type your message…" rows={1} />
                <button type="button" className="btn btn-primary send-btn" disabled>
                  <Send size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="support-page">
      <div className="container">
        <div className='auth-form-overlay'>
            <div className="support-chat">
            <div className="chat-header">
                <div className="chat-title">Chat with user #{String(userId).slice(-6).toUpperCase()}</div>
                <div className="chat-subtitle">Admin view</div>
            </div>

            <div className="chat-body">
                <ul className="messages">
                {messages.length === 0 && (
                    <li className="msg system">
                    <div className="bubble">No messages yet. Start the conversation.</div>
                    </li>
                )}
                {messages.map((m) => {
                    const isMine = String(m?.sender?._id || m?.sender) === String(meId);
                    const itemName = m?.item?.name;
                    const orderShort = m?.order?._id ? String(m.order._id).slice(-6).toUpperCase() : null;
                    return (
                    <li key={m._id} className={`msg ${isMine ? 'mine' : 'theirs'} ${m.read ? '' : 'unread'}`}>
                        <div className="bubble" onClick={() => (!isMine && !m.read ? markOneRead(m._id) : null)}>
                        {(itemName || orderShort) && (
                            <div className="attachment-pill">
                            {itemName ? (
                                <button
                                onClick={() => navigate(`/items/${m.item._id}`)}
                                className="attached-btn"
                                >
                                <Box size={14} />
                                <span>{itemName}</span>
                                </button>
                            ) : (
                                <button
                                onClick={() => navigate(`/orders/details/${m.order._id}`)}
                                className="attached-btn"
                                >
                                <Receipt size={14} />
                                <span>Order #{orderShort}</span>
                                </button>
                            )}
                            </div>
                        )}
                        <div className="content">{m.message}</div>
                        </div>
                    </li>
                    );
                })}
                <div ref={bottomRef} />
                </ul>
            </div>

            <div className="chat-input">
                {attachment && (
                <div className="attached-row">
                    <div className="attachment-pill">
                    {attachment.type === 'item' ? <Box size={14} /> : <Receipt size={14} />}
                    <span className="label">{attachment.label}</span>
                    <button
                        type="button"
                        className="chip-close"
                        onClick={() => setAttachment(null)}
                        title="Remove attachment"
                        aria-label="Remove attachment"
                    >
                        <X size={12} />
                    </button>
                    </div>
                </div>
                )}

                <div className="input-row">
                <button
                    type="button"
                    ref={attachBtnRef}
                    className="attach-btn"
                    title="Add attachment"
                    aria-label="Add attachment"
                    onClick={openAttachMenu}
                    disabled={sending}
                >
                    <Plus size={18} />
                </button>

                <textarea
                    ref={inputRef}
                    className="input"
                    placeholder="Type your message…"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={1}
                />

                <button
                    type="button"
                    className="btn btn-primary send-btn"
                    onClick={handleSend}
                    disabled={sending || !text.trim()}
                    aria-label="Send message"
                    title="Send"
                >
                    <Send size={18} />
                </button>
                </div>

                {attachMenuOpen && (
                <div className="attach-menu" ref={attachMenuRef}>
                    {attachStep !== 'root' && (
                    <button
                        type="button"
                        className="menu-back"
                        onClick={() => setAttachStep('root')}
                        aria-label="Back"
                    >
                        <ArrowLeft size={16} /> Back
                    </button>
                    )}

                    {attachStep === 'root' && (
                    <div className="menu-grid">
                        <button type="button" className="menu-item" onClick={() => selectType('item')}>
                        <Box size={16} />
                        <span>Attach item</span>
                        </button>
                        <button type="button" className="menu-item" onClick={() => selectType('order')}>
                        <Receipt size={16} />
                        <span>Attach order</span>
                        </button>
                    </div>
                    )}

                    {attachStep === 'items' && (
                    <div className="menu-list">
                        {attachLoading ? (
                        <ul className="attach-list attach-skel-list" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((i) => (
                            <li key={i}>
                                <div className="attach-option attach-skel-row">
                                <div className="skeleton sk-attach-icon" />
                                <div className="sk-attach-text">
                                    <div className="skeleton sk-attach-title" />
                                </div>
                                <div className="skeleton sk-attach-meta" />
                                </div>
                            </li>
                            ))}
                        </ul>
                        ) : itemsList.length === 0 ? (
                        <div className="menu-empty">No items found</div>
                        ) : (
                        <ul className="attach-list">
                            {itemsList.map((it) => (
                            <li key={it._id}>
                                <button type="button" className="attach-option" onClick={() => chooseItem(it)}>
                                <img className="attach-icon" src={it.logoLink} alt={it.name} />
                                <span className="primary">{it.name}</span>
                                <span className="secondary">${it.price.toFixed(2)}</span>
                                </button>
                            </li>
                            ))}
                        </ul>
                        )}
                    </div>
                    )}

                    {attachStep === 'orders' && (
                    <div className="menu-list">
                        {attachLoading ? (
                        <ul className="attach-list attach-skel-list" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((i) => (
                            <li key={i}>
                                <div className="attach-option attach-skel-row">
                                <Receipt size={16} />
                                <div className="sk-attach-text">
                                    <div className="skeleton sk-attach-title" />
                                </div>
                                <div className="skeleton sk-attach-meta" />
                                </div>
                            </li>
                            ))}
                        </ul>
                        ) : ordersList.length === 0 ? (
                        <div className="menu-empty">No orders found</div>
                        ) : (
                        <ul className="attach-list">
                            {ordersList.map((o) => {
                            const short = String(o._id).slice(-6).toUpperCase();
                            return (
                                <li key={o._id}>
                                <button type="button" className="attach-option" onClick={() => chooseOrder(o)}>
                                    <Receipt size={16} />
                                    <span className="primary">Order #{short}</span>
                                    {o.orderStatus && (
                                    <span className="secondary">
                                        {String(o.orderStatus)} {o.totalAmount != null ? `($${o.totalAmount.toFixed(2)})` : ''}
                                    </span>
                                    )}
                                </button>
                                </li>
                            );
                            })}
                        </ul>
                        )}
                    </div>
                    )}
                </div>
                )}
            </div>
            </div>
        </div>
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

export default SupportChat;