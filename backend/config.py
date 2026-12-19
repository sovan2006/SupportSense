import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL_FILE = ROOT / "SupportSense_best_model.keras"
DATASET_FILE = ROOT / "Bitext_Sample_Customer_Support_Training_Dataset_27K_responses-v11.csv"


def limit(name: str, default: int, maximum: int) -> int:
    value = int(os.getenv(name, str(default)))
    if not 1 <= value <= maximum:
        raise ValueError(f"{name} must be between 1 and {maximum}")
    return value


MAX_QUERY_LENGTH = limit("SUPPORTSENSE_MAX_QUERY_LENGTH", 2000, 10000)
MAX_BATCH_SIZE = limit("SUPPORTSENSE_MAX_BATCH_SIZE", 16, 64)
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "SUPPORTSENSE_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]
