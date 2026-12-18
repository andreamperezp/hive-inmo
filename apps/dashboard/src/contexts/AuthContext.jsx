import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  
  const verifyUser = useCallback(async () => {
    try {
      // Primer intento
      let res = await fetch(`${import.meta.env.VITE_API_URL}/auth/verify`, { 
        credentials: 'include',
        cache: 'no-store'
      });
      // Si falla el primer intento, se intento
      if (!res.ok) {
        res = await fetch(`${import.meta.env.VITE_API_URL}/auth/verify`, { 
          credentials: 'include',
          cache: 'no-store'
        });
      }
      
      if (res.ok) {
        const userData = await res.json();
        const user = userData.user || userData;
        setUser(user);
        return user;
      }
      
      // Si ambos intentos fallan, redirigir al login
      setUser(null);
      navigate('/');
      return null;
    } catch {
      setUser(null);
      navigate('/');
      return null;
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const logout = async () => {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error('Error during logout:', error);
    } finally {
      setUser(null);
      navigate('/');
    } 
  };

  const handleLogin = useCallback(async (loginResponse) => {
    const normalizedUser = loginResponse?.user || loginResponse || null;
    setUser(normalizedUser);
    setLoading(false);
    await verifyUser();
  }, [verifyUser]);

  // Check if user is super admin
  const isSuperAdmin = useCallback(() => {
    return user?.roleKey === 'super_admin';
  }, [user]);

  // Protected route check
  const checkProtectedRoute = useCallback(() => {
    if (loading) return; // Don't redirect while loading
    
    // If user is logged in but not super admin, redirect to unauthorized page
    if (user && location.pathname.startsWith('/gestion/publicaciones') && !isSuperAdmin()) {
      navigate('/', { replace: true });
      return;
    }
    
    // If user is not logged in and trying to access protected routes, redirect to login
    if (!user && location.pathname.startsWith('/gestion/')) {
      navigate('/');
      return;
    }
  }, [user, loading, location.pathname, isSuperAdmin, navigate]);

  useEffect(() => {
    verifyUser();
  }, [verifyUser]);

  useEffect(() => {
    checkProtectedRoute();
  }, [checkProtectedRoute]);
  
  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      setUser, 
      logout, 
      verifyUser,
      handleLogin,
      isSuperAdmin
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
