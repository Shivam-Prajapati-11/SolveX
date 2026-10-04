import { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { FiUser, FiMail, FiPhone, FiMapPin, FiCalendar } from 'react-icons/fi';
import useAuth from '../hooks/useAuth';
import authService from '../services/authService';
import { formatDate } from '../utils/formatters';
import { toast } from 'react-toastify';

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const { data } = await authService.updateProfile(form);
      updateUser(data.data);
      toast.success('Profile updated successfully!');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-4">
      <h2 className="section-title mb-4">My Profile</h2>

      <Row className="justify-content-center">
        <Col lg={8}>
          <Card>
            <Card.Body className="p-4">
              {!editing ? (
                <>
                  <div className="d-flex align-items-center gap-3 mb-4">
                    <div className="profile-avatar-large">{user?.name?.charAt(0)?.toUpperCase()}</div>
                    <div>
                      <h4 className="mb-0">{user?.name}</h4>
                      <span className="badge bg-primary">{user?.role}</span>
                    </div>
                  </div>

                  <Row className="g-3">
                    <Col md={6}>
                      <div className="profile-field">
                        <FiMail className="me-2 text-primary" />
                        <div>
                          <small className="text-muted d-block">Email</small>
                          <span>{user?.email}</span>
                        </div>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="profile-field">
                        <FiPhone className="me-2 text-primary" />
                        <div>
                          <small className="text-muted d-block">Phone</small>
                          <span>{user?.phone || 'Not provided'}</span>
                        </div>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="profile-field">
                        <FiMapPin className="me-2 text-primary" />
                        <div>
                          <small className="text-muted d-block">Address</small>
                          <span>{user?.address || 'Not provided'}</span>
                        </div>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="profile-field">
                        <FiCalendar className="me-2 text-primary" />
                        <div>
                          <small className="text-muted d-block">Member Since</small>
                          <span>{formatDate(user?.created_at)}</span>
                        </div>
                      </div>
                    </Col>
                  </Row>

                  <Button variant="primary" className="mt-4" onClick={() => setEditing(true)}>
                    Edit Profile
                  </Button>
                </>
              ) : (
                <Form onSubmit={handleSubmit}>
                  <h5 className="mb-3">Edit Profile</h5>

                  <Form.Group className="mb-3">
                    <Form.Label>Full Name</Form.Label>
                    <Form.Control
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                    />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Email</Form.Label>
                    <Form.Control value={user?.email} disabled />
                    <Form.Text className="text-muted">Email cannot be changed</Form.Text>
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Phone</Form.Label>
                    <Form.Control
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="Enter phone number"
                    />
                  </Form.Group>

                  <Form.Group className="mb-4">
                    <Form.Label>Address</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      placeholder="Enter your address"
                    />
                  </Form.Group>

                  <div className="d-flex gap-2">
                    <Button type="submit" variant="primary" disabled={loading}>
                      {loading ? 'Saving...' : 'Save Changes'}
                    </Button>
                    <Button variant="outline-secondary" onClick={() => setEditing(false)}>
                      Cancel
                    </Button>
                  </div>
                </Form>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default ProfilePage;
