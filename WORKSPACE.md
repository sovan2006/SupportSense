# SupportSense AI workspace

The source snapshot is `sovan2006/SupportSense` master at `d28b57faaaf7197bd04c1d9f7cf4a5fba579d177`. The original Streamlit entrypoint loads the Keras model, tokenizer, encoder, and configuration directly. It does not provide an inference API. The FastAPI service loads the same root-level files once per process; it does not import Streamlit, modify weights, apply extra text cleaning, or use a third-party model. The original CSV includes `flags` in addition to `instruction`, `category`, `intent`, and `response`.

The archived model uses 128-dimensional embeddings, global average pooling, two ReLU layers (128 and 64 units), dropout (0.4 and 0.3, inactive during inference), and a 27-way softmax. The tokenizer cap is 10,000, distinct from the 2,067 learned strings and 2,068 rows in the embedding table. The configuration sets 30 tokens with post-padding and post-truncation. The notebook selected the ANN over the LSTM on the Bitext test split; neither notebook accuracy nor softmax confidence measures performance on new domains.

## Local development

The Vite frontend lives at the repository root so Make can run it. The Python backend is independent.

```sh
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload
```

In a separate terminal:

```sh
cp .env.example .env.local
pnpm install
pnpm dev
```

- Workspace: `http://localhost:5173/`; public landing page: `/home`.
- FastAPI: `http://localhost:8000`; Swagger: `http://localhost:8000/docs`.
- Original app, from the repo root: `python -m pip install -r requirements.txt` and `streamlit run app.py`; use a separate Python environment if desired.

### Configuration

| Variable | Default / behavior |
| --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000`; the browser must be able to reach it |
| `SUPPORTSENSE_CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173`; comma-separated exact frontend origins |
| `SUPPORTSENSE_MAX_QUERY_LENGTH` | 2,000 Unicode characters; configurable up to 10,000 |
| `SUPPORTSENSE_MAX_BATCH_SIZE` | 16 queries; configurable up to 64 |

FastAPI reads its values from the process environment. If the frontend uses HTTPS, the backend must also be reached over HTTPS. The hosted Make preview does not start the Python service; configure the preview build with a reachable API and allow its exact origin. Until then, it shows its disconnected state and links to Streamlit.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Readiness, dataset availability, and request limits. Check `model_ready`; an HTTP 200 alone does not mean inference is ready. |
| GET | `/api/v1/model/info` | Model name, shapes, file, vocabulary, parameters, and layers |
| GET | `/api/v1/intents` | Label encoder’s actual classes |
| POST | `/api/v1/predict` | Classify `{ "query": "…" }` |
| POST | `/api/v1/predict/batch` | Classify `{ "queries": [{ "query": "…" }] }` in order |
| GET | `/api/v1/dataset/summary` | Exact row counts and intent/category/word-length distributions |
| GET | `/api/v1/dataset/samples` | `search`, `category`, `intent`, `page`, `page_size` (maximum 100) |
| GET | `/api/v1/dataset/export` | Download CSV matching `search`, `category`, and `intent` |

Successful predictions return `intent`, `confidence` (0–1), `model`, `inference_time_ms`, and `input_token_count` before truncation. Inference time includes tokenization, padding, the TensorFlow call, and decoding, not network latency. Errors use `{"error":{"code":"…","message":"…"}}`; validation may also include field paths, but not input values. Statuses include 422 (validation), 429 (model busy), 500 (inference failure), and 503 (unavailable).

## Privacy and deployment

History defaults to memory for the current tab, excludes raw queries, and retains up to 1,000 records. Settings can opt in to browser storage and raw queries separately, or disable recording. Analytics use that same history. None of this is synced or stored by FastAPI. The API processes queries in memory and does not log query bodies. Only trusted, project-controlled pickle files should ever be used.

1. Deploy the root as a Vite project on Vercel: build `pnpm build`, output `dist`. `vercel.json` routes deep links to the frontend. Set the public `VITE_API_BASE_URL` to the HTTPS API; rebuild when changing it.
2. Deploy a separate Python 3.11 service on Railway or another TensorFlow-compatible host. Build `docker build -f backend/Dockerfile .` from the repository root, or install `backend/requirements.txt` on the host. Use `python -m uvicorn backend.main:app --host 0.0.0.0 --port "$PORT" --no-access-log`. Ensure the model, tokenizer, encoder, config, and CSV are present at root.
3. Set `SUPPORTSENSE_CORS_ORIGINS` to the actual frontend origins. At the hosting edge, enforce body size and rate limits, avoid request-body logging, and restrict API access if exposing private traffic. CORS is not access control. Start with one worker because each worker loads TensorFlow and its own model. Measure cold starts, concurrent load, and peak memory on your host. Verify `/health` reports `model_ready: true` before routing production traffic.
4. Keep the existing Streamlit app deployed independently. No deployment is required to verify the inference contract locally.

## Tests

```sh
python -m pip install -r backend/requirements-test.txt
# Optional, for the original Streamlit UI smoke test:
python -m pip install -r requirements.txt
TF_NUM_INTRAOP_THREADS=2 TF_NUM_INTEROP_THREADS=2 python -m pytest backend/tests -q -s
pnpm verify
pnpm exec playwright install chromium
pnpm test:e2e # runs Chromium against the compiled dist/ bundle
SUPPORTSENSE_E2E_URL=http://localhost:5173 SUPPORTSENSE_E2E_LIVE=1 pnpm test:e2e
```

Set `SUPPORTSENSE_E2E_URL` when targeting a different frontend address. `SUPPORTSENSE_CHROMIUM_PATH` can point to an installed Chromium executable. See [QA evidence](QA.md) for reproduced results and coverage limits.
