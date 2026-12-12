FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY learning ./learning

RUN mkdir -p /data && useradd --create-home --shell /bin/bash appuser && chown -R appuser:appuser /app /data
USER appuser

ENV CODYSSEY_LEARNING_DB=/data/learning.sqlite3

EXPOSE 8006

CMD ["sh", "-c", "uvicorn learning.main:app --host 0.0.0.0 --port ${PORT:-8006}"]
