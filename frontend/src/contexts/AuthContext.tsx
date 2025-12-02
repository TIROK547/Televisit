'use client';

import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { authAPI } from '../services/api';

interface User {
  id: string;
  email: string;
  role: 'patient' | 'doctor' | 'admin';
  is_verified: boolean;
  is_patient: boolean;
  is_doctor: boolean;
  is_admin: boolean;
  profile: {
    first_name: string;
    last_name: string;
    phone: string;
    avatar?: string;
    date_of_birth?: string;
    gender?: string;
    bio?: string;
    address_line1?: string;
    address_line2?: string;
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
  };
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const enrichUserData = (userData: any): User => {
  return {
    ...userData,
    is_patient: userData.role === 'patient',
    is_doctor: userData.role === 'doctor',
    is_admin: userData.role === 'admin',
  };
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = () => {
    const refreshToken = localStorage.getItem('refresh_token');

    // Call logout API (optional, fire and forget)
    if (refreshToken) {
      authAPI.logout(refreshToken).catch(console.error);
    }

    // Clear local storage
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');

    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const userData = await authAPI.getCurrentUser();
      const enrichedUser = enrichUserData(userData);
      setUser(enrichedUser);
      localStorage.setItem('user', JSON.stringify(enrichedUser));
    } catch (error) {
      console.error('Failed to refresh user:', error);
      logout();
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await authAPI.login(email, password);

      const enrichedUser = enrichUserData(response.user);

      // Store tokens
      localStorage.setItem('access_token', response.tokens.access);
      localStorage.setItem('refresh_token', response.tokens.refresh);
      localStorage.setItem('user', JSON.stringify(enrichedUser));

      setUser(enrichedUser);
    } catch (error: any) {
      console.error('Login error:', error);
      throw error.response?.data || error;
    }
  };

  const register = async (data: any) => {
    try {
      const response = await authAPI.register(data);

      const enrichedUser = enrichUserData(response.user);

      // Store tokens
      localStorage.setItem('access_token', response.tokens.access);
      localStorage.setItem('refresh_token', response.tokens.refresh);
      localStorage.setItem('user', JSON.stringify(enrichedUser));

      setUser(enrichedUser);
    } catch (error: any) {
      console.error('Registration error:', error);
      throw error.response?.data || error;
    }
  };

  // Check if user is logged in on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('access_token');
      const storedUser = localStorage.getItem('user');

      if (token && storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          const enrichedUser = enrichUserData(parsedUser);
          setUser(enrichedUser);
          // Optionally refresh user data from server
          await refreshUser();
        } catch (error) {
          console.error('Failed to restore session:', error);
          logout();
        }
      }
      setIsLoading(false);
    };

    initAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};