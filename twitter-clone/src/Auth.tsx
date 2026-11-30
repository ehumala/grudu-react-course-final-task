import React, { FormEvent, useEffect, useRef, useState } from 'react';
import { validate as validateEmail } from 'email-validator';

type Mode = 'login' | 'signup';
type Field = 'email' | 'password' | 'name';

interface AuthProps {
  mode: Mode;
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (email: string, password: string, name: string) => Promise<void>;
  onNavigate: (mode: Mode) => void;
}

export default function Auth({ mode, onLogin, onSignup, onNavigate }: AuthProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isSignup = mode === 'signup';
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    setEmail('');
    setPassword('');
    setName('');
    setTouched({});
    setError('');
  }, [mode]);

  const invalid = {
    email: !validateEmail(email.trim()),
    password: password.length < 8 || password.length > 256,
    name: name.trim().length < 1 || name.length > 512,
  };
  const touch = (field: Field) => setTouched((current) => ({ ...current, [field]: true }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched({ email: true, password: true, name: isSignup });
    setError('');
    if (invalid.email || invalid.password || (isSignup && invalid.name)) return;

    setSubmitting(true);
    try {
      if (isSignup) {
        await onSignup(email.trim(), password, name.trim());
      } else {
        await onLogin(email.trim(), password);
      }
    } catch (err) {
      if (mounted.current) setError(err instanceof Error && err.message === 'Invalid email or password'
        ? 'Invalid email or password'
        : 'Something went wrong');
    } finally {
      if (mounted.current) setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">Another Twitter Clone</div>
        <h1>{isSignup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-intro">{isSignup ? 'Join the conversation.' : 'Log in to join the conversation.'}</p>
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isSignup && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" className="field-input" type="text" autoComplete="name" value={name}
                onChange={(event) => { setName(event.target.value); setError(''); }}
                onBlur={() => touch('name')} aria-invalid={!!touched.name && invalid.name}
                aria-describedby={touched.name && invalid.name ? 'name-error' : undefined} />
              {touched.name && invalid.name && <span id="name-error" className="field-error">Invalid full name</span>}
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" className="field-input" type="email" autoComplete="email" value={email}
              onChange={(event) => { setEmail(event.target.value); setError(''); }}
              onBlur={() => touch('email')} aria-invalid={!!touched.email && invalid.email}
              aria-describedby={touched.email && invalid.email ? 'email-error' : undefined} />
            {touched.email && invalid.email && <span id="email-error" className="field-error">Invalid email</span>}
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" className="field-input" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} value={password}
              onChange={(event) => { setPassword(event.target.value); setError(''); }}
              onBlur={() => touch('password')} aria-invalid={!!touched.password && invalid.password}
              aria-describedby={touched.password && invalid.password ? 'password-error' : undefined} />
            {touched.password && invalid.password && <span id="password-error" className="field-error">Invalid password</span>}
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <button className="text-button" type="button" disabled={submitting} onClick={() => onNavigate(isSignup ? 'login' : 'signup')}>
            {isSignup ? 'Log in' : 'Sign up'}
          </button>
        </p>
      </section>
    </main>
  );
}
