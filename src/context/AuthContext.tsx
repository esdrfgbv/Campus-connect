import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole = 'teacher' | 'student';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  register: (email: string, password: string, role: UserRole, name: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const register = async (email: string, password: string, role: UserRole, name: string) => {
    setIsLoading(true);
    try {
      let response: Response;
      try {
        response = await fetch('http://localhost:5000/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, role, name }),
        });
      } catch (err) {
        // Network-level errors (server not running / CORS / DNS)
        throw new Error('Unable to reach backend at http://localhost:5000');
      }

      if (!response.ok) {
        const text = await response.text().catch(() => 'Registration failed');
        throw new Error(text || 'Registration failed');
      }

      const data = await response.json();
      setUser(data.user);
      localStorage.setItem('user', JSON.stringify(data.user));
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string, role: UserRole) => {
    setIsLoading(true);
    try {
      let response: Response;
      try {
        response = await fetch('http://localhost:5000/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, role }),
        });
      } catch (err) {
        throw new Error('Unable to reach backend at http://localhost:5000');
      }

      if (!response.ok) {
        const text = await response.text().catch(() => 'Login failed');
        throw new Error(text || 'Login failed');
      }

      const data = await response.json();
      setUser(data.user);
      localStorage.setItem('user', JSON.stringify(data.user));
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setIsLoading(true);
    try {
      // Use the firebase helper to sign in and obtain role
      // dynamic import to avoid TS module mismatch with .js helper
      const { signInWithGoogle } = await import('@/auth');
      const result = await signInWithGoogle();
      const returnedUser = result.user;
      const returnedRole = result.role as UserRole;

      const userObj: User = {
        id: returnedUser.uid,
        email: returnedUser.email || '',
        role: returnedRole,
        name: returnedUser.displayName || returnedUser.email || 'User',
      };

      setUser(userObj);
      localStorage.setItem('user', JSON.stringify(userObj));
    } catch (error) {
      console.error('Google sign-in error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, loginWithGoogle, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
