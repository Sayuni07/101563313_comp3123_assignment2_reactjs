import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import Field from '../components/Field';
import { login as loginApi } from '../api/auth';
import { getErrorMessage, getFieldErrors } from '../api/errors';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateLogin } from '../utils/validation';

export default function Login() {
  const { login, expired, clearExpired } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});

  const mutation = useMutation({
    mutationFn: loginApi,
    onSuccess: (data) => {
      login(data.token, data.user);
      toast(`Welcome back, ${data.user?.username || ''}!`);
      const from = location.state?.from;
      navigate(from && from.startsWith('/employees') ? from : '/employees', { replace: true });
    },
    onError: (err) => {
      const fe = getFieldErrors(err);
      setErrors({ identifier: fe.username || fe.email || fe.body, password: fe.password });
    }
  });

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: '' }));
  };

  const submit = (e) => {
    e.preventDefault();
    clearExpired();
    const found = validateLogin(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    mutation.mutate(form);
  };

  const status = mutation.error?.response?.status;

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <h1>Log in</h1>
        <p className="muted">Manage your employees securely.</p>

        {expired && !mutation.error && (
          <div className="alert alert-warning" role="alert">Your session expired or is invalid. Please log in again.</div>
        )}
        {mutation.error && (
          <div className={`alert ${status === 429 ? 'alert-warning' : 'alert-error'}`} role="alert">
            {getErrorMessage(mutation.error)}
          </div>
        )}

        <Field id="identifier" label="Username or email" value={form.identifier} onChange={set('identifier')} error={errors.identifier} autoComplete="username" autoFocus required />
        <Field id="password" label="Password" type="password" value={form.password} onChange={set('password')} error={errors.password} autoComplete="current-password" required />

        <button type="submit" className="btn btn-primary btn-block" disabled={mutation.isPending}>
          {mutation.isPending ? 'Logging in…' : 'Log in'}
        </button>
        <p className="muted center">No account? <Link to="/signup">Sign up</Link></p>
      </form>
    </div>
  );
}
