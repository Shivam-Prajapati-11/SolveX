import { useState, useEffect } from 'react';
import { Container, Table, Badge } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import LoadingSpinner from '../../components/LoadingSpinner';
import StarRating from '../../components/StarRating';
import adminService from '../../services/adminService';
import { formatDate } from '../../utils/formatters';

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const { data } = await adminService.getAllReviews();
        setReviews(data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <Container className="py-4">
      <Link to="/admin" className="text-decoration-none text-muted">
        <FiArrowLeft className="me-1" /> Back to Dashboard
      </Link>
      <h2 className="section-title mt-2 mb-4">Customer Reviews ({reviews.length})</h2>

      <div className="table-responsive">
        <Table hover className="align-middle">
          <thead>
            <tr>
              <th>ID</th>
              <th>Customer</th>
              <th>Product</th>
              <th>Rating</th>
              <th>Review</th>
              <th>ML Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {reviews.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td>
                  <strong>{r.users?.name}</strong>
                  <br />
                  <small className="text-muted">{r.users?.email}</small>
                </td>
                <td>
                  <Link to={`/products/${r.product_id}`}>{r.products?.name}</Link>
                </td>
                <td><StarRating rating={r.rating} size={14} /></td>
                <td style={{ maxWidth: '300px' }}>
                  <small>{r.review_text?.substring(0, 100)}{r.review_text?.length > 100 ? '...' : ''}</small>
                </td>
                <td>
                  {r.ml_processed ? (
                    <div>
                      <Badge bg="success" className="mb-1">Processed</Badge>
                      {r.ml_category && <small className="d-block text-muted">{r.ml_category}</small>}
                    </div>
                  ) : (
                    <Badge bg="secondary">Pending</Badge>
                  )}
                </td>
                <td><small>{formatDate(r.created_at)}</small></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </Container>
  );
};

export default AdminReviews;
