# NetworkSecurity — Phishing Website Detection Platform

An end-to-end **Machine Learning Phishing Detection** platform that classifies websites as **Legitimate** or **Phishing** from 30 URL, SSL/domain, page-behavior, and reputation indicators. It pairs a modular scikit-learn + MLflow training pipeline (`networksecurity/`) with a **FastAPI** inference API (`app.py`) and a **React + Tailwind CSS** web interface (`frontend/`).

---

## About the Project

Phishing sites mimic trusted domains through subtle URL patterns, invalid SSL certificates, hidden iframes, and suspicious redirects. **NetworkSecurity** turns raw phishing indicator datasets into an interactive detection tool:

1. **Offline ML Training Pipeline (`networksecurity/`)**: Ingests data from MongoDB, validates schema and data drift against `data_schema/schema.yaml`, imputes missing values with `KNNImputer`, tunes 5 classifiers via `GridSearchCV`, logs metrics to MLflow, and exports `final_model/preprocessor.pkl` and `final_model/model.pkl`.
2. **REST Inference Backend (`app.py`)**: Serves the trained `NetworkModel` via FastAPI with startup artifact loading, Pydantic input validation, single-sample scoring with prediction confidence, and batch CSV scoring resilient to missing (`NaN`) cells.
3. **Interactive Web UI (`frontend/`)**:
   - **Single Sample Scan (`/`)**: Categorized controls (*Address Bar*, *Domain & SSL*, *Page Behavior*, *Traffic & Reputation*) with dataset-faithful options, search/category filters, bulk group toggles, real CSV sample presets, a sticky analysis panel, confidence meter, and flagged risk indicators.
   - **Batch CSV Scan (`/batch`)**: Drag-and-drop CSV upload, total/legitimate/phishing summary cards, 200-row preview table, and one-click CSV results export.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Machine Learning** | Python, scikit-learn (`KNNImputer`, `GridSearchCV`, ensemble & linear classifiers), pandas, NumPy, MLflow |
| **Backend API** | FastAPI, Uvicorn, Pydantic, PyYAML, python-multipart |
| **Frontend** | React 19, JavaScript, Vite 8, React Router, Tailwind CSS v4, oxlint |
| **Database & Storage** | MongoDB Atlas (`pymongo`, `certifi`), Pickle model artifacts (`final_model/`) |
| **DevOps & Testing** | pytest, httpx, Docker, Docker Compose, GitHub Actions CI |

---

## System Architecture

```mermaid
flowchart LR
    User["User Browser"] -->|HTTP| Frontend["React + Vite Frontend<br/>(http://localhost:5173)"]
    Frontend -->|"REST JSON / Multipart CSV<br/>(VITE_API_URL)"| Backend["FastAPI Backend (app.py)<br/>(http://localhost:8000)"]
    Backend --> Model["NetworkModel<br/>final_model/preprocessor.pkl + model.pkl"]
    Backend -.->|"Feature Column Order"| Schema["data_schema/schema.yaml"]

    subgraph Offline ML Training Pipeline
        CSV["Network_Data/phisingData.csv"] -->|"push_data.py"| Mongo["MongoDB Atlas"]
        Mongo -->|"main.py / TrainingPipeline"| Trainer["ModelTrainer + MLflow"]
        Trainer -->|"Exports Artifacts"| Model
    end
```

---

## Project Structure

```text
NetworkSecurity/
├── .github/
│   └── workflows/
│       └── main.yml                      # GitHub Actions CI (pytest, Docker build, frontend lint/build)
├── data_schema/
│   └── schema.yaml                       # 30 input features + Result target schema
├── final_model/
│   ├── model.pkl                         # Trained best classifier
│   └── preprocessor.pkl                  # Fitted KNNImputer pipeline
├── frontend/                             # React + JavaScript (Vite) web application
│   ├── src/
│   │   ├── components/
│   │   │   ├── BatchUploader.jsx         # Drag-and-drop CSV upload, summary cards, preview table & export
│   │   │   ├── FeatureForm.jsx           # Categorized 30-feature selector, search, presets & bulk controls
│   │   │   └── PredictionCard.jsx        # Sticky analysis panel, verdict, confidence meter & risk flags
│   │   ├── constants/
│   │   │   └── features.js               # 30 feature definitions, valid value domains & CSV presets
│   │   ├── lib/
│   │   │   └── api.js                    # Fetch client for /health, /api/v1/predict, /api/v1/predict-batch
│   │   ├── pages/
│   │   │   ├── SinglePredictPage.jsx     # Single-sample phishing analysis page (/)
│   │   │   └── BatchPredictPage.jsx      # Batch CSV scanning page (/batch)
│   │   ├── App.jsx                       # Navigation shell, live API status indicator & routes
│   │   ├── index.css                     # Tailwind CSS v4 + accessibility helpers
│   │   └── main.jsx
│   ├── .env.example                      # Environment variable template
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── networksecurity/                      # Modular ML training & inference package
│   ├── components/
│   │   ├── data_ingestion.py             # MongoDB extraction & train/test split
│   │   ├── data_validation.py            # Schema validation & KS data-drift report
│   │   ├── data_transformation.py        # KNNImputer pipeline & target mapping (-1 -> 0)
│   │   └── model_trainer.py              # GridSearchCV across 5 classifiers + MLflow tracking
│   ├── constant/training_pipeline/       # Pipeline constants, paths & imputer config
│   ├── entity/                           # Config & artifact dataclasses
│   ├── exception/                        # Custom NetworkSecurityException
│   ├── logging/                          # Timestamped file logging
│   ├── pipeline/training_pipeline.py     # TrainingPipeline orchestrator
│   └── utils/                            # YAML/pickle helpers, metrics & NetworkModel wrapper
├── Network_Data/
│   └── phisingData.csv                   # Dataset (11,055 rows x 31 columns)
├── notebooks/
│   └── EDA.ipynb                         # EDA: missing columns/values, numerical features & correlation
├── tests/
│   └── test_api.py                       # FastAPI integration tests
├── app.py                                # FastAPI server entrypoint
├── main.py                               # Offline ML training entrypoint
├── push_data.py                          # Seeds Network_Data/phisingData.csv into MongoDB
├── test_mongodb.py                       # Verifies MongoDB Atlas connectivity via .env
├── Dockerfile                            # Backend container image
├── .dockerignore
├── docker-compose.yml                    # Local full-stack orchestration (backend + frontend)
├── requirements.txt                      # Python dependencies (ML, FastAPI, tests)
└── setup.py                              # Package setup for networksecurity
```

---

## Getting Started

### Option 1: Clone & Run with Docker

```bash
git clone https://github.com/Chandan-24A/Network_Security.git
cd Network_Security
docker compose up --build
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`)
- **Stop containers**: `docker compose down`

*(To run only the backend container: `docker build -t networksecurity-api .` then `docker run -p 8000:8000 networksecurity-api`.)*

### Option 2: Run Locally (Without Docker)

#### 1. Backend Setup
Requires Python `3.11` / `3.12`:

```bash
git clone https://github.com/Chandan-24A/Network_Security.git
cd Network_Security

python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux:        source .venv/bin/activate

pip install -r requirements.txt
pip install -e . --no-deps
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

#### 2. Frontend Setup
Requires Node.js `>= 20.19` or `22+`:

```bash
cd frontend
cp .env.example .env    # Sets VITE_API_URL=http://localhost:8000
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Dataset & ML Pipeline Overview

- **Dataset (`Network_Data/phisingData.csv`)**: `11,055` samples with `30` integer features and `1` target (`Result`).
  - Class balance: `6,157` Legitimate (`55.69%`) vs `4,898` Phishing (`44.31%`).
  - Feature encoding: `21` binary features (`[-1, 1]`), `8` tri-state features (`[-1, 0, 1]`), and `Redirect` (`[0, 1]`).
  - Strongest correlations with `Result` (verified in `notebooks/EDA.ipynb`): `SSLfinal_State` (`r = 0.7147`) and `URL_of_Anchor` (`r = 0.6929`).
- **Target Convention**: Raw CSV encodes `-1` (Phishing) and `1` (Legitimate). `DataTransformation` maps `-1 -> 0`, so the served model outputs `0` (Phishing) or `1` (Legitimate).
- **Models Evaluated**: `Random Forest`, `Decision Tree`, `Gradient Boosting`, `Logistic Regression`, and `AdaBoost` via `GridSearchCV`, tracked in MLflow (`f1_score`, `precision_score`, `recall_score`).

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Returns `{"status": "ok", "model_loaded": true}` once artifacts are loaded |
| `POST` | `/api/v1/predict` | Accepts JSON with all 30 `Literal[-1, 0, 1]` features; returns `prediction`, `is_legitimate`, and `confidence` |
| `POST` | `/api/v1/predict-batch` | Accepts a `.csv` multipart file upload; returns `total_rows`, `positive_count`, `negative_count`, and up to 200 `rows` |

Example `/api/v1/predict` response:

```json
{
  "prediction": 1,
  "is_legitimate": true,
  "confidence": 0.9921875
}
```

---

## Offline Retraining & MongoDB Utilities

If you want to retrain the model using MongoDB Atlas (`MONGODB_URI` in root `.env`):

1. **Verify MongoDB connection**:
   ```bash
   python test_mongodb.py
   ```
2. **Seed dataset into MongoDB** *(optional)*:
   ```bash
   python push_data.py
   ```
3. **Run training pipeline** (updates `final_model/preprocessor.pkl` and `final_model/model.pkl`):
   ```bash
   python main.py
   ```
4. **Explore EDA**: Open `notebooks/EDA.ipynb` to inspect schema validation, numerical features, and correlations.

---

## Testing & CI

- **Backend integration tests** (`/health`, `/api/v1/predict`, `/api/v1/predict-batch`, and `NaN` CSV handling):
  ```bash
  pytest tests/ -v
  ```
- **Frontend lint & production build**:
  ```bash
  cd frontend
  npm run lint
  npm run build
  ```
- **GitHub Actions CI**: `.github/workflows/main.yml` automatically runs `pytest tests/`, `docker build -t networksecurity-api .`, `npm run lint`, and `npm run build` on pushes and pull requests to `main`.
