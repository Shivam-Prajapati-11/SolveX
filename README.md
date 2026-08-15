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
Filter (1★/2★, verified purchase, dedupe)
        │
        ▼
Manual Labeling (5k–10k reviews)
        │
        ▼
Preprocessing + TF-IDF
        │
        ▼
Model Training (Logistic Regression / Linear SVM)
        │
        ▼
FastAPI Backend  ──────►  React Frontend + Dashboard
   (/predict, /stats)         (submit + visualize)
```

## Tech Stack

| Layer          | Tools |
|----------------|-------|
| Data & ML      | Python, pandas, scikit-learn, TF-IDF, NLTK/spaCy |
| Backend        | FastAPI, Pydantic, SQLite/PostgreSQL, joblib |
| Frontend       | React (Vite), Recharts/Chart.js, Axios |
| Dataset        | [Amazon Reviews 2023 — Electronics (McAuley Lab, Hugging Face)](https://huggingface.co/datasets/McAuley-Lab/Amazon-Reviews-2023) |

---

## Project Structure

```
complaint-categorizer/
│
├── ml/                     # Data pipeline, EDA, model training
│   ├── data/               # raw + filtered + labeled datasets
│   ├── notebooks/          # 01_data_filtering, 02_eda, 03_model_training
│   ├── src/                # preprocessing.py, train.py, evaluate.py
│   ├── models/              # saved model pipeline + label encoder
│   └── labeling_guidelines.md
│
├── backend/                # FastAPI service
│   └── app/
│       ├── routers/        # /predict, /stats
│       ├── schemas/        # request/response validation
│       ├── services/       # model loading, preprocessing (mirrors ml/src)
│       └── db/
│
├── frontend/                # React dashboard
│   └── src/
│       ├── components/      # ComplaintForm, ResultCard, DashboardChart
│       ├── pages/            # SubmitPage, DashboardPage
│       └── api/
│
└── docs/                    # Report, diagrams, presentation, viva prep
```

> ⚠️ **Note on `ml/src/preprocessing.py`**: this function is copied *exactly* into `backend/app/services/preprocessing.py`. Any change to one must be mirrored in the other, or model accuracy will silently degrade between training and serving.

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
cd ml
pip install -r requirements.txt
# Run notebooks in order:
# 01_data_filtering.ipynb → 02_eda.ipynb → 03_model_training.ipynb
```

### 3. Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```
API docs available at `http://localhost:8000/docs`

### 4. Frontend (React)
```bash
cd frontend
npm install
npm run dev
```
App available at `http://localhost:5173`

---

## API Reference

### `POST /predict`
Classify a single complaint.

**Request**
```json
{ "review_text": "Battery drains within 2 hours of full charge" }
```

**Response**
```json
{
  "category": "Battery Issue",
  "confidence": 0.91,
  "priority": "High",
  "department": "QA Team"
}
```

### `POST /predict/batch`
Same as above, accepts a list of review texts.

### `GET /stats`
Returns aggregate complaint counts by category, priority, and department for the dashboard.

---

## Model Performance

| Model                | Accuracy | Macro-F1 |
|-----------------------|----------|----------|
| Multinomial Naive Bayes | —      | —        |
| Logistic Regression     | —      | —        |
| Linear SVM               | —      | —        |
| Random Forest             | —      | —        |

*(Filled in after Week 3 evaluation — see `ml/models/model_comparison.md`)*

**Primary metric:** Macro-F1, chosen over accuracy due to class imbalance in the labeled dataset.

---

## Dataset

- **Source:** [Amazon Reviews 2023](https://huggingface.co/datasets/McAuley-Lab/Amazon-Reviews-2023) (McAuley Lab)
- **Category used:** Electronics
- **Filtering:** 1★–2★ ratings, verified purchases only, deduplicated
- **Labeled subset:** 5,000–10,000 manually labeled reviews across 8 categories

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
