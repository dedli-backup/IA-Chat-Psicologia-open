import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = () => {
      console.log('🔄 Inicializando autenticación...');
      const savedUser = authService.getCurrentUser();
      if (savedUser) {
        console.log('👤 Usuario encontrado en localStorage:', savedUser);
        setUser(savedUser);
      } else {
        console.log('❌ No hay usuario en localStorage');
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      console.log('🔄 Intentando login en AuthContext:', { email });
      const data = await authService.login(email, password);
      console.log('✅ Login exitoso en AuthContext:', data);
      
      setUser(data.user);
      
      return { success: true, data };
    } catch (error) {
      console.error('❌ Error en login AuthContext:', error);
      const errorMessage = error.response?.data?.error || 'Error de conexión';
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const logout = () => {
    console.log('🔄 Cerrando sesión...');
    authService.logout();
    setUser(null);
  };

  const isAdmin = () => {
    return user?.tipo_usuario?.nombre === 'admin';
  };

  const value = {
    user,
    login,
    logout,
    isAdmin,
    isAuthenticated: !!user,
    loading,
  };

  console.log('📊 AuthContext state:', { 
    user: user?.email || null, 
    loading, 
    isAuthenticated: !!user 
  });

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};