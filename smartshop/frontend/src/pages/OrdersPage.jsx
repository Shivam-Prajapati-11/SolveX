import { useState, useEffect } from 'react';
import { Container, Card, Badge, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import orderService from '../services/orderService';
import { formatPrice, formatDate, getStatusVariant } from '../utils/formatters';
import { FiPackage, FiArrowRight } from 'react-icons/fi';

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await orderService.getOrders();
        setOrders(data.data || []);
      } catch (err) {
        console.error('Failed to load orders:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <Container className="py-4">
      <h2 className="section-title mb-4">
        <FiPackage className="me-2" /> My Orders
      </h2>

      {orders.length === 0 ? (
        <div className="text-center py-5">
          <h4 className="text-muted">No orders yet</h4>
          <p className="text-muted">Start shopping to see your orders here</p>
          <Link to="/products" className="btn btn-primary">Browse Products</Link>
        </div>
      ) : (
        orders.map((order) => (
          <Card key={order.id} className="order-card mb-3">
            <Card.Body>
              <Row className="align-items-center">
                <Col md={3}>
                  <small className="text-muted d-block">Order ID</small>
                  <strong>#{order.id}</strong>
                </Col>
                <Col md={3}>
                  <small className="text-muted d-block">Date</small>
                  <span>{formatDate(order.created_at)}</span>
                </Col>
                <Col md={2}>
                  <small className="text-muted d-block">Total</small>
                  <strong className="text-primary">{formatPrice(order.total_amount)}</strong>
                </Col>
                <Col md={2}>
                  <small className="text-muted d-block">Status</small>
                  <Badge bg={getStatusVariant(order.status)}>{order.status}</Badge>
                </Col>
                <Col md={2} className="text-end">
                  <Link to={`/orders/${order.id}`} className="btn btn-outline-primary btn-sm">
                    Details <FiArrowRight className="ms-1" />
                  </Link>
                </Col>
              </Row>

              {order.order_items && order.order_items.length > 0 && (
                <div className="mt-3 d-flex gap-2 flex-wrap">
                  {order.order_items.map((item) => (
                    <div key={item.id} className="order-item-preview d-flex align-items-center gap-2">
                      <img
                        src={item.products?.image_url || 'https://placehold.co/40x40'}
                        alt={item.products?.name}
                        width={40}
                        height={40}
                        className="rounded"
                      />
                      <small>{item.products?.name} × {item.quantity}</small>
                    </div>
                  ))}
                </div>
              )}
            </Card.Body>
          </Card>
        ))
      )}
    </Container>
  );
};

export default OrdersPage;
