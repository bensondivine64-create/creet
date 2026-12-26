'use client';

import { rememberAccount, forgetToken, getAccounts, openAccount } from '@/lib/accounts';
import { clearPageCache } from '@/lib/pageCache';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { apiCall, ApiError, wakeServer, wakeServerBriefly } from '@/lib/api';
import {
  User,
  AuthResponse,
  LoginPayload,
  SignupPayload,
  OtpVerifyPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
  Role,
} from '@/types/auth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<AuthResponse>;
  signup: (payload: SignupPayload) => Promise<{ success: boolean; message: string; email: string }>;
  verifyOtp: (payload: OtpVerifyPayload) => Promise<AuthResponse>;
  resendOtp: (email: string) => Promise<{ success: boolean }>;
  forgotPassword: (payload: ForgotPasswordPayload) => Promise<{ success: boolean; message: string }>;
  resetPassword: (payload: ResetPasswordPayload) => Promise<{ success: boolean; message: string }>;
  loginWithGoogle: (credential: string, role?: Role) => Promise<AuthResponse>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MAX_ME_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    wakeServer();
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('creet_token');
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    // show the saved account at once, then check it with the server
    try {
      const saved = localStorage.getItem('creet_user');
      if (saved) {
        setUser(JSON.parse(saved));
        setLoading(false);
      }
    } catch {
      // ignore a broken saved copy
    }

    async function tryFetchMe(attempt: number) {
      try {
        const data = await apiCall<User>('/auth/me');
        if (!cancelled) {
          setUser(data);
          setLoading(false);
        }
      } catch (err) {
        if (cancelled) return;

        if (err instanceof ApiError && err.status === 401) {
          forgetToken(token);
          localStorage.removeItem('creet_token');
          localStorage.removeItem('creet_user');
          clearPageCache();
          setUser(null);
          setLoading(false);
          return;
        }

        if (attempt < MAX_ME_RETRIES) {
          setTimeout(() => tryFetchMe(attempt + 1), RETRY_DELAY_MS);
        } else {
          setLoading(false);
        }
      }
    }

    tryFetchMe(0);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem('creet_user', JSON.stringify(user));
      rememberAccount(user);
    }
  }, [user]);

  async function login(payload: LoginPayload) {
    await wakeServer();
    const data = await apiCall<AuthResponse>('/auth/login', {
      method: 'POST',
      body: payload,
      auth: false,
    });
    clearPageCache();
    localStorage.setItem('creet_token', data.access_token);
    setUser(data.user);
    return data;
  }

  async function signup(payload: SignupPayload) {
    await wakeServerBriefly();
    const data = await apiCall<{ success: boolean; message: string; email: string }>('/auth/signup', {
      method: 'POST',
      body: payload,
      auth: false,
      timeoutMs: 40_000,
    });
    return data;
  }

  async function verifyOtp(payload: OtpVerifyPayload) {
    await wakeServerBriefly();
    const data = await apiCall<AuthResponse>('/auth/verify-otp', {
      method: 'POST',
      body: payload,
      auth: false,
      timeoutMs: 40_000,
    });
    clearPageCache();
    localStorage.setItem('creet_token', data.access_token);
    setUser(data.user);
    return data;
  }

  async function resendOtp(email: string) {
    return apiCall<{ success: boolean }>('/auth/resend-otp', {
      method: 'POST',
      body: { email },
      auth: false,
    });
  }

  async function forgotPassword(payload: ForgotPasswordPayload) {
    await wakeServer();
    return apiCall<{ success: boolean; message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  }

  async function resetPassword(payload: ResetPasswordPayload) {
    return apiCall<{ success: boolean; message: string }>('/auth/reset-password', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  }

  async function loginWithGoogle(credential: string, role?: Role) {
    await wakeServer();
    const data = await apiCall<AuthResponse>('/auth/google', {
      method: 'POST',
      body: { credential, role },
      auth: false,
    });
    clearPageCache();
    localStorage.setItem('creet_token', data.access_token);
    setUser(data.user);
    return data;
  }

  async function refreshUser() {
    const data = await apiCall<User>('/auth/me');
    setUser(data);
  }

  function logout() {
    apiCall('/auth/logout', { method: 'POST', auth: false }).catch(() => {});
    forgetToken(localStorage.getItem('creet_token'));
    localStorage.removeItem('creet_token');
    localStorage.removeItem('creet_user');
    clearPageCache();
    const next = getAccounts().pop();
    if (next) {
      openAccount(next); // still signed in to another account
      return;
    }
    setUser(null);
    router.push('/');
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        verifyOtp,
        resendOtp,
        forgotPassword,
        resetPassword,
        loginWithGoogle,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
