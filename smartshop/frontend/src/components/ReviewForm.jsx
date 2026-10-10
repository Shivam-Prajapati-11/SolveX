import { useState } from 'react';
import { Form, Button, Alert } from 'react-bootstrap';
import StarRating from './StarRating';

const ReviewForm = ({ onSubmit, orderId }) => {
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (rating === 0) {
      setError('Please select a rating.');
      return;
    }
    if (reviewText.trim().length < 5) {
      setError('Review must be at least 5 characters.');
      return;
    }
    if (reviewText.length > 2000) {
      setError('Review must not exceed 2000 characters.');
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit({ rating, review_text: reviewText.trim(), order_id: orderId });
      setRating(0);
      setReviewText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="review-form-wrapper p-4 rounded-3 mb-4">
      <h5 className="mb-3">✍️ Write a Review</h5>

      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3">
          <Form.Label>Your Rating</Form.Label>
          <div>
            <StarRating rating={rating} size={28} interactive onRate={setRating} />
            {rating > 0 && <span className="ms-2 text-muted">({rating}/5)</span>}
          </div>
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Your Review</Form.Label>
          <Form.Control
            as="textarea"
            rows={4}
            placeholder="Share your experience with this product..."
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            maxLength={2000}
          />
          <Form.Text className="text-muted">
            {reviewText.length}/2000 characters
          </Form.Text>
        </Form.Group>

        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit Review'}
        </Button>
      </Form>
    </div>
  );
};

export default ReviewForm;
