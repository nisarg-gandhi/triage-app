import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Button from '../components/Button';
import Field from '../components/Field';
import FormError from '../components/FormError';
import GoogleButton from '../components/GoogleButton';
import FormLayout from '../layouts/FormLayout';
import { getHomePath } from '../utils/homePath';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      navigate(getHomePath(await login(email, password)), { replace: true });
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <FormLayout title="Sign in">
      <FormError>{error}</FormError>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button id="login-submit" type="submit" variant="primary" isBusy={isLoading} className="w-full">
          Sign in
        </Button>
      </form>

      <GoogleButton label="Sign in with Google" onError={setError} />

      <p className="text-sm">
        No account yet?{' '}
        <Link to="/register" className="font-semibold underline underline-offset-4">Create one</Link>
      </p>
    </FormLayout>
  );
}
