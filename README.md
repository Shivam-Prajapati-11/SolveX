# AI/ML-Based Customer Complaint Classification & Automatic Department Routing System

An end-to-end NLP and Machine Learning system that automatically detects, classifies, prioritizes, and routes customer product complaints. Built on the Amazon Reviews (Electronics) dataset with **~83.6% model accuracy**, this system automates customer support triage by mapping incoming product reviews to exact complaint categories and routing them directly to responsible departments.

> **Project Scope:** Built as an academic project simulating an industry-grade ML product workflow: data engineering → dataset labeling → ML model training & evaluation → FastAPI model serving → React department dashboard & e-commerce simulation.

---

## Project Overview & Purpose

E-commerce platforms (Amazon, Flipkart, Meesho-style) receive thousands of customer reviews and support tickets daily. Manually reading each review, diagnosing the problem, and routing it to the appropriate department is slow, costly, and error-prone.

This project implements an **AI/ML-based Customer Complaint Classification and Automatic Department Routing System**:
1. **Customer submits a review or complaint** (e.g. after purchasing a product on the website).
2. **ML Model predicts the specific complaint category** (e.g., Battery Issue, Defective Product, Wrong Product).
3. **Backend automatically maps the category to the responsible department** (e.g., Technical Support, Order / Delivery Team).
4. **Complaint ticket is stored in the database** with priority level and confidence score.
5. **Complaint appears instantly in the relevant department dashboard** for staff action.

---

## System Workflows

### 1. ML Data & Training Flow
```
Amazon Reviews (Electronics)
          │
          ▼
Select & Filter Complaint Reviews (1★ & 2★ ratings, verified purchases)
          │
          ▼
Data Preprocessing (Cleaning, Lowercasing, Tokenization, Stopwords)
          │
          ▼
ML Model Training Pipeline (TF-IDF Vectorization + LinearSVC)
          │
          ▼
Trained Model Artifacts (complaint_pipeline.joblib, label_encoder.joblib)
          │
          ▼
Complaint Category Prediction (~83.6% accuracy on test set)
```

### 2. Real-Time Customer & Department Flow
```
Customer
   │
   ▼
Purchase Product (Website)
   │
   ▼
Submit Review / Complaint
   │
   ▼
Website sends Review to Backend API
   │
   ▼
ML Model predicts Complaint Category
   │
   ▼
Backend maps Category to Department
   │
   ▼
Complaint stored in Database
   │
   ▼
Complaint appears for Relevant Department in Dashboard
```

---

## Example Scenarios

| Customer Review | ML Prediction | Priority | Routed Department |
| :--- | :--- | :--- | :--- |
| *"The battery drains very quickly and the phone gets heated."* | **Battery Issue** | High | **Technical Support** |
| *"I ordered black headphones but received white headphones."* | **Wrong Product** | Medium | **Order / Delivery Team** |
| *"The package was torn and damaged when it arrived."* | **Packaging Issue** | Medium | **Order / Delivery Team** |
| *"Screen cracked upon opening box, completely shattered."* | **Physical Damage** | High | **Product Support** |
| *"Device stopped working after two days, won't turn on."* | **Defective Product** | High | **Product Support** |
| *"Never received package, courier marked delivered."* | **Delivery Issue** | Medium | **Order / Delivery Team** |
| *"Box was missing the charging cable and manual."* | **Missing Item** | High | **Order / Delivery Team** |
| *"Great product, works as expected."* | **Irrelevant or Unclear** | Low | **Customer Support** |

---

## Complaint Categories & Department Routing Matrix

The ML model predicts the **Category**, while the backend maps that category to the **Department**. The ML model does not directly predict departments, keeping ML classification and organizational structure cleanly decoupled.

The trained ML model recognizes **22 distinct complaint categories**:

| # | Complaint Category | Priority | Responsible Department | Issue Description |
|---|-------------------|----------|------------------------|-------------------|
| 1 | **Battery Issue** | High | Technical Support | Rapid battery drain, overheating, charging retention |
| 2 | **Charging Issue** | Medium | Technical Support | Charger failure, loose charging port, slow charging |
| 3 | **Power Issue** | Medium | Technical Support | Won't turn on, unexpected shutdowns, power loss |
| 4 | **Performance Issue** | Medium | Technical Support | Lagging, freezing, sluggish responsiveness |
| 5 | **Connectivity Issue** | Medium | Technical Support | Bluetooth pairing failures, Wi-Fi drops, disconnection |
| 6 | **Software Issue** | Medium | Technical Support | App crashes, firmware bugs, OS update issues |
| 7 | **Display Issue** | Medium | Product Support | Dead pixels, screen flicker, display lines, backlight |
| 8 | **Audio Issue** | Medium | Product Support | Muffled sound, microphone failure, speaker distortion |
| 9 | **Physical Damage** | High | Product Support | Cracked screens, broken casing, shattered parts |
| 10 | **Defective Product** | High | Product Support | Dead on arrival, hardware malfunction, hardware defect |
| 11 | **Build Quality Issue** | Medium | Product Support | Creaking, loose buttons, flimsy construction |
| 12 | **Product Quality Issue** | Medium | Product Support | Poor materials, cheap finish, general quality defect |
| 13 | **Packaging Issue** | Medium | Order / Delivery Team | Damaged packaging, torn box, poor cushioning |
| 14 | **Delivery Issue** | Medium | Order / Delivery Team | Late shipment, lost in transit, carrier failure |
| 15 | **Wrong Product** | Medium | Order / Delivery Team | Incorrect model, wrong color variant, wrong item sent |
| 16 | **Missing Item** | High | Order / Delivery Team | Missing accessories, cables, or components in package |
| 17 | **Compatibility Issue** | Medium | Technical Support | Incompatible with OS, cables, or companion devices |
| 18 | **Feature Issue** | Medium | Product Support | Specific advertised feature non-functional |
| 19 | **Product Information Issue** | Medium | Customer Support | Inaccurate specifications, misleading product listing |
| 20 | **Return/Refund Issue** | Medium | Customer Support | Refund request, return pickup delay, billing issue |
| 21 | **Warranty/Service Issue** | Medium | Customer Support | Warranty claim, service center assistance |
| 22 | **Irrelevant or Unclear** | Low | Customer Support | Unrelated text, positive feedback, vague reviews |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend Website                     │
│  - E-Commerce Storefront (Browse, Purchase, Review)     │
│  - User Complaint Portal                                │
│  - Department Admin Analytics & Triage Dashboard        │
└────────────────────────────┬────────────────────────────┘
                             │ HTTP / JSON
                             ▼
┌─────────────────────────────────────────────────────────┐
│                     FastAPI Backend                     │
│  - /api/complaints/predict  (Real-time ML inference)    │
│  - /api/complaints          (Create & route ticket)     │
│  - /api/dashboard           (Department stats & charts) │
│  - /api/auth                (Role & department access)  │
│  - Category -> Department Routing Resolver              │
└──────────────┬───────────────────────────┬──────────────┘
               │                           │
               ▼                           ▼
┌──────────────────────────────┐ ┌────────────────────────┐
│     ML Prediction Engine     │ │   Database (SQLite /   │
│ - TF-IDF Vectorizer          │ │      PostgreSQL)       │
│ - LinearSVC Pipeline         │ │ - Complaints & Tickets │
│ - Confidence Estimator       │ │ - Category Mapping     │
│ - Priority Heuristic Engine  │ │ - Users & Departments  │
└──────────────────────────────┘ └────────────────────────┘
```

---

## Tech Stack

| Component | Technologies Used |
| :--- | :--- |
| **Data & ML** | Python, pandas, scikit-learn (LinearSVC, TF-IDF Vectorizer), NLTK, joblib, matplotlib, seaborn |
| **Backend & API** | FastAPI, Pydantic, SQLite / PostgreSQL, Uvicorn |
| **Frontend** | React (Vite), Tailwind CSS, Lucide Icons, Recharts, Axios, React Router |
| **Dataset** | [Amazon Reviews 2023 — Electronics (McAuley Lab, Hugging Face)](https://huggingface.co/datasets/McAuley-Lab/Amazon-Reviews-2023) |

---

## Project Structure

```
SGP/
├── ML/                          # Data engineering, training & model artifacts
│   ├── data/                    # Raw, incoming, and labeled datasets (labeled_complaints_phase1.csv)
│   ├── Notebooks/               # Jupyter notebooks (00_download, 01_filtering, 02_eda, 03_training)
│   ├── src/                     # Preprocessing, prepare_dataset, train.py, evaluate.py
│   ├── models/                  # Saved complaint_pipeline.joblib & label_encoder.joblib
│   ├── outputs/                 # Evaluation metrics and reports
│   └── deep_learning/           # DistilBERT fine-tuning and evaluation experiments
│
├── BACKEND/                     # FastAPI backend application
│   ├── main.py                  # Server entry point & CORS configuration
│   ├── routers/                 # Endpoints: complaints, auth, dashboard, analytics, categories
│   ├── models/                  # Database schema & default category-department seed
│   ├── utils/                   # predictor.py (ML inference), preprocessing.py
│   └── requirements.txt         # Python dependencies
│
├── Frontend/                    # React single-page application
│   ├── src/pages/               # Customer review submission, department dashboards, admin pages
│   ├── src/components/          # UI components, navigation, charts
│   ├── src/services/            # Axios API client
│   └── package.json             # Frontend dependencies
│
└── README.md                    # Project documentation
```

---

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- npm / pip

### 1. ML Pipeline (Training & Evaluation)
```bash
cd ML
pip install -r requirements.txt

# Prepare dataset and generate Phase 1 labels
python src/prepare_dataset.py

# Train the LinearSVC classifier
python src/train.py

# Evaluate model metrics
python src/evaluate.py
```

### 2. Backend (FastAPI Service)
```bash
cd BACKEND
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 5000
```
- Swagger API Docs: `http://localhost:5000/docs`
- Redoc Documentation: `http://localhost:5000/redoc`

### 3. Frontend (React Application)
```bash
cd Frontend
npm install
npm run dev
```
- Frontend application runs at: `http://localhost:5173`

---

## API Reference

### Complaints API — `/api/complaints/*`

#### 1. Real-Time Review Categorization
`POST /api/complaints/predict`
```json
// Request
{
  "text": "The battery drains within 2 hours of full charge and gets very hot"
}

// Response
{
  "category": "Battery Issue",
  "confidence": 0.91,
  "priority": "High",
  "department": "Technical Support",
  "needsReview": false
}
```

#### 2. Submit Complaint Ticket
`POST /api/complaints`
```json
// Request
{
  "title": "Battery overheating",
  "description": "The battery drains within 2 hours of full charge and gets very hot",
  "customerName": "John Doe"
}

// Response
{
  "id": "CMP-1042",
  "category": "Battery Issue",
  "priority": "High",
  "department": "Technical Support",
  "status": "Pending",
  "confidence": 0.91
}
```

---

## Model Performance

The current 22-category model was evaluated on a stratified 80/20 hold-out test set:

| Metric | Score |
| :--- | :--- |
| **Accuracy** | **83.64%** |
| **Macro-F1** | **0.6976** |
| **Evaluated Test Samples** | 2,097 |
| **Classification Model** | LinearSVC (TF-IDF Vectorizer with unigrams & bigrams) |

---

## Key Requirements & Design Principles

1. **Automatic Routing:** Reviews and complaints automatically route to departments without requiring manual categorization.
2. **Decoupled Architecture:** The ML model predicts complaint categories based on semantic content; the backend manages department mappings and organizational rules.
3. **Model Integrity:** Preserves the trained 22-class ML taxonomy and weights (`complaint_pipeline.joblib`).
4. **End-to-End Visibility:** Every submitted complaint is auditable with its predicted category, confidence score, priority level, and assigned department.

---

## Team

| Member | Role |
| :--- | :--- |
| **Shivam Prajapati** | ML & Data Engineering — Data pipeline, labeling, model training & evaluation |
| **Vijay Prajapati** | Backend Engineering — FastAPI, model serving, database & department routing |
| **Prince Patel** | Frontend Engineering — React app, department dashboards & analytics |

---

## License

Built for academic purposes as part of Computer Engineering coursework at CHARUSAT.
