import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isAdmin } = useAuth();

  // Read optional ?role= from query parameter
  const queryParams = new URLSearchParams(location.search);
  const initialRole = queryParams.get('role')?.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'CUSTOMER';

  const [form, setForm] = useState({
    email: '',
    password: '',
    role: initialRole,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin' : '/');
    }
  }, [isAuthenticated, isAdmin, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const user = await login(form.email, form.password, form.role);
      if (user?.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      if (!err.response && !err.message) {
        setError('Cannot connect to backend server. Please make sure the backend is running on http://localhost:5001.');
      } else {
        setError(msg || 'Login failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={5}>
          <Card className="auth-card shadow-sm border-0">
            <Card.Body className="p-4">
              <div className="text-center mb-4">
                <h3 className="brand-logo mb-2">
                  <span className="brand-icon">🛒</span> SmartShop
                </h3>
                <p className="text-muted">Welcome back! Please login to continue.</p>
              </div>

              {/* Role Selection Toggle */}
              <div className="mb-4">
                <label className="form-label d-block text-muted small fw-semibold text-center mb-2">
                  Select Login Role
                </label>
                <div className="btn-group w-100 shadow-sm" role="group">
                  <button
                    type="button"
                    className={`btn py-2 fw-semibold ${
                      form.role === 'CUSTOMER' ? 'btn-primary' : 'btn-outline-primary'
                    }`}
                    onClick={() => {
                      setForm({ ...form, role: 'CUSTOMER' });
                      setError('');
                    }}
                  >
                    🛒 Customer
                  </button>
                  <button
                    type="button"
                    className={`btn py-2 fw-semibold ${
                      form.role === 'ADMIN' ? 'btn-primary' : 'btn-outline-primary'
                    }`}
                    onClick={() => {
                      setForm({ ...form, role: 'ADMIN' });
                      setError('');
                    }}
                  >
                    🛡️ Admin
                  </button>
                </div>
                {form.role === 'ADMIN' ? (
                  <small className="text-muted d-block text-center mt-2" style={{ fontSize: '0.8rem' }}>
                    Access the admin control center. Requires verified admin privileges.
                  </small>
                ) : (
                  <small className="text-muted d-block text-center mt-2" style={{ fontSize: '0.8rem' }}>
                    Access your shopping cart, order history, and submit complaints.
                  </small>
                )}
              </div>

              {error && <Alert variant="danger">{error}</Alert>}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>Email Address</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="Enter your email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label>Password</Form.Label>
                  <Form.Control
                    type="password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </Form.Group>

                <Button type="submit" variant="primary" size="lg" className="w-100" disabled={loading}>
                  {loading ? 'Logging in...' : `Login as ${form.role === 'ADMIN' ? 'Admin' : 'Customer'}`}
                </Button>
              </Form>

              <p className="text-center mt-4 mb-0">
                Don't have an account?{' '}
                <Link to="/register" className="text-primary fw-semibold">Register</Link>
              </p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default LoginPage;
