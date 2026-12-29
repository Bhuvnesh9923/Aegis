FROM python:3.13-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend backend
COPY samples samples
COPY frontend/dist frontend/dist
RUN useradd -m app && mkdir data && chown app data
USER app
ENV CYBERSHIELD_DB=/app/data/cybershield.db
CMD ["uvicorn", "app.main:app", "--app-dir", "backend", "--host", "0.0.0.0", "--port", "8000"]
