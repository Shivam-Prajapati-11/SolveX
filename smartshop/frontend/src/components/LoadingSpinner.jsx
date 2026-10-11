import { Spinner, Container } from 'react-bootstrap';

const LoadingSpinner = ({ text = 'Loading...' }) => {
  return (
    <Container className="d-flex flex-column align-items-center justify-content-center py-5" style={{ minHeight: '300px' }}>
      <Spinner animation="border" variant="primary" role="status" />
      <p className="mt-3 text-muted">{text}</p>
    </Container>
  );
};

export default LoadingSpinner;
