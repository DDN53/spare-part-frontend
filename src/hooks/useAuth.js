import { useState, useEffect } from 'react';
import authService from '../services/authService';

export const useAuth = () => {
  const [user, setUser] = useState(authService.getCurrentUser());
  const [isAuthenticated, setIsAuthenticated] = useState(!!user);

  useEffect(() => {
    const handleAuthChanged = () => {
      const currentUser = authService.getCurrentUser();
      setUser(currentUser);
      setIsAuthenticated(!!currentUser);
    };

    const handleAuthExpired = () => {
      setUser(null);
      setIsAuthenticated(false);
      
      // Redirect to login page or show login modal
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      }
    };

    // Listen for auth events
    window.addEventListener('auth-changed', handleAuthChanged);
    window.addEventListener('auth-expired', handleAuthExpired);

    // Cleanup
    return () => {
      window.removeEventListener('auth-changed', handleAuthChanged);
      window.removeEventListener('auth-expired', handleAuthExpired);
    };
  }, []);

  return { user, isAuthenticated };
};