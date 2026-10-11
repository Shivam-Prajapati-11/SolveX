const { error } = require('../utils/response');

/**
 * Input validation middleware factory
 */
const validate = (schema) => {
  return (req, res, next) => {
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];

      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required.`);
        continue;
      }

      if (value === undefined || value === null || value === '') continue;

      if (rules.type === 'email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
          errors.push('Please provide a valid email address.');
        }
      }

      if (rules.minLength && String(value).length < rules.minLength) {
        errors.push(`${field} must be at least ${rules.minLength} characters.`);
      }

      if (rules.maxLength && String(value).length > rules.maxLength) {
        errors.push(`${field} must not exceed ${rules.maxLength} characters.`);
      }

      if (rules.min !== undefined && Number(value) < rules.min) {
        errors.push(`${field} must be at least ${rules.min}.`);
      }

      if (rules.max !== undefined && Number(value) > rules.max) {
        errors.push(`${field} must not exceed ${rules.max}.`);
      }

      if (rules.type === 'phone') {
        const phoneRegex = /^[0-9]{10,15}$/;
        if (!phoneRegex.test(value.replace(/[\s\-\+\(\)]/g, ''))) {
          errors.push('Please provide a valid phone number.');
        }
      }
    }

    if (errors.length > 0) {
      return error(res, errors.join(' '), 400);
    }

    next();
  };
};

// Pre-built validation schemas
const registerSchema = {
  name: { required: true, minLength: 2, maxLength: 100 },
  email: { required: true, type: 'email' },
  password: { required: true, minLength: 6, maxLength: 100 },
  phone: { type: 'phone' },
};

const loginSchema = {
  email: { required: true, type: 'email' },
  password: { required: true },
};

const reviewSchema = {
  rating: { required: true, min: 1, max: 5 },
  review_text: { required: true, minLength: 5, maxLength: 2000 },
};

const productSchema = {
  name: { required: true, minLength: 2, maxLength: 255 },
  price: { required: true, min: 0 },
  category_id: { required: true, min: 1 },
};

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  reviewSchema,
  productSchema,
};
