import { FiStar } from 'react-icons/fi';
import { FaStar, FaStarHalfAlt } from 'react-icons/fa';

const StarRating = ({ rating = 0, size = 16, interactive = false, onRate = null }) => {
  const stars = [];

  if (interactive) {
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <FaStar
          key={i}
          size={size}
          className={`star-interactive ${i <= rating ? 'star-filled' : 'star-empty'}`}
          onClick={() => onRate && onRate(i)}
          style={{ cursor: 'pointer' }}
        />
      );
    }
  } else {
    const fullStars = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);

    for (let i = 0; i < fullStars; i++) {
      stars.push(<FaStar key={`full-${i}`} size={size} className="star-filled" />);
    }
    if (hasHalf) {
      stars.push(<FaStarHalfAlt key="half" size={size} className="star-filled" />);
    }
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<FiStar key={`empty-${i}`} size={size} className="star-empty" />);
    }
  }

  return <span className="star-rating d-inline-flex align-items-center gap-1">{stars}</span>;
};

export default StarRating;
