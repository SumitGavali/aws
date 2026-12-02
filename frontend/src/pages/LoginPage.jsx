import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button, Input } from '../components/ui';
import CivicPulseLogo from '../components/CivicPulseLogo';

export default function LoginPage() {
  const { user, login, register, loading: authLoading } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const queryMessage = new URLSearchParams(location.search).get('message');
  const [error, setError] = useState(queryMessage || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      navigate(user.role === 'citizen' ? '/citizen' : '/admin', { replace: true });
    }
  }, [user, authLoading, navigate]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let loggedInUser;
      if (isRegister) {
        loggedInUser = await register(form.name, form.email, form.password);
      } else {
        loggedInUser = await login(form.email, form.password);
      }
      navigate(loggedInUser.role === 'citizen' ? '/citizen' : '/admin');
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email, password) => {
    setIsRegister(false);
    setError('');
    setForm({ name: '', email, password });
  };

  return (
    <div className="auth-wrapper" style={{ position: 'relative' }}>
      <div style={{ position: 'absolute', top: 18, right: 20 }}>
        <button
          type="button"
          className="citizen-theme-btn"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {isDark ? <Sun size={16} strokeWidth={2} /> : <Moon size={16} strokeWidth={2} />}
        </button>
      </div>

      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-brand-icon">
            <CivicPulseLogo size={52} />
          </div>
          <h1 className="auth-title">
            {isRegister ? 'Create a CivicPulse account' : 'Sign in to CivicPulse'}
          </h1>
          <p className="auth-subtitle">
            {isRegister
              ? 'Register to report urban issues and track municipal repair crews.'
              : 'Serverless Urban Issue Detection & Municipal Dispatch Platform.'}
          </p>
        </div>

        {error && (
          <div
            className="ui-hint"
            role="alert"
            style={{
              padding: '10px 12px',
              backgroundColor: 'var(--danger-bg)',
              color: 'var(--danger-text)',
              border: '1px solid var(--danger-border)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {isRegister && (
            <Input
              label="Full name"
              id="name"
              type="text"
              placeholder="Your name"
              value={form.name}
              onChange={set('name')}
              required
              leftIcon={User}
            />
          )}

          <Input
            label="Email address"
            id="email"
            type="email"
            placeholder="citizen@civicpulse.io"
            value={form.email}
            onChange={set('email')}
            required
            leftIcon={Mail}
          />

          <Input
            label="Password"
            id="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            value={form.password}
            onChange={set('password')}
            required
            minLength={8}
            leftIcon={Lock}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  color: 'var(--text-tertiary)',
                  padding: '4px',
                }}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            }
          />
          {isRegister && (
            <p style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: -8, marginBottom: 4 }}>
              Min 8 characters · at least one uppercase letter or digit
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            style={{ width: '100%', marginTop: '8px' }}
          >
            {isRegister ? 'Create account' : 'Sign in'}
          </Button>
        </form>

        {!isRegister && (
          <div
            style={{
              marginTop: 16,
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-surface-subdued)',
              border: '1px solid var(--border-default)',
              fontSize: 11.5,
              color: 'var(--text-secondary)',
            }}
          >
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
              Demo Credentials (@civicpulse.io)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                type="button"
                onClick={() => fillDemo('citizen@civicpulse.io', 'citizen123')}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '5px 8px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  fontSize: 11.5,
                  textAlign: 'left',
                }}
              >
                <span><strong>Citizen:</strong> <code>citizen@civicpulse.io</code></span>
                <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Fill</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@civicpulse.io', 'admin123')}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '5px 8px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  fontSize: 11.5,
                  textAlign: 'left',
                }}
              >
                <span><strong>Dispatcher:</strong> <code>admin@civicpulse.io</code></span>
                <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Fill</span>
              </button>
            </div>
          </div>
        )}

        <div className="auth-toggle">
          {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
            style={{ color: 'var(--accent)', fontWeight: 500 }}
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </div>
      </div>
    </div>
  );
}
