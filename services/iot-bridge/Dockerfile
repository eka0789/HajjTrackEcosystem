FROM python:3.11-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8001

# 1 worker WAJIB: setiap worker adalah subscriber MQTT terpisah, lebih dari
# satu worker menyebabkan pesan panic/telemetry diproses ganda di Supabase.
CMD ["gunicorn", "-w", "1", "--threads", "8", "-k", "uvicorn.workers.UvicornWorker", "-b", "0.0.0.0:8001", "main:app"]
