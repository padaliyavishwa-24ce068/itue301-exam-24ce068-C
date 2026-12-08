import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { token, customer, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (token && customer) {
    return (
      <section className="page-container">
        <div className="card auth-card">
          <h1>Welcome back, {customer.name}</h1>
          <p className="muted">
            You are signed in as <strong>{customer.email}</strong> ({role}).
          </p>
          <div className="btn-row">
            {role === 'agent' ? (
              <Link to="/agent" className="btn btn-primary">
                Go to Agent Panel
              </Link>
            ) : (
              <>
                <Link to="/book" className="btn btn-primary">
                  Book a Parcel
                </Link>
                <Link to="/my-parcels" className="btn btn-outline">
                  View My Parcels
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Name is required.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: { name: name.trim(), email: email.trim(), password, phone: phone.trim() },
        });

        if (!res.ok) {
          setError(res.data.message || 'Registration failed.');
          return;
        }

        setSuccessMsg('Account created successfully. Please sign in.');
        setMode('login');
        setPassword('');
        return;
      }

      const res = await apiRequest('/api/v1/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });

      if (!res.ok) {
        setError(res.data.message || 'Invalid email or password.');
        return;
      }

      login({
        customer: res.data.customer,
        token: res.data.token,
        role: res.data.customer.role,
      });

      if (res.data.customer.role === 'agent') {
        navigate('/agent');
      } else {
        navigate('/my-parcels');
      }
    } catch {
      setError('Network error. Please make sure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card auth-card">
        <div className="auth-header">
          <h1>{mode === 'login' ? 'Sign In to SwiftParcel' : 'Create Customer Account'}</h1>
          <p className="muted">
            {mode === 'login'
              ? 'Book couriers and track parcel deliveries in real time.'
              : 'Register as a customer to start booking parcels.'}
          </p>
        </div>

        <div className="tab-switch">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
              setSuccessMsg('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
              setSuccessMsg('');
            }}
          >
            Register
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="form">
          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Patel"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Login'
              : 'Register Account'}
          </button>
        </form>
      </div>
    </section>
  );
}
