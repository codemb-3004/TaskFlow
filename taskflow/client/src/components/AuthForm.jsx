// Shared by the Login and Register pages.
import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { validateAuth } from '../utils/validation.js';
import Alert from './Alert.jsx';
import Field from './Field.jsx';
import Logo from './Logo.jsx';

export default function AuthForm({ isRegister = false }) {
  const { user, login, register } = useAuth();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Once logged in, go to the page the user originally asked for.
  if (user) return <Navigate to={location.state?.from?.pathname || '/'} replace />;

  const handleChange = (event) => setValues({ ...values, [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');
    const found = validateAuth(values, { isRegister });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const { name, email, password } = values;
      await (isRegister ? register({ name, email, password }) : login({ email, password }));
    } catch (error) {
      setServerError(getErrorMessage(error));
      setSubmitting(false);
    }
  }

  const input = (name, type, extra) => (
    <input name={name} type={type} value={values[name]} onChange={handleChange} {...extra} />
  );

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <Logo />
        <h1>Plan your work. See your progress.</h1>
        <p>Organise tasks by priority and due date, and know at a glance what needs attention.</p>
        <ul>
          <li>Priorities, statuses and due dates</li>
          <li>Search, filter and sort</li>
          <li>A dashboard built from your own tasks</li>
        </ul>
      </section>

      <section className="auth-panel">
        <form className="auth-card" onSubmit={handleSubmit} noValidate>
          <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          <p className="muted">{isRegister ? 'It takes less than a minute.' : 'Log in to continue.'}</p>
          <Alert message={serverError} />

          {isRegister && (
            <Field label="Full name" error={errors.name}>
              {input('name', 'text', { autoComplete: 'name', maxLength: 50 })}
            </Field>
          )}
          <Field label="Email" error={errors.email}>
            {input('email', 'email', { autoComplete: 'email' })}
          </Field>
          <Field label="Password" error={errors.password}>
            {input('password', 'password', { autoComplete: isRegister ? 'new-password' : 'current-password' })}
          </Field>
          {isRegister && (
            <Field label="Confirm password" error={errors.confirmPassword}>
              {input('confirmPassword', 'password', { autoComplete: 'new-password' })}
            </Field>
          )}

          <button className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>

          <p className="auth-switch">
            {isRegister ? 'Already have an account? ' : "Don't have an account? "}
            <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Sign up'}</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
