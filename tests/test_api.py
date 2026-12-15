import io
from fastapi.testclient import TestClient
from app import app

SAMPLE_PAYLOAD = {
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


def test_health():
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        assert res.json() == {"status": "ok", "model_loaded": True}


def test_predict_single():
    with TestClient(app) as client:
        res = client.post("/api/v1/predict", json=SAMPLE_PAYLOAD)
        assert res.status_code == 200
        body = res.json()
        assert body["prediction"] in (0, 1)
        assert isinstance(body["is_legitimate"], bool)


def test_predict_batch():
    headers = ",".join(SAMPLE_PAYLOAD.keys())
    values = ",".join(str(v) for v in SAMPLE_PAYLOAD.values())
    csv_bytes = f"{headers}\n{values}\n".encode("utf-8")

    with TestClient(app) as client:
        res = client.post(
            "/api/v1/predict-batch",
            files={"file": ("sample.csv", io.BytesIO(csv_bytes), "text/csv")},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["total_rows"] == 1
        assert body["positive_count"] + body["negative_count"] == 1
        assert len(body["rows"]) == 1
        assert body["rows"][0]["predicted_result"] in (0, 1)


def test_predict_batch_with_nan_values():
    payload_with_nan = dict(SAMPLE_PAYLOAD)
    headers = ",".join([*payload_with_nan.keys(), "extra_note"])
    values = ",".join(
        ["" if k == "having_IP_Address" else str(v) for k, v in payload_with_nan.items()]
        + [""]
    )
    csv_bytes = f"{headers}\n{values}\n".encode("utf-8")

    with TestClient(app) as client:
        res = client.post(
            "/api/v1/predict-batch",
            files={"file": ("missing_vals.csv", io.BytesIO(csv_bytes), "text/csv")},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["total_rows"] == 1
        assert body["rows"][0]["having_IP_Address"] is None
        assert body["rows"][0]["extra_note"] is None
        assert body["rows"][0]["predicted_result"] in (0, 1)
