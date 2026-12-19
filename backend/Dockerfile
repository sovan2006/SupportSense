FROM python:3.11-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    CUDA_VISIBLE_DEVICES=-1 \
    TF_NUM_INTRAOP_THREADS=2 \
    TF_NUM_INTEROP_THREADS=2
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt \
    && useradd --system --no-create-home supportsense
COPY backend/ backend/
COPY SupportSense_best_model.keras SupportSense_tokenizer.pkl SupportSense_label_encoder.pkl SupportSense_config.pkl ./
COPY Bitext_Sample_Customer_Support_Training_Dataset_27K_responses-v11.csv ./
USER supportsense
EXPOSE 8000
CMD ["sh", "-c", "exec python -m uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log"]
