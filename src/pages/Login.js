import React, { useState } from 'react';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';
import { Link } from 'react-router-dom';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError('Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setResetError('');
    if (!resetEmail.trim()) {
      setResetError('Please enter your email address.');
      return;
    }
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim());
      setResetSent(true);
    } catch (err) {
      if (err.code === 'auth/user-not-found') {
        setResetError('No account found with this email.');
      } else {
        setResetError('Failed to send reset email. Please try again.');
      }
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.left}>
        <div style={styles.leftContent}>
          <div style={styles.logoRow}>
            <span style={styles.logoIcon}>📦</span>
            <span style={styles.logoText}>StockSpace</span>
          </div>
          <h1 style={styles.headline}>Inventory management,<br />made simple.</h1>
          <p style={styles.tagline}>Real-time stock updates, smart analytics, and seamless team collaboration — all in one place.</p>
          <div style={styles.features}>
            {[
              '⚡ Real-time sync across all devices',
              '📊 Sales velocity & analytics',
              '👥 Role-based team access',
              '📥 Excel import & export',
            ].map(f => (
              <div key={f} style={styles.feature}>{f}</div>
            ))}
          </div>
        </div>
      </div>

      <div style={styles.right}>
        {!showReset ? (
          <div style={styles.card}>
            <h2 style={styles.title}>Welcome back</h2>
            <p style={styles.subtitle}>Sign in to your StockSpace account</p>

            {error && <div style={styles.error}>{error}</div>}

            <form onSubmit={handleLogin}>
              <div style={styles.field}>
                <label style={styles.label}>Email address</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={styles.input}
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div style={styles.field}>
                <div style={styles.passwordRow}>
                  <label style={styles.label}>Password</label>
                  <button
                    type="button"
                    onClick={() => { setShowReset(true); setResetEmail(email); }}
                    style={styles.forgotLink}
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={styles.input}
                  placeholder="••••••••"
                  required
                />
              </div>
              <button
                type="submit"
                style={loading ? styles.btnDisabled : styles.btn}
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In →'}
              </button>
            </form>

            <p style={styles.signupText}>
              Don't have an account?{' '}
              <Link to="/signup" style={styles.signupLink}>Create one free</Link>
            </p>
          </div>
        ) : (
          <div style={styles.card}>
            {!resetSent ? (
              <>
                <button
                  onClick={() => { setShowReset(false); setResetError(''); }}
                  style={styles.backBtn}
                >
                  ← Back to sign in
                </button>
                <h2 style={styles.title}>Reset your password</h2>
                <p style={styles.subtitle}>
                  Enter your email and we'll send you a link to reset your password.
                </p>

                {resetError && <div style={styles.error}>{resetError}</div>}

                <form onSubmit={handlePasswordReset}>
                  <div style={styles.field}>
                    <label style={styles.label}>Email address</label>
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={e => setResetEmail(e.target.value)}
                      style={styles.input}
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    style={resetLoading ? styles.btnDisabled : styles.btn}
                    disabled={resetLoading}
                  >
                    {resetLoading ? 'Sending...' : 'Send Reset Link →'}
                  </button>
                </form>
              </>
            ) : (
              <div style={styles.resetSuccess}>
                <div style={styles.resetSuccessIcon}>📧</div>
                <h2 style={styles.title}>Check your email</h2>
                <p style={styles.subtitle}>
                  We've sent a password reset link to <strong>{resetEmail}</strong>.
                  Check your inbox and follow the instructions.
                </p>
                <p style={styles.resetNote}>
                  Didn't receive it? Check your spam folder or{' '}
                  <button
                    onClick={() => setResetSent(false)}
                    style={styles.retryLink}
                  >
                    try again
                  </button>.
                </p>
                <button
                  onClick={() => { setShowReset(false); setResetSent(false); setResetError(''); }}
                  style={{ ...styles.btn, marginTop: '20px' }}
                >
                  Back to Sign In
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#f1f5f9',
  },
  left: {
    flex: 1,
    backgroundColor: '#1e40af',
    backgroundImage: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px',
  },
  leftContent: { maxWidth: '440px' },
  logoRow: {
    display: 'flex', alignItems: 'center',
    gap: '10px', marginBottom: '40px',
  },
  logoIcon: { fontSize: '32px' },
  logoText: { fontSize: '22px', fontWeight: '700', color: '#ffffff' },
  headline: {
    fontSize: '36px', fontWeight: '800', color: '#ffffff',
    lineHeight: 1.25, marginBottom: '16px',
  },
  tagline: {
    fontSize: '16px', color: '#bfdbfe',
    lineHeight: 1.6, marginBottom: '32px',
  },
  features: { display: 'flex', flexDirection: 'column', gap: '12px' },
  feature: { fontSize: '14px', color: '#dbeafe' },
  right: {
    width: '480px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px 40px',
    backgroundColor: '#ffffff',
  },
  card: { width: '100%', maxWidth: '360px' },
  title: {
    fontSize: '26px', fontWeight: '700',
    color: '#1e293b', marginBottom: '6px',
  },
  subtitle: {
    fontSize: '14px', color: '#64748b', marginBottom: '28px', lineHeight: 1.5,
  },
  field: { marginBottom: '18px' },
  passwordRow: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: '6px',
  },
  label: {
    fontSize: '13px', fontWeight: '600', color: '#374151',
  },
  forgotLink: {
    background: 'none', border: 'none', padding: '0',
    color: '#3b82f6', fontSize: '13px', cursor: 'pointer',
    fontWeight: '500',
  },
  input: {
    width: '100%', padding: '11px 14px',
    border: '1.5px solid #e2e8f0', borderRadius: '8px',
    fontSize: '14px', color: '#1e293b', backgroundColor: '#f8fafc',
    boxSizing: 'border-box', transition: 'border-color 0.15s ease',
  },
  btn: {
    width: '100%', padding: '12px',
    backgroundColor: '#3b82f6', color: '#ffffff',
    border: 'none', borderRadius: '8px', fontSize: '15px',
    fontWeight: '600', cursor: 'pointer', marginTop: '8px',
    boxShadow: '0 4px 12px rgba(59,130,246,0.3)',
  },
  btnDisabled: {
    width: '100%', padding: '12px',
    backgroundColor: '#93c5fd', color: '#ffffff',
    border: 'none', borderRadius: '8px', fontSize: '15px',
    cursor: 'not-allowed', marginTop: '8px',
  },
  error: {
    backgroundColor: '#fef2f2', border: '1px solid #fecaca',
    color: '#dc2626', padding: '10px 14px', borderRadius: '8px',
    fontSize: '13px', marginBottom: '16px',
  },
  signupText: {
    textAlign: 'center', fontSize: '13px',
    color: '#64748b', marginTop: '20px',
  },
  signupLink: {
    color: '#3b82f6', fontWeight: '600', textDecoration: 'none',
  },
  backBtn: {
    background: 'none', border: 'none', padding: '0',
    color: '#64748b', fontSize: '13px', cursor: 'pointer',
    marginBottom: '20px', display: 'block',
  },
  resetSuccess: { textAlign: 'center' },
  resetSuccessIcon: { fontSize: '48px', marginBottom: '16px' },
  resetNote: {
    fontSize: '13px', color: '#94a3b8', marginTop: '12px',
  },
  retryLink: {
    background: 'none', border: 'none', padding: '0',
    color: '#3b82f6', fontSize: '13px', cursor: 'pointer',
    textDecoration: 'underline',
  },
};