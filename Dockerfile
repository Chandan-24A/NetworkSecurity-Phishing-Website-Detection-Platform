FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY setup.py .
COPY networksecurity/ ./networksecurity/
COPY final_model/ ./final_model/
COPY data_schema/ ./data_schema/
COPY app.py .

RUN pip install --no-cache-dir --no-deps -e .

CMD ["sh", "-c", "uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}"]
