import { useState } from 'react';
import { Modal, Button, Form, Alert, Badge } from 'react-bootstrap';
import { FiAlertTriangle, FiCheckCircle, FiShield, FiTag } from 'react-icons/fi';
import complaintService from '../services/complaintService';

const ISSUE_CATEGORIES = [
  { value: 'Physical Damage', label: '💥 Physical Damage (Cracked, broken, shattered)' },
  { value: 'Defective Product', label: '⚙️ Defective Product (Not working, dead, faulty)' },
  { value: 'Battery Issue', label: '🔋 Battery Issue (Drain, heating, charging problem)' },
  { value: 'Wrong Product', label: '📦 Wrong Product (Different item or model sent)' },
  { value: 'Missing Item', label: '🔍 Missing Item / Accessories (Parts missing from box)' },
  { value: 'Packaging Issue', label: '📦 Packaging Issue (Damaged box, broken seal)' },
  { value: 'Delivery Issue', label: '🚚 Delivery Issue (Damaged transit, courier delay)' },
  { value: 'Other', label: '❓ Other Issue' },
];

const ComplaintModal = ({ show, onHide, order, onSuccess }) => {
  const [selectedProductId, setSelectedProductId] = useState(
    order?.order_items?.[0]?.product_id || ''
  );
  const [issueType, setIssueType] = useState('Physical Damage');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successResult, setSuccessResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!description.trim() || description.trim().length < 5) {
      setError('Please provide at least 5 characters explaining the issue.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await complaintService.createComplaint({
        order_id: order.id,
        product_id: selectedProductId,
        issue_type: issueType,
        title: title.trim() || `${issueType} on Order #${order.id}`,
        description: description.trim(),
      });

      const complaintData = res.data.data;
      setSuccessResult(complaintData);
      if (onSuccess) onSuccess(complaintData);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to submit complaint. Please check connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setError('');
    setSuccessResult(null);
    setTitle('');
    setDescription('');
    onHide();
  };

  return (
    <Modal show={show} onHide={handleClose} centered size="lg">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="d-flex align-items-center gap-2">
          <FiAlertTriangle className="text-warning fs-4" />
          <span>Report an Issue / File Complaint</span>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="pt-3">
        {successResult ? (
          <div className="text-center py-4">
            <FiCheckCircle className="text-success mb-3" style={{ fontSize: '3.5rem' }} />
            <h4 className="fw-bold mb-2">Complaint Registered Successfully!</h4>
            <p className="text-muted mb-4">
              Your complaint has been automatically routed to our central Resolution Center via secure API Key.
            </p>

            <div className="card bg-light border-0 p-4 mb-4 text-start">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted">Ticket ID:</span>
                <Badge bg="dark" className="fs-6 font-monospace">
                  {successResult.ticket_id}
                </Badge>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted">AI Category:</span>
                <span className="fw-semibold text-primary">{successResult.category}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted">Priority Urgency:</span>
                <Badge bg={successResult.priority === 'High' ? 'danger' : (successResult.priority === 'Medium' ? 'warning' : 'secondary')}>
                  {successResult.priority} Priority
                </Badge>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted">Assigned Department:</span>
                <span className="fw-bold text-dark">{successResult.department}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-muted">Sync Status:</span>
                <Badge bg="success">
                  <FiShield className="me-1" />
                  Synced with Solvex Main Website
                </Badge>
              </div>
            </div>

            <Button variant="primary" onClick={handleClose}>
              Done
            </Button>
          </div>
        ) : (
          <>
            <p className="text-muted small mb-4">
              Order #{order?.id} • Purchased on {order?.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A'}
            </p>

            {error && (
              <Alert variant="danger" dismissible onClose={() => setError('')}>
                {error}
              </Alert>
            )}

            <Form onSubmit={handleSubmit}>
              {/* Product selector if multiple items */}
              {order?.order_items && order.order_items.length > 1 && (
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Affected Product</Form.Label>
                  <Form.Select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                  >
                    {order.order_items.map((item) => (
                      <option key={item.product_id} value={item.product_id}>
                        {item.products?.name || `Product #${item.product_id}`} (Qty: {item.quantity})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              )}

              {/* Issue Type */}
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">Issue Reason</Form.Label>
                <Form.Select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value)}
                >
                  {ISSUE_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>

              {/* Title */}
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">Complaint Subject</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="e.g. Screen received broken / item not turning on"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Form.Group>

              {/* Detailed Description */}
              <Form.Group className="mb-4">
                <Form.Label className="fw-semibold">
                  Detailed Problem Description <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  placeholder="Please describe exactly what is wrong with the delivered item. Include any symptoms, defect observations, or missing components..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={3000}
                  required
                />
                <Form.Text className="text-muted d-flex justify-content-between">
                  <span>Minimum 5 characters</span>
                  <span>{description.length}/3000</span>
                </Form.Text>
              </Form.Group>

              <div className="d-flex justify-content-end gap-2">
                <Button variant="outline-secondary" onClick={handleClose} disabled={submitting}>
                  Cancel
                </Button>
                <Button variant="danger" type="submit" disabled={submitting}>
                  {submitting ? 'Submitting to Solvex Resolution...' : 'Submit Complaint'}
                </Button>
              </div>
            </Form>
          </>
        )}
      </Modal.Body>
    </Modal>
  );
};

export default ComplaintModal;
