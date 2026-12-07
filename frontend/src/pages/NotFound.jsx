import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="state">
      <h1>404 – Page not found</h1>
      <p className="muted">The page you are looking for does not exist.</p>
      <Link className="btn btn-primary" to={isAuthenticated ? '/employees' : '/login'}>
        {isAuthenticated ? 'Go to employees' : 'Go to login'}
      </Link>
    </div>
  );
}
