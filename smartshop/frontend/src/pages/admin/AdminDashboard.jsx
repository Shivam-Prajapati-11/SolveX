import { useState, useEffect } from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FiUsers, FiPackage, FiShoppingCart, FiMessageSquare, FiDollarSign, FiArrowRight } from 'react-icons/fi';
import LoadingSpinner from '../../components/LoadingSpinner';
import adminService from '../../services/adminService';
import { formatPrice } from '../../utils/formatters';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await adminService.getDashboardStats();
        setStats(data.data);
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <LoadingSpinner />;

  const statCards = [
    { title: 'Total Users', value: stats?.totalUsers || 0, icon: <FiUsers size={28} />, color: '#6366f1', link: null },
    { title: 'Total Products', value: stats?.totalProducts || 0, icon: <FiPackage size={28} />, color: '#10b981', link: '/admin/products' },
    { title: 'Total Orders', value: stats?.totalOrders || 0, icon: <FiShoppingCart size={28} />, color: '#f59e0b', link: '/admin/orders' },
    { title: 'Total Reviews', value: stats?.totalReviews || 0, icon: <FiMessageSquare size={28} />, color: '#ef4444', link: '/admin/reviews' },
    { title: 'Total Sales', value: formatPrice(stats?.totalSales || 0), icon: <FiDollarSign size={28} />, color: '#8b5cf6', link: null },
  ];

  return (
    <Container className="py-4">
      <h2 className="section-title mb-4">Admin Dashboard</h2>

      <Row className="g-4 mb-5">
        {statCards.map((card, i) => (
          <Col key={i} sm={6} lg>
            <Card className="stat-card h-100" style={{ borderTop: `4px solid ${card.color}` }}>
              <Card.Body className="d-flex align-items-center gap-3">
                <div className="stat-icon" style={{ color: card.color }}>{card.icon}</div>
                <div>
                  <h3 className="mb-0">{card.value}</h3>
                  <small className="text-muted">{card.title}</small>
                </div>
              </Card.Body>
              {card.link && (
                <Card.Footer className="bg-transparent border-0">
                  <Link to={card.link} className="text-decoration-none small">
                    View Details <FiArrowRight />
                  </Link>
                </Card.Footer>
              )}
            </Card>
          </Col>
        ))}
      </Row>

      {/* Quick Links */}
      <Row className="g-4">
        <Col md={4}>
          <Card as={Link} to="/admin/products" className="admin-quick-link text-decoration-none">
            <Card.Body className="text-center py-4">
              <FiPackage size={40} className="mb-2 text-primary" />
              <h5>Manage Products</h5>
              <p className="text-muted mb-0">Add, edit, or delete products</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card as={Link} to="/admin/orders" className="admin-quick-link text-decoration-none">
            <Card.Body className="text-center py-4">
              <FiShoppingCart size={40} className="mb-2 text-warning" />
              <h5>Manage Orders</h5>
              <p className="text-muted mb-0">View and update order statuses</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card as={Link} to="/admin/reviews" className="admin-quick-link text-decoration-none">
            <Card.Body className="text-center py-4">
              <FiMessageSquare size={40} className="mb-2 text-danger" />
              <h5>Customer Reviews</h5>
              <p className="text-muted mb-0">View and monitor reviews</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default AdminDashboard;
