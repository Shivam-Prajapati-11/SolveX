import { useState, useEffect } from 'react';
import { Container, Table, Button, Modal, Form, Badge, Row, Col } from 'react-bootstrap';
import { FiPlus, FiEdit, FiTrash2, FiArrowLeft } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../../components/LoadingSpinner';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import { formatPrice } from '../../utils/formatters';
import { toast } from 'react-toastify';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState({
    name: '', category_id: '', description: '', price: '', discount_price: '', stock: '', image_url: '',
  });

  const fetchProducts = async () => {
    try {
      const { data } = await productService.getProducts({ limit: 100 });
      setProducts(data.data.products || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    categoryService.getCategories().then((res) => setCategories(res.data.data || []));
  }, []);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm({ name: '', category_id: '', description: '', price: '', discount_price: '', stock: '', image_url: '' });
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      category_id: product.category_id,
      description: product.description || '',
      price: product.price,
      discount_price: product.discount_price || '',
      stock: product.stock,
      image_url: product.image_url || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        price: parseFloat(form.price),
        discount_price: form.discount_price ? parseFloat(form.discount_price) : null,
        stock: parseInt(form.stock) || 0,
        category_id: parseInt(form.category_id),
      };

      if (editingProduct) {
        await productService.updateProduct(editingProduct.id, payload);
        toast.success('Product updated!');
      } else {
        await productService.createProduct(payload);
        toast.success('Product created!');
      }
      setShowModal(false);
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await productService.deleteProduct(id);
      toast.success('Product deleted');
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <Link to="/admin" className="text-decoration-none text-muted">
            <FiArrowLeft className="me-1" /> Back to Dashboard
          </Link>
          <h2 className="section-title mt-2">Manage Products ({products.length})</h2>
        </div>
        <Button variant="primary" onClick={openAddModal}>
          <FiPlus className="me-1" /> Add Product
        </Button>
      </div>

      <div className="table-responsive">
        <Table hover className="align-middle">
          <thead>
            <tr>
              <th>ID</th>
              <th>Image</th>
              <th>Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Rating</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>
                  <img src={p.image_url || 'https://placehold.co/40x40'} alt={p.name} width={40} height={40} className="rounded" />
                </td>
                <td className="fw-semibold">{p.name}</td>
                <td><Badge bg="secondary">{p.categories?.name}</Badge></td>
                <td>
                  {p.discount_price && <span className="text-danger me-1">{formatPrice(p.discount_price)}</span>}
                  <span className={p.discount_price ? 'text-decoration-line-through text-muted small' : ''}>{formatPrice(p.price)}</span>
                </td>
                <td>
                  <Badge bg={p.stock > 0 ? 'success' : 'danger'}>{p.stock}</Badge>
                </td>
                <td>{p.rating} ⭐ ({p.review_count})</td>
                <td>
                  <Button variant="outline-primary" size="sm" className="me-1" onClick={() => openEditModal(p)}>
                    <FiEdit />
                  </Button>
                  <Button variant="outline-danger" size="sm" onClick={() => handleDelete(p.id, p.name)}>
                    <FiTrash2 />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      {/* Add/Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{editingProduct ? 'Edit Product' : 'Add New Product'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Row>
              <Col md={8}>
                <Form.Group className="mb-3">
                  <Form.Label>Product Name *</Form.Label>
                  <Form.Control value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Category *</Form.Label>
                  <Form.Select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
                    <option value="">Select Category</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Form.Group>

            <Row>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Price (₹) *</Form.Label>
                  <Form.Control type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Discount Price (₹)</Form.Label>
                  <Form.Control type="number" step="0.01" value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Stock *</Form.Label>
                  <Form.Control type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Image URL</Form.Label>
              <Form.Control value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." />
            </Form.Group>

            <div className="d-flex justify-content-end gap-2">
              <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button variant="primary" type="submit">{editingProduct ? 'Update' : 'Create'}</Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default AdminProducts;
