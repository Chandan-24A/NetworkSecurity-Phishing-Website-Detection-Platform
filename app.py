from contextlib import asynccontextmanager
import io
import json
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
    "http://localhost:5173",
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
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file")

    raw = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(raw))
    except (pd.errors.EmptyDataError, pd.errors.ParserError, UnicodeDecodeError) as exc:
        raise HTTPException(status_code=400, detail=f"Invalid CSV file: {exc}") from exc

    if df.empty:
        raise HTTPException(status_code=400, detail="Uploaded CSV contains no rows")

    feature_cols = ml_context["feature_columns"]
    missing = [c for c in feature_cols if c not in df.columns]
    if missing:
        raise HTTPException(status_code=422, detail=f"Missing columns: {missing}")

    feature_df = df[feature_cols].apply(pd.to_numeric, errors="coerce")
    preds = ml_context["network_model"].predict(feature_df)
    df["predicted_result"] = [int(p) for p in preds]

    # Convert NaN / Inf / numpy scalars to JSON-compliant primitives
    rows = json.loads(df.head(200).to_json(orient="records"))
    return {
        "total_rows": len(df),
        "positive_count": int((df["predicted_result"] == 1).sum()),
        "negative_count": int((df["predicted_result"] == 0).sum()),
        "rows": rows,
    }
