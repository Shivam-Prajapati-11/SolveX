import StarRating from './StarRating';
import { formatDate } from '../utils/formatters';
import { FiUser } from 'react-icons/fi';

const ReviewList = ({ reviews = [] }) => {
  if (reviews.length === 0) {
    return (
      <div className="text-center text-muted py-4">
        <p>No reviews yet. Be the first to review this product!</p>
      </div>
    );
  }

  return (
    <div className="review-list">
      {reviews.map((review) => (
        <div key={review.id} className="review-item p-3 mb-3 rounded-3">
          <div className="d-flex justify-content-between align-items-start mb-2">
            <div className="d-flex align-items-center gap-2">
              <div className="review-avatar">
                <FiUser />
              </div>
              <div>
                <strong>{review.users?.name || 'Anonymous'}</strong>
                <div>
                  <StarRating rating={review.rating} size={14} />
                </div>
              </div>
            </div>
            <small className="text-muted">{formatDate(review.created_at)}</small>
          </div>
          <p className="review-text mb-0">{review.review_text}</p>
        </div>
      ))}
    </div>
  );
};

export default ReviewList;
