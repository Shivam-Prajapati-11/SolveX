const { error } = require('../utils/response');

/**
 * Admin role authorization middleware
 * Must be used after auth middleware
 */
const admin = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return error(res, 'Access denied. Admin privileges required.', 403);
  }
  next();
};

module.exports = { admin };
