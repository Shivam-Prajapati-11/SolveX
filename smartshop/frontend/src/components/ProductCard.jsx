import { Card, Button, Badge } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { FiShoppingCart, FiEye } from 'react-icons/fi';
import StarRating from './StarRating';
import { formatPrice, getDiscountPercent } from '../utils/formatters';
import useAuth from '../hooks/useAuth';
import useCart from '../hooks/useCart';
import { toast } from 'react-toastify';

const ProductCard = ({ product }) => {
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const discount = getDiscountPercent(product.price, product.discount_price);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info('Please login to add items to cart');
      navigate('/login');
      return;
    }
    try {
      await addToCart(product.id);
      toast.success('Added to cart!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add to cart');
    }
  };

  return (
    <Card className="product-card h-100">
      {discount > 0 && (
        <Badge bg="danger" className="discount-badge">{discount}% OFF</Badge>
      )}

      <Link to={`/products/${product.id}`}>
        <Card.Img
          variant="top"
          src={product.image_url || 'https://placehold.co/400x400/1a1a2e/e0e0e0?text=No+Image'}
          alt={product.name}
          className="product-card-img"
        />
      </Link>

      <Card.Body className="d-flex flex-column">
        <div className="product-category-tag mb-1">
          {product.categories?.name || 'Uncategorized'}
        </div>

        <Card.Title className="product-card-title">
          <Link to={`/products/${product.id}`} className="text-decoration-none text-dark">
            {product.name}
          </Link>
        </Card.Title>

        <div className="d-flex align-items-center gap-2 mb-2">
          <StarRating rating={product.rating || 0} size={14} />
          <small className="text-muted">({product.review_count || 0})</small>
        </div>

        <div className="price-section mt-auto mb-3">
          {product.discount_price ? (
            <>
              <span className="product-price">{formatPrice(product.discount_price)}</span>
              <span className="product-original-price ms-2">{formatPrice(product.price)}</span>
            </>
          ) : (
            <span className="product-price">{formatPrice(product.price)}</span>
          )}
        </div>

        <div className="d-flex gap-2">
          <Button
            variant="primary"
            size="sm"
            className="flex-grow-1 btn-add-cart"
            onClick={handleAddToCart}
            disabled={product.stock === 0}
          >
            <FiShoppingCart className="me-1" />
            {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
          </Button>
          <Button
            as={Link}
            to={`/products/${product.id}`}
            variant="outline-secondary"
            size="sm"
          >
            <FiEye />
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
};

export default ProductCard;
