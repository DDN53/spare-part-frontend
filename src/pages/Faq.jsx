import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/Faq.css';

const FAQ_ITEMS = [
  {
    q: 'How do I place an order?',
    a: 'Browse services from the Services page, add the desired service to your cart, then complete checkout. You will receive real-time updates on your order page.'
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept multiple payment methods including Stripe, PayPal, Binance Pay, bank transfer and supported cards. Available methods are shown at checkout.'
  },
  {
    q: 'My payment failed - what should I do?',
    a: 'If a payment fails you will be notified and the order remains unpaid. Please retry the payment or contact support if you need assistance.'
  },
  {
    q: 'How long until my order is completed?',
    a: 'Order completion time depends on the selected service. Check the individual service page for estimated duration and monitor the order status for live updates.'
  },
  {
    q: 'How do referrals and points work?',
    a: 'Share your referral code. When a referred user makes a qualifying purchase, you earn points. Points and rules are shown on your profile page.'
  },
  {
    q: 'Can I cancel an order?',
    a: 'Orders can be cancelled if allowed by the service and payment status. If your order is eligible for cancellation you can use the Cancel action on the order details page or contact support.'
  },
  {
    q: 'I need help - how do I contact support?',
    a: <>Open a support request from the <Link to="/support">Support</Link> page.</>
  },
  {
    q: 'How do I switch between dark and light mode?',
    a: 'Use the "Dark mode" toggle in the user menu. The site remembers your preference in your account settings.'
  }
];

export default function Faq() {
  return (
    <div className="faq-page">
      <div className="container">
        <section className="faq-section">
          <h1 className="section-title">Frequently Asked Questions</h1>
          <p className="muted">Find quick answers to common questions about orders, payments, referrals and support.</p>

          <div className="faq-list">
            {FAQ_ITEMS.map((it, idx) => (
              <details className="faq-item" key={idx} aria-expanded="false">
                <summary className="faq-question">{it.q}</summary>
                <div className="faq-answer">{it.a}</div>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}