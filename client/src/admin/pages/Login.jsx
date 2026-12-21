import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, auth } from '../../lib/api.js';
import { Input } from '../ui.jsx';
import { Mark } from '../../site/components/Icons.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const { token } = await api.post('/api/admin/auth/login', { email, password });
      auth.set(token);
      navigate('/admin');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <form className="login-card fstack" onSubmit={submit}>
        <div className="wordmark"><Mark className="wordmark-mark" />Peptide Codes</div>
        <div>
          <h1>Welcome back</h1>
          <p>Sign in to manage brands, codes and content.</p>
        </div>
        {err && <div className="alert alert-err">{err}</div>}
        <Input label="Email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button className="btn btn-primary" disabled={busy} style={{ width: '100%', marginTop: 6 }}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
