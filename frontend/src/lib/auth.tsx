'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setToken, clearToken } from '@/lib/api';
import type { Creator } from '@/types';

interface AuthState {
  creator: Creator | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [creator, setCreator] = useState<Creator | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('wellspring_token');
    if (token) {
      api<Creator>('/api/auth/me')
        .then(setCreator)
        .catch(() => clearToken())
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api<{ token: string; creator: Creator }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    setCreator(res.creator);
  };

  const signup = async (email: string, password: string, name: string) => {
    const res = await api<{ token: string; creator: Creator }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
    setToken(res.token);
    setCreator(res.creator);
  };

  const logout = () => {
    clearToken();
    setCreator(null);
  };

  return (
    <AuthContext.Provider value={{ creator, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
