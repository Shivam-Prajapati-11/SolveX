# AI-Powered Product Complaint Categorizer

An end-to-end NLP system that automatically detects, classifies, prioritizes, and routes customer product complaints — built to help e-commerce support teams (Amazon, Flipkart, Meesho-style platforms) cut manual triage time and respond faster.

> Built as a 6-week academic project simulating a real ML team workflow: data engineering → labeling → model training → API → dashboard.

---

## Problem Statement

E-commerce platforms receive thousands of customer reviews daily. Manually reading each one, identifying the issue, and routing it to the right department is slow and doesn't scale. This project automates that pipeline end-to-end.

## Features

- **Complaint detection** — filters genuine complaints from low-rating noise and irrelevant/mismatched reviews
- **Multi-class categorization** — classifies complaints into 8 categories (Battery Issue, Delivery Issue, Packaging Issue, Missing Item, Physical Damage, Wrong Product, Defective Product, Irrelevant/Unclear)
- **Priority prediction** — flags High/Medium/Low urgency per complaint
- **Department routing** — maps each complaint category to the responsible team
- **Analytics dashboard** — visualizes complaint trends by category, priority, and time

---

## Architecture

```
Amazon Reviews 2023 (Electronics)
        │
        ▼
ML layer ─ Filter (1★/2★, verified, dedupe) → manual label
        │    → preprocessing → TF-IDF → train Linear-SVM → evaluate
        ▼
Backend (FastAPI + SQLite)
        │   /api/auth  /api/complaints  /api/dashboard
        ▼
React Frontend (user complaint form + admin analytics dashboard)
```

## Tech Stack

| Layer          | Tools |
|----------------|-------|
| Data & ML      | Python, pandas, scikit-learn (LinearSVC, TF-IDF, Pipeline), NLTK, matplotlib, seaborn, wordcloud, joblib |
| Backend        | FastAPI, Pydantic, SQLite, uvicorn |
| Frontend       | React (Vite), Tailwind CSS, Recharts, Axios, react-router-dom, framer-motion |
| Dataset        | [Amazon Reviews 2023 — Electronics (McAuley Lab, Hugging Face)](https://huggingface.co/datasets/McAuley-Lab/Amazon-Reviews-2023) |

---

## Project Structure

```
SGP/
│
├── ML/                        # Data pipeline, EDA, model training
│   ├── data/                  # raw/ + incoming/ + auto_labeled/ + labeled_data_extended.csv
│   ├── Notebooks/             # 00_download, 01_data_filtering, 02_eda, 03_model_training
│   ├── src/                   # train, evaluate, auto_label_pipeline, preprocessing, audit_merge
│   ├── models/                # classic LinearSVC pipeline + label encoder (.joblib)
│   ├── outputs/               # model_evaluation.txt, model_metadata.json, word-clouds
│   ├── deep_learning/         # DistilBERT fine-tune (train/eval scripts, saved model, eval output)
│   └── labeling_guidelines.md
│
├── BACKEND/                   # FastAPI service (single-file app)
│   └── main.py                # auth, complaints, dashboard routes + SQLite schema
│
├── Frontend/                  # React dashboard
│   ├── src/pages/             # Landing, auth, user pages, admin pages, error pages
│   ├── src/components/        # Navbar, Sidebar, AIAssistantButton
│   ├── src/context/           # Auth, Theme, Notification contexts
│   ├── src/layouts/           # Public / User / Admin layouts
│   ├── src/services/api.js    # Axios client (all API calls)
│   └── src/routes/index.jsx   # protected + role-based routing
│
└── README.md
```

> ⚠️ **Note on `ML/src/preprocessing.py`**: it is kept dependency-light and
> bundled into the training pipeline so the saved `complaint_pipeline.joblib`
> is fully self-contained (preprocess → vectorize → classify). If you later wire
> the model into the backend, this function must be copied there unchanged or
> accuracy will silently degrade between training and serving.

---

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- pip / npm

### 1. Clone the repo
```bash
git clone https://github.com/<your-username>/complaint-categorizer.git
cd complaint-categorizer
```

### 2. ML pipeline (data + model)
```bash
cd ML
pip install -r requirements.txt
# Train + evaluate the categorizer (inputs: ML/data/labeled_data_extended.csv)
python src/train.py
python src/evaluate.py
# Auto-label every new CSV dropped into ML/data/incoming/
python src/auto_label_pipeline.py
# Or keep checking that folder every 30 seconds
python src/auto_label_pipeline.py --watch
# Classic notebooks for the full workflow:
# Notebooks/00_download_dataset → 01_data_filtering → 02_eda → 03_model_training
```

### 3. Backend (FastAPI)
```bash
cd BACKEND
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 5000
```
API docs (Swagger UI) available at `http://localhost:5000/docs`

### 4. Frontend (React)
```bash
cd Frontend
npm install
npm run dev
```
App available at `http://localhost:5173` (from root: `npm run dev:all` runs both)

---

## API Reference

All routes are under the `/api` prefix; backend runs on port 5000 by default.

### Auth — `/api/auth/*`
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Create account (password stored as SHA-256 hash) |
| POST | `/api/auth/login` | Login, returns token + user |
| GET  | `/api/auth/me` | Current user |
| POST | `/api/auth/forgot-password` / `verify-otp` / `reset-password` | Password reset flow (demo stubs) |

### Complaints — `/api/complaints/*`
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/complaints/predict` | Classify one complaint → category / confidence / priority / department |
| POST | `/api/complaints` | Submit + auto-classify + store a complaint |
| GET  | `/api/complaints` | List all complaints |
| PUT  | `/api/complaints/{id}/status` | Update complaint status |

Example `POST /api/complaints/predict`:
```json
Request:  { "text": "Battery drains within 2 hours of full charge" }
Response: { "category": "Battery Issue", "confidence": 0.91,
            "priority": "Medium", "department": "QA Team" }
```

### Dashboard — `/api/dashboard/*`
| Route | Description |
|-------|-------------|
| GET `/api/dashboard/stats` | Total / pending / resolved complaints |
| GET `/api/dashboard/monthly` | Monthly complaint trend for the chart |

> ⚠️ **Transparency note:** the FastAPI backend classifies complaints with a
> keyword/rule-based `mock_predict()` so it runs with zero heavy ML dependencies
> on any machine. The fully-trained ML model (TF-IDF + LinearSVC, 78% acc.) is
> trained and evaluated separately in `ML/` and saved as
> `ML/models/complaint_pipeline.joblib` — wiring it into `/predict` in place of
> the rule classifier is the next integration step.

---

## Model Performance

*Measured on a stratified 80/20 hold-out split of the labeled dataset (2,171 test rows).*

| Metric          | Value  |
|-----------------|--------|
| **Accuracy**    | **78.86%** |
| **Macro-F1**    | **0.7300** |
| Model           | TF-IDF (word 1–2 grams ∪ char 3–5 grams) + LinearSVC |
| Labeled data    | 10,852 reviews (8,681 train / 2,171 test) |

Best classes: Battery Issue (F1 ≈ 0.93), Irrelevant/Unclear (0.82), Packaging (0.79).
Weakest: Wrong Product (0.56), Delivery Issue (0.66) — small sample sizes.

> **Primary metric = Macro-F1**, chosen over accuracy because the labeled set is
> class-imbalanced. Full per-class report + confusion matrix:
> `ML/outputs/model_evaluation.txt`. Reproduce with `python ML/src/evaluate.py`.

**Known accuracy bottlenecks (from the confusion matrix):**
- the *Irrelevant/Unclear* class is the biggest group (~40% of test set) and swallows
  genuine complaints (Defective → Irrelevant: 122 errors) — a labeling + confidence
  threshold fix
- minority classes (Missing Item, Wrong Product, Delivery) lack samples

---

## Dataset

- **Source:** [Amazon Reviews 2023](https://huggingface.co/datasets/McAuley-Lab/Amazon-Reviews-2023) (McAuley Lab)
- **Category used:** Electronics
- **Filtering:** 1★–2★ ratings, verified purchases only, deduplicated
- **Labeled subset:** 10,852 manually labeled reviews across 8 categories (see `ML/data/labeled_data_extended.csv`)

---

## Roadmap / Future Scope

- [ ] Transformer-based classification (BERT fine-tuning)
- [ ] ML-based priority prediction (replacing current rule-based logic)
- [ ] Active learning loop for continuous re-labeling
- [ ] Fake/inconsistent review detection
- [ ] Multi-language support (Hindi/regional complaint text)

---

## Team

| Member | Role |
|--------|------|
| Shivam Prajapati | ML/Data — data pipeline, labeling, model training |
| Vijay Prajapati | Backend — FastAPI, model serving, database |
| Prince Patel | Frontend — React app, analytics dashboard |

---

## License

This project was built for academic purposes as part of a Computer Engineering coursework project at CHARUSAT.
