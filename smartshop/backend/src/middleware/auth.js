const jwt = require('jsonwebtoken');
const { error } = require('../utils/response');

/**
 * JWT authentication middleware
 * Extracts and verifies JWT from Authorization header
 */
const auth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return error(res, 'Access denied. No token provided.', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.user_id,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return error(res, 'Token has expired. Please login again.', 401);
    }
    return error(res, 'Invalid token.', 401);
  }
};

/**
 * Optional auth — attaches user if token present, but doesn't block
 */
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = {
        id: decoded.user_id,
        email: decoded.email,
        role: decoded.role,
      };
    }
  } catch (err) {
    // Token invalid — continue without user
  }
  next();
};

module.exports = { auth, optionalAuth };
