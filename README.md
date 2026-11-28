# AI/ML-Based Customer Complaint Classification & Automatic Department Routing System

An end-to-end NLP and Machine Learning system that automatically detects, classifies, prioritizes, and routes customer product complaints. Powered by a **21-class LightGBM model with confidence-based rejection** trained on the Amazon Reviews (Electronics) dataset, reaching **92.62% holdout accuracy** and **98.52% overall accuracy**.

> **Project Scope:** Built as an academic project simulating an industry-grade ML product workflow: data engineering → dataset labeling → ML model training & evaluation → FastAPI model serving → React department dashboard & e-commerce customer flow.

---

## Approved Architecture & ML Flow

```
Customer Review / Complaint
             │
             ▼
  Existing Preprocessing (Cleaning & Tokenization)
             │
             ▼
  21-Class LightGBM Pipeline (TF-IDF + LightGBM)
             │
             ▼
  Prediction + Softmax Probabilities (`predict_proba`)
             │
             ▼
  Confidence Check (Threshold = 0.70)
             │
     ┌───────┴───────┐
     ▼               ▼
High Confidence   Low Confidence (< 0.70)
(≥ 0.70)             │
     │               ▼
     │        Category: "Needs Review"
     │        Department: None (Not Assigned)
     │        Status: "Manual Review Required"
     ▼
Valid Complaint Category (1 of 21)
     │
     ▼
Mapped Department
  • Technical Support
  • Product Support
  • Order / Delivery Team
     │
     ▼
Status: "Automatically Classified"
```

---

## Key Features

1. **21 Pure Complaint Categories**: `Irrelevant or Unclear` is excluded from the classifier labels. The model is trained exclusively on actionable product complaint categories.
2. **Confidence-Based Rejection (`THRESHOLD = 0.70`)**:
   - High confidence ($\ge 0.70$) &rarr; Category assigned &rarr; Routed to operational department dashboard.
   - Low confidence ($< 0.70$) &rarr; Assigned category `"Needs Review"`, department `null`, routed to the human **Manual Review Queue**.
3. **Decoupled Architecture**: ML pipeline classifies issues into complaint types; backend maps categories to operational departments.
4. **End-to-End Simulation**: Complete e-commerce store with catalog browse, order placement, review submission, automated triage, and department-isolated admin dashboards.

---

## Operational Department Routing Matrix

The classifier handles strictly **21 valid complaint categories** mapped to **3 operational departments**:

| Department | Complaint Categories (21 Total) | Default Priority |
| :--- | :--- | :--- |
| **Technical Support** (10) | Audio Issue, Charging Issue, Connectivity Issue, Battery Issue, Display Issue, Software Issue, Compatibility Issue, Performance Issue, Feature Issue, Power Issue | High / Medium |
| **Product Support** (6) | Defective Product, Physical Damage, Build Quality Issue, Product Quality Issue, Product Information Issue, Warranty/Service Issue | High / Medium |
| **Order / Delivery Team** (5) | Return/Refund Issue, Packaging Issue, Missing Item, Delivery Issue, Wrong Product | High / Medium |
| **Manual Review Queue** | **Needs Review** (Any input with confidence $< 0.70$) | Low / Unassigned |

*Note: "Needs Review" is never assigned to any operational department automatically.*

---

## Model Evaluation & Performance

Evaluated on stratified holdout test split (`ML/src/evaluate_21class.py`):

| Metric | Score | Notes |
| :--- | :--- | :--- |
| **Model Architecture** | **LightGBM Classifier** | 200 estimators, learning rate 0.08, num_leaves 31 |
| **Feature Extraction** | **TF-IDF Vectorizer** | Unigram + Bigram, sublinear TF, 4000 max features |
| **Holdout Test Accuracy (Unseen)** | **92.62%** | Evaluated on 1,382 unseen holdout samples |
| **Macro-F1 (Holdout)** | **0.8400** | Balanced across all 21 classes |
| **Coverage at Threshold $\ge 0.70$** | **96.02%** | 1,327 / 1,382 valid complaints auto-classified |
| **Precision on Covered Samples** | **94.50%** | When confident, classification accuracy is 94.5% |
| **Unclear / Vague Rejection Rate** | **78.95%** | 2,821 / 3,573 non-complaint inputs rejected to "Needs Review" |
| **Full Valid Dataset Accuracy** | **98.52%** | Across all 6,910 valid complaint records |

---

## Example Scenarios

| Customer Review | Predicted Category | Confidence | Department | Status |
| :--- | :--- | :--- | :--- | :--- |
| *"The left side of my headphones has no sound."* | **Audio Issue** | 1.00 | **Technical Support** | Automatically Classified |
| *"The device is not charging even after using the original charger."* | **Charging Issue** | 1.00 | **Technical Support** | Automatically Classified |
| *"Screen cracked upon opening box, completely shattered."* | **Physical Damage** | 1.00 | **Product Support** | Automatically Classified |
| *"Delivery was late and courier never arrived."* | **Delivery Issue** | 1.00 | **Order / Delivery Team** | Automatically Classified |
| *"Nice product."* | **Needs Review** | 0.15 | **None** | Manual Review Required |

---

## Project Structure

```
Solvex/
├── ML/
│   ├── data/
│   │   └── labeled_complaints_phase1.csv   # Original dataset (preserved untouched)
│   ├── models/
│   │   ├── complaint_pipeline_21class.joblib # Active 21-Class LightGBM model
│   │   ├── label_encoder_21class.joblib      # Active 21-Class LabelEncoder
│   │   ├── complaint_pipeline.joblib         # Original 22-class model backup
│   │   └── label_encoder.joblib              # Original 22-class encoder backup
│   ├── src/
│   │   ├── train_21class.py                 # Training script for 21-class LightGBM
│   │   ├── evaluate_21class.py              # Holdout evaluation & rejection test script
│   │   └── preprocessing.py                 # Clean text transformation pipeline
│   └── outputs/
│       ├── model_21class_metadata.json      # Pipeline metadata
│       └── model_21class_evaluation.txt     # Complete per-class classification report
│
├── BACKEND/
│   ├── main.py                              # FastAPI app, API routes, category endpoints
│   ├── models/
│   │   └── database.py                      # SQLite/PostgreSQL schema, seed data, categories
│   ├── routers/
│   │   ├── complaints.py                    # Complaint creation, manual review queue, decisions
│   │   ├── analytics.py                     # Category & department statistics
│   │   ├── products.py                      # Catalog & inventory
│   │   └── orders.py                        # Customer order checkout
│   ├── utils/
│   │   ├── predictor.py                     # LightGBM inference & threshold checking
│   │   └── department_mapping.py            # Centralized 21-class department routing
│   └── test_api_endpoints.py                # Automated backend integration tests
│
└── Frontend/
    ├── src/pages/
    │   ├── user/
    │   │   ├── Products.jsx                 # E-commerce store & order placement
    │   │   ├── Orders.jsx                   # Customer orders with review button
    │   │   └── SubmitComplaint.jsx          # Live LightGBM AI review analyzer
    │   └── admin/
    │       ├── AdminDashboard.jsx           # Analytics charts & KPI counters
    │       ├── ComplaintManagement.jsx      # Department-scoped queues & triage
    │       └── CategoryManagement.jsx       # 21 operational categories
    └── package.json
```

---

## Getting Started

### 1. ML Pipeline (Train & Evaluate)
```bash
# Train the 21-class LightGBM model
python ML/src/train_21class.py

# Run holdout evaluation & rejection stress test
python ML/src/evaluate_21class.py
```

### 2. Backend Service (FastAPI)
```bash
cd BACKEND
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 5000
```
- Swagger API Docs: `http://localhost:5000/docs`
- Run Backend Tests:
```bash
python BACKEND/test_api_endpoints.py
```

### 3. Frontend Web Application (React)
```bash
cd Frontend
npm install
npm run dev
```
- Web application runs at: `http://localhost:5173`

---

## API Reference

### POST `/api/predict-complaint`

**High Confidence Request:**
```json
{
  "review": "The left side of my headphones has no sound."
}
```
**Response:**
```json
{
  "category": "Audio Issue",
  "confidence": 1.0,
  "department": "Technical Support",
  "status": "Automatically Classified"
}
```

**Low Confidence / Vague Request:**
```json
{
  "review": "Nice product."
}
```
**Response:**
```json
{
  "category": "Needs Review",
  "confidence": 0.15,
  "department": null,
  "status": "Manual Review Required"
}
```

---

## Team

| Member | Role |
| :--- | :--- |
| **Shivam Prajapati** | ML & Data Engineering — Pipeline, 21-class LightGBM, confidence rejection, evaluation |
| **Vijay Prajapati** | Backend Engineering — FastAPI, model serving, database & department routing |
| **Prince Patel** | Frontend Engineering — React app, department dashboards & customer flow |

---

## License

Built for academic purposes as part of Computer Engineering coursework at CHARUSAT.
