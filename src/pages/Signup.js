import React, { useState } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, collection } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Link } from 'react-router-dom';

export default function Signup() {
  const [orgName, setOrgName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    if (!orgName.trim() || !name.trim() || !email.trim() || !password.trim()) {
      setError('All fields are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      const uid = result.user.uid;
      const orgRef = doc(collection(db, 'organizations'));
      const orgId = orgRef.id;
      await setDoc(orgRef, {
        name: orgName.trim(),
        ownerId: uid,
        createdAt: new Date(),
      });
      await setDoc(doc(db, 'users', uid), {
        name: name.trim(),
        email: email.trim(),
        role: 'admin',
        orgId,
        createdAt: new Date(),
      });
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('This email is already registered. Please sign in.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Invalid email address.');
      } else {
        setError('Failed to create account. Please try again.');
      }
      setLoading(false);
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
          <h1 style={styles.headline}>Start managing your inventory smarter.</h1>
          <p style={styles.tagline}>Join thousands of businesses using StockSpace to track stock, place orders, and grow with confidence.</p>
          <div style={styles.steps}>
            {[
              { num: '1', text: 'Create your free account' },
              { num: '2', text: 'Add your products via Excel or manually' },
              { num: '3', text: 'Invite your team and start tracking' },
            ].map(s => (
              <div key={s.num} style={styles.step}>
                <div style={styles.stepNum}>{s.num}</div>
                <div style={styles.stepText}>{s.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={styles.right}>
        <div style={styles.card}>
          <h2 style={styles.title}>Create your account</h2>
          <p style={styles.subtitle}>Free forever — no credit card required</p>

          {error && <div style={styles.error}>{error}</div>}

          <form onSubmit={handleSignup}>
            {[
              { label: 'Business Name', value: orgName, set: setOrgName, placeholder: 'e.g. Sharma Traders', type: 'text' },
              { label: 'Your Name', value: name, set: setName, placeholder: 'e.g. Rahul Sharma', type: 'text' },
              { label: 'Email Address', value: email, set: setEmail, placeholder: 'rahul@example.com', type: 'email' },
              { label: 'Password', value: password, set: setPassword, placeholder: 'Min 6 characters', type: 'password' },
              { label: 'Confirm Password', value: confirm, set: setConfirm, placeholder: 'Repeat password', type: 'password' },
            ].map(field => (
              <div key={field.label} style={styles.field}>
                <label style={styles.label}>{field.label}</label>
                <input
                  type={field.type}
                  value={field.value}
                  onChange={e => field.set(e.target.value)}
                  placeholder={field.placeholder}
                  style={styles.input}
                  required
                />
              </div>
            ))}
            <button
              type="submit"
              style={loading ? styles.btnDisabled : styles.btn}
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create Free Account →'}
            </button>
          </form>

          <p style={styles.loginText}>
            Already have an account?{' '}
            <Link to="/login" style={styles.loginLink}>Sign in</Link>
          </p>
        </div>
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
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '40px',
  },
  logoIcon: { fontSize: '32px' },
  logoText: {
    fontSize: '22px',
    fontWeight: '700',
    color: '#ffffff',
  },
  headline: {
    fontSize: '32px',
    fontWeight: '800',
    color: '#ffffff',
    lineHeight: 1.25,
    marginBottom: '16px',
  },
  tagline: {
    fontSize: '15px',
    color: '#bfdbfe',
    lineHeight: 1.6,
    marginBottom: '36px',
  },
  steps: { display: 'flex', flexDirection: 'column', gap: '16px' },
  step: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
  },
  stepNum: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '13px',
    fontWeight: '700',
    flexShrink: 0,
  },
  stepText: {
    fontSize: '14px',
    color: '#dbeafe',
  },
  right: {
    width: '500px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px 40px',
    backgroundColor: '#ffffff',
    overflowY: 'auto',
  },
  card: { width: '100%', maxWidth: '380px' },
  title: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '6px',
  },
  subtitle: {
    fontSize: '13px',
    color: '#64748b',
    marginBottom: '24px',
  },
  field: { marginBottom: '14px' },
  label: {
    display: 'block',
    fontSize: '13px',
    fontWeight: '600',
    color: '#374151',
    marginBottom: '5px',
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    border: '1.5px solid #e2e8f0',
    borderRadius: '8px',
    fontSize: '14px',
    color: '#1e293b',
    backgroundColor: '#f8fafc',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s ease',
  },
  btn: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#3b82f6',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '8px',
    boxShadow: '0 4px 12px rgba(59,130,246,0.3)',
  },
  btnDisabled: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#93c5fd',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    cursor: 'not-allowed',
    marginTop: '8px',
  },
  error: {
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#dc2626',
    padding: '10px 14px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '16px',
  },
  loginText: {
    textAlign: 'center',
    fontSize: '13px',
    color: '#64748b',
    marginTop: '20px',
  },
  loginLink: {
    color: '#3b82f6',
    fontWeight: '600',
    textDecoration: 'none',
  },
};