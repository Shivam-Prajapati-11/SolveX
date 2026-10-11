const { error } = require('../utils/response');

/**
 * Global error handling middleware
 */
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);
  console.error('Stack:', err.stack);

  if (err.type === 'entity.parse.failed') {
    return error(res, 'Invalid JSON in request body.', 400);
  }

  if (err.code === '23505') {
    return error(res, 'Duplicate entry. This record already exists.', 409);
  }

  if (err.code === '23503') {
    return error(res, 'Referenced record does not exist.', 400);
  }

  return error(res, err.message || 'Internal server error.', err.statusCode || 500);
};

module.exports = { errorHandler };
