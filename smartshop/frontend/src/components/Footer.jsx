import { Container, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FiMail, FiPhone, FiMapPin, FiGithub } from 'react-icons/fi';

const Footer = () => {
  return (
    <footer className="footer-section">
      <Container>
        <Row className="py-5">
          <Col lg={4} md={6} className="mb-4">
            <h5 className="footer-brand">
              <span className="brand-icon">🛒</span> SmartShop
            </h5>
            <p className="text-muted mt-3">
              Shop Smarter. Experience Better. Your one-stop destination for quality electronics
              and accessories with AI-powered customer insights.
            </p>
          </Col>

          <Col lg={2} md={6} className="mb-4">
            <h6 className="footer-heading">Quick Links</h6>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/products">Products</Link></li>
              <li><Link to="/orders">Orders</Link></li>
              <li><Link to="/cart">Cart</Link></li>
            </ul>
          </Col>

          <Col lg={3} md={6} className="mb-4">
            <h6 className="footer-heading">Categories</h6>
            <ul className="footer-links">
              <li><Link to="/products?category=1">Mobiles</Link></li>
              <li><Link to="/products?category=2">Laptops</Link></li>
              <li><Link to="/products?category=3">Headphones</Link></li>
              <li><Link to="/products?category=5">Smart Watches</Link></li>
            </ul>
          </Col>

          <Col lg={3} md={6} className="mb-4">
            <h6 className="footer-heading">Contact</h6>
            <ul className="footer-links contact-info">
              <li><FiMapPin className="me-2" /> Gujarat, India</li>
              <li><FiPhone className="me-2" /> +91 98765 43210</li>
              <li><FiMail className="me-2" /> support@smartshop.com</li>
            </ul>
          </Col>
        </Row>

        <hr className="footer-divider" />

        <Row className="py-3">
          <Col md={6} className="text-center text-md-start">
            <p className="mb-0 text-muted small">
              © {new Date().getFullYear()} SmartShop. All rights reserved. | Solvex Project
            </p>
          </Col>
          <Col md={6} className="text-center text-md-end">
            <p className="mb-0 text-muted small">
              AI-Integrated E-Commerce Platform <FiGithub className="ms-1" />
            </p>
          </Col>
        </Row>
      </Container>
    </footer>
  );
};

export default Footer;
