import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import Field from '../components/Field';
import { signup } from '../api/auth';
import { getErrorMessage, getFieldErrors } from '../api/errors';
import { useToast } from '../context/ToastContext';
import { validateSignup } from '../utils/validation';

export default function Signup() {
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});

  const mutation = useMutation({
    mutationFn: signup,
    onSuccess: () => {
      toast('Account created. Please log in.');
      navigate('/login', { replace: true });
    },
    onError: (err) => setErrors(getFieldErrors(err))
  });

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: '' }));
  };

  const submit = (e) => {
    e.preventDefault();
    const found = validateSignup(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    mutation.mutate({ username: form.username.trim(), email: form.email.trim(), password: form.password });
  };

  const status = mutation.error?.response?.status;

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <h1>Create account</h1>
        <p className="muted">Sign up to start managing employees.</p>

        {mutation.error && (
          <div className={`alert ${status === 429 ? 'alert-warning' : 'alert-error'}`} role="alert">
            {getErrorMessage(mutation.error)}
          </div>
        )}

        <Field id="username" label="Username" value={form.username} onChange={set('username')} error={errors.username} autoComplete="username" hint="3-30 characters: letters, numbers, _ . -" required />
        <Field id="email" label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" required />
        <Field id="password" label="Password" type="password" value={form.password} onChange={set('password')} error={errors.password} autoComplete="new-password" hint="8+ characters with upper, lower, number and symbol" required />
        <Field id="confirm" label="Confirm password" type="password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" required />

        <button type="submit" className="btn btn-primary btn-block" disabled={mutation.isPending}>
          {mutation.isPending ? 'Creating account…' : 'Sign up'}
        </button>
        <p className="muted center">Already have an account? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
