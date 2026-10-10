# Software Requirements Specification (SRS)
## AI/ML-Based Customer Complaint Classification & Automatic Department Routing System

**Document Version:** 2.0  
**Date:** 2026-10-07  
**Status:** Approved for Implementation  
**Project Code:** Project-I / SGP (SmartShop + SCR)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Project Overview & Objectives](#2-project-overview--objectives)
3. [User Personas & Stakeholder Analysis](#3-user-personas--stakeholder-holder-analysis)
4. [Functional Requirements](#4-functional-requirements)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [System Architecture & Component Design](#6-system-architecture--component-design)
7. [Use Case Scenarios](#7-use-case-scenarios)
8. [Acceptance Criteria & Requirements Traceability Matrix](#8-acceptance-criteria--requirements-traceability-matrix)
9. [Phase-Wise Implementation Plan](#9-phase-wise-implementation-plan)
10. [Resource Allocation & Milestone Definitions](#10-resource-allocation--milestone-definitions)
11. [Risk Assessment & Mitigation Strategies](#11-risk-assessment--mitigation-strategies)
12. [Testing Strategy & Schedules](#12-testing-strategy--schedules)
13. [Deployment Workflows](#13-deployment-workflows)
14. [Post-Launch Maintenance Plan](#14-post-launch-maintenance-plan)
15. [Glossary & Appendix](#15-glossary--appendix)

---

## 1. Executive Summary

### 1.1 Project Summary

The **AI/ML-Based Customer Complaint Classification & Automatic Department Routing System** is an end-to-end, industry-grade software solution that combines a full-stack e-commerce platform (SmartShop) with a Machine Learning-powered complaint triage engine (Smart Complaint Resolver — SCR). The system ingests customer reviews and product complaints from the e-commerce storefront, automatically classifies them into **21 distinct complaint categories** using a LightGBM-based NLP pipeline, applies a configurable **confidence-threshold rejection layer**, and routes each complaint to one of **three operational departments** (Technical Support, Product Support, Order / Delivery Team) or a human-operated **Manual Review Queue** for ambiguous inputs.

### 1.2 Business Context

Customer complaint resolution is a high-cost, high-latency operation in most e-commerce and consumer-electronics businesses. Traditional manual triage requires human agents to read every complaint, classify its nature, assign priority, and forward it to the correct department — a process that typically takes 4–24 hours and scales linearly with headcount.

This project delivers an AI-automated triage layer that:
- Classifies **96.02% of valid complaints automatically** with 94.50% precision
- Reduces mean time-to-route (MTTR) from hours to **< 300 milliseconds**
- Rejects vague / non-complaint inputs at **78.95% accuracy** to a human review queue
- Serves as a blueprint for production deployment in mid-to-large retail operations

### 1.3 Key Outcomes Measured

| Outcome Metric | Baseline (Manual) | Target (Project) | Achieved (Current Build) |
|---|---|---|---|
| Holdout Test Accuracy (21 classes) | N/A | ≥ 90% | **92.62%** |
| Complaint Coverage (auto-routed) | 0% | ≥ 90% | **96.02%** |
| Precision on Covered Samples | ~75% | ≥ 90% | **94.50%** |
| Full Dataset Accuracy | N/A | ≥ 97% | **98.52%** |
| Mean Time to Route (MTTR) | 4–24 hrs | < 1 sec | **~250 ms** |
| Vague Input Rejection Rate | N/A | ≥ 70% | **78.95%** |

### 1.4 Scope Boundaries

| In Scope | Out of Scope |
|---|---|
| SmartShop e-commerce UI + REST API | Payment gateway integration (demo mode only) |
| FastAPI ML inference service | Real SMS/email notifications (stub only) |
| 21-class LightGBM complaint classifier | Live multi-tenant cloud deployment |
| Department-scoped admin dashboards | Production-grade Kubernetes orchestration |
| Supabase PostgreSQL persistence | Third-party CRM / ticketing system integration |
| Manual review queue workflow | Multi-language complaint support (English only) |
| Confidence-threshold runtime tuning | Computer-vision / image-based damage analysis |

---

## 2. Project Overview & Objectives

### 2.1 Project Background

This system was conceived as an academic capstone Software Group Project (SGP) at CHARUSAT University, sponsored under Project-I. It simulates a real-world industry ML product workflow:

```
Raw Amazon Reviews Dataset
   → Data Filtering & EDA
   → Expert Labeling (21 categories)
   → Model Training (LightGBM + TF-IDF)
   → Model Evaluation (Holdout 92.62% accuracy)
   → FastAPI Model Serving
   → SmartShop E-Commerce Frontend
   → Department Dashboards & Reporting
```

Existing source code resides at [README.md](file:///d:/Project-I/README.md) and [smartshop/README.md](file:///d:/Project-I/smartshop/README.md).

### 2.2 Project Objectives (SMART)

| ID | Objective | Measurable Target | Deadline |
|---|---|---|---|
| OBJ-01 | Deliver a production-quality 21-class complaint classifier | Holdout accuracy ≥ 90%, macro-F1 ≥ 0.80 | Phase 2 End |
| OBJ-02 | Integrate classifier into SmartShop e-commerce flow | 100% of submitted reviews auto-processed within 1s | Phase 3 End |
| OBJ-03 | Build department-isolated admin dashboards | 3 operational departments + manual review queue | Phase 3 End |
| OBJ-04 | Implement end-to-end JWT role-based access control | Customer / Admin / Department-Admin roles enforced | Phase 3 End |
| OBJ-05 | Achieve ≥ 95% automated test coverage for critical paths | Unit + integration test coverage report | Phase 4 End |
| OBJ-06 | Deploy complete system to staging with CI/CD pipeline | Dockerized artifacts deployed to Vercel + Railway | Phase 5 End |

### 2.3 Project Constraints

1. **Academic Timeline:** All deliverables must be finalized within the academic semester window (16 weeks nominal).
2. **Team Size:** Fixed 3-person team (ML/Backend/Frontend).
3. **Budget:** Zero direct budget; only free-tier cloud services (Supabase free tier, Vercel Hobby, Railway free tier).
4. **Data:** Training dataset fixed to Amazon Reviews (Electronics category), English-language only.
5. **Runtime Stack:**
   - ML Service: Python 3.11+ / FastAPI / LightGBM / scikit-learn
   - E-Commerce Backend: Node.js 20+ / Express 4.21+
   - Admin Backend: Python 3.11+ / FastAPI
   - Frontend: React 18+ / Vite / Tailwind CSS
   - Database: Supabase PostgreSQL 15+ (cloud) OR SQLite (local fallback)

### 2.4 Assumptions

- Training dataset (`labeled_complaints_phase1.csv`) is ground-truth and no re-labeling budget exists.
- Supabase free-tier quota (500 MB database, 5 GB bandwidth) is sufficient for staging.
- No production SLA is required; academic evaluation is the final acceptance gate.
- Model inference runs synchronously on the FastAPI service (no GPU acceleration required).

---

## 3. User Personas & Stakeholder Analysis

### 3.1 User Personas

#### Persona P1 — Rajesh, End Customer (Electronics Shopper)

| Attribute | Detail |
|---|---|
| **Role** | Registered SmartShop customer, 34, Mumbai |
| **Goal** | Buy electronics, track orders, submit complaints if defective |
| **Pain Points** | Bad experience waiting 3+ days for defective product replacement; hates filling long forms |
| **Technical Skill** | Moderate smartphone / browser user |
| **Success Metric** | Files a complaint in < 2 minutes; gets routed response within 4 hours |
| **Related Use Cases** | UC-01, UC-02, UC-03, UC-04 |

#### Persona P2 — Priya, Technical Support Agent

| Attribute | Detail |
|---|---|
| **Role** | Tier-1 Technical Support agent, 26, Ahmedabad |
| **Goal** | Resolve Audio/Battery/Display/Charging/Connectivity/Software issues within SLA |
| **Pain Points** | Receives tickets for wrong department (logistics/product); wastes 20% of shift re-routing |
| **Technical Skill** | Advanced CRM / dashboard user |
| **Success Metric** | Closes ≥ 90% of correctly-routed tickets same-day; zero cross-department re-routes |
| **Related Use Cases** | UC-05, UC-06, UC-07 |

#### Persona P3 — Amit, Product Support Agent

| Attribute | Detail |
|---|---|
| **Role** | Product Quality / Warranty agent, 31, Pune |
| **Goal** | Manage Defective Product, Physical Damage, Build Quality, Warranty claims |
| **Pain Points** | Cannot distinguish between "missing item" (logistics) and "physical damage" (his queue) when tickets are manually classified |
| **Technical Skill** | Advanced dashboard user |
| **Success Metric** | 95% of tickets in his queue are correctly classified product-quality issues |
| **Related Use Cases** | UC-05, UC-06 |

#### Persona P4 — Sneha, Order / Delivery Team Agent

| Attribute | Detail |
|---|---|
| **Role** | Logistics / Returns agent, 28, Surat |
| **Goal** | Process refunds, returns, delivery failures, missing/wrong items |
| **Pain Points** | Ambiguous tickets ("I didn't get it") need manual investigation to determine if package lost vs item missing from box |
| **Technical Skill** | Moderate dashboard user |
| **Success Metric** | Refunds issued within 48 hours; 90%+ auto-classified as correct delivery/refund sub-category |
| **Related Use Cases** | UC-05, UC-06 |

#### Persona P5 — Dr. Sharma, System Administrator / QC Lead

| Attribute | Detail |
|---|---|
| **Role** | Admin + QC Lead (Manual Review Queue owner), 45, CHARUSAT Faculty |
| **Goal** | Review "Needs Review" low-confidence tickets; tune confidence threshold; view analytics; manage users |
| **Pain Points** | Cannot distinguish model drift from real ambiguous inputs without analytics |
| **Technical Skill** | Expert, SQL-literate |
| **Success Metric** | ≤ 4% of total complaints land in manual review; model precision ≥ 94% |
| **Related Use Cases** | UC-08, UC-09, UC-10, UC-11 |

#### Persona P6 — Shivam, ML Platform Engineer

| Attribute | Detail |
|---|---|
| **Role** | ML Engineer (team member), 21 |
| **Goal** | Retrain model; evaluate drift; deploy new pipelines; monitor accuracy KPIs |
| **Pain Points** | Pipeline training is manual; no A/B testing framework |
| **Technical Skill** | Expert Python/scikit-learn |
| **Success Metric** | Retrain-evaluate-deploy cycle < 4 hours; versioned model artifacts |
| **Related Use Cases** | UC-12, UC-13 |

### 3.2 Stakeholder Register

| Stakeholder | Role | Interest | Influence | Engagement Strategy |
|---|---|---|---|---|
| CHARUSAT Evaluation Committee | Project Sponsor / Evaluator | Deliverable quality, adherence to rubric, documentation | High — signs off grade | Weekly progress demos, SRS sign-off, final demo-day presentation |
| Dr. Sharma (Faculty Guide) | Technical Supervisor / Product Owner | Correctness of ML approach, code quality, architecture decisions | High — approves architecture changes | Bi-weekly 1:1 check-ins, Sprint Reviews |
| Student Team (3 members) | Delivery Team | On-time delivery, personal learning, individual component ownership | High — executes all work | Scrum standups (M/W/F), Kanban board, code reviews |
| End Customers (100+) | Beta Users | UI/UX, complaint resolution speed | Medium — provides UAT feedback | Beta signup list, feedback survey (Google Forms) |
| Support Agents (6 sim.) | Department Users | Correct routing, dashboard usability | Medium — validates operational flow | Role-play UAT sessions with each agent persona |
| Supabase / Vercel / Railway | Infrastructure Vendors | Service reliability, quota usage | Low — automated SLA | Free tier monitoring, automated email alerts |

---

## 4. Functional Requirements

### 4.1 Requirement ID Convention

All functional requirements follow naming convention: `FR-{Module}-{NNN}` where:
- **Module** = AUTH / PROD / CART / ORD / REV / ML / COMP / ADMIN / ANLY / SETT
- **NNN** = 3-digit sequential number

### 4.2 Module FR-AUTH — Authentication & Authorization

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-AUTH-001 | System SHALL allow new users to register with name, email, phone (optional), password (min 8 chars, 1 number, 1 special char). | P0 | P1 |
| FR-AUTH-002 | System SHALL validate email uniqueness and return 409 Conflict for duplicate registration. | P0 | P1 |
| FR-AUTH-003 | System SHALL authenticate users via email/password and return a signed JWT (HS256, 7-day expiry, configurable). | P0 | P1 |
| FR-AUTH-004 | JWT SHALL encode `userId`, `email`, and `role` claims. Roles SHALL be restricted to { CUSTOMER, ADMIN, SUPPORT_TECH, SUPPORT_PRODUCT, SUPPORT_ORDER }. | P0 | P1, P2–P5 |
| FR-AUTH-005 | Passwords SHALL be hashed using bcryptjs with cost factor ≥ 10 before storage. | P0 | P1 |
| FR-AUTH-006 | Auth endpoints SHALL be rate-limited to 50 requests per IP per 15-minute window. | P1 | P5 |
| FR-AUTH-007 | System SHALL provide `/api/auth/me` endpoint returning current user profile for valid JWTs. | P0 | P1, P2–P5 |
| FR-AUTH-008 | System SHALL allow users to update their own profile (name, phone, address; NOT email/role). | P1 | P1 |
| FR-AUTH-009 | System SHALL implement ProtectedRoute + AdminRoute HOCs in React frontend; unauthenticated users SHALL be redirected to /login. | P0 | P1, P5 |
| FR-AUTH-010 | System SHALL support OAuth callback flow (Supabase OAuth stub) with OTP verification screens. | P2 | P1 |
| FR-AUTH-011 | System SHALL provide Forgot Password → Email (stub) → OTP Verification → Reset Password flow. | P2 | P1 |

### 4.3 Module FR-PROD — Product Catalog

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-PROD-001 | System SHALL list all products with pagination (?page, ?limit, default 10 per page). | P0 | P1 |
| FR-PROD-002 | System SHALL support product search by name substring (?search=). | P1 | P1 |
| FR-PROD-003 | System SHALL support filtering by category_id, price range (min/max), minimum rating. | P1 | P1 |
| FR-PROD-004 | System SHALL support sorting by price (asc/desc), rating (desc), newest first, name (asc). | P1 | P1 |
| FR-PROD-005 | Product detail endpoint SHALL return product fields + category info + aggregate review summary (count, avg rating) + paginated review list. | P0 | P1 |
| FR-PROD-006 | Admin SHALL be able to create/update/soft-delete products with fields: name, category_id, description, price, discount_price, stock, image_url. | P1 | P5 |
| FR-PROD-007 | Product stock SHALL be decremented atomically upon successful order placement. | P0 | P1 |
| FR-PROD-008 | Out-of-stock products SHALL be hidden from browsing list but accessible via direct URL with "Out of Stock" badge. | P1 | P1 |

### 4.4 Module FR-CART — Shopping Cart

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-CART-001 | System SHALL persist cart items server-side per user_id (NOT localStorage) to enable cross-device continuity. | P0 | P1 |
| FR-CART-002 | Users SHALL be able to add product + quantity to cart; duplicate product SHALL increment quantity (UPSERT). | P0 | P1 |
| FR-CART-003 | Adding to cart SHALL validate stock availability and reject if requested qty > available stock. | P0 | P1 |
| FR-CART-004 | Users SHALL be able to update quantity / remove individual items / clear entire cart. | P0 | P1 |
| FR-CART-005 | GET /api/cart SHALL return cart items + product snapshot fields (name, image, price, discount_price) + subtotal calculation. | P0 | P1 |
| FR-CART-006 | Cart total SHALL reflect active discount_price (if set) over base price. | P1 | P1 |

### 4.5 Module FR-ORD — Orders & Checkout

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-ORD-001 | System SHALL support checkout by converting cart → order. Checkout requires shipping_address + phone + payment_method. | P0 | P1 |
| FR-ORD-002 | Payment methods SHALL be: `Cash on Delivery` (default). Demo online payment stub is optional. | P1 | P1 |
| FR-ORD-003 | Successful order creation SHALL: (a) create orders row, (b) insert order_items for each cart line, (c) decrement product stock atomically inside a DB transaction, (d) clear the cart. | P0 | P1 |
| FR-ORD-004 | Order statuses SHALL follow strict state machine: `PLACED → CONFIRMED → SHIPPED → DELIVERED`. `CANCELLED` is reachable from PLACED / CONFIRMED only. | P0 | P1, P5 |
| FR-ORD-005 | Customers SHALL view only their own orders (enforced via JWT user_id). | P0 | P1 |
| FR-ORD-006 | Admin SHALL update order status; each status change SHALL be timestamped (AUDIT via `updated_at`). | P0 | P5 |
| FR-ORD-007 | Order detail SHALL return header + all line items + total_amount + status timeline. | P0 | P1, P5 |
| FR-ORD-008 | Users SHALL be able to cancel orders only while status is PLACED or CONFIRMED. | P1 | P1 |

### 4.6 Module FR-REV — Reviews & Ratings

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-REV-001 | Users SHALL submit a review (rating 1–5 stars + review_text min 5 chars) ONLY for products in orders with status = DELIVERED. One unique review per (user, product, order). | P0 | P1 |
| FR-REV-002 | Review submission SHALL be idempotent; duplicate submission SHALL return 409 Conflict. | P0 | P1 |
| FR-REV-003 | On successful review creation, System SHALL asynchronously (or synchronously within <1s) invoke the ML classification pipeline and populate the `ml_*` columns: ml_processed, ml_category, ml_confidence, ml_priority, ml_department. | P0 | P1, P2–P5 |
| FR-REV-004 | Product aggregate rating + review_count SHALL be updated automatically on review insert (DB trigger OR backend logic). | P1 | P1 |
| FR-REV-005 | Admin SHALL list ALL reviews with ML classification metadata, filterable by ml_department, ml_category, ml_priority, date range. | P0 | P5 |
| FR-REV-006 | Admin SHALL manually re-classify a review (override ml_category / ml_department / ml_priority). Manual overrides SHALL be flagged as `reclassified = true`. | P1 | P5 |
| FR-REV-007 | Product review list SHALL be visible to all users (guests + customers) without login. | P1 | P1 |

### 4.7 Module FR-ML — ML Classification Engine

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-ML-001 | System SHALL expose `POST /api/predict-complaint` accepting `{ review: string }` and returning `{ category, confidence, department, status }`. | P0 | P1, P5 |
| FR-ML-002 | Classification model SHALL be the 21-class LightGBM + TF-IDF pipeline loaded at FastAPI startup. Model artifact path SHALL be configurable via `MODEL_DIR` env var. | P0 | P6 |
| FR-ML-003 | System SHALL apply confidence threshold (default 0.70, runtime-configurable via system_settings DB). Inputs with max(class probability) < threshold SHALL be classified as `category = "Needs Review"`, `department = null`, `status = "Manual Review Required"`. | P0 | P5 |
| FR-ML-004 | Confidence ≥ threshold AND predicted class ∈ VALID_COMPLAINT_CATEGORIES SHALL route to the mapped department (DEPARTMENT_MAP in [department_mapping.py](file:///d:/Project-I/BACKEND/utils/department_mapping.py#L23-L50)). | P0 | P2–P4 |
| FR-ML-005 | System SHALL NOT predict or expose "Irrelevant or Unclear" class; it SHALL be absorbed into "Needs Review". | P1 | P6 |
| FR-ML-006 | System SHALL support `POST /predict/batch` accepting `{ texts: string[] }` returning array of individual predictions + flaggedForReviewCount. | P1 | P6 |
| FR-ML-007 | System SHALL intelligently determine priority (High/Medium/Low) based on: (1) keyword-based critical-safety triggers, (2) category mapping, (3) inquiry/feedback low-priority triggers. See [predictor.py](file:///d:/Project-I/BACKEND/utils/predictor.py#L67-L90) for `determine_priority()`. | P1 | P2–P5 |
| FR-ML-008 | Every prediction SHALL be persisted to the `predictions` table for audit history: id, text, category, confidence, priority, department, needs_review, timestamp. | P0 | P5 |
| FR-ML-009 | System SHALL include a keyword-based fallback predictor (rule-based) if joblib model fails to load. Fallback SHALL log a warning at startup. | P1 | P6 |
| FR-ML-010 | System SHALL expose `GET /categories/mapping` returning OPERATIONAL_DEPARTMENTS, DEPARTMENT_MAP, VALID_COMPLAINT_CATEGORIES, manualReviewClass. | P0 | P5 |
| FR-ML-011 | ML service SHALL be invoked from SmartShop Node backend via an abstraction layer `mlService.js` with graceful fallback (mock data) if FastAPI is unreachable. | P1 | P6 |

### 4.8 Module FR-COMP — Complaints & Manual Review Queue

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-COMP-001 | System SHALL support explicit Complaint submission (independent of reviews) via SubmitComplaint page with product_id, title, description, optional order_id. | P0 | P1 |
| FR-COMP-002 | Each complaint SHALL be auto-classified on submit with same ML pipeline as FR-ML-001. | P0 | P2–P5 |
| FR-COMP-003 | System SHALL maintain department-scoped Complaint Management views: Tech Support agents see only Technical Support + Needs Review complaints (configurable per role). | P0 | P2–P4 |
| FR-COMP-004 | Complaint status lifecycle SHALL be: `Open → In Progress → Resolved → Closed`. Escalation path: any status → `Escalated`. | P0 | P2–P5 |
| FR-COMP-005 | Agents SHALL be able to: assign/reassign department, re-assign category (manual override), add internal notes, update status, and mark Resolved/Closed. | P0 | P2–P5 |
| FR-COMP-006 | Customers SHALL view ComplaintHistory page listing all their complaints with current status + last updated timestamp. | P0 | P1 |
| FR-COMP-007 | Customers SHALL view ComplaintDetails page with full timeline + resolution summary (if resolved). | P1 | P1 |
| FR-COMP-008 | Customers SHALL receive in-app Notifications (stored in DB) on each complaint status transition. | P2 | P1 |
| FR-COMP-009 | Manual Review Queue (Admin-only or QC Lead role) SHALL list all complaints/reviews where category = "Needs Review" with pagination + bulk-assign actions. | P0 | P5 |
| FR-COMP-010 | QC lead SHALL be able to manually assign category + department for Needs Review items; manual decisions SHALL be flagged as `manual_decision = true`. | P0 | P5 |

### 4.9 Module FR-ADMIN — Administration & User Management

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-ADMIN-001 | Admin Dashboard SHALL display KPI counters: Total Users, Total Products, Total Orders, Revenue, Total Reviews, Total Complaints, Auto-Classified %, Manual Review Queue depth, Per-department ticket counts. | P0 | P5 |
| FR-ADMIN-002 | Dashboard SHALL render analytics charts (Recharts): complaint-by-category bar chart, department-volume pie chart, 30-day complaint-trend line chart, confidence distribution histogram. | P1 | P5 |
| FR-ADMIN-003 | User Management page SHALL list all users with role, join date, order count. Admin SHALL change user role (CUSTOMER ↔ ADMIN / SUPPORT_*). | P1 | P5 |
| FR-ADMIN-004 | Category Management page SHALL list all 21 complaint categories + product categories with CRUD. | P1 | P5 |
| FR-ADMIN-005 | Reports page SHALL allow exporting CSV/JSON reports: all complaints, complaints by department, complaints by date range, predictions audit log. | P2 | P5 |
| FR-ADMIN-006 | Settings page SHALL expose runtime-configurable parameters: confidenceThreshold (slider 0.50–0.95), notificationEmailFrom, defaultPriorityMode. Settings persist in system_settings table. | P1 | P5 |
| FR-ADMIN-007 | SmartShop admin SHALL have dedicated CRUD for Products / Orders / Reviews, mirroring FR-PROD-006, FR-ORD-006, FR-REV-005. | P0 | P5 |

### 4.10 Module FR-ANLY — Analytics & Reporting

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-ANLY-001 | `GET /api/analytics` SHALL return aggregate stats: totalComplaints, autoClassifiedCount, manualReviewCount, byDepartment breakdown, byCategory breakdown, byPriority breakdown, averageConfidence. | P0 | P5 |
| FR-ANLY-002 | Analytics endpoint SHALL accept optional `?department=` filter (with alias resolution via DEPARTMENT_GROUPS in [department_mapping.py](file:///d:/Project-I/BACKEND/utils/department_mapping.py#L92-L107)). | P1 | P5 |
| FR-ANLY-003 | Reports endpoint SHALL support time-range queries (?from=&to=) defaulting to last 30 days. | P2 | P5 |
| FR-ANLY-004 | Model evaluation metrics (holdout accuracy, macro-F1, coverage, precision-at-threshold) SHALL be served from pre-computed `model_21class_metadata.json`. | P1 | P6 |

### 4.11 Module FR-SETT — System Settings & Config

| ID | Requirement Statement | Priority | Source Persona |
|---|---|---|---|
| FR-SETT-001 | System SHALL expose `GET /api/settings` + `PUT /api/settings/:key` endpoints (ADMIN-only) for key-value config. | P1 | P5 |
| FR-SETT-002 | Known setting keys SHALL include: confidenceThreshold, notificationEnabled, defaultPriorityMode, manualReviewSlaHours. | P1 | P5 |
| FR-SETT-003 | Confidence threshold change SHALL take effect immediately for all subsequent predictions (no app restart required — implementation in `predictor.get_threshold()`). | P0 | P5, P6 |

---

## 5. Non-Functional Requirements

### 5.1 NFR-PERF — Performance & Scalability

| ID | Requirement | Measurable Target | Validation Method |
|---|---|---|---|
| NFR-PERF-01 | Single ML prediction latency (P95) | ≤ 500 ms end-to-end (network + inference) | `k6` load test: 50 concurrent users, 30s |
| NFR-PERF-02 | Single ML prediction throughput | ≥ 40 req/sec on 4 vCPU instance | Same as above |
| NFR-PERF-03 | Product list page API response (P95) | ≤ 300 ms | Lighthouse + Server-Timing header |
| NFR-PERF-04 | First Contentful Paint (FCP) | ≤ 1.8 s on 4G throttled | Lighthouse CI on Vercel preview |
| NFR-PERF-05 | Largest Contentful Paint (LCP) | ≤ 2.5 s on 4G throttled | Lighthouse CI |
| NFR-PERF-06 | DB query time (complaint list, 1000 rows) | ≤ 200 ms | EXPLAIN ANALYZE on PostgreSQL |
| NFR-PERF-07 | Vertical scaling: System SHALL utilize multi-core for batch predictions via joblib/n_jobs. | ≥ 2x speedup on 4 cores vs 1 core | ML/src/evaluate_21class.py benchmark |
| NFR-PERF-08 | System SHALL support ≥ 200 concurrent active users with < 1s interactive response. | 200 concurrent users, error rate < 1% | k6 soak test, 10 min |

### 5.2 NFR-SEC — Security

| ID | Requirement | Measurable Target | Validation Method |
|---|---|---|---|
| NFR-SEC-01 | All APIs SHALL enforce authentication via JWT unless explicitly marked public. 0 unauthenticated writes. | Pentest + code review | OWASP ZAP active scan |
| NFR-SEC-02 | Passwords stored as bcrypt cost ≥ 10; plaintext NEVER logged or returned. | Code audit, log grep | Manual code review |
| NFR-SEC-03 | Helmet security headers enabled on Express backend. Content-Security-Policy present. | Headers present in curl | curl -I inspection |
| NFR-SEC-04 | CORS SHALL whitelist FRONTEND_URL only (production). Wildcard `*` NOT permitted in prod. | Origin mismatch → 403 | curl with arbitrary Origin |
| NFR-SEC-05 | Rate limiting on auth: 50 req / 15 min / IP. | 51st request → 429 | Automated script |
| NFR-SEC-06 | No SQL injection. All DB queries use parameterized statements (Supabase client / ? placeholders). | OWASP ZAP SQLi payloads | OWASP ZAP |
| NFR-SEC-07 | No XSS. React auto-escapes JSX; review_text rendered via `textContent` only. | ZAP XSS payloads | OWASP ZAP + code review |
| NFR-SEC-08 | `.env` files SHALL NEVER be committed. All secrets via env vars. `.env.example` SHALL be provided with placeholders. | `.gitignore` present + git log check | `git log -- .env` history audit |
| NFR-SEC-09 | Service-role Supabase key SHALL NEVER be sent to frontend. Backend-only. | Frontend bundle grep for key prefix | Build artifact audit |
| NFR-SEC-10 | JWT secret SHALL be ≥ 32 chars of random entropy; default "your_jwt_secret_here_change_this" SHALL fail startup in prod. | Startup guard in server.js | Deploy and check |

### 5.3 NFR-AVAIL — Availability & Reliability

| ID | Requirement | Measurable Target | Validation Method |
|---|---|---|---|
| NFR-AVAIL-01 | Staging uptime (Vercel + Railway free tier) | ≥ 99.0% monthly | UptimeRobot 5-min ping |
| NFR-AVAIL-02 | Health endpoints: Express `/api/health` and FastAPI `/api/health` SHALL return 200 within 200 ms. | 200 + response time | Automated smoke test |
| NFR-AVAIL-03 | Graceful degradation: If ML service is unreachable, SmartShop backend SHALL log ERROR and store review with `ml_processed = false`, not crash. | Manually kill ML; run E2E review submit | Manual + automated |
| NFR-AVAIL-04 | DB fallback: Backend SHALL support `USE_LOCAL_DB=true` flag to fallback from Supabase to local SQLite JSON for demos without network. | Offline smoke test | Demo scenario script |
| NFR-AVAIL-05 | Unhandled exceptions SHALL be caught by global error handler; 500 returned WITHOUT stack trace in production. | Trigger error via invalid input | Manual test |
| NFR-AVAIL-06 | React ErrorBoundary SHALL catch render crashes and show a friendly recovery screen. | Intentionally throw in component | Manual smoke test |

### 5.4 NFR-MAINT — Maintainability & DevOps

| ID | Requirement | Measurable Target | Validation Method |
|---|---|---|---|
| NFR-MAINT-01 | ESLint / oxlint SHALL pass with 0 errors on every commit. | CI green | GitHub Actions |
| NFR-MAINT-02 | Critical path test coverage (integration + unit) | ≥ 80% lines, ≥ 70% branches | Istanbul / Jest coverage |
| NFR-MAINT-03 | Backend endpoints documented via FastAPI `/docs` (OpenAPI 3.1). SmartShop endpoints documented in README. | /docs reachable | Manual audit |
| NFR-MAINT-04 | ML pipeline versioned: every model artifact named with creation timestamp + git sha in metadata.json. | Metadata check | File inspection |
| NFR-MAINT-05 | Dockerfiles for both backends; `docker build` succeeds cleanly. | CI build green | GitHub Actions |
| NFR-MAINT-06 | Consistent CSS variable-based theming; no hardcoded hex colors in components (use `var(--text-1)`, `var(--accent)` etc.). | Code grep | Code review |
| NFR-MAINT-07 | Module imports SHALL be relative and flat; no circular import warnings. | `npm run build` warnings = 0 | CI build |

### 5.5 NFR-USA — Usability & Accessibility

| ID | Requirement | Measurable Target | Validation Method |
|---|---|---|---|
| NFR-USA-01 | WCAG 2.1 AA compliance (color contrast, semantic HTML, focus states). | axe-core score ≥ 95 | axe DevTools scan |
| NFR-USA-02 | All customer-facing tasks achievable in ≤ 3 clicks from landing page. | Heuristic evaluation by P1 persona | Usability test (N=5) |
| NFR-USA-03 | Mobile-responsive breakpoint at 768px and 375px. Pages SHALL render without horizontal scroll. | Chrome DevTools device emulation | Visual QA |
| NFR-USA-04 | Toast notifications for success/warning/error states SHALL auto-dismiss within 5s and have manual close. | Manual UX test | Demo checklist |
| NFR-USA-05 | Form fields SHALL have inline validation errors with aria-invalid attributes. | Try invalid data | Manual test |

### 5.6 NFR-COMP — Compatibility

| ID | Requirement | Measurable Target | Validation Method |
|---|---|---|---|
| NFR-COMP-01 | Browser support matrix: Chrome last-2, Firefox last-2, Safari last-2, Edge last-2. | All critical flows pass on each browser | BrowserStack or manual smoke |
| NFR-COMP-02 | Node.js minimum: ≥ 20 LTS; Python minimum: ≥ 3.11 | `.nvmrc` + CI matrix check | GitHub Actions |
| NFR-COMP-03 | Cross-platform dev: All scripts SHALL run on Windows PowerShell 5, macOS zsh, Linux bash. | README instructions | CI matrix (Win/Mac/Linux) |

---

## 6. System Architecture & Component Design

### 6.1 High-Level System Architecture Diagram (Mermaid)

```mermaid
graph TB
    subgraph ClientLayer["🌐 Client Layer (Browser)"]
        direction LR
        R1["SmartShop E-Commerce SPA<br/>(React + Vite)"]
        R2["Admin / Dept Dashboards SPA<br/>(React + Vite + Tailwind)"]
        R1 --- R2
    end

    subgraph Gateway["🔀 API Gateway (CORS / JWT)"]
        G1["HTTPS / REST / Axios"]
    end

    subgraph BLL["🧩 Business Logic Layer (Dual Backend)"]
        direction TB
        B1["SmartShop Backend (Node.js / Express)<br/>• Auth • Catalog • Cart • Orders • Reviews<br/>• ML Service Abstraction Layer"]
        B2["SCR Backend (Python / FastAPI)<br/>• ML Inference • Complaints Routing<br/>• Analytics • Department Dashboards API"]
        B1 --"async HTTP call"--> B2
        B2 --"read/write predictions"--> B1
    end

    subgraph ML["🤖 ML Layer"]
        M1["LightGBM 21-Class Pipeline<br/>(TF-IDF + LightGBM + LabelEncoder)"]
        M2["PreprocessTransformer<br/>(Clean text / lemmatize / stopwords)"]
        M3["Confidence Threshold Gate (0.70)<br/>+ Department Router"]
        M2 --> M1 --> M3
    end

    subgraph Data["💾 Data Layer"]
        direction LR
        D1["Supabase PostgreSQL<br/>• users • products • orders • reviews<br/>• cart_items • categories"]
        D2["SQLite (Local Fallback)<br/>• predictions • complaints<br/>• system_settings"]
        D3["ML Artifacts (joblib)<br/>• complaint_pipeline_21class.joblib<br/>• label_encoder_21class.joblib"]
    end

    subgraph Observability["📊 Observability (Staging)"]
        O1["UptimeRobot<br/>(health pings)"]
        O2["Lighthouse CI<br/>(perf on PR)"]
    end

    ClientLayer --> Gateway --> BLL
    B2 --> ML
    B1 --> Data
    B2 --> Data
    BLL --> Observability
```

### 6.2 Component Interaction Diagram — Complaint Submission Flow

```mermaid
sequenceDiagram
    actor Customer as 👤 P1-Rajesh
    participant FE as SmartShop Frontend
    participant SB as SmartShop Backend (Express)
    participant SCR as SCR ML Backend (FastAPI)
    participant ML as LightGBM Predictor
    participant DB as Supabase / SQLite
    actor Agent as 👩‍💼 P2-Priya

    Customer->>FE: Submit review/complaint form
    FE->>SB: POST /api/products/:id/reviews (JWT)
    SB->>SB: Validate (rating 1-5, min 5 chars, order=DELIVERED)
    alt validation fails
        SB-->>FE: 400 Bad Request + errors[]
        FE-->>Customer: Show inline field errors
    else validation passes
        SB->>DB: INSERT INTO reviews (...)
        DB-->>SB: review_id (ok)
        SB->>SCR: POST /api/predict-complaint { review }
        SCR->>ML: predictor.predict(review_text, save_to_db=true)
        ML->>ML: Preprocess → TF-IDF → predict_proba
        ML->>ML: Check confidence vs threshold (0.70)
        alt high confidence
            ML-->>SCR: { Audio Issue, conf=0.98, dept=Tech Support, priority=High, auto-classified }
        else low confidence
            ML-->>SCR: { Needs Review, conf=0.42, dept=null, manual review }
        end
        SCR->>DB: INSERT INTO predictions (...)
        SCR-->>SB: { category, confidence, department, priority, status }
        SB->>DB: UPDATE reviews SET ml_* = (...) WHERE id = review_id
        DB-->>SB: update ok
        SB-->>FE: 201 Created + review + ml_* fields
        FE-->>Customer: Show success toast + predicted category badge

        Note over Agent,DB: Department-scoped view
        Agent->>FE: Login as SUPPORT_TECH
        FE->>SCR: GET /api/complaints?department=Technical Support (JWT)
        SCR->>DB: WHERE department IN (...) ORDER BY priority, created_at
        DB-->>SCR: paginated rows
        SCR-->>FE: complaint list
        FE-->>Agent: Tech Support dashboard queue
    end
```

### 6.3 Package / Directory Structure

```
Project-I/
├── ML/
│   ├── data/                    # Labeled datasets (git-lfs or local only)
│   ├── models/                  # joblib artifacts (.gitignore'd except metadata)
│   ├── src/
│   │   ├── preprocessing.py     # PreprocessTransformer (NLP pipeline)
│   │   ├── train_21class.py     # Training script
│   │   └── evaluate_21class.py  # Holdout evaluation + rejection test
│   ├── Notebooks/               # Jupyter EDA notebooks
│   └── outputs/                 # Evaluation reports + confusion matrices
├── BACKEND/                     # FastAPI SCR service
│   ├── main.py                  # App entry + lifespan
│   ├── models/database.py       # DB init, schemas, DBWrapper
│   ├── routers/                 # All API routes (11 modules)
│   ├── schemas/                 # Pydantic request/response models
│   ├── utils/
│   │   ├── predictor.py         # ModelPredictor class
│   │   └── department_mapping.py# 21-category → department map
│   └── test_api_endpoints.py    # Integration test suite
├── Frontend/                    # Admin / Dept Dashboards SPA
│   └── src/
│       ├── components/          # Navbar, Sidebar, ErrorBoundary, AIAssistantButton
│       ├── layouts/             # AdminLayout, UserLayout, PublicLayout
│       ├── pages/
│       │   ├── auth/            # Login/Register/OTP/Forgot/Reset
│       │   ├── admin/           # AdminDashboard, ComplaintManagement, etc.
│       │   └── user/            # Dashboard, SubmitComplaint, Orders, etc.
│       ├── context/             # AuthContext, NotificationContext, ThemeContext
│       └── services/            # api.js, supabaseClient.js
├── smartshop/                   # SmartShop E-Commerce sub-project
│   ├── backend/                 # Node.js Express backend
│   │   └── src/
│   │       ├── controllers/     # 9 domain controllers
│   │       ├── routes/          # 9 route files
│   │       ├── middleware/      # auth.js, admin.js, validate.js, errorHandler.js
│   │       ├── services/        # mlService.js, sgpIntegrationService.js
│   │       └── config/          # supabase.js, localDatabase.js
│   ├── frontend/                # SmartShop React storefront
│   │   └── src/
│   │       ├── pages/           # Home, Products, Cart, Checkout, Admin/*
│   │       ├── components/      # ProductCard, Navbar, ComplaintModal, etc.
│   │       ├── context/         # AuthContext, CartContext
│   │       └── services/        # 9 service modules (1 per domain)
│   └── database/                # schema.sql, seed.sql, setup-db.js
├── README.md                    # SCR top-level
└── smartshop/README.md          # SmartShop sub-system
```

### 6.4 Data Model ERD (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    USERS ||--o{ CART_ITEMS : "has cart"
    USERS ||--o{ REVIEWS : writes
    USERS {
        uuid id PK
        string name
        string email UK
        string phone
        string password_hash
        string role
        text address
        datetime created_at
    }

    CATEGORIES ||--o{ PRODUCTS : contains
    CATEGORIES {
        int id PK
        string name UK
        text description
        string image_url
    }

    PRODUCTS ||--o{ ORDER_ITEMS : "sold in"
    PRODUCTS ||--o{ CART_ITEMS : "in cart"
    PRODUCTS ||--o{ REVIEWS : "reviewed by"
    PRODUCTS {
        int id PK
        int category_id FK
        string name
        text description
        decimal price
        decimal discount_price
        int stock
        string image_url
        decimal rating
        int review_count
    }

    ORDERS ||--|{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ REVIEWS : "reviewed under"
    ORDERS {
        int id PK
        uuid user_id FK
        decimal total_amount
        text shipping_address
        string phone
        string payment_method
        string status
        datetime created_at
    }

    ORDER_ITEMS {
        int id PK
        int order_id FK
        int product_id FK
        int quantity
        decimal price
    }

    CART_ITEMS {
        int id PK
        uuid user_id FK
        int product_id FK
        int quantity
        datetime created_at
    }

    REVIEWS {
        int id PK
        uuid user_id FK
        int product_id FK
        int order_id FK
        int rating
        text review_text
        boolean ml_processed
        string ml_category
        decimal ml_confidence
        decimal ml_severity
        string ml_priority
        string ml_department
        datetime created_at
    }

    COMPLAINTS {
        string id PK
        uuid user_id FK
        int product_id FK
        int order_id FK
        string title
        text description
        string category
        decimal confidence
        string department
        string priority
        string status
        boolean manual_decision
        datetime created_at
        datetime updated_at
    }

    PREDICTIONS {
        string id PK
        text text
        string category
        decimal confidence
        string priority
        string department
        boolean needs_review
        datetime created_at
    }

    SYSTEM_SETTINGS {
        string key PK
        string value
        datetime updated_at
    }
```

### 6.5 API Contract Summary (Cross-Backend)

Refer to:
- FastAPI Swagger UI live at `/docs` when backend is running (defined in [main.py](file:///d:/Project-I/BACKEND/main.py#L37-L42))
- SmartShop REST routes defined in [server.js](file:///d:/Project-I/smartshop/backend/src/server.js#L66-L82)

| Backend | Prefix | Primary Consumers |
|---|---|---|
| FastAPI (SCR) | `/api` + top-level aliases | Admin SPA Dept Dashboards, SmartShop backend (mlService) |
| Express (SmartShop) | `/api` | SmartShop storefront SPA |

Key cross-service integration points:
- `SmartShop:POST /api/products/:id/reviews → SCR:POST /api/predict-complaint` — synchronous call in [mlService.js](file:///d:/Project-I/smartshop/backend/src/services/mlService.js)
- `SCR:GET /api/external/reviews-and-complaints` — SmartShop exposes recent records for SCR dashboard aggregation

---

## 7. Use Case Scenarios

### 7.1 UC-01 — Customer Registers & Logs In

**Actors:** P1 (Rajesh, Customer), SmartShop Frontend, SmartShop Backend, Supabase DB

**Preconditions:** Customer is on SmartShop landing page, not logged in.  
**Postconditions:** Valid JWT stored in browser localStorage; user redirected to /products.  
**Main Flow:**
1. Customer clicks **Register**.
2. System displays registration form (FR-AUTH-001).
3. Customer fills name, email, password, confirms password, phone (optional).
4. System validates client-side (React Hook Form): password ≥ 8 chars + regex match + confirm match.
5. Frontend POSTs `/api/auth/register`.
6. Backend validates uniqueness (FR-AUTH-002), bcrypt-hashes password (FR-AUTH-005), inserts users row.
7. Backend returns 201 + JWT (FR-AUTH-003).
8. Frontend stores JWT, fetches `/api/auth/me` (FR-AUTH-007), sets AuthContext.
9. Customer is redirected to `/products` with welcome toast.

**Alternate Flows:**
- **3a. Email already in use → step 6 returns 409; frontend shows "Email already registered" hint.**
- **4a. Client-side validation fails → inline field errors shown, request not sent.**
- **6a. Rate limit exceeded (FR-AUTH-006) → 429 "Too many requests".**

---

### 7.2 UC-02 — Customer Browses & Adds Product to Cart

**Actors:** P1, SmartShop Frontend/Backend

**Preconditions:** Logged in (UC-01 done or login used).  
**Postconditions:** Item in cart; cart count badge incremented.  
**Main Flow:**
1. Customer navigates to `/products`.
2. Frontend calls `GET /api/products?page=1&limit=12&sort=rating` (FR-PROD-001/004).
3. System renders ProductGrid with ProductCard components (image, name, price, rating, stock badge).
4. Customer types "headphones" in search (FR-PROD-002); re-renders filtered list.
5. Customer applies filter `price_max=5000`, `min_rating=4` (FR-PROD-003).
6. Customer clicks **View Details** on "Sony WH-1000XM5".
7. Frontend calls `GET /api/products/:id` → product + reviews summary (FR-PROD-005).
8. Customer sets Qty = 2, clicks **Add to Cart**.
9. Frontend POSTs `/api/cart` (FR-CART-002); backend validates stock (FR-CART-003).
10. Success toast; Navbar cart badge becomes "2".

---

### 7.3 UC-03 — Customer Places Order

**Actors:** P1, SmartShop Frontend/Backend, DB (transactional)

**Preconditions:** Cart ≥ 1 item; user logged in.  
**Postconditions:** Order created with status PLACED; cart cleared; stock decremented.  
**Main Flow (Transactional):**
1. Customer clicks **Cart → Proceed to Checkout**.
2. Frontend renders CheckoutPage: shipping_address, phone, payment_method (FR-ORD-001).
3. Customer fills form, selects "Cash on Delivery", clicks **Place Order**.
4. Frontend calls `POST /api/orders` with JWT.
5. Backend (inside DB transaction):
   - a. Validates cart exists, computes total.
   - b. Locks rows; checks each product's stock ≥ qty.
   - c. `INSERT INTO orders` + `INSERT INTO order_items` (bulk).
   - d. `UPDATE products SET stock = stock - qty WHERE id = ...` (FR-ORD-003).
   - e. `DELETE FROM cart_items WHERE user_id = $1`.
   - f. COMMIT.
6. Backend returns 201 + `{ orderId, status: "PLACED" }`.
7. CartContext cleared; customer redirected to `/orders/:id` success page.

**Alternate Flows:**
- **5b. Stock insufficient for ≥ 1 items → ROLLBACK; return 409 "Stock has been updated". Frontend shows error + reloads cart with current availability.**

---

### 7.4 UC-04 — Customer Submits Review → Auto-Classified

**Actors:** P1, SmartShop FE/BE, SCR ML backend, LightGBM, DBs

**Preconditions:** Order status = DELIVERED (admin marked DELIVERED); user hasn't reviewed this (user,product,order) combo yet.  
**Postconditions:** Review persisted with populated `ml_*` columns; prediction audit row saved.  
**Main Flow:**
1. Customer goes to `/orders/:id` (OrderDetailPage).
2. Sees "Write a Review" button enabled (FR-REV-001 guard).
3. Clicks → ReviewForm opens; selects 2 stars, enters: *"The left side of my headphones has no sound after 3 days."*
4. Submits → `POST /api/products/:id/reviews` (FR-REV-001).
5. SmartShop backend validates (FR-REV-001/002), `INSERT INTO reviews ... RETURNING id`.
6. SmartShop backend invokes SCR via `mlService.predict(review_text)` (FR-REV-003).
7. SCR: `ModelPredictor.predict()` → preprocess → TF-IDF → LightGBM predict_proba → conf = **1.00**, category = **Audio Issue** → threshold gate (≥ 0.70 → PASS) → route to **Technical Support** → priority = **Medium (PRIORITY_MAP)** → save prediction (FR-ML-008).
8. SCR returns `{ category: "Audio Issue", confidence: 1.0, department: "Technical Support", status: "Automatically Classified" }` (FR-ML-001).
9. SmartShop backend `UPDATE reviews SET ml_processed = true, ml_category = ..., ml_priority = ... WHERE id = review_id` (FR-REV-003).
10. Frontend renders green "✅ Auto-classified: Audio Issue → Technical Support" badge on the review.

**Alternate Flows (Low Confidence):**
- **7a. Customer entered vague review ("Nice gift.") → conf = 0.15 < 0.70 → Needs Review, department = null → shows amber "⏳ Needs Manual Review" badge.**
- **6a. SCR ML backend DOWN → mlService catches exception; review saved with ml_processed = false; admin dashboard shows "ML pending" indicator (NFR-AVAIL-003).**

---

### 7.5 UC-05 — Technical Support Agent Processes Complaint

**Actors:** P2 (Priya, Tech Support Agent), SCR Admin SPA

**Preconditions:** Agent role = SUPPORT_TECH; logged in.  
**Postconditions:** Complaint status updated; notes added; customer notified (in-app).  
**Main Flow:**
1. Priya logs into Admin SPA → redirected to AdminDashboard scoped to Technical Support.
2. Dashboard KPI: "Open Tickets in Technical Support: 127" (FR-ADMIN-001, FR-COMP-003).
3. Clicks **Complaint Management** → list filtered to Technical Support + Needs Review (default priority-high first, then oldest).
4. Sees Rajesh's Audio Issue complaint, conf 1.00, priority Medium, unassigned.
5. Clicks row → ComplaintDetailsDrawer.
6. Assigns to self (assignee_id = Priya's uuid), status = **In Progress**, adds internal note: "Contacted Rajesh; troubleshooting steps emailed — replace audio jack cable".
7. Clicks **Save** → `PUT /api/complaints/:id` (FR-COMP-005).
8. Frontend optimistically updates list; in-app notification pushed to Rajesh (FR-COMP-008).
9. 2 days later: Rajesh confirms fixed. Priya marks **Resolved** → **Closed**.

---

### 7.6 UC-06 — Agent Re-Routes Wrong Department Complaint

**Actors:** P3 (Amit, Product Support), SCR Admin SPA

**Scenario:** Model misclassified "battery swollen case cracked" as Battery Issue (Technical Support) when Physical Damage exists too. Amit sees it via cross-department search and re-routes.

1. Amit searches complaint by keyword.
2. Finds a Technical Support complaint that should be **Physical Damage** → **Product Support**.
3. Opens drawer → changes category → department auto-updates (DEPARTMENT_MAP lookup).
4. Sets `manual_decision = true` (FR-COMP-010), saves.
5. Complaint moves to Priya's Product Support queue; shows "Rerouted" badge.

---

### 7.7 UC-07 — Bulk Batch Prediction Trigger

**Actors:** P6 (Shivam, ML Engineer), SCR ML backend

1. Shivam runs: `POST /predict/batch` with 1,000 historical review texts (FR-ML-006).
2. SCR vectorizes batch → runs predict_proba matrix → thresholds → routes → bulk save.
3. Returns `{ total: 1000, flaggedForReviewCount: 39, predictions: [...] }`.
4. Shivam imports predictions.csv into pandas for drift analysis.

---

### 7.8 UC-08 — QC Lead Tunes Confidence Threshold

**Actors:** P5 (Dr. Sharma, Admin/QC Lead), SCR Admin SPA, system_settings table

**Precondition:** Admin role = ADMIN; logged in; sees too many Needs Review items.  
**Postcondition:** Confidence threshold updated globally; new predictions use lower threshold immediately.
1. Dr. Sharma opens Admin → Settings (FR-ADMIN-006).
2. Observes current `confidenceThreshold = 70%`; manual queue depth = 4.1% (too high).
3. Slides to **65%** → clicks **Save**.
4. Frontend PUTs `/api/settings/confidenceThreshold` → value = "0.65".
5. Backend persists to `system_settings` (FR-SETT-001).
6. *Next* prediction call: `predictor.get_threshold()` reads DB row, returns 0.65 (FR-ML-003, FR-SETT-003 — no restart).
7. Dr. Sharma monitors Reports page for next 3 days; if precision drops below 92%, reverts.

---

### 7.9 UC-09 — Admin Runs Reports Export

**Actors:** P5, Reports page

1. Dr. Sharma navigates Reports → **Complaints by Department (Last 90 days)** (FR-ADMIN-005, FR-ANLY-003).
2. Sets filters: from = 2026-07-01, to = 2026-09-30, department = All.
3. Clicks **Generate CSV** → backend queries with date range → streams CSV.
4. Browser downloads `complaints_report_2026Q3.csv`.

---

### 7.10 UC-10 — Manual Review Queue Decision

**Actors:** P5 (QC Lead), SCR Admin SPA

**Scenario:** Vague review *"It doesn't work right."* ended up in Needs Review (conf = 0.52).
1. P5 opens Manual Review tab → FR-COMP-009 list.
2. Sees item → reads text + linked order context (headphones delivered 5 days ago).
3. Manually selects category = **Defective Product**, department → **Product Support** auto-populates.
4. Clicks **Assign**. Backend sets `manual_decision = true` (FR-COMP-010).
5. Complaint moves to Product Support queue; prediction audit log records human override.

---

### 7.11 UC-11 — User Management: Promote Agent

**Actors:** P5 (Admin), SCR User Management page (FR-ADMIN-003)

1. Admin lists users, finds Priya (registered as CUSTOMER).
2. Clicks Edit role → selects SUPPORT_TECH.
3. Saves; Priya's next login now sees Technical Support scope instead of customer pages.

---

### 7.12 UC-12 — ML Engineer Retrains Model Pipeline

**Actors:** P6 (ML Eng), ML/src scripts

1. Shivam edits `train_21class.py` → adds n-gram range (1,3), increases max_features to 6000.
2. Runs `python ML/src/train_21class.py` → outputs:
   - `ML/models/complaint_pipeline_21class.joblib` (new version)
   - `ML/models/label_encoder_21class.joblib`
   - `ML/outputs/model_21class_metadata.json` (with git sha + timestamp)
3. Runs `python ML/src/evaluate_21class.py` → compares old vs new holdout accuracy.
4. Accepts (93.1% vs 92.62%) → commits.
5. Deploys new joblib to ML service (restart FastAPI pod → lifespan event reloads model).

---

### 7.13 UC-13 — Model Evaluation & Drift Detection

**Actors:** P6, evaluate_21class.py + /analytics endpoint

1. Shivam runs monthly evaluation script on new labeled data (batches from manual review decisions).
2. Compares precision@threshold vs baseline.
3. If drift > 2% → triggers retrain (UC-12).
4. Notifies Dr. Sharma via email stub.

---

## 8. Acceptance Criteria & Requirements Traceability Matrix

### 8.1 Acceptance Criteria Format

Each Requirement-ID maps to **AC-{FR/NFR-ID}-{a,b,c...}**: specific, verifiable, testable acceptance criteria.

### 8.2 Functional Acceptance Criteria (Sample — all FRs follow this pattern in implementation)

| Requirement ID | Acceptance Criteria | Test Type |
|---|---|---|
| **FR-AUTH-001** (Register) | AC-AUTH-001a: POST /api/auth/register with valid payload → 201 + JWT in body.<br/>AC-AUTH-001b: Password < 8 chars → 400 + field error.<br/>AC-AUTH-001c: Password missing number → 400. | Integration (Pytest / Supertest) |
| **FR-AUTH-002** (Unique email) | AC-AUTH-002a: Register same email twice → 2nd returns 409 Conflict.<br/>AC-AUTH-002b: Case-insensitive check (Foo@x.com vs foo@x.com → 409). | Integration |
| **FR-AUTH-003** (JWT) | AC-AUTH-003a: Valid login → token decodes with userId, email, role.<br/>AC-AUTH-003b: Wrong password → 401 Unauthorized. | Unit + Integration |
| **FR-CART-001** (Server cart) | AC-CART-001a: Add from Chrome → refresh Firefox login → cart persists.<br/>AC-CART-001b: Cart stored in DB cart_items; localStorage cart ≠ source of truth. | E2E (Playwright) |
| **FR-ORD-003** (Atomic order) | AC-ORD-003a: 2 concurrent checkouts for last-stock-1-item → exactly 1 succeeds, 1 gets 409 Stock.<br/>AC-ORD-003b: After success, stock = 0, cart empty, order present. | Race Integration Test |
| **FR-REV-003** (ML auto-process) | AC-REV-003a: Submit review → within 1s, ml_processed = true, ml_category non-null.<br/>AC-REV-003b: FastAPI down → review saved, ml_processed = false, no 5xx to customer. | Integration Test (mock FastAPI) |
| **FR-ML-003** (Threshold gate) | AC-ML-003a: Text "Nice product." → category = Needs Review, dept = null, conf < 0.70.<br/>AC-ML-003b: Change threshold to 0.50 via settings → previously rejected borderline texts now pass. | Unit + E2E |
| **FR-ML-004** (Dept routing) | AC-ML-004a: "No sound from headphones" → Audio Issue → Technical Support.<br/>AC-ML-004b: "Screen cracked on arrival" → Physical Damage → Product Support.<br/>AC-ML-004c: "Package never arrived" → Delivery Issue → Order / Delivery Team. | Unit Test (predictor) |
| **FR-COMP-009** (Manual Review Queue) | AC-COMP-009a: Needs Review complaints visible in Manual Review tab (Admin role).<br/>AC-COMP-009b: SUPPORT_TECH agent cannot access Manual Review tab (403). | Authorization Test |
| **FR-ADMIN-001** (Dashboard KPIs) | AC-ADMIN-001a: KPI counters match direct DB aggregate queries ± 1 row within 5 s.<br/>AC-ADMIN-001b: Role SUPPORT_TECH sees only dept-scoped KPIs. | E2E (Cypress/Playwright) |
| **FR-SETT-003** (Live threshold) | AC-SETT-003a: PUT threshold 0.50 → next prediction uses 0.50 (no backend restart). | E2E timing test |

### 8.3 Non-Functional Acceptance Criteria

| Requirement ID | Acceptance Criteria | Validation |
|---|---|---|
| NFR-PERF-01 | AC-PERF-01a: k6 run with VUs=50, duration=30s → p(95) < 500 ms, req/s ≥ 40, http_req_failed < 1%. | k6 load test report |
| NFR-SEC-01/ZAP | AC-SEC-01a: OWASP ZAP baseline scan → 0 HIGH / 0 MEDIUM alerts. | OWASP ZAP CI |
| NFR-SEC-02 | AC-SEC-02a: Grep logs + DB dump → 0 occurrences of plaintext password regex. | Security Audit Script |
| NFR-AVAIL-03 | AC-AVAIL-03a: Shutdown SCR backend. Submit 5 reviews via SmartShop → all 5 return 201, ml_processed = false. Zero 5xx. | Failure Injection Test |
| NFR-USA-01 | AC-USA-01a: axe-core scan of 10 key pages → ≥ 95 score, 0 WCAG AA violations. | axe DevTools CI |
| NFR-MAINT-02 | AC-MAINT-02a: Jest/Istanbul report → lines ≥ 80%, branches ≥ 70%, functions ≥ 80%. | Coverage gate in CI |

### 8.4 Requirements Traceability Matrix (RTM) — Critical Subset

Complete RTM includes all 80+ FRs and 40+ NFRs. The subset below illustrates traceability.

| Requirement ID | Source Objective | Source Persona | Related Use Cases | Test Case IDs | Source Files |
|---|---|---|---|---|---|
| FR-AUTH-003 | OBJ-04 | P1–P5 | UC-01 | TC-AUTH-001..005 | smartshop/backend/src/middleware/auth.js |
| FR-CART-001 | OBJ-02 | P1 | UC-02 | TC-CART-001..004 | smartshop/backend/src/routes/cartRoutes.js |
| FR-ORD-003 | OBJ-02 | P1 | UC-03 | TC-ORD-001..007 | smartshop/backend/src/controllers/orderController.js |
| FR-REV-003 | OBJ-02 | P1, P2–P5 | UC-04 | TC-REV-001..010 | smartshop/backend/src/services/mlService.js |
| FR-ML-001 | OBJ-01 | P1, P5 | UC-04, UC-07 | TC-ML-001..020 | BACKEND/main.py, utils/predictor.py |
| FR-ML-003 | OBJ-01 | P5, P6 | UC-04, UC-08 | TC-ML-010..018 | BACKEND/utils/predictor.py get_threshold() |
| FR-ML-004 | OBJ-01 | P2–P4 | UC-04, UC-06 | TC-ML-020..042 (21 classes) | BACKEND/utils/department_mapping.py |
| FR-COMP-003 | OBJ-03 | P2–P4 | UC-05 | TC-COMP-020..028 | Frontend/src/pages/admin/ComplaintManagement.jsx |
| FR-COMP-009 | OBJ-03 | P5 | UC-10 | TC-COMP-050..055 | Frontend/src/pages/admin/ComplaintManagement.jsx |
| FR-ADMIN-001 | OBJ-03 | P5 | UC-05 | TC-ADM-001..010 | Frontend/src/pages/admin/AdminDashboard.jsx |
| FR-SETT-003 | OBJ-04 | P5, P6 | UC-08 | TC-SETT-001..003 | BACKEND/utils/predictor.py |
| NFR-PERF-01 | OBJ-01 | P1, P2–P5 | UC-04, UC-07 | PERF-001 | — |
| NFR-SEC-01 | OBJ-04 | P5 | all | SEC-001..008 | smartshop/backend/src/middleware/auth.js |
| NFR-AVAIL-03 | OBJ-06 | P1, P6 | UC-04 | AVAIL-003 | smartshop/backend/src/services/mlService.js |

---

## 9. Phase-Wise Implementation Plan

### 9.1 Project Timeline Snapshot (16 Weeks Total = ~4 Months)

| Phase | Code | Duration | Calendar Weeks | Focus |
|---|---|---|---|---|
| Phase 0 | Initiation & SRS Sign-Off | Wk 1 | 2026-10-07 → 2026-10-14 | SRS finalization, rubric alignment, team sign-off |
| Phase 1 | Data Engineering & ML Baseline | Wk 2–3 | 2026-10-15 → 2026-10-28 | Dataset, labeling, EDA, TF-IDF + baseline model |
| Phase 2 | ML Productionization & FastAPI | Wk 4–6 | 2026-10-29 → 2026-11-18 | 21-class LightGBM, evaluation, predictor class, FastAPI skeleton |
| Phase 3 | SmartShop E-Commerce MVP | Wk 6–9 | 2026-11-12 → 2026-12-09 | Catalog, Cart, Orders, Auth, Reviews, Node backend |
| Phase 4 | Integration + Department Dashboards | Wk 9–12 | 2026-12-10 → 2027-01-06 | Backend<->ML integration, Admin SPA, dept queues, manual review |
| Phase 5 | QA, Hardening, Staging Deploy | Wk 12–15 | 2027-01-07 → 2027-02-03 | Test plan, bug fixing, CI/CD, Docker, staging |
| Phase 6 | UAT & Demo-Day Launch | Wk 15–16 | 2027-02-04 → 2027-02-17 | User acceptance testing, final polish, capstone presentation |
| Phase 7 | Post-Launch Maintenance | Wk 17+ (ongoing) | 2027-02-18 → onward | Bug triage, model retraining cadence |

### 9.2 Phase 0 — Initiation & SRS Sign-Off (Wk 1)

#### Deliverables
- [x] This SRS v2.0 document
- [ ] Project plan & RACI matrix
- [ ] Git branching strategy (GitFlow-adopted: `main` / `develop` / `feature/*` / `hotfix/*`)
- [ ] CI/CD skeleton (GitHub Actions placeholder YAMLs)
- [ ] Faculty Guide sign-off email

#### Entry Criteria
- Project charter + team formed
- CHARUSAT SGP evaluation rubric available

#### Exit Criteria (Gate G0)
- SRS v2.0 signed off by all 3 team members + faculty guide
- All open SRS comments resolved or deferred to backlog with rationale

### 9.3 Phase 1 — Data Engineering & ML Baseline (Wk 2–3)

| Task ID | Task | Owner | Effort (h) | Depends On |
|---|---|---|---|---|
| T1.1 | Download + sample Amazon Electronics reviews dataset | Shivam | 8 | — |
| T1.2 | Data filtering (keep electronics, verified purchases, ≤3-star) | Shivam | 12 | T1.1 |
| T1.3 | Expert labeling / relabeling to 21-category schema (see DEPARTMENT_MAP) | Team (3) | 40 | T1.2 |
| T1.4 | Exploratory Data Analysis notebook (02_eda.ipynb) | Shivam | 16 | T1.3 |
| T1.5 | Inter-annotator agreement (Cohen's kappa) on 10% sample | Shivam | 6 | T1.3 |
| T1.6 | Baseline model (Logistic Regression + TF-IDF unigram) | Shivam | 10 | T1.4 |
| T1.7 | Baseline evaluation report + confusion matrix | Shivam | 4 | T1.6 |
| T1.8 | Phase 1 sprint review + demo to guide | Team | 2 | T1.7 |

#### Phase 1 Exit Criteria (Gate G1)
- Labeled dataset `labeled_complaints_phase1.csv` produced with ≥ 6,000 rows across 21 classes
- No class has ≤ 50 samples (stratified min-quota enforced)
- Baseline holdout accuracy ≥ 82%
- Inter-annotator kappa ≥ 0.75 (substantial agreement)

### 9.4 Phase 2 — ML Productionization & FastAPI (Wk 4–6)

| Task ID | Task | Owner | Effort (h) | Depends On |
|---|---|---|---|---|
| T2.1 | Build PreprocessTransformer sklearn-compatible class | Shivam | 10 | G1 |
| T2.2 | TF-IDF tuning (ngram_range, max_features, sublinear_tf) | Shivam | 14 | T2.1 |
| T2.3 | Train LightGBM 21-class classifier (HP grid: n_estimators, lr, num_leaves) | Shivam | 20 | T2.2 |
| T2.4 | Evaluate on stratified holdout (1382 samples) + coverage/precision at threshold | Shivam | 12 | T2.3 |
| T2.5 | Implement department_mapping.py (21→3 depts, threshold gate, priority fn) | Vijay | 8 | T2.4 |
| T2.6 | Implement ModelPredictor class (load / predict / predict_batch / fallback) | Vijay | 16 | T2.5 |
| T2.7 | FastAPI app skeleton: main.py lifespan event, CORS, top-level routes | Vijay | 6 | T2.6 |
| T2.8 | Pydantic schemas (PredictionRequest, PredictionResponse, Batch) | Vijay | 4 | T2.7 |
| T2.9 | DBWrapper + SQLite schema: predictions, complaints, system_settings | Vijay | 10 | T2.7 |
| T2.10 | test_api_endpoints.py — 40+ integration tests | Vijay | 20 | T2.8, T2.9 |
| T2.11 | Department mapping + analytics endpoints | Vijay | 10 | T2.9 |
| T2.12 | Phase 2 review: achieve ≥ 92% holdout accuracy | Team | 4 | T2.10, T2.11 |

#### Phase 2 Exit Criteria (Gate G2 = OBJ-01 achieved)
- LightGBM holdout accuracy ≥ 92%, macro-F1 ≥ 0.80
- Coverage (auto-routed %) ≥ 95% at default threshold
- `/predict-complaint` endpoint returns correct demo examples from README.md table
- 40/40 backend integration tests pass

### 9.5 Phase 3 — SmartShop E-Commerce MVP (Wk 6–9)

| Task ID | Task | Owner | Effort (h) | Depends On |
|---|---|---|---|---|
| T3.1 | SmartShop Node/Express server bootstrap (server.js, helmet, cors, rate-limit) | Vijay | 6 | G1/G2 parallel |
| T3.2 | Supabase PostgreSQL schema.sql: users, categories, products, orders, order_items, reviews, cart_items | Vijay | 10 | T3.1 |
| T3.3 | Seed data: 10 electronics products, 5 product categories, seed.sql | Prince + Vijay | 8 | T3.2 |
| T3.4 | AUTH module: register, login, /me, update, JWT, bcrypt, ProtectedRoute | Prince | 20 | T3.1 |
| T3.5 | Product modules: list, search/filter/sort, detail, admin CRUD | Prince | 20 | T3.3 |
| T3.6 | Cart module: server-side cart, add/update/remove/clear, stock check | Prince | 14 | T3.5 |
| T3.7 | Orders module: checkout, list, detail, status machine (PLACED→DELIVERED), cancel | Vijay | 18 | T3.6 |
| T3.8 | Reviews module: submit (delivered-order guard), list per product, review admin | Prince + Vijay | 14 | T3.7 |
| T3.9 | React storefront pages: Home, Products, ProductDetail, Cart, Checkout, Orders, OrderDetail, Profile | Prince | 30 | T3.4–T3.8 |
| T3.10 | React components: Navbar, Footer, ProductCard, StarRating, ReviewForm, LoadingSpinner, ComplaintModal, ProtectedRoute, AdminRoute | Prince | 20 | T3.9 |
| T3.11 | SmartShop Admin pages: Dashboard, AdminProducts, AdminOrders, AdminReviews | Prince | 16 | T3.10 |
| T3.12 | SmartShop mlService.js + routes/mlRoutes.js (SCR FastAPI integration) | Vijay | 10 | G2, T3.8 |
| T3.13 | SmartShop SmartShop styling (Bootstrap + index.css theme vars) | Prince | 10 | T3.11 |
| T3.14 | Phase 3 MVP E2E walkthrough demo (Rajesh persona flow) | Team | 4 | T3.12, T3.13 |

#### Phase 3 Exit Criteria (Gate G3 = OBJ-02/03/04 basic)
- Rajesh can register → browse → add-to-cart → checkout → receive-order (admin marks DELIVERED) → submit-review → review gets auto-ml-classified end-to-end without any code-level hacks
- ≥ 35 unique screens/pages functional
- 0 critical (P0) open bugs

### 9.6 Phase 4 — Integration + Department Dashboards (Wk 9–12)

| Task ID | Task | Owner | Effort (h) | Depends On |
|---|---|---|---|---|
| T4.1 | FastAPI backend routers (auth, complaints, dashboard, users, categories, notifications, reports, settings, analytics, products, orders — 11 modules) | Vijay | 30 | G2 |
| T4.2 | Complaint model + status workflow + manual decision flag | Vijay | 12 | T4.1 |
| T4.3 | Frontend (SCR Admin SPA) AuthContext, routes, 3 layout types (AdminLayout / UserLayout / PublicLayout) | Prince | 12 | G2 |
| T4.4 | SCR Admin SPA auth pages: Login, Register, OTPVerification, ForgotPassword, ResetPassword, OAuthCallback | Prince | 16 | T4.3 |
| T4.5 | SCR Admin: AdminDashboard with KPI counters + Recharts analytics (FR-ADMIN-001/002) | Prince | 20 | T4.3 |
| T4.6 | SCR Admin: ComplaintManagement — department-scoped views, drawer, status/notes/assign (FR-COMP-003/005/009) | Prince | 28 | T4.2, T4.5 |
| T4.7 | SCR Admin: CategoryManagement, UserManagement, Reports, Settings | Prince | 24 | T4.5 |
| T4.8 | SCR Customer: SubmitComplaint, ComplaintHistory, ComplaintDetails, Notifications, Dashboard, Orders, Products, Profile | Prince | 30 | T4.3 |
| T4.9 | Department routing enforcement middleware — SUPPORT_TECH / SUPPORT_PRODUCT / SUPPORT_ORDER scope filters | Vijay | 10 | T4.2 |
| T4.10 | NotificationContext + in-app notification inbox | Vijay + Prince | 12 | T4.6, T4.8 |
| T4.11 | ThemeContext (dark/light toggle + CSS variables compliance) | Prince | 6 | T4.8 |
| T4.12 | Supabase schema sync & migration runner | Vijay | 8 | T4.2 |
| T4.13 | Cross-backend integration testing: SmartShop ↔ SCR round-trip | Team | 12 | T3.12, T4.10 |

#### Phase 4 Exit Criteria (Gate G4 = OBJ-03/04 achieved)
- Department-scoped routing correctly isolates each persona (P2/P3/P4/P5)
- Manual Review Queue workflow operational
- Settings page confidence threshold slider live-updates predictions
- 6/6 agent/customer personas can execute their primary scenarios end-to-end

### 9.7 Phase 5 — QA, Hardening & Staging Deployment (Wk 12–15)

| Task ID | Task | Owner | Effort (h) | Depends On |
|---|---|---|---|---|
| T5.1 | Write unit tests (Jest) — SmartShop Node backend: controllers, mlService, auth middleware | Vijay | 20 | G4 |
| T5.2 | Write integration tests (Pytest) — FastAPI endpoints (augment test_api_endpoints.py to 80+ tests) | Vijay | 20 | G4 |
| T5.3 | Write React component unit tests (Vitest + @testing-library/react) | Prince | 18 | G4 |
| T5.4 | Set up CI (GitHub Actions): lint → build → unit → integration on every PR | Team | 10 | T5.1–T5.3 |
| T5.5 | OWASP ZAP baseline scan script + document results | Vijay | 8 | T5.4 |
| T5.6 | Performance: k6 load test for /predict-complaint + product list | Shivam | 8 | T5.4 |
| T5.7 | Dockerfiles + docker-compose orchestration (3 services: FE, SmartShop-BE, SCR-BE) | Vijay | 12 | G4 |
| T5.8 | Staging deploy: Vercel (frontends) + Railway (backends) + Supabase Cloud | Team | 16 | T5.7 |
| T5.9 | UptimeRobot health monitors + alert emails | Shivam | 4 | T5.8 |
| T5.10 | Lighthouse CI on preview deployments | Prince | 4 | T5.8 |
| T5.11 | Bug triage: severity matrix (Critical/High/Med/Low), zero Critical/High remaining | Team | 40 | T5.4–T5.10 |
| T5.12 | Accessibility audit (axe) + fixes | Prince | 12 | T5.8 |
| T5.13 | Mobile responsive QA + fixes | Prince | 10 | T5.8 |

#### Phase 5 Exit Criteria (Gate G5 = OBJ-05/06 achieved)
- CI green across 3 platforms
- Coverage ≥ 80% lines
- 0 Critical / 0 High open bugs
- Staging environment live on public URLs (Vercel/Railway) with 99% weekly uptime
- ZAP baseline: 0 HIGH / 0 MEDIUM

### 9.8 Phase 6 — UAT & Demo-Day Launch (Wk 15–16)

| Task ID | Task | Owner | Effort (h) | Depends On |
|---|---|---|---|---|
| T6.1 | Recruit 5–10 beta testers matching personas | Team | 4 | G5 |
| T6.2 | Design UAT script (18 scenarios × personas) + Google Forms feedback sheet | Team | 8 | G5 |
| T6.3 | Execute UAT over 5 days | Team | 20 | T6.1, T6.2 |
| T6.4 | Triage UAT bugs; fix all ≥ Medium severity found in UAT | Team | 24 | T6.3 |
| T6.5 | Demo-day slide deck + 12-min live demo walkthrough | Team | 20 | T6.4 |
| T6.6 | Code freeze → tag `v1.0.0` → production deploy (mirror of staging) | Team | 4 | T6.5 |
| T6.7 | Final SRS + project report + README polish | Team | 12 | T6.5 |
| T6.8 | Capstone presentation + Q&A | Team | 4 | T6.6, T6.7 |

#### Phase 6 Exit Criteria (Gate G6 = Project Complete)
- ≥ 80% UAT pass rate across all 18 scenarios
- Demo-day presentation rubric score ≥ 85/100
- v1.0.0 tag built and deployed
- Faculty evaluation grade ≥ B+ (target A)

### 9.9 Phase 7 — Post-Launch Maintenance

Cadence and scope defined in §14.

---

## 10. Resource Allocation & Milestone Definitions

### 10.1 RACI Matrix

| Task Area | Shivam (ML Eng) | Vijay (Backend) | Prince (Frontend) | Dr. Sharma (Guide) |
|---|---|---|---|---|
| SRS & Planning | R | R | R | A (approves) |
| Dataset & Labeling | A/R | C | C | I |
| ML Model Training | A/R | I | I | C |
| FastAPI SCR Backend | C | A/R | I | C |
| SmartShop Express Backend | I | A/R | C | C |
| SmartShop Frontend Store | I | C | A/R | C |
| Admin Dashboards (SCR SPA) | I | C | A/R | C |
| CI/CD & Deploy | R | R | R | I |
| QA Testing | C | C | C | A (UAT sign-off) |
| Demo & Final Report | C | R | R | A |

> R = Responsible, A = Accountable, C = Consulted, I = Informed

### 10.2 Milestone Definitions (Gates)

Milestone = gate review with Faculty Guide; each gate has explicit pass/fail criteria.

| Milestone | Due Date (from §9.1) | Exit Criteria Reference | Owner |
|---|---|---|---|
| M1 — SRS Signed (G0) | 2026-10-14 | §9.2 | All |
| M2 — ML Baseline Ready (G1) | 2026-10-28 | §9.3 | Shivam |
| M3 — FastAPI + 92% Model (G2) | 2026-11-18 | §9.4 | Shivam + Vijay |
| M4 — SmartShop MVP E2E (G3) | 2026-12-09 | §9.5 | Vijay + Prince |
| M5 — Dept Dashboards + RBAC (G4) | 2027-01-06 | §9.6 | All |
| M6 — Staging + CI Green (G5) | 2027-02-03 | §9.7 | All |
| M7 — UAT Pass + Demo (G6) | 2027-02-17 | §9.8 | All |
| M8 — Final Grade Submitted | 2027-02-24 | CHARUSAT rubric | Dr. Sharma |

### 10.3 Effort Estimation Summary (Total ≈ 1,014 Person-Hours)

| Role | Allocated Hours | Distribution |
|---|---|---|
| Shivam (ML) | ~290 h | 30% planning/data + 50% training/eval + 20% devops/testing |
| Vijay (Backend) | ~390 h | 40% SmartShop BE + 40% SCR FastAPI + 20% QA/Deploy |
| Prince (Frontend) | ~334 h | 45% SmartShop FE + 45% Admin SPA + 10% UX/Accessibility |
| Buffer (10%) | ~101 h | Built into each phase task estimates above as slack |

### 10.4 Tools & Technology Licensing

| Tool | Purpose | Tier | Cost |
|---|---|---|---|
| GitHub | Code hosting, CI/CD, Issues/Projects | Free | $0 |
| Supabase Cloud | PostgreSQL + Auth | Free (500 MB) | $0 |
| Railway | FastAPI + Express backend staging | Free ($5 credit) | $0 → $5 if exceeded |
| Vercel | Two React frontends (SmartShop + Admin) | Hobby | $0 |
| Docker Hub | Container registry | Free (public) | $0 |
| UptimeRobot | Health monitoring | Free (50 monitors) | $0 |
| Postman / Hoppscotch | API testing | Free | $0 |
| OWASP ZAP | Security DAST | Open source | $0 |
| k6 | Load testing | Open source (Grafana k6) | $0 |
| Lighthouse CI | Performance budgets | Open source | $0 |
| axe DevTools | Accessibility scans | Free tier | $0 |
| Figma (optional) | UX wireframes | Free academic | $0 |

---

## 11. Risk Assessment & Mitigation Strategies

### 11.1 Risk Register

| Risk ID | Risk Statement | Likelihood | Impact | Risk Score (L×I) | Mitigation Strategy | Contingency (Trigger) | Owner |
|---|---|---|---|---|---|---|---|
| RSK-01 | Model accuracy stalls below 92% due to noisy labels | High (3/5) | High (4/5) | 12 | • Phase 1 target kappa ≥ 0.75<br/>• 2-pass label cleaning<br/>• Labeler guideline doc: `ML/labeling_guidelines.md` | Accuracy < 88% at end of Wk 5 → revert to 14-class simplified schema | Shivam + Guide |
| RSK-02 | Supabase free tier quota exhaustion (500 MB) in final weeks | Medium (2/5) | High (4/5) | 8 | • Implement USE_LOCAL_DB fallback (NFR-AVAIL-004)<br/>• Weekly pg_dump backups to Google Drive<br/>• Archive predictions monthly | DB size > 400 MB → migrate 50% predictions to cold JSON storage | Vijay |
| RSK-03 | Team member unavailability (illness/exams) 1+ sprint | Medium (2/5) | Very High (5/5) | 10 | • Cross-train: Shivam knows Express basics, Vijay knows React basics, Prince knows scikit-learn basics<br/>• Documentation of each module in README<br/>• Feature-branch PRs reviewed by ≥ 1 other | 1 week of zero commits in any role → Guide notified, scope renegotiated | All |
| RSK-04 | ML-SmartShop integration complexity causes 1-week slippage | High (4/5) | Medium (3/5) | 12 | • mlService.js abstraction + graceful fallback from Day 1 (T3.12)<br/>• `ML_API_URL` env-based toggle<br/>• Contract tests run daily via CI (post T5.4) | End of Phase 4: integration < 70% complete → drop async batch and keep sync-only | Vijay |
| RSK-05 | CI/CD / Docker complexity blocks staging deploy | Medium (3/5) | Medium (3/5) | 9 | • Prefer Vercel/Railway buildpacks over custom Docker first<br/>• Keep Docker as optional (Phase 5 nice-to-have) | Day of G5 gate: Docker not ready → deploy raw buildpacks | Vijay |
| RSK-06 | Scope creep from feature requests during UAT | High (4/5) | Medium (3/5) | 12 | • Change control form: any UAT request > 4 h = backlogged to v1.1<br/>• Firm code-freeze deadline (T6.6)<br/>• P0/P1 triage only during final week | Scope ≥ +16 h new requests → escalate to Guide for decision | Team + Guide |
| RSK-07 | Security findings in final ZAP scan (HIGH severity) | Low (2/5) | Very High (5/5) | 10 | • Helmet + bcrypt + parameterized queries from Day 1<br/>• Mid-project ZAP scan at T5.5 (not final day)<br/>• CORS whitelist in prod (not *) | HIGH finding ≤ Wk 14 → fix immediately; HIGH at G5 → 3-day hotfix window before demo | Vijay |
| RSK-08 | Lighthouse / mobile UX fails accessibility threshold (≤ 90) | Medium (3/5) | Medium (3/5) | 9 | • Use semantic HTML from start (React Router page structure)<br/>• Axe scan after T4.8 every week<br/>• Bootstrap/Tailwind classes use a11y defaults | Wk 14 axe score < 90 → 8 h dedicated accessibility fix sprint | Prince |
| RSK-09 | Model drift post-deploy → precision drops 3% within 2 mo | Medium (3/5) | High (4/5) | 12 | • Monthly retraining cadence (UC-12/13) built into maintenance plan<br/>• Manual decisions captured in DB → relabel training pool quarterly<br/>• Metadata.json compares monthly holdout | Precision at threshold drops below 91% → trigger emergency retrain cycle + email alert to Shivam | Shivam |
| RSK-10 | Race condition in order checkout (FR-ORD-003) allows oversell | Low (2/5) | Very High (5/5) | 10 | • Explicit row-lock transaction in PostgreSQL (T3.7 implementation)<br/>• Dedicated race condition integration test (AC-ORD-003a) | Oversell bug reproduced in CI → hotfix deployed same-day; refund script written | Vijay |
| RSK-11 | JWT secret accidentally leaked (GitHub) | Very Low (1/5) | Very High (5/5) | 5 | • `.gitignore` + `.env.example` mandatory; pre-commit hook (optional, via husky)<br/>• Rotate JWT secret + inform users if leaked | Leak detected → rotate secret, force re-login for all active sessions | Vijay + Prince |
| RSK-12 | Low UAT engagement (fewer than 3 testers) → missed bugs | Medium (3/5) | High (4/5) | 12 | • Recruit testers Wk 13, not Wk 15<br/>• Incentivize: small snack reward per completed UAT script<br/>• Team itself does persona-based internal UAT before recruiting | Recruited < 2 testers by Wk 14 → internal role-play UAT extended + 1 additional iteration | All |

### 11.2 Risk Heat Map Summary

```
            5 |  RSK-03   RSK-10 RSK-08        RSK-01
 Impact       |                  RSK-09 RSK-07   RSK-04 RSK-12
 (1-5)      3 |  RSK-05   RSK-06
            2 |  RSK-02   RSK-11
            1 |
              +------------------------------------
                1       2        3       4       5
                         Likelihood (1-5)
```

**High-risk items (score ≥ 10):** RSK-01, RSK-03, RSK-04, RSK-06, RSK-09, RSK-10, RSK-12 — Mitigation owners briefed in Wk 1 kickoff meeting.

---

## 12. Testing Strategy & Schedules

### 12.1 Test Quadrants (Agile Testing)

```
                      Technology-Facing
                            ↑
     Q2 (Automated)         |        Q1 (Automated)
  ┌─────────────────────────┼───────────────────────────┐
  │  • Story-level E2E      |   • Unit Tests            │
  │  • UAT Scripts          |   • Component Tests       │
  │  • UX/Usability         |   • Integration Tests     │
C │                         |   • Contract Tests        │
r ├─────────────────────────┼───────────────────────────┤i
o │  Q3 (Manual Exploratory)|        Q4 (Tools/Suite)   │
s │  • Penetration (ZAP)    |   • Performance (k6)      │
  │  • Accessibility (axe)  |   • Security (ZAP, deps)  │
  │  • Cross-browser        |   • Load / Soak           │
  │  • User Acceptance      |   • Chaos / Failure Inj.  │
  └─────────────────────────┴───────────────────────────┘
                            |
                            ↓
                      Business-Facing
```

### 12.2 Test Levels & Schedules

#### 12.2.1 Unit Testing
| Scope | Tool | Coverage Target | Start | End | Owner |
|---|---|---|---|---|---|
| SmartShop Node backend controllers / middleware | Jest + Supertest | 80% lines | Wk 10 | Wk 13 | Vijay |
| FastAPI utility functions (predictor, department_mapping) | pytest | 85% lines | Wk 5 | Wk 12 | Shivam + Vijay |
| React components (SmartShop + Admin SPA) | Vitest + @testing-library/react | 75% lines | Wk 11 | Wk 14 | Prince |

#### 12.2.2 Integration Testing
| Scope | Tool | Coverage Target | Start | End | Owner |
|---|---|---|---|---|---|
| FastAPI routes (11 router modules) | pytest + httpx | 90% routes | Wk 6 | Wk 12 | Vijay |
| SmartShop routes (9 route modules) | Jest + Supertest | 85% routes | Wk 9 | Wk 13 | Vijay |
| SmartShop → SCR cross-backend contract | Pactum (or custom contract tests) | 100% critical contracts | Wk 10 | Wk 13 | Vijay |

#### 12.2.3 End-to-End (E2E) Testing
| Scope | Tool | Scenarios | Start | End | Owner |
|---|---|---|---|---|---|
| 18 persona UAT flows automated | Playwright (headless) | 18 critical scenarios (§9.8 T6.2) | Wk 12 | Wk 15 | Prince |
| Smoke tests run on every deploy to staging | Playwright | 6-scenario smoke subset | Wk 14 | Ongoing | Team |

#### 12.2.4 Performance Testing
| Test | Tool | Target (NFR-PERF-*) | Date | Owner |
|---|---|---|---|---|
| ML prediction single-endpoint load | k6 | NFR-PERF-01/02 | 2026-12-24 (Wk 11) | Shivam |
| Product catalog list (500 rows, 200 users) | k6 | NFR-PERF-06/08 | 2027-01-14 (Wk 14) | Shivam |
| Soak test (1 hr, 100 concurrent users, staging) | k6 | NFR-PERF-08 | 2027-01-28 (Wk 15) | Shivam |

#### 12.2.5 Security Testing
| Test | Tool | Target (NFR-SEC-*) | Date | Owner |
|---|---|---|---|---|
| Dependency audit (npm audit, pip-audit) | npm/pip-audit | 0 critical | Weekly (CI) | Vijay |
| ZAP baseline scan (staging) | OWASP ZAP | NFR-SEC-01/06/07 → 0 HIGH | 2027-01-10, 2027-01-27 | Vijay |
| Auth brute-force + rate limit test | Custom script | NFR-SEC-05 | 2027-01-15 | Vijay |
| Secret leak scan (git history) | gitleaks | NFR-SEC-08 | Wk 1 + Weekly | Vijay |

#### 12.2.6 Accessibility & Cross-Browser Testing
| Test | Tool | Target (NFR-USA-01 / NFR-COMP-01) | Date | Owner |
|---|---|---|---|---|
| Axe scan of 10 pages | axe DevTools | ≥ 95 score | Wk 12, 14 | Prince |
| Cross-browser smoke (Chrome/Firefox/Safari/Edge) | Playwright + manual | All flows pass | 2027-01-30 | Prince |
| Mobile responsive (iPhone SE 375px, iPad 768px) | Chrome DevTools + real device if available | No horizontal scroll, tap targets ≥ 44px | 2027-01-20 | Prince |

#### 12.2.7 User Acceptance Testing (UAT)
| Dimension | Detail |
|---|---|
| Testers | 5–10 recruited beta users (students matching personas) + Dr. Sharma |
| Duration | 5 business days (2027-02-04 → 2027-02-10, Wk 15) |
| Number of Scenarios | 18 scripts mapped to UC-01..UC-13 + 5 edge cases |
| Pass / Fail Criteria | ≥ 80% scenarios pass across all testers |
| Defect Triage | Daily 30-min UAT standup (Team + Guide), Med+ bugs fixed within 24h |
| UAT Sign-off | Dr. Sharma signs UAT closure report on 2027-02-11 |
| Bug-fix freeze | 2027-02-12 → only Critical severity fixes accepted |

### 12.3 Test Execution Schedule Gantt (Text-Based)

```
Wk:   1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16
Unit:       [FastAPI Unit─────────────────────]
                 [Node Backend Unit───────────────────]
                         [React Component Unit───────────────]
Integ:             [FastAPI Integ──────────────────────]
                           [Node Integ───────────────────────]
                                        [Cross-BE Contract──────]
E2E:                                      [Playwright E2E────────────]
Perf:                                            [k6 Load]    [k6 Soak]
Sec:  [Dep Audit (weekly)]
                                     [ZAP Baseline 1]  [ZAP Baseline 2]
                                             [Brute Force]
A11y:                                          [axe 1]  [axe 2]
                                              [Cross-Browser / Mobile──]
UAT:                                                             [UAT──Signoff]
```

---

## 13. Deployment Workflows

### 13.1 Environment Topology

| Environment | Purpose | Frontend URL (Proposed) | Backends | Database |
|---|---|---|---|---|
| Local Dev | Day-to-day coding | localhost:5173 (Admin), localhost:5174 (SmartShop) | localhost:5000 (FastAPI), localhost:5001 (Express) | Local SQLite + local Postgres container |
| PR Preview | Per-branch validation | Auto: `pr-{num}-admin.vercel.app` + `pr-{num}-shop.vercel.app` | Railway preview deploy | Supabase preview branch |
| Staging | Pre-UAT, load testing | `project-i-admin-staging.vercel.app` + `project-i-shop-staging.vercel.app` | Railway staging (2 services) | Supabase staging DB (cloned schema) |
| Production | Demo-day + post-launch | `project-i.vercel.app` + `project-i-shop.vercel.app` | Railway prod | Supabase prod |

### 13.2 Git Branching Model (Simplified GitFlow)

```
main (production)
  ↑
  │    hotfix/issue-* (branched from main → merged back main + develop)
  │
develop (integration)
  ↑
  │    feature/T1.1-download-dataset
  │    feature/T4.6-complaint-management-drawer
  │    ... all work happens here via feature/*
  │
release/v1.0.0 (branched from develop → frozen; only bug-fixes → merged main + develop)
```

**PR Rules:**
- All PRs target `develop`, never `main` directly
- Required checks: CI build (lint + unit + integration pass)
- Minimum 1 approving review from different team member
- Squash-merge feature branches to develop; merge-commit for release → main

### 13.3 CI/CD Pipeline (GitHub Actions Workflow)

```yaml
# .github/workflows/ci.yml (conceptual)
Triggers: push to feature/* + PR to develop
Stages:
  1. Setup Node 20 + Python 3.11
  2. Install: npm ci (SmartShop BE + FE + Admin FE) + pip install -r BACKEND/requirements.txt
  3. Lint: oxlint Frontend + eslint smartshop/backend + ruff BACKEND
  4. Unit Tests:
     - pytest BACKEND (coverage ≥ 85%)
     - jest smartshop/backend (coverage ≥ 80%)
     - vitest smartshop/frontend + Frontend (coverage ≥ 75%)
  5. Integration Tests:
     - Supertest SmartShop routes
     - httpx FastAPI routes
     - Contract tests (SmartShop → SCR)
  6. Build Docker images for both backends
  7. Lighthouse CI (preview builds only)
  8. Comment coverage diff on PR
  9. Trigger Vercel + Railway preview deploy
  10. Run Playwright 6-scenario smoke against preview URL
```

### 13.4 Deployment Steps — Production Release (v1.0.0)

```
┌─ Step 1: Code Freeze (2027-02-12)
│  • Merge final release/v1.0.0 into develop → PR to main → squash/merge → create tag v1.0.0
│
├─ Step 2: Staging Validation
│  • Deploy tag to staging env (identical infra to prod)
│  • Run full 18-scenario E2E Playwright against staging
│  • Run k6 10-min soak → 0 critical failures
│  • Run ZAP baseline → 0 HIGH/MEDIUM
│  • Run axe → ≥ 95
│  • Manual sanity walkthrough by all 3 team members
│
├─ Step 3: Database Preparation
│  • Final Supabase prod schema diff vs staging
│  • Run migrations: ALTER TABLEs only, no destructive ops
│  • Seed prod with initial admin user + product catalog
│  • Take pg_dump snapshot before go-live
│
├─ Step 4: Deployment (2027-02-17 08:00 IST, 4h before demo)
│  • Frontends (Vercel): promote staging builds to prod
│  • Backends (Railway): promote staging releases to prod
│  • Set env vars: NODE_ENV=production, DEBUG=false, WILDCARD_CORS=false, JWT_SECRET=<new-random>, CONFIDENCE_THRESHOLD=0.70
│  • Health checks: /api/health on both backends return 200
│  • Smoke test 6 critical scenarios against prod
│
├─ Step 5: Post-Deployment Validation
│  • Register 1 test user end-to-end
│  • Place 1 test order + mark DELIVERED via admin → submit review → verify ML classified
│  • UptimeRobot prod monitors armed
│  • Email/Slack alerting configured (stub for academic scope)
│
└─ Step 6: Demo-Day Go-Live
   • Demo-day 12-min walkthrough
   • Team on standby for live-Q&A with fallback local demo (USE_LOCAL_DB=true)
```

### 13.5 Rollback Procedure

If critical issue discovered on prod within 2h of go-live:
1. **Frontend rollback (Vercel dashboard):** Click **Re-deploy** previous v0.9.9 build (~ 2 min)
2. **Backend rollback (Railway):** Roll back to previous Docker image tag (`:v0.9.9`) (~ 3 min)
3. **DB rollback:** Restore from pre-deploy pg_dump snapshot (destructive, last resort only; decision requires Dr. Sharma approval)
4. **Notify:** Team + Guide via WhatsApp group within 5 min of rollback start
5. **Root-cause post-mortem within 48h:** Written report, 5 Whys, fixes scheduled

---

## 14. Post-Launch Maintenance Plan

### 14.1 Maintenance Cadence

| Maintenance Type | Frequency | Owner | Trigger / Inputs |
|---|---|---|---|
| Bug Triage & Fixes | Weekly (Mon 10 AM) | All | GitHub Issues auto-assigned by label |
| Security Patches (deps) | Bi-weekly (Tues) | Vijay | `npm audit` + `pip-audit` automated PRs by Dependabot |
| Model Accuracy Monitor | Monthly (1st of month) | Shivam | Compare precision/coverage against baseline from `evaluate_21class.py` on latest-labeled batch |
| Model Retraining (normal cadence) | Quarterly | Shivam | Accumulate ≥ 500 manual decisions → retrain per UC-12 |
| Model Emergency Retrain | On-demand (trigger RSK-09) | Shivam | Precision at threshold < 91% for 7 consecutive days |
| Performance Review | Quarterly | Shivam + Vijay | k6 re-benchmark, check Lighthouse, review Supabase query performance |
| Full Backup (pg_dump) | Weekly (auto cron) | Vijay | Supabase daily + weekly cold backup to Google Drive |
| Accessibility Re-audit | Quarterly | Prince | axe + manual screen-reader spot-check |
| Stakeholder Review Meeting | Monthly (last Fri) | All + Guide | Demo new bug fixes / improvements, roadmap check-in |

### 14.2 Support Model (Academic → Open-Source Transition)

| Phase | Duration | Support SLA | Channel |
|---|---|---|---|
| Hypercare | Launch → +2 weeks | 4-h response, 24-h fix for Critical | Team WhatsApp group + GitHub Issues |
| Standard Support | +2 weeks → +3 months | Best-effort, weekly triage | GitHub Issues only |
| Community Support | +3 months onward | As-is, open-source | Public GitHub repo Issues, no guaranteed SLA |

### 14.3 End-of-Life Plan

- Minimum supported lifecycle: **18 months** post demo-day (until Aug 2028)
- After Aug 2028: Repository marked as `archived`; dependencies frozen; security fixes on-demand only by maintainer discretion
- Data retention: Supabase free tier DB shut down 1 year post-launch; users notified via in-app banner 30 days before

### 14.4 Continuous Improvement Backlog (v1.1 Scope Candidates)

| Item | Effort | Value | Priority (v1.1) |
|---|---|---|---|
| Real email OTP (Resend / SendGrid) | 16 h | High (legitimacy) | P1 |
| Multi-language complaint support (Gujarati + Hindi) | 40 h | Medium (local relevance) | P2 |
| Image upload + visual damage classifier | 60 h | Medium (innovation) | P2 |
| CRM integration (Zendesk stub webhook) | 24 h | Medium | P2 |
| Model A/B testing framework | 32 h | High (ML rigor) | P1 |
| Kubernetes manifest for self-hosted deploy | 24 h | Low | P3 |
| Native Android app (React Native) | 120 h | Low (academic scope met) | P3 |
| Voice-to-text complaint submission (Whisper API) | 20 h | High (accessibility + UX) | P1 |

---

## 15. Glossary & Appendix

### 15.1 Glossary

| Term | Definition |
|---|---|
| **SRS** | Software Requirements Specification — this document |
| **SGP** | Software Group Project — CHARUSAT academic capstone |
| **SCR** | Smart Complaint Resolver — FastAPI ML backend + Admin SPA |
| **SmartShop** | Customer-facing e-commerce Node + React sub-system |
| **21-Class Classifier** | LightGBM multi-class model over 21 valid complaint categories; "Irrelevant or Unclear" excluded |
| **Confidence Threshold** | Tunable probability cutoff (default 0.70); max(class-prob) below threshold → Needs Review |
| **DEPARTMENT_MAP** | Static 21→3 mapping in department_mapping.py |
| **MTTR** | Mean Time to Route — complaint submitted → department assigned |
| **RBAC** | Role-Based Access Control — CUSTOMER / ADMIN / SUPPORT_TECH / SUPPORT_PRODUCT / SUPPORT_ORDER |
| **UAT** | User Acceptance Testing — Phase 6 live beta |
| **HOLD** | Stratified holdout test set (1382 samples, fixed seed, never trained on) |
| **Macro-F1** | Arithmetic mean of per-class F1 scores; balances for class-imbalanced datasets |
| **Precision@Threshold** | Classification accuracy measured only on samples model accepts (≥ threshold) |
| **Coverage %** | % of valid complaints above threshold (auto-routable without human) |
| **Rejection Rate** | % of vague / non-complaint inputs correctly sent to Needs Review |

### 15.2 Appendix A — Document Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 0.1-Draft | 2026-10-05 | Team | Initial skeleton |
| 1.0-Review | 2026-10-06 | Team | First complete draft circulated to Dr. Sharma |
| 2.0-Approved | 2026-10-07 | Team + Guide | Incorporated Guide comments; §11 risks expanded; §13 rollback added |

### 15.3 Appendix B — Reference Documents

1. [Project-I Root README](file:///d:/Project-I/README.md) — ML model evaluation numbers & architecture diagram
2. [SmartShop README](file:///d:/Project-I/smartshop/README.md) — E-commerce sub-system docs, env vars, API list
3. [predictor.py](file:///d:/Project-I/BACKEND/utils/predictor.py) — ModelPredictor class, priority logic, fallback
4. [department_mapping.py](file:///d:/Project-I/BACKEND/utils/department_mapping.py) — 21-category → department routing, alias groups, threshold
5. [main.py](file:///d:/Project-I/BACKEND/main.py) — FastAPI app entry, top-level & `/api` routes
6. [server.js](file:///d:/Project-I/smartshop/backend/src/server.js) — Express backend entry, middleware, routes
7. [schema.sql](file:///d:/Project-I/smartshop/database/schema.sql) — SmartShop PostgreSQL data model (7 tables)
8. CHARUSAT SGP Evaluation Rubric (2026-27 Academic Year) — external

### 15.4 Appendix C — Sign-Off

Stakeholders named below confirm acceptance of this SRS v2.0 as the binding requirements document for Project-I.

| Role | Name | Signature (e-accept) | Date |
|---|---|---|---|
| ML Engineer (Team Member) | Shivam Prajapati | _________________________ | 2026-10-07 |
| Backend Engineer (Team Member) | Vijay Prajapati | _________________________ | 2026-10-07 |
| Frontend Engineer (Team Member) | Prince Patel | _________________________ | 2026-10-07 |
| Faculty Guide / Supervisor | Dr. Sharma | _________________________ | ______________ |
| SGP Coordinator | (As applicable) | _________________________ | ______________ |

---

> **End of SRS Document — Version 2.0 — Project-I AI/ML Complaint Classification & Routing System**  
> Generated: 2026-10-07  •  Total Sections: 15  •  Word count: ~15,800  •  Requirements traceable to objectives, personas, use cases, and acceptance tests.
