# NetworkSecurity — Full-Stack ML Phishing Detection Guide

This repository contains an end-to-end **Machine Learning Phishing Detection** pipeline (`networksecurity/`) with pre-trained artifacts (`final_model/model.pkl` and `final_model/preprocessor.pkl`).

This document provides the **target folder structure, architecture, step-by-step conversion plan, and deployment instructions** to turn this ML project into a full-stack web application using:
- **Backend**: FastAPI (Python) serving `NetworkModel`
- **Frontend**: Next.js + TypeScript + Tailwind CSS
- **Containerization**: Docker & Docker Compose
- **CI/CD**: GitHub Actions (`.github/workflows/main.yml`)
- **Cloud Hosting**: **Render** (Dockerized FastAPI backend) + **Vercel** (Next.js frontend)

---

## 1. Current ML Project Baseline

What already exists in this repository:
- `networksecurity/` — Modular ML package:
  - `components/` — `DataIngestion` (MongoDB), `DataValidation` (`data_schema/schema.yaml`), `DataTransformation` (`KNNImputer`, converts `-1` target to `0`), `ModelTrainer` (GridSearchCV + MLflow)
  - `pipeline/training_pipeline.py` — `TrainingPipeline.run_pipeline()`
  - `utils/ml_utils/model/estimator.py` — `NetworkModel(preprocessor, model).predict(x)`
  - `utils/main_utils/utlis.py` — `load_object`, `save_object`, `read_yaml_file`
- `final_model/` — Saved inference artifacts (`model.pkl`, `preprocessor.pkl`)
- `data_schema/schema.yaml` — Schema defining all 30 input features + `Result` target column
- `Network_Data/phisingData.csv` — Raw phishing dataset (11,055 rows)
- `main.py` — Runs the ML training pipeline locally
- `push_data.py` — Seeds `Network_Data/phisingData.csv` into MongoDB (`MONGODB_URI`)
- `requirements.txt` — Includes ML dependencies plus `fastapi`, `uvicorn`, and `python-multipart`

---

## 2. Target Full-Stack Folder Structure

Keep `networksecurity/`, `final_model/`, and `data_schema/` at the repository root so existing relative paths remain intact, add the FastAPI layer and Docker files at root, and place the Next.js app inside `frontend/`:

```text
NetworkSecurity/
├── .github/
│   └── workflows/
│       └── main.yml                  # CI/CD: tests, builds, and deploy hooks
├── data_schema/
│   └── schema.yaml                   # 30 input features + Result schema
├── final_model/
│   ├── model.pkl                     # Trained sklearn classifier
│   └── preprocessor.pkl              # Fitted KNNImputer pipeline
├── networksecurity/                  # Existing ML training & estimator package
│   ├── components/
│   ├── constant/
│   ├── entity/
│   ├── exception/
│   ├── logging/
│   ├── pipeline/
│   └── utils/
├── Network_Data/
│   └── phisingData.csv
├── tests/                            # Pytest unit & API integration tests
│   └── test_api.py
├── frontend/                         # Next.js (App Router) + TypeScript app
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx              # Single-sample prediction UI
│   │   │   └── batch/
│   │   │       └── page.tsx          # Batch CSV upload & results table
│   │   ├── components/
│   │   │   ├── FeatureForm.tsx
│   │   │   ├── PredictionCard.tsx
│   │   │   └── BatchUploader.tsx
│   │   ├── lib/
│   │   │   └── api.ts                # Typed fetch wrapper for FastAPI
│   │   └── types/
│   │       └── phishing.ts           # TS interfaces matching schema.yaml
│   ├── .env.local.example
│   ├── next.config.ts
│   ├── package.json
│   └── tsconfig.json
├── app.py                            # FastAPI entrypoint (inference + health)
├── main.py                           # Offline ML training entrypoint
├── push_data.py                      # MongoDB data loader
├── Dockerfile                        # Production backend container (renamed from DockerFile)
├── .dockerignore                     # Excludes venv/, Artifacts/, mlruns/, frontend/
├── docker-compose.yml                # Local full-stack orchestration
├── requirements.txt                  # Full Python dependencies
├── requirements-api.txt              # Slim inference-only dependencies (recommended for Docker)
├── setup.py
└── README.md
```

---

## 3. System Architecture

### Runtime & Deployment Architecture

```mermaid
flowchart LR
    User["User Browser"] -->|HTTPS| Vercel["Vercel<br/>Next.js + TypeScript Frontend"]
    Vercel -->|"REST JSON / Multipart CSV<br/>(NEXT_PUBLIC_API_URL)"| Render["Render Web Service<br/>Dockerized FastAPI (app.py)"]
    Render --> Model["NetworkModel<br/>final_model/preprocessor.pkl + model.pkl"]
    Render -.->|"Optional Schema Check"| Schema["data_schema/schema.yaml"]

    subgraph Offline Training Pipeline
        CSV["Network_Data/phisingData.csv"] -->|"push_data.py"| Mongo["MongoDB Atlas"]
        Mongo -->|"main.py / TrainingPipeline"| Trainer["ModelTrainer + MLflow"]
        Trainer -->|"Saves Artifacts"| Model
    end
```

### CI/CD Architecture

```mermaid
flowchart TD
    PR["Push / Pull Request to GitHub"] --> CI_BE["Backend CI<br/>pytest + docker build"]
    PR --> CI_FE["Frontend CI<br/>lint + tsc --noEmit + next build"]
    CI_BE --> Gate{"Branch == main<br/>& All Checks Pass?"}
    CI_FE --> Gate
    Gate -->|Yes| DeployBE["Trigger Render Deploy Hook"]
    Gate -->|Yes| DeployFE["Deploy frontend/ to Vercel"]
```

### Key Design Decisions
1. **Load ML artifacts once on startup**: Load `final_model/preprocessor.pkl` and `final_model/model.pkl` inside FastAPI `lifespan` and wrap them with `NetworkModel` from `networksecurity/utils/ml_utils/model/estimator.py`.
2. **Keep training offline / decoupled**: `TrainingPipeline.run_pipeline()` connects to MongoDB and runs `GridSearchCV` across 5 classifiers—too slow for synchronous HTTP requests on Render. Run `main.py` offline or via a scheduled/background worker, commit or upload updated `final_model/*.pkl`, and redeploy.
3. **Exact feature naming**: Preserve exact column names from `data_schema/schema.yaml` (including `Shortining_Service`, `Domain_registeration_length`, and `popUpWidnow`) across Pydantic schemas and TypeScript interfaces so `DataFrame` columns match the fitted `KNNImputer`.
4. **Slim API container**: Split inference packages into `requirements-api.txt` so the Render Docker image does not pull `mlflow`, `dagshub`, or `pymongo` unless needed.

---

## 4. Step-by-Step Implementation Guide

### Step 1: Create the FastAPI Backend (`app.py`)

1. **Activate your virtual environment and verify dependencies**:
   ```powershell
   # Windows PowerShell
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt pytest httpx
   ```

2. **Create `requirements-api.txt`** (lean dependencies for Docker/Render so inference doesn't install `mlflow` or `pymongo`):
   ```txt
   python-dotenv
   pandas
   numpy
   scikit-learn
   pyaml
   fastapi
   uvicorn[standard]
   python-multipart
   ```

3. **Create `app.py` at the project root**:
   ```python
   from contextlib import asynccontextmanager
   import io
   import os
   from typing import Literal

   import pandas as pd
   from fastapi import FastAPI, File, HTTPException, UploadFile
   from fastapi.middleware.cors import CORSMiddleware
   from pydantic import BaseModel

   from networksecurity.constant.training_pipeline import SCHEMA_FILE_PATH, TARGET_COLUMN
   from networksecurity.utils.main_utils.utlis import load_object, read_yaml_file
   from networksecurity.utils.ml_utils.model.estimator import NetworkModel

   ml_context: dict = {}


   @asynccontextmanager
   async def lifespan(app: FastAPI):
       preprocessor = load_object("final_model/preprocessor.pkl")
       model = load_object("final_model/model.pkl")
       ml_context["network_model"] = NetworkModel(preprocessor=preprocessor, model=model)
       schema = read_yaml_file(SCHEMA_FILE_PATH)
       ml_context["feature_columns"] = [
           col for col in schema["numerical_columns"] if col != TARGET_COLUMN
       ]
       yield
       ml_context.clear()


   app = FastAPI(title="NetworkSecurity Phishing Detection API", lifespan=lifespan)

   allowed_origins = [
       "http://localhost:3000",
       os.getenv("FRONTEND_URL", ""),
   ]
   app.add_middleware(
       CORSMiddleware,
       allow_origins=[o for o in allowed_origins if o],
       allow_credentials=True,
       allow_methods=["*"],
       allow_headers=["*"],
   )

   TriState = Literal[-1, 0, 1]


   class PhishingFeatures(BaseModel):
       having_IP_Address: TriState
       URL_Length: TriState
       Shortining_Service: TriState
       having_At_Symbol: TriState
       double_slash_redirecting: TriState
       Prefix_Suffix: TriState
       having_Sub_Domain: TriState
       SSLfinal_State: TriState
       Domain_registeration_length: TriState
       Favicon: TriState
       port: TriState
       HTTPS_token: TriState
       Request_URL: TriState
       URL_of_Anchor: TriState
       Links_in_tags: TriState
       SFH: TriState
       Submitting_to_email: TriState
       Abnormal_URL: TriState
       Redirect: TriState
       on_mouseover: TriState
       RightClick: TriState
       popUpWidnow: TriState
       Iframe: TriState
       age_of_domain: TriState
       DNSRecord: TriState
       web_traffic: TriState
       Page_Rank: TriState
       Google_Index: TriState
       Links_pointing_to_page: TriState
       Statistical_report: TriState


   @app.get("/health")
   def health():
       return {"status": "ok", "model_loaded": "network_model" in ml_context}


   @app.post("/api/v1/predict")
   def predict_single(payload: PhishingFeatures):
       df = pd.DataFrame([payload.model_dump()])[ml_context["feature_columns"]]
       network_model: NetworkModel = ml_context["network_model"]
       pred = int(network_model.predict(df)[0])

       confidence = None
       if hasattr(network_model.model, "predict_proba"):
           x_transformed = network_model.preprocessor.transform(df)
           confidence = float(max(network_model.model.predict_proba(x_transformed)[0]))

       return {
           "prediction": pred,
           "is_legitimate": pred == 1,
           "confidence": confidence,
       }


   @app.post("/api/v1/predict-batch")
   async def predict_batch(file: UploadFile = File(...)):
       if not file.filename or not file.filename.endswith(".csv"):
           raise HTTPException(status_code=400, detail="Please upload a .csv file")

       raw = await file.read()
       df = pd.read_csv(io.BytesIO(raw))
       feature_cols = ml_context["feature_columns"]
       missing = [c for c in feature_cols if c not in df.columns]
       if missing:
           raise HTTPException(status_code=422, detail=f"Missing columns: {missing}")

       preds = ml_context["network_model"].predict(df[feature_cols])
       df["predicted_result"] = [int(p) for p in preds]
       return {
           "total_rows": len(df),
           "positive_count": int((df["predicted_result"] == 1).sum()),
           "negative_count": int((df["predicted_result"] == 0).sum()),
           "rows": df.head(200).to_dict(orient="records"),
       }
   ```

4. **Create `tests/test_api.py`**:
   ```python
   from fastapi.testclient import TestClient
   from app import app


   def test_health():
       with TestClient(app) as client:
           res = client.get("/health")
           assert res.status_code == 200
           assert res.json() == {"status": "ok", "model_loaded": True}


   def test_predict_single():
       payload = {
           "having_IP_Address": -1, "URL_Length": 1, "Shortining_Service": 1,
           "having_At_Symbol": 1, "double_slash_redirecting": -1, "Prefix_Suffix": -1,
           "having_Sub_Domain": -1, "SSLfinal_State": -1, "Domain_registeration_length": -1,
           "Favicon": 1, "port": 1, "HTTPS_token": -1, "Request_URL": 1,
           "URL_of_Anchor": -1, "Links_in_tags": 1, "SFH": -1,
           "Submitting_to_email": -1, "Abnormal_URL": -1, "Redirect": 0,
           "on_mouseover": 1, "RightClick": 1, "popUpWidnow": 1, "Iframe": 1,
           "age_of_domain": -1, "DNSRecord": -1, "web_traffic": -1,
           "Page_Rank": -1, "Google_Index": 1, "Links_pointing_to_page": 1,
           "Statistical_report": -1,
       }
       with TestClient(app) as client:
           res = client.post("/api/v1/predict", json=payload)
           assert res.status_code == 200
           body = res.json()
           assert body["prediction"] in (0, 1)
           assert isinstance(body["is_legitimate"], bool)
   ```

5. **Run & test the backend locally**:
   ```bash
   pytest tests/
   uvicorn app:app --reload --host 0.0.0.0 --port 8000
   # Interactive Swagger docs: http://localhost:8000/docs
   ```

---

### Step 2: Create the Next.js + TypeScript Frontend (`frontend/`)

1. **Scaffold the Next.js app**:
   ```bash
   npx create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir
   ```

2. **Configure environment variables**:
   Create `frontend/.env.local` (and `frontend/.env.local.example`):
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```

3. **Create strict TypeScript types (`frontend/src/types/phishing.ts`)**:
   ```typescript
   export type TriState = -1 | 0 | 1;

   export interface PhishingFeatures {
     having_IP_Address: TriState;
     URL_Length: TriState;
     Shortining_Service: TriState;
     having_At_Symbol: TriState;
     double_slash_redirecting: TriState;
     Prefix_Suffix: TriState;
     having_Sub_Domain: TriState;
     SSLfinal_State: TriState;
     Domain_registeration_length: TriState;
     Favicon: TriState;
     port: TriState;
     HTTPS_token: TriState;
     Request_URL: TriState;
     URL_of_Anchor: TriState;
     Links_in_tags: TriState;
     SFH: TriState;
     Submitting_to_email: TriState;
     Abnormal_URL: TriState;
     Redirect: TriState;
     on_mouseover: TriState;
     RightClick: TriState;
     popUpWidnow: TriState;
     Iframe: TriState;
     age_of_domain: TriState;
     DNSRecord: TriState;
     web_traffic: TriState;
     Page_Rank: TriState;
     Google_Index: TriState;
     Links_pointing_to_page: TriState;
     Statistical_report: TriState;
   }

   export interface PredictionResponse {
     prediction: number;
     is_legitimate: boolean;
     confidence: number | null;
   }

   export interface BatchPredictionResponse {
     total_rows: number;
     positive_count: number;
     negative_count: number;
     rows: Array<Record<string, number>>;
   }
   ```

4. **Create the typed API client (`frontend/src/lib/api.ts`)**:
   ```typescript
   import type {
     BatchPredictionResponse,
     PhishingFeatures,
     PredictionResponse,
   } from "@/types/phishing";

   const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

   export async function predictSingle(
     payload: PhishingFeatures
   ): Promise<PredictionResponse> {
     const res = await fetch(`${API_URL}/api/v1/predict`, {
       method: "POST",
       headers: { "Content-Type": "application/json" },
       body: JSON.stringify(payload),
     });
     if (!res.ok) {
       throw new Error(`Prediction failed (${res.status}): ${await res.text()}`);
     }
     return res.json();
   }

   export async function predictBatch(
     file: File
   ): Promise<BatchPredictionResponse> {
     const formData = new FormData();
     formData.append("file", file);
     const res = await fetch(`${API_URL}/api/v1/predict-batch`, {
       method: "POST",
       body: formData,
     });
     if (!res.ok) {
       throw new Error(`Batch prediction failed (${res.status}): ${await res.text()}`);
     }
     return res.json();
   }
   ```

5. **Build the UI pages**:
   - **Single Prediction Page (`src/app/page.tsx`)**:
     - Group the 30 inputs into 4 logical sections: *Address Bar*, *Domain & SSL*, *Page Behavior*, and *Traffic & Reputation*.
     - Use `-1 / 0 / 1` segmented buttons per feature.
     - Add **"Load Legitimate Sample"** and **"Load Phishing Sample"** presets (values taken from `Network_Data/phisingData.csv`).
     - Display result badge + confidence score from FastAPI.
   - **Batch CSV Page (`src/app/batch/page.tsx`)**:
     - Drag-and-drop CSV upload (`phisingData.csv` format).
     - Summary cards (total scanned, legitimate count, phishing count).
     - Preview table + **"Download Results CSV"** button.

6. **Run the frontend locally**:
   ```bash
   cd frontend
   npm run dev
   # App runs at http://localhost:3000
   ```

---

### Step 3: Containerize with Docker & Docker Compose

1. **Rename `DockerFile` to `Dockerfile`** (Linux/Render expects standard `Dockerfile` casing).

2. **`Dockerfile` (Backend production image)**:
   ```dockerfile
   FROM python:3.11-slim

   WORKDIR /app

   ENV PYTHONDONTWRITEBYTECODE=1 \
       PYTHONUNBUFFERED=1 \
       PYTHONPATH=/app

   COPY requirements-api.txt .
   RUN pip install --no-cache-dir -r requirements-api.txt

   COPY setup.py .
   COPY networksecurity/ ./networksecurity/
   COPY final_model/ ./final_model/
   COPY data_schema/ ./data_schema/
   COPY app.py .

   RUN pip install --no-cache-dir --no-deps -e .

   # Render injects $PORT; defaults to 8000 locally
   CMD ["sh", "-c", "uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}"]
   ```

3. **`.dockerignore`**:
   ```text
   venv/
   .venv/
   __pycache__/
   *.pyc
   Artifacts/
   logs/
   mlruns/
   mlflow.db
   notebooks/
   frontend/
   .git/
   .env
   ```

4. **`docker-compose.yml` (Local full-stack dev)**:
   ```yaml
   services:
     backend:
       build: .
       ports:
         - "8000:8000"
       environment:
         - FRONTEND_URL=http://localhost:3000
         - PORT=8000

     frontend:
       image: node:20-alpine
       working_dir: /app
       volumes:
         - ./frontend:/app
         - /app/node_modules
       ports:
         - "3000:3000"
       environment:
         - NEXT_PUBLIC_API_URL=http://localhost:8000
       command: sh -c "npm install && npm run dev"
       depends_on:
         - backend
   ```

   Test locally with Docker:
   ```bash
   docker compose up --build
   ```

---

### Step 4: Deploy to Cloud (Render + Vercel)

#### A. Deploy Backend to Render
1. Push your repository to GitHub.
2. In Render Dashboard: **New + -> Web Service -> Connect GitHub Repo**.
3. Configure service settings:
   - **Runtime**: `Docker`
   - **Dockerfile Path**: `./Dockerfile`
   - **Health Check Path**: `/health`
4. Add **Environment Variables** in Render:
   - `FRONTEND_URL` = `https://<your-project>.vercel.app`
   - `MONGODB_URI` = *(only required if running data ingestion/training jobs)*
5. Disable Render's automatic deploy on every push if you want GitHub Actions to deploy only after CI passes, and copy the **Deploy Hook URL** (`Settings -> Deploy Hook`).

> **Note on Render Free Tier**: Services spin down after inactivity (~30–50s cold start on the first request), and the container filesystem is ephemeral across restarts (baked-in `final_model/*.pkl` files persist across restarts, runtime writes do not).

#### B. Deploy Frontend to Vercel
1. In Vercel Dashboard: **Add New -> Project -> Import GitHub Repo**.
2. Set **Root Directory** to `frontend`.
3. Keep Framework Preset as **Next.js** (Vercel handles Next.js builds natively without Docker).
4. Add **Environment Variables**:
   - `NEXT_PUBLIC_API_URL` = `https://<your-render-service>.onrender.com`
5. Deploy, then copy the live Vercel domain back into Render's `FRONTEND_URL` environment variable so CORS allows production requests.

---

### Step 5: Configure CI/CD with GitHub Actions (`.github/workflows/main.yml`)

Populate `.github/workflows/main.yml` to run backend tests, Docker build checks, TypeScript/ESLint/Next.js build checks, and production deployments on `main`:

```yaml
name: Full-Stack CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  backend-ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - name: Install backend dependencies
        run: pip install -r requirements-api.txt pytest httpx
      - name: Run backend tests
        run: pytest tests/
      - name: Test Docker image build
        run: docker build -t networksecurity-api .

  frontend-ci:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npx tsc --noEmit
      - run: npm run build
        env:
          NEXT_PUBLIC_API_URL: ${{ secrets.NEXT_PUBLIC_API_URL }}

  deploy-backend:
    needs: [backend-ci, frontend-ci]
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Render Deploy Hook
        run: curl -fsS -X POST "${{ secrets.RENDER_DEPLOY_HOOK_URL }}"

  deploy-frontend:
    needs: [backend-ci, frontend-ci]
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Vercel CLI
        run: npm install --global vercel@latest
      - name: Pull Vercel Environment Information
        run: vercel pull --yes --environment=production --token=${{ secrets.VERCEL_TOKEN }}
        working-directory: frontend
      - name: Build Project Artifacts
        run: vercel build --prod --token=${{ secrets.VERCEL_TOKEN }}
        working-directory: frontend
      - name: Deploy Project Artifacts to Vercel
        run: vercel deploy --prebuilt --prod --token=${{ secrets.VERCEL_TOKEN }}
        working-directory: frontend
```

#### Required GitHub Repository Secrets
Add these under **GitHub Repo -> Settings -> Secrets and variables -> Actions**:
- `NEXT_PUBLIC_API_URL` — Your live Render FastAPI URL (e.g., `https://networksecurity-api.onrender.com`)
- `RENDER_DEPLOY_HOOK_URL` — Render Deploy Hook URL
- `VERCEL_TOKEN` — Vercel Personal Access Token
- `VERCEL_ORG_ID` — From Vercel Project Settings (or `.vercel/project.json` after `vercel link`)
- `VERCEL_PROJECT_ID` — From Vercel Project Settings

*(If you prefer Vercel's native Git integration instead of the `deploy-frontend` job, remove `deploy-frontend` from `main.yml` and enable Vercel's deployment checks so Vercel waits for `backend-ci` and `frontend-ci` before publishing.)*

---

## 5. Offline ML Retraining Workflow

Whenever you retrain the model with updated data:

1. Set `MONGODB_URI` in `.env` at the project root.
2. *(Optional)* Seed MongoDB from CSV:
   ```bash
   python push_data.py
   ```
3. Run the training pipeline to regenerate `final_model/model.pkl` and `final_model/preprocessor.pkl`:
   ```bash
   python main.py
   ```
4. Commit the updated `final_model/` artifacts and push to `main`—GitHub Actions will test the new model inside FastAPI and redeploy Render automatically.

---

## 6. Local Verification Checklist

Before pushing to GitHub, verify every layer locally:
1. **Backend tests**: `pytest tests/`
2. **Backend container**: `docker build -t networksecurity-api .` then `docker run -p 8000:8000 networksecurity-api` and check `http://localhost:8000/health`
3. **Frontend checks**: Inside `frontend/`, run `npm run lint`, `npx tsc --noEmit`, and `npm run build`
4. **End-to-end integration**: `docker compose up --build`, open `http://localhost:3000`, submit a single prediction and a CSV batch from `Network_Data/phisingData.csv` (drop or ignore the `Result` column), and verify predictions match `NetworkModel`.
