// Login / sign-up form with inline per-field validation + server-error mapping.
import { useState, type FormEvent } from 'react';
import type { AuthMode, PublicUser } from '../types';
import { validateAuthForm, type FieldErrors } from '../lib/credential-validation';
import { authenticate } from '../lib/auth-api';
import { mapServerError } from '../lib/auth-errors';

interface Props {
  onAuthenticated: (user: PublicUser, accessToken: string) => void;
  notice?: string | null;
}

export function AuthView({ onAuthenticated, notice }: Props) {
  const [mode, setMode] = useState<AuthMode>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const signup = mode === 'register';

  function switchMode(next: AuthMode) {
    setMode(next);
    setErrors({});
    setFormMessage(null);
  }

  function clearField(field: keyof FieldErrors) {
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFormMessage(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setFormMessage(null);

    if (!navigator.onLine) {
      setFormMessage('You’re offline. Connect to the internet and try again.');
      return;
    }

    const clientErrors = validateAuthForm(mode, email, password, confirm);
    if (Object.values(clientErrors).some(Boolean)) {
      setErrors(clientErrors);
      return;
    }
    setErrors({});

    setSubmitting(true);
    const result = await authenticate(mode, email, password);
    setSubmitting(false);

    if (result.ok) {
      onAuthenticated(result.user, result.accessToken);
      return;
    }
    if (result.offline) {
      setFormMessage('Can’t reach the server. Check your connection and try again.');
      return;
    }
    const mapped = mapServerError(result.code, result.message);
    setErrors(mapped.fieldErrors);
    setFormMessage(mapped.formMessage ?? null);
  }

  return (
    <section>
      <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
      <p className="sub">
        {signup
          ? 'Save your streak and pick it back up on any device.'
          : 'Log in to continue your streak.'}
      </p>

      <div className="tabs">
        <button type="button" className={signup ? 'active' : ''} onClick={() => switchMode('register')}>
          Sign up
        </button>
        <button type="button" className={!signup ? 'active' : ''} onClick={() => switchMode('login')}>
          Log in
        </button>
      </div>

      {(formMessage || notice) && (
        <div className={`alert ${formMessage ? 'error' : 'success'}`} role="alert">
          {formMessage ?? notice}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className={`field ${errors.email ? 'invalid' : ''}`}>
          <label htmlFor="email">Email</label>
          <div className="input-wrap">
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearField('email'); }}
            />
          </div>
          {errors.email && <p className="error">{errors.email}</p>}
        </div>

        <div className={`field ${errors.password ? 'invalid' : ''}`}>
          <label htmlFor="password">Password</label>
          <div className="input-wrap">
            <input
              id="password"
              type={showPw ? 'text' : 'password'}
              autoComplete={signup ? 'new-password' : 'current-password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearField('password'); }}
            />
            <button type="button" className="toggle-pw" onClick={() => setShowPw((s) => !s)}>
              {showPw ? 'Hide' : 'Show'}
            </button>
          </div>
          {errors.password && <p className="error">{errors.password}</p>}
          {signup && !errors.password && (
            <p className="hint">At least 8 characters, with a letter and a number.</p>
          )}
        </div>

        {signup && (
          <div className={`field ${errors.confirm ? 'invalid' : ''}`}>
            <label htmlFor="confirm">Confirm password</label>
            <div className="input-wrap">
              <input
                id="confirm"
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); clearField('confirm'); }}
              />
            </div>
            {errors.confirm && <p className="error">{errors.confirm}</p>}
          </div>
        )}

        <button className="btn" type="submit" disabled={submitting}>
          {submitting
            ? signup ? 'Creating account…' : 'Logging in…'
            : signup ? 'Create account' : 'Log in'}
        </button>
      </form>

      <p className="swap">
        {signup ? 'Already have an account? ' : 'New to TickFit? '}
        <button type="button" onClick={() => switchMode(signup ? 'login' : 'register')}>
          {signup ? 'Log in' : 'Create an account'}
        </button>
      </p>
    </section>
  );
}
