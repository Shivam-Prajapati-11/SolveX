import { useState, useEffect } from 'react';
import { Container, Row, Col, Button, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FiTruck, FiShield, FiHeadphones, FiRefreshCw, FiArrowRight } from 'react-icons/fi';
import ProductCard from '../components/ProductCard';
import StarRating from '../components/StarRating';
import LoadingSpinner from '../components/LoadingSpinner';
import productService from '../services/productService';
import categoryService from '../services/categoryService';

const HomePage = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          productService.getProducts({ sort: 'rating', limit: 8 }),
          categoryService.getCategories(),
        ]);
        const productsList = productsRes?.data?.data?.products || productsRes?.data?.products || (Array.isArray(productsRes?.data) ? productsRes.data : []);
        const categoriesList = categoriesRes?.data?.data || (Array.isArray(categoriesRes?.data) ? categoriesRes.data : []);
        setFeaturedProducts(productsList);
        setCategories(categoriesList);
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const testimonials = [
    { name: 'Priya Sharma', rating: 5, text: 'Excellent product quality and fast delivery. SmartShop has become my go-to for electronics!', location: 'Mumbai' },
    { name: 'Rahul Patel', rating: 4, text: 'Great collection of products at competitive prices. The customer service is very responsive.', location: 'Ahmedabad' },
    { name: 'Ananya Gupta', rating: 5, text: 'I love how easy it is to browse and shop. The review system helps me make better decisions.', location: 'Delhi' },
  ];

  return (
    <>
      {/* Hero Section */}
      <section className="hero-section">
        <Container>
          <Row className="align-items-center min-vh-75">
            <Col lg={7} className="text-white">
              <h1 className="hero-title">
                Shop Smarter.<br />
                <span className="hero-highlight">Experience Better.</span>
              </h1>
              <p className="hero-subtitle mt-3">
                Discover quality products and share your experience with SmartShop.
                Our AI-powered platform ensures the best shopping experience.
              </p>
              <div className="d-flex gap-3 mt-4">
                <Button as={Link} to="/products" variant="light" size="lg" className="btn-hero">
                  Shop Now <FiArrowRight className="ms-2" />
                </Button>
                <Button as={Link} to="/products" variant="outline-light" size="lg" className="btn-hero-outline">
                  Explore Products
                </Button>
              </div>
            </Col>
          </Row>
        </Container>
      </section>

      {/* Categories Section */}
      <section className="py-5">
        <Container>
          <div className="section-header text-center mb-5">
            <h2 className="section-title">Popular Categories</h2>
            <p className="section-subtitle text-muted">Browse our top categories</p>
          </div>
          <Row className="g-4">
            {categories.map((cat) => (
              <Col key={cat.id} xs={6} md={4} lg>
                <Link to={`/products?category=${cat.id}`} className="text-decoration-none">
                  <Card className="category-card text-center h-100">
                    <Card.Body>
                      <div className="category-icon mb-3">
                        {cat.name === 'Mobiles' && '📱'}
                        {cat.name === 'Laptops' && '💻'}
                        {cat.name === 'Headphones' && '🎧'}
                        {cat.name === 'Accessories' && '🔌'}
                        {cat.name === 'Smart Watches' && '⌚'}
                        {cat.name === 'Power Banks' && '🔋'}
                        {cat.name === 'Computer Accessories' && '🖥️'}
                        {cat.name === 'Tablets' && '📲'}
                      </div>
                      <h6 className="mb-0">{cat.name}</h6>
                    </Card.Body>
                  </Card>
                </Link>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      {/* Featured Products */}
      <section className="py-5 bg-light-custom">
        <Container>
          <div className="section-header d-flex justify-content-between align-items-center mb-4">
            <div>
              <h2 className="section-title">Featured Products</h2>
              <p className="section-subtitle text-muted mb-0">Handpicked products just for you</p>
            </div>
            <Button as={Link} to="/products" variant="outline-primary">
              View All <FiArrowRight className="ms-1" />
            </Button>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <Row className="g-4">
              {featuredProducts.slice(0, 4).map((product) => (
                <Col key={product.id} xs={12} sm={6} lg={3}>
                  <ProductCard product={product} />
                </Col>
              ))}
            </Row>
          )}
        </Container>
      </section>

      {/* Best Sellers */}
      {!loading && featuredProducts.length > 4 && (
        <section className="py-5">
          <Container>
            <div className="section-header text-center mb-5">
              <h2 className="section-title">Best Sellers</h2>
              <p className="section-subtitle text-muted">Our most loved products</p>
            </div>
            <Row className="g-4">
              {featuredProducts.slice(4, 8).map((product) => (
                <Col key={product.id} xs={12} sm={6} lg={3}>
                  <ProductCard product={product} />
                </Col>
              ))}
            </Row>
          </Container>
        </section>
      )}

      {/* Customer Reviews */}
      <section className="py-5 bg-light-custom">
        <Container>
          <div className="section-header text-center mb-5">
            <h2 className="section-title">What Our Customers Say</h2>
            <p className="section-subtitle text-muted">Real reviews from real customers</p>
          </div>
          <Row className="g-4">
            {testimonials.map((t, i) => (
              <Col key={i} md={4}>
                <Card className="testimonial-card h-100">
                  <Card.Body className="d-flex flex-column">
                    <StarRating rating={t.rating} size={18} />
                    <p className="mt-3 flex-grow-1 fst-italic">"{t.text}"</p>
                    <div className="d-flex align-items-center mt-3">
                      <div className="testimonial-avatar me-3">{t.name.charAt(0)}</div>
                      <div>
                        <strong>{t.name}</strong>
                        <br />
                        <small className="text-muted">{t.location}</small>
                      </div>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      {/* Why SmartShop */}
      <section className="py-5">
        <Container>
          <div className="section-header text-center mb-5">
            <h2 className="section-title">Why SmartShop?</h2>
            <p className="section-subtitle text-muted">Your trusted shopping partner</p>
          </div>
          <Row className="g-4">
            {[
              { icon: <FiTruck size={36} />, title: 'Fast Delivery', desc: 'Quick and reliable delivery to your doorstep' },
              { icon: <FiShield size={36} />, title: 'Secure Shopping', desc: 'Your data and payments are always protected' },
              { icon: <FiHeadphones size={36} />, title: '24/7 Support', desc: 'Our team is here to help you anytime' },
              { icon: <FiRefreshCw size={36} />, title: 'Easy Returns', desc: 'Hassle-free returns and refund policy' },
            ].map((item, i) => (
              <Col key={i} sm={6} lg={3}>
                <Card className="feature-card text-center h-100">
                  <Card.Body>
                    <div className="feature-icon mb-3">{item.icon}</div>
                    <h5>{item.title}</h5>
                    <p className="text-muted mb-0">{item.desc}</p>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Container>
      </section>
    </>
  );
};

export default HomePage;
