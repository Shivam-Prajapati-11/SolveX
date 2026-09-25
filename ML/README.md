# ML Folder Guide

This project uses a **classic machine-learning** complaint classifier: shared
text preprocessing + word/character TF-IDF + LinearSVC. It does not require a
deep-learning model.

## Normal workflow

1. Download source reviews with `Notebooks/00_download_dataset.ipynb`.
2. Filter them with `Notebooks/01_data_filtering.ipynb`.
3. Put a new raw CSV in `data/incoming/` and run
   `python src/auto_label_pipeline.py`.
4. Review rows marked `Needs Manual Review` in `data/auto_labeled/`.
5. Keep the verified Phase 1 labels in `data/labeled_complaints_phase1.csv`.
6. Run `python src/train.py`, then `python src/evaluate.py`.

## What each folder contains

| Folder | Purpose |
| --- | --- |
| `data/raw/` | Original downloaded source dataset. |
| `data/incoming/` | New raw CSV files awaiting the automated pipeline. |
| `data/auto_labeled/` | Generated predictions and review summaries. |
| `data/labeled_complaints_phase1.csv` | Phase 1 labels used to train the 22-category model. |
| `models/` | Active classic-model pipeline and label encoder. |
| `outputs/` | Evaluation reports and EDA visualisations. |
| `Notebooks/` | Downloading, filtering, EDA, and training walkthroughs. |
| `src/` | Runnable pipeline, training, evaluation, and preprocessing code. |
| `deep_learning/` | Optional BERT model, checkpoints, scripts, and BERT evaluation output. |
