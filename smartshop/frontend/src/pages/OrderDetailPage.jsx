import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Container, Card, Badge, Row, Col, Table } from 'react-bootstrap';
import LoadingSpinner from '../components/LoadingSpinner';
import orderService from '../services/orderService';
import { formatPrice, formatDate, getStatusVariant } from '../utils/formatters';
import { FiArrowLeft } from 'react-icons/fi';

const OrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const { data } = await orderService.getOrderById(id);
        setOrder(data.data);
      } catch (err) {
        console.error('Failed to load order:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (!order) return <Container className="py-5 text-center"><h4>Order not found</h4></Container>;

  return (
    <Container className="py-4">
      <Link to="/orders" className="btn btn-outline-secondary mb-3">
        <FiArrowLeft className="me-1" /> Back to Orders
      </Link>

      <Row className="g-4">
        <Col lg={8}>
          <Card>
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="mb-0">Order #{order.id}</h4>
                <Badge bg={getStatusVariant(order.status)} className="fs-6">{order.status}</Badge>
              </div>

              <Table responsive hover>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Qty</th>
                    <th className="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.order_items?.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <img
                            src={item.products?.image_url || 'https://placehold.co/50x50'}
                            alt={item.products?.name}
                            width={50}
                            height={50}
                            className="rounded"
                          />
                          <Link to={`/products/${item.product_id}`} className="text-decoration-none">
                            {item.products?.name}
                          </Link>
                        </div>
                      </td>
                      <td>{formatPrice(item.price)}</td>
                      <td>{item.quantity}</td>
                      <td className="text-end">{formatPrice(item.price * item.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="text-end fw-bold">Total</td>
                    <td className="text-end fw-bold text-primary">{formatPrice(order.total_amount)}</td>
                  </tr>
                </tfoot>
              </Table>

              {order.status === 'DELIVERED' && (
                <div className="alert alert-success mt-3">
                  ✅ Your order has been delivered! You can now <Link to={`/products/${order.order_items?.[0]?.product_id}`}>write a review</Link> for the products.
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="mb-3">
            <Card.Body>
              <h5 className="mb-3">Order Details</h5>
              <p className="mb-1"><strong>Order Date:</strong></p>
              <p className="text-muted">{formatDate(order.created_at)}</p>
              <p className="mb-1"><strong>Payment Method:</strong></p>
              <p className="text-muted">{order.payment_method}</p>
              <p className="mb-1"><strong>Shipping Address:</strong></p>
              <p className="text-muted">{order.shipping_address}</p>
              <p className="mb-1"><strong>Phone:</strong></p>
              <p className="text-muted mb-0">{order.phone}</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default OrderDetailPage;
