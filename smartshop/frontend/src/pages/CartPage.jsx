import { Container, Row, Col, Button, Card, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FiTrash2, FiMinus, FiPlus, FiShoppingBag, FiArrowLeft } from 'react-icons/fi';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatPrice } from '../utils/formatters';
import useCart from '../hooks/useCart';
import { toast } from 'react-toastify';

const CartPage = () => {
  const { cartItems, cartTotal, loading, updateQuantity, removeItem, clearCart } = useCart();

  const handleUpdateQty = async (cartItemId, newQty) => {
    try {
      await updateQuantity(cartItemId, newQty);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update quantity');
    }
  };

  const handleRemove = async (cartItemId) => {
    try {
      await removeItem(cartItemId);
      toast.success('Item removed from cart');
    } catch (err) {
      toast.error('Failed to remove item');
    }
  };

  const handleClearCart = async () => {
    try {
      await clearCart();
      toast.success('Cart cleared');
    } catch (err) {
      toast.error('Failed to clear cart');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <Container className="py-4">
      <h2 className="section-title mb-4">Shopping Cart</h2>

      {cartItems.length === 0 ? (
        <div className="text-center py-5">
          <div className="empty-cart-icon mb-3">🛒</div>
          <h4 className="text-muted">Your cart is empty</h4>
          <p className="text-muted">Add some products to get started</p>
          <Button as={Link} to="/products" variant="primary" size="lg">
            <FiShoppingBag className="me-2" /> Continue Shopping
          </Button>
        </div>
      ) : (
        <Row>
          <Col lg={8}>
            <div className="d-flex justify-content-between mb-3">
              <span className="text-muted">{cartItems.length} item(s) in cart</span>
              <Button variant="outline-danger" size="sm" onClick={handleClearCart}>
                <FiTrash2 className="me-1" /> Clear Cart
              </Button>
            </div>

            {cartItems.map((item) => {
              const price = item.products?.discount_price || item.products?.price || 0;
              return (
                <Card key={item.id} className="cart-item-card mb-3">
                  <Card.Body>
                    <Row className="align-items-center">
                      <Col xs={3} md={2}>
                        <img
                          src={item.products?.image_url || 'https://placehold.co/100x100'}
                          alt={item.products?.name}
                          className="cart-item-img"
                        />
                      </Col>
                      <Col xs={9} md={4}>
                        <Link to={`/products/${item.products?.id}`} className="text-decoration-none">
                          <h6 className="mb-1">{item.products?.name}</h6>
                        </Link>
                        <span className="text-primary fw-bold">{formatPrice(price)}</span>
                      </Col>
                      <Col xs={6} md={3} className="mt-2 mt-md-0">
                        <div className="quantity-selector d-flex align-items-center">
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            <FiMinus />
                          </Button>
                          <span className="quantity-value mx-3">{item.quantity}</span>
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                            disabled={item.quantity >= (item.products?.stock || 99)}
                          >
                            <FiPlus />
                          </Button>
                        </div>
                      </Col>
                      <Col xs={4} md={2} className="text-end mt-2 mt-md-0">
                        <strong>{formatPrice(price * item.quantity)}</strong>
                      </Col>
                      <Col xs={2} md={1} className="text-end mt-2 mt-md-0">
                        <Button variant="outline-danger" size="sm" onClick={() => handleRemove(item.id)}>
                          <FiTrash2 />
                        </Button>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>
              );
            })}

            <Button as={Link} to="/products" variant="outline-primary" className="mt-2">
              <FiArrowLeft className="me-1" /> Continue Shopping
            </Button>
          </Col>

          <Col lg={4}>
            <Card className="order-summary-card">
              <Card.Body>
                <h5 className="mb-3">Order Summary</h5>
                <div className="d-flex justify-content-between mb-2">
                  <span>Subtotal</span>
                  <strong>{formatPrice(cartTotal)}</strong>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span>Shipping</span>
                  <span className="text-success">Free</span>
                </div>
                <hr />
                <div className="d-flex justify-content-between mb-3">
                  <strong>Total</strong>
                  <strong className="text-primary fs-5">{formatPrice(cartTotal)}</strong>
                </div>
                <Button as={Link} to="/checkout" variant="primary" size="lg" className="w-100">
                  Proceed to Checkout
                </Button>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
    </Container>
  );
};

export default CartPage;
