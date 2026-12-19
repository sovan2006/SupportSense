import csv
import io
import logging
from contextlib import asynccontextmanager
from itertools import chain
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from starlette.concurrency import run_in_threadpool

from .config import CORS_ORIGINS, DATASET_FILE, MAX_QUERY_LENGTH, MAX_BATCH_SIZE
from .schemas import BatchRequest, Prediction, PredictionRequest
from .services.dataset import FIELDS, dataset, matching_rows
from .services.inference import BusyError, Inference

log = logging.getLogger("supportsense")


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.inference = None
    try:
        app.state.inference = await run_in_threadpool(Inference)
    except Exception as exc:
        log.error("SupportSense model startup failed (%s)", type(exc).__name__)
    yield


app = FastAPI(title="SupportSense AI API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware, allow_origins=CORS_ORIGINS, allow_methods=["GET", "POST"], allow_headers=["Content-Type"],
)


@app.exception_handler(HTTPException)
async def http_error(_: Request, exc: HTTPException):
    return JSONResponse({"error": exc.detail}, status_code=exc.status_code, headers=exc.headers)


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError):
    # Pydantic's default error responses echo the submitted input.
    return JSONResponse({"error": {
        "code": "invalid_input",
        "message": f"Provide nonblank queries of at most {MAX_QUERY_LENGTH} characters.",
        "fields": [".".join(map(str, error["loc"])) for error in exc.errors()],
    }}, status_code=422)


def error(status: int, code: str, message: str):
    return HTTPException(status, {"code": code, "message": message})


def inference(request: Request) -> Inference:
    if request.app.state.inference is None:
        raise error(503, "model_unavailable", "The trained model is not ready.")
    return request.app.state.inference


@app.get("/health")
def health(request: Request):
    ready = request.app.state.inference is not None
    return {
        "status": "ready" if ready else "degraded",
        "model_ready": ready,
        "dataset_available": DATASET_FILE.is_file(),
        "max_query_length": MAX_QUERY_LENGTH,
        "max_batch_size": MAX_BATCH_SIZE,
    }


@app.get("/api/v1/model/info")
def model_info(request: Request):
    return inference(request).info()


@app.get("/api/v1/intents")
def intents(request: Request):
    return {"intents": inference(request).intents}


def run_prediction(request: Request, queries: list[str]):
    service = inference(request)
    try:
        return service.predict(queries)
    except BusyError:
        raise error(429, "model_busy", "The model is busy. Try again in a moment.") from None
    except Exception as exc:
        log.error("SupportSense inference failed (%s)", type(exc).__name__)
        raise error(500, "inference_failed", "The model could not analyze this request.") from None


@app.post("/api/v1/predict", response_model=Prediction)
def predict(body: PredictionRequest, request: Request):
    return run_prediction(request, [body.query])[0]


@app.post("/api/v1/predict/batch", response_model=list[Prediction])
def predict_batch(body: BatchRequest, request: Request):
    return run_prediction(request, [item.query for item in body.queries])


def require_dataset():
    try:
        return dataset()
    except (OSError, UnicodeError, KeyError, csv.Error):
        raise error(503, "dataset_unavailable", "The reference dataset could not be loaded.") from None


@app.get("/api/v1/dataset/summary")
def dataset_summary():
    return require_dataset()[1]


Filter = Annotated[str, Query(max_length=200)]


@app.get("/api/v1/dataset/samples")
def samples(
    search: Filter = "", category: Filter = "", intent: Filter = "",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 10,
):
    require_dataset()
    rows = matching_rows(search, category, intent)
    start = (page - 1) * page_size
    return {"rows": rows[start:start + page_size], "total": len(rows), "page": page, "page_size": page_size}


@app.get("/api/v1/dataset/export")
def export_dataset(search: Filter = "", category: Filter = "", intent: Filter = ""):
    require_dataset()
    rows = matching_rows(search, category, intent)

    def safe(value: str):
        return "'" + value if value.lstrip().startswith(("=", "+", "-", "@", "\r", "\t")) else value

    def generate():
        with io.StringIO() as buffer:
            writer = csv.writer(buffer)
            for values in chain([FIELDS], (tuple(safe(row[key]) for key in FIELDS) for row in rows)):
                writer.writerow(values)
                yield buffer.getvalue()
                buffer.seek(0)
                buffer.truncate()

    return StreamingResponse(
        generate(), media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="supportsense-dataset.csv"'},
    )
