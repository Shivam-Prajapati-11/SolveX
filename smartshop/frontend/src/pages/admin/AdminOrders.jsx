import { useState, useEffect } from 'react';
import { Container, Table, Badge, Form, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import LoadingSpinner from '../../components/LoadingSpinner';
import orderService from '../../services/orderService';
import { formatPrice, formatDate, getStatusVariant } from '../../utils/formatters';
import { toast } from 'react-toastify';

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      const { data } = await orderService.getOrders();
      setOrders(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await orderService.updateOrderStatus(orderId, newStatus);
      toast.success(`Order #${orderId} updated to ${newStatus}`);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const statuses = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

  if (loading) return <LoadingSpinner />;

  return (
    <Container className="py-4">
      <Link to="/admin" className="text-decoration-none text-muted">
        <FiArrowLeft className="me-1" /> Back to Dashboard
      </Link>
      <h2 className="section-title mt-2 mb-4">Manage Orders ({orders.length})</h2>

      <div className="table-responsive">
        <Table hover className="align-middle">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Date</th>
              <th>Items</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Update Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td><Link to={`/orders/${order.id}`}>#{order.id}</Link></td>
                <td>{formatDate(order.created_at)}</td>
                <td>{order.order_items?.length || 0} items</td>
                <td className="fw-bold">{formatPrice(order.total_amount)}</td>
                <td>{order.payment_method}</td>
                <td><Badge bg={getStatusVariant(order.status)}>{order.status}</Badge></td>
                <td>
                  <Form.Select
                    size="sm"
                    value={order.status}
                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    style={{ width: '150px' }}
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </Form.Select>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </Container>
  );
};

export default AdminOrders;
