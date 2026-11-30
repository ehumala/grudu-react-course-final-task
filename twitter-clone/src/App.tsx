import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { authenticateUser, registerUser } from './api';
import Auth from './Auth';
import { Feed } from './Feed';
import { User } from './types';
import './App.css';

const SESSION_KEY = 'twitter-clone-user';

function readSession(): User | null {
  try {
    const stored = localStorage.getItem(SESSION_KEY);
    if (!stored) return null;
    const user = JSON.parse(stored);
    if ((typeof user.id !== 'string' && typeof user.id !== 'number') ||
        typeof user.name !== 'string' || typeof user.email !== 'string') return null;
    return { id: user.id, name: user.name, email: user.email };
  } catch {
    return null;
  }
}

function AppRoutes() {
  const [user, setUser] = useState<User | null>(readSession);
  const navigate = useNavigate();

  function startSession(nextUser: User) {
    const publicUser = { id: nextUser.id, name: nextUser.name, email: nextUser.email };
    localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser));
    setUser(publicUser);
    navigate('/tweets', { replace: true });
  }

  async function login(email: string, password: string) {
    const found = await authenticateUser(email, password);
    if (!found) throw new Error('Invalid email or password');
    startSession(found);
  }

  async function signup(email: string, password: string, name: string) {
    startSession(await registerUser(email, password, name));
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    navigate('/login', { replace: true });
  }

  const auth = (mode: 'login' | 'signup') => user ? <Navigate to="/tweets" replace /> : (
    <Auth key={mode} mode={mode} onLogin={login} onSignup={signup}
      onNavigate={(nextMode) => navigate(`/${nextMode}`)} />
  );

  return (
    <Routes>
      <Route path="/login" element={auth('login')} />
      <Route path="/signup" element={auth('signup')} />
      <Route path="/tweets" element={user ? <Feed user={user} onLogout={logout} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={user ? '/tweets' : '/login'} replace />} />
    </Routes>
  );
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>;
}
