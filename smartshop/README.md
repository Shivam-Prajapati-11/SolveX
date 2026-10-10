# 🛒 SmartShop – AI-Integrated E-Commerce Platform

A full-stack e-commerce web application built as part of an academic SGP (Software Group Project). SmartShop serves as the **customer-facing platform** of a larger AI-powered complaint management system, designed for seamless integration with a separate FastAPI ML backend.

---

## 📋 Table of Contents

1. [Project Overview](#-project-overview)
2. [Features](#-features)
3. [Technology Stack](#-technology-stack)
4. [Architecture](#-architecture)
5. [Folder Structure](#-folder-structure)
6. [Supabase Setup](#-supabase-setup)
7. [Environment Variables](#-environment-variables)
8. [Database Setup](#-database-setup)
9. [Backend Setup](#-backend-setup)
10. [Frontend Setup](#-frontend-setup)
11. [How to Run Locally](#-how-to-run-locally)
12. [API Documentation](#-api-documentation)
13. [Future ML Integration](#-future-ml-integration)
14. [Docker Instructions](#-docker-instructions)
15. [Deployment Instructions](#-deployment-instructions)

---

## 📖 Project Overview

SmartShop is a modern e-commerce platform that allows customers to:
- Register and login with JWT authentication
- Browse, search, filter, and sort products
- View detailed product pages with reviews
- Add products to cart and place orders
- Submit ratings and reviews for delivered products
- Manage their profile and view order history

The review system is architectured for future integration with a **FastAPI ML service** that classifies customer complaints into categories, assigns severity scores, and routes them to appropriate departments.

---

## ✨ Features

### Customer Features
- ✅ User registration & login (JWT)
- ✅ Product browsing with search, filters, and sorting
- ✅ Product detail pages with reviews
- ✅ Shopping cart (server-side, persists across devices)
- ✅ Checkout with Cash on Delivery / Demo Payment
- ✅ Order history with status tracking
- ✅ Review system (only for delivered products)
- ✅ User profile management

### Admin Features
- ✅ Dashboard with analytics (users, products, orders, reviews, sales)
- ✅ Product CRUD management
- ✅ Order status management
- ✅ Customer review monitoring
- ✅ ML processing status indicators

### Technical Features
- ✅ JWT authentication with role-based access
- ✅ bcrypt password hashing
- ✅ Rate limiting on auth endpoints
- ✅ Helmet security headers
- ✅ CORS configuration
- ✅ Input validation
- ✅ Consistent error handling
- ✅ ML service abstraction layer
- ✅ Docker-ready backend

---

## 🛠 Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18+, Vite, JavaScript |
| Routing | React Router v6 |
| HTTP Client | Axios |
| UI Framework | Bootstrap 5, React-Bootstrap |
| Icons | React Icons |
| Notifications | React Toastify |
| Backend | Node.js, Express.js |
| Authentication | JWT, bcryptjs |
| Database | Supabase PostgreSQL |
| Security | Helmet, express-rate-limit, CORS |
| ML Integration | Axios → FastAPI (future) |
| Containerization | Docker |

---

## 🏗 Architecture

```
┌─────────────────┐
│   React Frontend │
│   (Vite + React) │
└────────┬────────┘
         │ HTTP/REST (Axios)
         ▼
┌─────────────────┐
│  Node/Express    │
│  Backend API     │
└────────┬────────┘
         │ @supabase/supabase-js
         ▼
┌─────────────────┐
│ Supabase         │
│ PostgreSQL       │
└────────┬────────┘
         │ REST API (future)
         ▼
┌─────────────────┐
│ FastAPI ML       │
│ Backend (future) │
└─────────────────┘
```

---

## 📂 Folder Structure

```
smartshop/
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Page components (routes)
│   │   │   └── admin/        # Admin-only pages
│   │   ├── layouts/          # Layout wrappers
│   │   ├── context/          # React Context providers
│   │   ├── services/         # API service modules
│   │   ├── hooks/            # Custom React hooks
│   │   ├── utils/            # Utility functions
│   │   ├── App.jsx           # Root component with routing
│   │   ├── main.jsx          # Entry point
│   │   └── index.css         # Global styles
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── .env
│   └── .env.example
│
├── backend/
│   ├── src/
│   │   ├── controllers/      # Route handlers
│   │   ├── routes/           # Express route definitions
│   │   ├── middleware/       # Auth, admin, validation, errors
│   │   ├── services/         # Business logic (ML service)
│   │   ├── config/           # Supabase client config
│   │   ├── utils/            # Response helpers
│   │   └── server.js         # Express server entry point
│   ├── package.json
│   ├── Dockerfile
│   ├── .env
│   └── .env.example
│
├── database/
│   ├── schema.sql            # Table definitions
│   └── seed.sql              # Sample data
│
├── README.md
└── .gitignore
```

---

## 🗄 Supabase Setup

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project (choose a strong database password)
3. Wait for the project to initialize
4. Go to **Project Settings → API** to find:
   - **Project URL** → `SUPABASE_URL`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY`
5. Go to **SQL Editor** and run the SQL files in order:
   - First: `database/schema.sql`
   - Then: `database/seed.sql`

> ⚠️ **Security**: Never expose the `service_role` key to the frontend. It is used only by the backend.

---

## 🔐 Environment Variables

### Backend (`backend/.env`)
```env
PORT=5001
JWT_SECRET=your_jwt_secret_here_change_this
JWT_EXPIRES_IN=7d
USE_LOCAL_DB=true
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
ML_API_URL=http://localhost:5000
FRONTEND_URL=http://localhost:5174
PORT=5000
JWT_SECRET=your_jwt_secret_here_change_this
JWT_EXPIRES_IN=7d
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
ML_API_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5001/api
VITE_API_URL=http://localhost:5000/api
```

> ⚠️ Never commit `.env` files. Use `.env.example` as a template.

---

## 💾 Database Setup

1. Open the Supabase SQL Editor
2. Copy and paste `database/schema.sql` → Run
3. Copy and paste `database/seed.sql` → Run
4. This creates 7 tables, 10 products, and 5 categories
5. Register users via the API (do not seed passwords manually)

### Creating Admin User
1. Register a user via `POST /api/auth/register`
2. In Supabase Table Editor, find the user and change `role` from `CUSTOMER` to `ADMIN`

---

## ⚙️ Backend Setup

```bash
cd smartshop/backend
npm install
cp .env.example .env
# Edit .env with your Supabase credentials and JWT secret
npm run dev
```

Server will start at `http://localhost:5001`
Server will start at `http://localhost:5000`

---

## 🎨 Frontend Setup

```bash
cd smartshop/frontend
npm install
cp .env.example .env
# Edit .env if needed (default: http://localhost:5000/api)
npm run dev
```

Frontend will start at `http://localhost:5173`

---

## 🚀 How to Run Locally

1. **Set up Supabase** (see Supabase Setup above)
2. **Run the database scripts** in Supabase SQL Editor
3. **Start the backend:**
   ```bash
   cd backend
   npm install
   # Configure .env
   npm run dev
   ```
4. **Start the frontend:**
   ```bash
   cd frontend
   npm install
   # Configure .env
   npm run dev
   ```
5. Open `http://localhost:5173` in your browser

---

## 📡 API Documentation

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login and get JWT |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/me` | Update profile |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | List products (search, filter, sort, paginate) |
| GET | `/api/products/:id` | Get product details |
| POST | `/api/products` | Create product (admin) |
| PUT | `/api/products/:id` | Update product (admin) |
| DELETE | `/api/products/:id` | Delete product (admin) |

### Categories
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/categories` | List all categories |
| POST | `/api/categories` | Create category (admin) |

### Cart
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cart` | Get user's cart |
| POST | `/api/cart` | Add to cart |
| PUT | `/api/cart/:id` | Update quantity |
| DELETE | `/api/cart/:id` | Remove item |
| DELETE | `/api/cart/clear` | Clear cart |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders` | Create order from cart |
| GET | `/api/orders` | Get user's orders |
| GET | `/api/orders/:id` | Get order details |
| PUT | `/api/orders/:id/status` | Update status (admin) |

### Reviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products/:id/reviews` | Get product reviews |
| POST | `/api/products/:id/reviews` | Submit review |

### ML Integration
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ml/process-review` | Process review with ML (admin) |
| POST | `/api/ml/process-all` | Batch process reviews (admin) |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/dashboard` | Dashboard stats |
| GET | `/api/admin/users` | List users |
| GET | `/api/admin/reviews` | List all reviews |

---

## 🤖 Future ML Integration

The backend includes an ML service abstraction (`backend/src/services/mlService.js`) that:
1. Sends reviews to `POST ${ML_API_URL}/predict`
2. Expects a response with classification data
3. Stores ML results (category, confidence, severity, priority, department)
4. Handles graceful degradation when the ML service is unavailable

### Expected FastAPI Request
```json
{
  "review_id": 1001,
  "product_id": 501,
  "rating": 2,
  "review_text": "Battery drains very quickly"
}
```

### Expected FastAPI Response
```json
{
  "category": "Battery Issue",
  "confidence": 0.94,
  "severity_score": 8.7,
  "priority": "High",
  "department": "QA Team"
}
```

### Integration Steps
1. Build the FastAPI ML backend separately
2. Set `ML_API_URL` in the backend `.env`
3. The Node backend will automatically send reviews to the ML service
4. Results are stored in the `reviews` table (ml_* columns)

---

## 🐳 Docker Instructions

### Backend
```bash
cd backend
docker build -t smartshop-backend .
docker run -p 5000:5000 --env-file .env smartshop-backend
```

### Frontend (production build)
```bash
cd frontend
npm run build
# Serve the dist/ folder with any static file server
```

---

## 📦 Deployment Instructions

### Backend
1. Deploy to any Node.js hosting (Railway, Render, Heroku, DigitalOcean, AWS)
2. Set all environment variables
3. The backend connects to Supabase Cloud — no local database needed

### Frontend
1. Build: `npm run build`
2. Deploy the `dist/` folder to Vercel, Netlify, or any static hosting
3. Set `VITE_API_URL` to your deployed backend URL

---

## 👥 Team

SmartShop – SGP Academic Project

---

## 📝 License

This project is for academic purposes only.
