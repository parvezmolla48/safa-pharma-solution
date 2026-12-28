import React, { useState } from 'react';

const Login = ({ onLoginSuccess, onOpenPremium, onEnterDemo }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('ব্যবহারকারীর নাম বা মোবাইল নম্বর দিন।');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'লগইন করা যায়নি।');
        return;
      }

      if (data.user) {
        localStorage.setItem('tenantId', data.user.id || data.user._id);
        onLoginSuccess(data.user.id || data.user._id);
      }
    } catch (err) {
      setError('সার্ভারের সাথে সংযোগ করা যাচ্ছে না।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 380, margin: '40px auto' }}>
      <form onSubmit={handleSubmit}>
        <h2 style={{ textAlign: 'center' }}>Safa Pharma Solution</h2>
        {error && <p style={{ color: '#dc2626', textAlign: 'center' }}>{error}</p>}

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>ব্যবহারকারী নাম / ফোন</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="আপনার ইউজারনেম লিখুন..."
            style={{ width: '100%', padding: 10, boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>পাসওয়ার্ড</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="গোপন পাসওয়ার্ড দিন..."
            style={{ width: '100%', padding: 10, boxSizing: 'border-box' }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: 12,
            marginTop: 10,
            fontSize: '16px',
            backgroundColor: '#10b981',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          {loading ? 'যাচাই হচ্ছে...' : 'লগইন করুন'}
        </button>

        <button
          type="button"
          onClick={onOpenPremium}
          style={{
            width: '100%',
            padding: 12,
            marginTop: 15,
            fontSize: '16px',
            backgroundColor: '#2563eb',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          প্রিমিয়াম ভার্সন ক্রয় করুন
        </button>
      </form>

      <button
        type="button"
        onClick={onEnterDemo}
        style={{
          width: '100%',
          padding: 12,
          marginTop: 15,
          fontSize: '16px',
          backgroundColor: '#dc2626',
          color: '#fff',
          border: 'none',
          cursor: 'pointer',
          fontWeight: 'bold'
        }}
      >
        লগইন ছাড়া ডেমো দেখুন
      </button>
    </div>
  );
};

export default Login;