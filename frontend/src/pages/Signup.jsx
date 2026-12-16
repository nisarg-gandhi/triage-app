import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Button from '../components/Button';
import Field from '../components/Field';
import FormError from '../components/FormError';
import GoogleButton from '../components/GoogleButton';
import FormLayout from '../layouts/FormLayout';
import { getHomePath } from '../utils/homePath';

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      navigate(getHomePath(await register(name, email, password)), { replace: true });
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <FormLayout title="Create an account">
      <FormError>{error}</FormError>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          id="register-name"
          label="Full name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          id="register-email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          id="register-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          hint="At least 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button id="register-submit" type="submit" variant="primary" isBusy={isLoading} className="w-full">
          Create account
        </Button>
      </form>

      <GoogleButton label="Sign up with Google" onError={setError} />

      <p className="text-sm">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold underline underline-offset-4">Sign in</Link>
      </p>
    </FormLayout>
  );
}
