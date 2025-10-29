import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Edit, Trash2, MessageSquare } from 'lucide-react';
import NavBar from '../components/NavBar';
import api from '../services/api';
import '../styles/AllItems.css';
import Toast from '../../components/Toast';

const AllUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const [filters, setFilters] = useState({
    q: '',
    isAdmin: '',
    currency: '',
    minPoints: '',
    maxPoints: '',
  });

  const loadUsers = async () => {
    try {
      // Use the existing auth endpoint that returns all users
      const res = await api.get('/admin/users');

      // Handle response structure
      let list = [];
      if (res?.data?.data && Array.isArray(res.data.data)) {
        list = res.data.data;
      } else if (Array.isArray(res?.data)) {
        list = res.data;
      }

      setUsers(list);
    } catch (err) {
      setToast({ open: true, message: 'Failed to load users', type: 'error' });
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleFilterChange = (field) => (e) => {
    setFilters((prev) => ({ ...prev, [field]: e.target.value }));
  };
  
  const clearFilters = () =>
    setFilters({
      q: '',
      isAdmin: '',
      currency: '',
      minPoints: '',
      maxPoints: '',
    });

  // apply filters to users
  const filteredUsers = useMemo(() => {
    const q = (filters.q || '').trim().toLowerCase();
    const isAdmin = filters.isAdmin;
    const currency = (filters.currency || '').trim().toLowerCase();
    const minPoints = filters.minPoints ? Number(filters.minPoints) : null;
    const maxPoints = filters.maxPoints ? Number(filters.maxPoints) : null;

    if (!q && !isAdmin && !currency && minPoints === null && maxPoints === null) return users;

    const matchesQ = (u) => {
      if (!q) return true;
      const id = String(u._id || '').toLowerCase();
      const name = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
      const email = String(u.email || '').toLowerCase();
      const phone = String(u.phone || '').toLowerCase();
      return (
        id.includes(q) ||
        name.includes(q) ||
        email.includes(q) ||
        phone.includes(q)
      );
    };

    return users.filter((u) => {
      if (!matchesQ(u)) return false;
      if (isAdmin && String(u.isAdmin) !== isAdmin) return false;
      if (currency && String(u.currency || '').toLowerCase() !== currency) return false;
      if (minPoints !== null && (u.points || 0) < minPoints) return false;
      if (maxPoints !== null && (u.points || 0) > maxPoints) return false;
      return true;
    });
  }, [users, filters]);

  const count = filteredUsers.length;

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    
    try {
      await api.delete(`/admin/users/${userId}`);
      setToast({ open: true, message: 'User deleted successfully', type: 'success' });
      setUsers(prev => prev.filter(u => u._id !== userId));
    } catch (err) {
      setToast({ open: true, message: 'Failed to delete user', type: 'error' });
    }
  };

  const handleToggleAdmin = async (userId, currentStatus) => {
    try {
      const res = await api.patch(`/admin/users/${userId}`, { isAdmin: !currentStatus });
      setToast({ open: true, message: 'User admin status updated successfully', type: 'success' });
      
      if (res?.data?.success || res?.data) {
        setUsers(prev => prev.map(u => 
          u._id === userId ? { ...u, isAdmin: !currentStatus } : u
        ));
      }
    } catch (err) {
      setToast({ open: true, message: 'Failed to update user admin status', type: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <NavBar />
        <div className="container">
          <div className="loading-container">
            <div className="spinner" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <NavBar />
      <div className="container">
        <div className="page-header">
          <div className="page-header-title">
            <h1>All Users</h1>
            <p>{count} of {users.length} user(s)</p>
          </div>
        </div>

        {/* filters section */}
        <section className="filters-card filters-inline">
          <div className="filters-row filters-row-top">
            <div className="filter-group span-2">
              <label htmlFor="q">Search</label>
              <input
                id="q"
                className="form-control"
                type="text"
                placeholder="Search by name, email, or ID"
                value={filters.q}
                onChange={handleFilterChange('q')}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="isAdmin">Admin Status</label>
              <select
                id="isAdmin"
                className="form-control"
                value={filters.isAdmin}
                onChange={handleFilterChange('isAdmin')}
              >
                <option value="">All</option>
                <option value="true">Admin</option>
                <option value="false">Regular User</option>
              </select>
            </div>

            {/* <div className="filter-group">
              <label htmlFor="currency">Currency</label>
              <select
                id="currency"
                className="form-control"
                value={filters.currency}
                onChange={handleFilterChange('currency')}
              >
                <option value="">All</option>
                <option value="usd">USD</option>
                <option value="inr">INR</option>
                <option value="lkr">LKR</option>
              </select>
            </div> */}
          </div>

          <div className="filters-row filters-row-bottom">
            <div className="filter-group">
              <label>Points Range</label>
              <div className="minmax">
                <input
                  type="number"
                  className="form-control"
                  placeholder="Min"
                  value={filters.minPoints}
                  onChange={handleFilterChange('minPoints')}
                  min="0"
                />
                <span className="sep">—</span>
                <input
                  type="number"
                  className="form-control"
                  placeholder="Max"
                  value={filters.maxPoints}
                  onChange={handleFilterChange('maxPoints')}
                  min="0"
                />
              </div>
            </div>

            <div className="filter-group">
              <label>&nbsp;</label>
              <div className="filter-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={clearFilters}
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="card admin-items-card">
          <div className="card-body">
            <div className="admin-table-wrap">
              <table className="admin-items-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Points</th>
                    <th>Admin</th>
                    <th>Registered</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const registered = u.registeredAt ? new Date(u.registeredAt).toLocaleDateString() : '—';
                    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim();
                    
                    return (
                      <tr key={u._id}>
                        <td>
                          <div className="admin-item-name">
                            <div className="admin-item-name-wrap">
                              <div>
                                <div className="admin-row-item-title">{fullName || 'Unnamed User'}</div>
                                {/* <div className="admin-row-item-sub">ID: {String(u._id).slice(-8)}</div> */}
                              </div>
                            </div>
                          </div>
                        </td>
                        
                        <td>{u.email}</td>
                        <td>{u.phone || '—'}</td>
                        <td style={{ fontWeight: '600' }}>{(u.points || 0).toLocaleString()}</td>
                        
                        <td>
                          {u.isAdmin ? 'Admin' : 'User'}
                        </td>
                        
                        <td style={{ color: 'var(--muted)', fontSize: '13px' }}>{registered}</td>

                        <td className="admin-actions-cell">
                          <div className="admin-row-actions">
                            <button 
                              className="icon-btn" 
                              title="Message user"
                              onClick={() => navigate(`/admin/support/${u._id}`)}
                            >
                              <MessageSquare size={16} />
                            </button>
                            <button 
                              className="icon-btn" 
                              title="Edit User"
                              onClick={() => navigate(`/admin/users/${u._id}`)}
                            >
                              <Edit size={16} />
                            </button>
                            {/* <button 
                              className="icon-btn danger" 
                              title="Delete User"
                              onClick={() => handleDeleteUser(u._id)}
                            >
                              <Trash2 size={16} />
                            </button> */}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', color: 'var(--muted)', padding: '24px' }}>
                        No users found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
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

export default AllUsers;