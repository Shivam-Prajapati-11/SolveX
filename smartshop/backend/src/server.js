require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { errorHandler } = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const mlRoutes = require('./routes/mlRoutes');
const adminRoutes = require('./routes/adminRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const { exportRecentForSGP } = require('./controllers/complaintController');

const app = express();
const PORT = process.env.PORT || 5001;

// ============================================================
// Middleware
// ============================================================

// Security headers
app.use(helmet());

// CORS
app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (Postman, curl, server-to-server)
    if (!origin) return callback(null, true);
    // Allow any localhost/127.0.0.1 port (5173, 5174, 3000, etc.)
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    if (process.env.FRONTEND_URL && origin === process.env.FRONTEND_URL) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting for auth endpoints (50 attempts per 15 min window)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  message: {
    success: false,
    message: 'Too many requests. Please try again after 15 minutes.',
  },
});

// ============================================================
// Routes
// ============================================================

// Strip /smartshop prefix when deployed under /smartshop/api on Vercel
app.use((req, res, next) => {
  if (req.url.startsWith('/smartshop/api')) {
    req.url = req.url.replace(/^\/smartshop/, '');
  }
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'SmartShop API is running', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api', reviewRoutes); // /api/products/:id/reviews
app.use('/api/complaints', complaintRoutes);
app.get('/api/external/reviews-and-complaints', exportRecentForSGP);
app.use('/api/ml', mlRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

// Global error handler
app.use(errorHandler);

// ============================================================
// Start Server
// ============================================================
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`\n🛒 SmartShop Backend API running on http://localhost:${PORT}`);
    console.log(`📋 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🤖 ML API URL: ${process.env.ML_API_URL || 'http://localhost:8000 (not connected)'}\n`);
  });
}

module.exports = app;
