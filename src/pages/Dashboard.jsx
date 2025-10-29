import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import authService from '../services/authService';
import logService from '../services/logService';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalPurchases: 0,
    totalSpent: 0,
    activeSubs: 0,
    recentPurchases: []
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      setUser(currentUser);

      // Load user statistics
      const [statsRes, activityRes] = await Promise.all([
        loadUserStats(),
        logService.getUserActivity()
      ]);

      if (activityRes.success) {
        setRecentActivity(activityRes.data);
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
    setLoading(false);
  };

  const loadUserStats = async () => {
    try {
      // This would typically come from a user stats API
      const mockStats = {
        totalPurchases: 12,
        totalSpent: 89.99,
        activeSubs: 8,
        recentPurchases: [
          {
            _id: '1',
            item: { name: 'Netflix Premium', imageUrl: '/images/netflix.jpg' },
            purchaseDate: new Date('2025-10-05'),
            price: 4.99,
            status: 'delivered'
          },
          {
            _id: '2',
            item: { name: 'Spotify Premium', imageUrl: '/images/spotify.jpg' },
            purchaseDate: new Date('2025-10-03'),
            price: 2.99,
            status: 'delivered'
          }
        ]
      };
      setStats(mockStats);
    } catch (error) {
      console.error('Error loading user stats:', error);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="container">
        <div className="dashboard-header">
          <h1>Welcome back, {user?.firstName}!</h1>
          <p>Here's what's happening with your account</p>
        </div>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">📦</div>
            <div className="stat-content">
              <h3>{stats.totalPurchases}</h3>
              <p>Total Purchases</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-content">
              <h3>${stats.totalSpent}</h3>
              <p>Total Spent</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">⚡</div>
            <div className="stat-content">
              <h3>{stats.activeSubs}</h3>
              <p>Active Subscriptions</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🎯</div>
            <div className="stat-content">
              <h3>${(stats.totalSpent * 4).toFixed(0)}</h3>
              <p>Money Saved</p>
            </div>
          </div>
        </div>

        <div className="dashboard-content">
          {/* Recent Purchases */}
          <div className="dashboard-section">
            <div className="section-header">
              <h2>Recent Purchases</h2>
              <Link to="/orders" className="btn btn-outline-primary">
                View All Orders
              </Link>
            </div>

            <div className="purchases-list">
              {stats.recentPurchases.length > 0 ? (
                stats.recentPurchases.map(purchase => (
                  <div key={purchase._id} className="purchase-item">
                    <div className="purchase-image">
                      <img src={purchase.item.imageUrl} alt={purchase.item.name} />
                    </div>
                    <div className="purchase-details">
                      <h4>{purchase.item.name}</h4>
                      <p>Purchased on {purchase.purchaseDate.toLocaleDateString()}</p>
                      <span className={`status ${purchase.status}`}>
                        {purchase.status}
                      </span>
                    </div>
                    <div className="purchase-price">
                      ${purchase.price}
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <p>No recent purchases</p>
                  <Link to="/items" className="btn btn-primary">
                    Browse Premium Services
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="dashboard-section">
            <div className="section-header">
              <h2>Recent Activity</h2>
            </div>

            <div className="activity-list">
              {recentActivity.length > 0 ? (
                recentActivity.map(activity => (
                  <div key={activity._id} className="activity-item">
                    <div className="activity-icon">
                      {activity.type === 'purchase' && '🛒'}
                      {activity.type === 'login' && '🔑'}
                      {activity.type === 'profile_update' && '👤'}
                    </div>
                    <div className="activity-content">
                      <p>{activity.description}</p>
                      <span className="activity-date">
                        {new Date(activity.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p>No recent activity</p>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <h2>Quick Actions</h2>
          <div className="actions-grid">
            <Link to="/items" className="action-card">
              <div className="action-icon">🛍️</div>
              <h3>Browse Services</h3>
              <p>Find new premium subscriptions</p>
            </Link>

            <Link to="/profile" className="action-card">
              <div className="action-icon">⚙️</div>
              <h3>Account Settings</h3>
              <p>Update your profile information</p>
            </Link>

            <Link to="/support" className="action-card">
              <div className="action-icon">💬</div>
              <h3>Get Support</h3>
              <p>Contact our support team</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;