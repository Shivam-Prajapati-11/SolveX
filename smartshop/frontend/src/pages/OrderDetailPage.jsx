import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Container, Card, Badge, Row, Col, Table, Button } from 'react-bootstrap';
import LoadingSpinner from '../components/LoadingSpinner';
import ComplaintModal from '../components/ComplaintModal';
import orderService from '../services/orderService';
import complaintService from '../services/complaintService';
import { formatPrice, formatDate, getStatusVariant } from '../utils/formatters';
import { FiArrowLeft, FiAlertTriangle, FiEdit3, FiShield } from 'react-icons/fi';

const OrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchOrder = async () => {
    try {
      const { data } = await orderService.getOrderById(id);
      setOrder(data.data);
    } catch (err) {
      console.error('Failed to load order:', err);
    }
  };

  const fetchComplaints = async () => {
    try {
      const { data } = await complaintService.getOrderComplaints(id);
      setComplaints(data.data || []);
    } catch (err) {
      console.error('Failed to load order complaints:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchOrder(), fetchComplaints()]);
      setLoading(false);
    };
    init();

    // Live dynamic polling every 3 seconds to reflect real-time status updates from Solvex
    const pollInterval = setInterval(() => {
      fetchComplaints();
    }, 3000);

    return () => clearInterval(pollInterval);
  }, [id]);

  const handleComplaintSuccess = (newComplaint) => {
    setComplaints((prev) => [newComplaint, ...prev]);
  };

  if (loading) return <LoadingSpinner />;
  if (!order) return <Container className="py-5 text-center"><h4>Order not found</h4></Container>;

  return (
    <Container className="py-4">
      <Link to="/orders" className="btn btn-outline-secondary mb-3">
        <FiArrowLeft className="me-1" /> Back to Orders
      </Link>

      <Row className="g-4">
        <Col lg={8}>
          <Card className="shadow-sm border-0">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="mb-0 fw-bold">Order #{order.id}</h4>
                <Badge bg={getStatusVariant(order.status)} className="fs-6 px-3 py-2">{order.status}</Badge>
              </div>

              <Table responsive hover className="align-middle">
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
                        <div className="d-flex align-items-center gap-3">
                          <img
                            src={item.products?.image_url || 'https://placehold.co/50x50'}
                            alt={item.products?.name}
                            width={50}
                            height={50}
                            className="rounded object-fit-cover shadow-sm"
                          />
                          <div>
                            <Link to={`/products/${item.product_id}`} className="text-decoration-none fw-semibold text-dark">
                              {item.products?.name}
                            </Link>
                          </div>
                        </div>
                      </td>
                      <td>{formatPrice(item.price)}</td>
                      <td>{item.quantity}</td>
                      <td className="text-end fw-semibold">{formatPrice(item.price * item.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="text-end fw-bold">Total</td>
                    <td className="text-end fw-bold text-primary fs-5">{formatPrice(order.total_amount)}</td>
                  </tr>
                </tfoot>
              </Table>

              {/* Delivered Order Actions: Review and Complaint */}
              {order.status === 'DELIVERED' && (
                <div className="card border-0 bg-light p-4 mt-4 rounded-3 border-start border-4 border-success">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                    <div>
                      <h5 className="mb-1 text-dark fw-bold">✅ Order Delivered!</h5>
                      <p className="text-muted mb-0 small">
                        Product arrived? Leave a rating & review, or report any defect directly to our Resolution Center.
                      </p>
                    </div>
                    <div className="d-flex gap-2">
                      {order.order_items?.[0]?.product_id && (
                        <Link
                          to={`/products/${order.order_items[0].product_id}`}
                          className="btn btn-outline-primary d-flex align-items-center gap-2"
                        >
                          <FiEdit3 /> Write a Review
                        </Link>
                      )}
                      <Button
                        variant="warning"
                        className="d-flex align-items-center gap-2 fw-semibold text-dark"
                        onClick={() => setShowComplaintModal(true)}
                      >
                        <FiAlertTriangle /> Report Issue / Complain
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Registered Complaints for this order */}
              {complaints.length > 0 && (
                <div className="mt-4 pt-3 border-top">
                  <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                    <FiAlertTriangle className="text-warning" /> Registered Complaints ({complaints.length})
                  </h5>
                  {complaints.map((c) => (
                    <Card key={c.ticket_id || c.id} className="mb-3 border-0 bg-light shadow-sm">
                      <Card.Body>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <div>
                            <Badge bg="dark" className="font-monospace me-2">{c.ticket_id}</Badge>
                            <span className="fw-bold text-dark">{c.title}</span>
                          </div>
                          <Badge bg={c.priority === 'High' ? 'danger' : 'warning'}>{c.priority} Priority</Badge>
                        </div>
                        <p className="text-muted mb-2 small">{c.description}</p>
                        <div className="d-flex flex-wrap gap-3 small text-muted">
                          <span>
                            <strong>Status:</strong>{' '}
                            <Badge bg={c.status === 'Resolved' ? 'success' : c.status === 'In Progress' ? 'info' : 'warning'} className="text-dark fw-bold">
                              {c.status}
                            </Badge>
                          </span>
                          <span className="text-success"><FiShield className="me-1" />Routed to SolveX</span>
                        </div>
                      </Card.Body>
                    </Card>
                  ))}
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="mb-3 shadow-sm border-0">
            <Card.Body>
              <h5 className="mb-3 fw-bold">Order Details</h5>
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

      {/* Complaint Modal */}
      <ComplaintModal
        show={showComplaintModal}
        onHide={() => setShowComplaintModal(false)}
        order={order}
        onSuccess={handleComplaintSuccess}
      />
    </Container>
  );
};

export default OrderDetailPage;
