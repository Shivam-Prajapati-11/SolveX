import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Button, Badge, Form } from 'react-bootstrap';
import { FiShoppingCart, FiMinus, FiPlus, FiShoppingBag } from 'react-icons/fi';
import StarRating from '../components/StarRating';
import ReviewList from '../components/ReviewList';
import ReviewForm from '../components/ReviewForm';
import LoadingSpinner from '../components/LoadingSpinner';
import productService from '../services/productService';
import reviewService from '../services/reviewService';
import orderService from '../services/orderService';
import { formatPrice, getDiscountPercent } from '../utils/formatters';
import useAuth from '../hooks/useAuth';
import useCart from '../hooks/useCart';
import { toast } from 'react-toastify';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [deliveredOrders, setDeliveredOrders] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [prodRes, revRes] = await Promise.all([
          productService.getProductById(id),
          reviewService.getProductReviews(id),
        ]);
        setProduct(prodRes.data?.data || prodRes.data);
        setReviews(revRes.data?.data || (Array.isArray(revRes.data) ? revRes.data : []));

        // Fetch delivered orders that contain this product (for review eligibility)
        if (isAuthenticated) {
          try {
            const ordRes = await orderService.getOrders();
            const orders = ordRes.data?.data || (Array.isArray(ordRes.data) ? ordRes.data : []);
            const delivered = orders.filter(
              (o) =>
                o.status === 'DELIVERED' &&
                o.order_items?.some((item) => item.product_id === parseInt(id))
            );
            setDeliveredOrders(delivered);
            if (delivered.length > 0) setSelectedOrderId(delivered[0].id);
          } catch (err) {
            // Not critical
          }
        }
      } catch (err) {
        console.error('Failed to load product:', err);
        toast.error('Product not found');
        navigate('/products');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, isAuthenticated]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast.info('Please login to add items to cart');
      navigate('/login');
      return;
    }
    try {
      await addToCart(product.id, quantity);
      toast.success('Added to cart!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add to cart');
    }
  };

  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      toast.info('Please login to purchase');
      navigate('/login');
      return;
    }
    try {
      await addToCart(product.id, quantity);
      navigate('/cart');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add to cart');
    }
  };

  const handleReviewSubmit = async (reviewData) => {
    await reviewService.createReview(product.id, reviewData);
    toast.success('Review submitted successfully!');
    // Refresh reviews
    const revRes = await reviewService.getProductReviews(id);
    setReviews(revRes.data.data || []);
    // Refresh product to update rating
    const prodRes = await productService.getProductById(id);
    setProduct(prodRes.data.data);
    // Remove the used order from deliveredOrders
    setDeliveredOrders((prev) => prev.filter((o) => o.id !== parseInt(reviewData.order_id)));
  };

  if (loading) return <LoadingSpinner />;
  if (!product) return null;

  const discount = getDiscountPercent(product.price, product.discount_price);
  const hasReviewed = reviews.some((r) => r.user_id === user?.id);
  const canReview = deliveredOrders.length > 0;

  return (
    <Container className="py-4">
      <Row className="g-4">
        {/* Product Image */}
        <Col lg={5}>
          <div className="product-detail-image-wrapper">
            <img
              src={product.image_url || 'https://placehold.co/500x500/1a1a2e/e0e0e0?text=No+Image'}
              alt={product.name}
              className="product-detail-image"
            />
            {discount > 0 && (
              <Badge bg="danger" className="discount-badge-detail">{discount}% OFF</Badge>
            )}
          </div>
        </Col>

        {/* Product Info */}
        <Col lg={7}>
          <div className="product-category-tag mb-2">
            {product.categories?.name}
          </div>

          <h1 className="product-detail-title">{product.name}</h1>

          <div className="d-flex align-items-center gap-2 mb-3">
            <StarRating rating={product.rating || 0} />
            <span className="text-muted">({product.review_count || 0} reviews)</span>
          </div>

          <div className="price-section-detail mb-4">
            {product.discount_price ? (
              <>
                <span className="detail-price">{formatPrice(product.discount_price)}</span>
                <span className="detail-original-price ms-3">{formatPrice(product.price)}</span>
                <Badge bg="success" className="ms-2">Save {formatPrice(product.price - product.discount_price)}</Badge>
              </>
            ) : (
              <span className="detail-price">{formatPrice(product.price)}</span>
            )}
          </div>

          <p className="product-description mb-4">{product.description}</p>

          <div className="mb-3">
            <strong>Availability: </strong>
            {product.stock > 0 ? (
              <Badge bg="success">In Stock ({product.stock} available)</Badge>
            ) : (
              <Badge bg="danger">Out of Stock</Badge>
            )}
          </div>

          {/* Quantity & Actions */}
          {product.stock > 0 && (
            <>
              <div className="d-flex align-items-center gap-3 mb-4">
                <span className="fw-semibold">Quantity:</span>
                <div className="quantity-selector d-flex align-items-center">
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  >
                    <FiMinus />
                  </Button>
                  <span className="quantity-value mx-3">{quantity}</span>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  >
                    <FiPlus />
                  </Button>
                </div>
              </div>

              <div className="d-flex gap-3">
                <Button variant="primary" size="lg" onClick={handleAddToCart} className="btn-add-cart">
                  <FiShoppingCart className="me-2" /> Add to Cart
                </Button>
                <Button variant="warning" size="lg" onClick={handleBuyNow}>
                  <FiShoppingBag className="me-2" /> Buy Now
                </Button>
              </div>
            </>
          )}
        </Col>
      </Row>

      <hr className="my-5" />

      {/* Reviews Section */}
      <Row>
        <Col lg={8} className="mx-auto">
          <h3 className="section-title mb-4">Customer Reviews ({reviews.length})</h3>

          {/* Write Review Form — only for delivered orders */}
          {isAuthenticated && canReview && (
            <div className="mb-4">
              {deliveredOrders.length > 1 && (
                <Form.Group className="mb-3">
                  <Form.Label>Select Order</Form.Label>
                  <Form.Select
                    value={selectedOrderId}
                    onChange={(e) => setSelectedOrderId(e.target.value)}
                  >
                    {deliveredOrders.map((o) => (
                      <option key={o.id} value={o.id}>Order #{o.id}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              )}
              <ReviewForm onSubmit={handleReviewSubmit} orderId={selectedOrderId} />
            </div>
          )}

          {isAuthenticated && !canReview && (
            <div className="alert alert-info mb-4">
              💡 You can write a review after your order containing this product is delivered.
            </div>
          )}

          <ReviewList reviews={reviews} />
        </Col>
      </Row>
    </Container>
  );
};

export default ProductDetailPage;
