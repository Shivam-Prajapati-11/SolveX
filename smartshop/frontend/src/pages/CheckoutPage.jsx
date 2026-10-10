import { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, Card } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import useCart from '../hooks/useCart';
import useAuth from '../hooks/useAuth';
import { formatPrice } from '../utils/formatters';
import orderService from '../services/orderService';
import authService from '../services/authService';
import { toast } from 'react-toastify';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cartItems, cartTotal, refreshCart } = useCart();
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState({
    shipping_address: user?.address || '',
    phone: user?.phone || '',
    payment_method: 'Cash on Delivery',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cartItems.length === 0) {
      navigate('/cart');
    }
  }, [cartItems.length, navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.shipping_address.trim()) {
      toast.error('Please enter a shipping address');
      return;
    }
    if (!form.phone.trim()) {
      toast.error('Please enter a phone number');
      return;
    }

    try {
      setSubmitting(true);
      const { data } = await orderService.createOrder(form);
      try {
        const profileUpdate = {};
        if (form.shipping_address && user?.address !== form.shipping_address) {
          profileUpdate.address = form.shipping_address;
        }
        if (form.phone && user?.phone !== form.phone) {
          profileUpdate.phone = form.phone;
        }
        if (Object.keys(profileUpdate).length > 0) {
          const { data: profileData } = await authService.updateProfile(profileUpdate);
          updateUser(profileData?.data || profileData);
        }
      } catch (_profileErr) {
        // Profile save failure is non-critical
      }
      await refreshCart();
      toast.success('Order placed successfully! 🎉');
      navigate(`/orders/${data.data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return null;
  }

  return (
    <Container className="py-4">
      <h2 className="section-title mb-4">Checkout</h2>

      <Row>
        <Col lg={7}>
          <Card className="mb-4">
            <Card.Body>
              <h5 className="mb-3">Shipping Information</h5>
              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>Full Name</Form.Label>
                  <Form.Control value={user?.name || ''} disabled />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control value={user?.email || ''} disabled />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Phone Number *</Form.Label>
                  <Form.Control
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Shipping Address *</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    name="shipping_address"
                    value={form.shipping_address}
                    onChange={handleChange}
                    placeholder="Enter full shipping address"
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label>Payment Method</Form.Label>
                  <Form.Select
                    name="payment_method"
                    value={form.payment_method}
                    onChange={handleChange}
                  >
                    <option value="Cash on Delivery">Cash on Delivery</option>
                    <option value="Demo Payment">Demo Payment</option>
                  </Form.Select>
                </Form.Group>

                <Button type="submit" variant="primary" size="lg" className="w-100" disabled={submitting}>
                  {submitting ? 'Placing Order...' : 'Place Order'}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card className="order-summary-card">
            <Card.Body>
              <h5 className="mb-3">Order Summary</h5>

              {cartItems.map((item) => {
                const price = item.products?.discount_price || item.products?.price || 0;
                return (
                  <div key={item.id} className="d-flex justify-content-between align-items-center mb-2">
                    <div>
                      <small>{item.products?.name}</small>
                      <small className="text-muted d-block">Qty: {item.quantity}</small>
                    </div>
                    <strong>{formatPrice(price * item.quantity)}</strong>
                  </div>
                );
              })}

              <hr />
              <div className="d-flex justify-content-between mb-2">
                <span>Subtotal</span>
                <strong>{formatPrice(cartTotal)}</strong>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span>Shipping</span>
                <span className="text-success">Free</span>
              </div>
              <hr />
              <div className="d-flex justify-content-between">
                <strong className="fs-5">Total</strong>
                <strong className="text-primary fs-5">{formatPrice(cartTotal)}</strong>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default CheckoutPage;
