import { Link, useNavigate } from 'react-router-dom';
import { Navbar as BSNavbar, Nav, Container, Badge, NavDropdown } from 'react-bootstrap';
import { FiShoppingCart, FiUser, FiLogOut, FiSettings, FiPackage, FiHome, FiGrid } from 'react-icons/fi';
import useAuth from '../hooks/useAuth';
import useCart from '../hooks/useCart';

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <BSNavbar expand="lg" className="navbar-custom sticky-top" variant="dark">
      <Container>
        <BSNavbar.Brand as={Link} to="/" className="brand-logo">
          <span className="brand-icon">🛒</span> SmartShop
        </BSNavbar.Brand>

        <BSNavbar.Toggle aria-controls="main-navbar" />

        <BSNavbar.Collapse id="main-navbar">
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/">
              <FiHome className="me-1" /> Home
            </Nav.Link>
            <Nav.Link as={Link} to="/products">
              <FiGrid className="me-1" /> Products
            </Nav.Link>
          </Nav>

          <Nav className="align-items-lg-center">
            {isAuthenticated ? (
              <>
                <Nav.Link as={Link} to="/cart" className="cart-link position-relative me-2">
                  <FiShoppingCart size={20} />
                  {cartCount > 0 && (
                    <Badge bg="danger" pill className="cart-badge">
                      {cartCount}
                    </Badge>
                  )}
                </Nav.Link>

                <NavDropdown
                  title={
                    <span>
                      <FiUser className="me-1" /> {user?.name?.split(' ')[0]}
                    </span>
                  }
                  id="user-dropdown"
                  align="end"
                >
                  <NavDropdown.Item as={Link} to="/profile">
                    <FiUser className="me-2" /> Profile
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/orders">
                    <FiPackage className="me-2" /> Orders
                  </NavDropdown.Item>
                  {isAdmin && (
                    <>
                      <NavDropdown.Divider />
                      <NavDropdown.Item as={Link} to="/admin">
                        <FiSettings className="me-2" /> Admin Dashboard
                      </NavDropdown.Item>
                    </>
                  )}
                  <NavDropdown.Divider />
                  <NavDropdown.Item onClick={handleLogout}>
                    <FiLogOut className="me-2" /> Logout
                  </NavDropdown.Item>
                </NavDropdown>
              </>
            ) : (
              <>
                <Nav.Link as={Link} to="/login" className="me-2">Login</Nav.Link>
                <Nav.Link as={Link} to="/register" className="btn btn-outline-light btn-sm px-3">
                  Register
                </Nav.Link>
              </>
            )}
          </Nav>
        </BSNavbar.Collapse>
      </Container>
    </BSNavbar>
  );
};

export default Navbar;
