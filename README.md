<div align="center">

<img src="public/favicon.png" alt="SupportSense AI logo" width="88" />

# SupportSense AI

### Customer Support Intelligence • NLP • Neural Networks

**An end-to-end customer support intent classification system with an interactive analytics workspace, a FastAPI inference service, and a trained TensorFlow model.**

[![Live Workspace](https://img.shields.io/badge/Live_Workspace-Netlify-2563EB?style=for-the-badge&logo=netlify&logoColor=white)](https://supportsense-ai.netlify.app/)
[![Streamlit Demo](https://img.shields.io/badge/Original_Demo-Streamlit-FF4B4B?style=for-the-badge&logo=streamlit&logoColor=white)](https://supportsense-knjrgwx8uvhzwuxbhr98xx.streamlit.app/)

[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![TensorFlow](https://img.shields.io/badge/TensorFlow-2.20-FF6F00?logo=tensorflow&logoColor=white)](https://www.tensorflow.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[Overview](#overview) · [Features](#features) · [Architecture](#system-architecture) · [Model performance](#model-performance) · [Quick start](#quick-start) · [API](#api-reference)

</div>

---

## Overview

Customer support teams receive large volumes of unstructured text. SupportSense AI demonstrates how supervised natural language processing can convert these messages into actionable support intent labels, helping reduce the manual effort required to categorize incoming requests.

The project covers the full ML engineering lifecycle: dataset exploration, text preparation, neural-network training and comparison, model serialization, API integration, responsive frontend development, and deployment configuration.

| **26,872** | **27** | **99.50%** | **2** |
| :---: | :---: | :---: | :---: |
| Reference dataset rows | Intent classes | ANN test accuracy¹ | Neural architectures compared |

¹ Accuracy from the saved Bitext notebook experiment, not a production or cross-domain benchmark.

## Live applications

| Application | Description |
| --- | --- |
| [SupportSense AI Workspace](https://supportsense-ai.netlify.app/) | Main React dashboard, with model inspection, analytics, dataset exploration and an inference playground |
| [Public landing page](https://supportsense-ai.netlify.app/home) | Project introduction |
| [Original Streamlit demo](https://supportsense-knjrgwx8uvhzwuxbhr98xx.streamlit.app/) | Standalone Python-based intent classifier |

> The Netlify frontend is hosted separately from the Python inference API. Live predictions and API-backed dataset features require a reachable, configured FastAPI service. The original Streamlit application loads the trained artifacts independently.

## Features

| Workspace module | Capabilities |
| --- | --- |
| [Overview](https://supportsense-ai.netlify.app/) | Model status, prediction summaries, confidence and activity metrics |
| [AI Playground](https://supportsense-ai.netlify.app/playground) | Enter a query, run the trained model and inspect its predicted intent, confidence and inference time |
| [Intent Analytics](https://supportsense-ai.netlify.app/analytics) | Intent distributions, confidence bands and trends from recorded predictions |
| [Prediction History](https://supportsense-ai.netlify.app/history) | Review local prediction records and export them as CSV |
| [Model Architecture](https://supportsense-ai.netlify.app/architecture) | Explore ANN and LSTM layer designs and loaded model metadata |
| [Model Comparison](https://supportsense-ai.netlify.app/comparison) | Compare notebook accuracy, loss and training curves |
| [Dataset Explorer](https://supportsense-ai.netlify.app/dataset) | Explore reference records, filter by category or intent and export CSV |
| [API Documentation](https://supportsense-ai.netlify.app/api) | Inspect endpoints and integration information |
| [Settings](https://supportsense-ai.netlify.app/settings) | Manage history recording and optional browser persistence |

The workspace uses responsive layouts, animated transitions, interactive charts, and keyboard navigation. When the API is disconnected, it displays an explicit unavailable state rather than fabricating predictions.

## System architecture

~~~mermaid
flowchart LR
    U["Customer query"] --> W["React / TypeScript workspace"]
    U --> S["Streamlit demo"]
    W -->|"HTTPS / JSON"| API["FastAPI inference service"]
    subgraph ML["Shared trained artifacts"]
        T["Keras tokenizer"] --> P["Post-padding / truncation"]
        P --> M["TensorFlow ANN"]
        M --> D["Label encoder"]
    end
    API --> T
    S --> T
    D --> R["Intent + confidence"]
    R --> API
    R --> S
    API --> W
    DS[("Bitext dataset")] --> API
    W --> H["Local history / analytics"]
~~~

The frontend does not train a model or call a generative AI service. Both inference implementations reuse the same serialized model, tokenizer, label encoder and configuration.

## Dataset

The project uses the [Bitext reference CSV](Bitext_Sample_Customer_Support_Training_Dataset_27K_responses-v11.csv), a customer support training dataset.

| Property | Details |
| --- | --- |
| Samples | 26,872 |
| Task | Multi-class text classification |
| Classes | 27 customer support intents |
| Input | `instruction` — natural-language query |
| Target | `intent` — classification label |
| Additional fields | `category`, `response`, `flags` |

The reference response is available for dataset exploration; the trained classifier predicts an intent, not a generated customer-support response.

## Machine learning pipeline

~~~mermaid
flowchart TD
    A["Bitext instructions and intent labels"] --> B["Text preparation and label encoding"]
    B --> C["Tokenization and sequence padding"]
    C --> D["128-dimensional word embeddings"]
    D --> E["ANN: global average pooling"]
    D --> F["LSTM: 128-unit recurrent layer"]
    E --> G["Evaluate accuracy and loss"]
    F --> G
    G --> H["Select ANN"]
    H --> I["Serialize model and preprocessing artifacts"]
    I --> J["FastAPI and Streamlit inference"]
~~~

### Model configuration

| Component | Configuration |
| --- | --- |
| Tokenizer vocabulary cap | 10,000 |
| Learned vocabulary | 2,067 tokens (2,068 embedding rows) |
| Maximum sequence length | 30 tokens |
| Padding / truncation | Post / post |
| Embedding dimension | 128 |
| Output | 27-class softmax |
| Selected model | ANN |

### ANN vs. LSTM

| Layer | ANN — selected | LSTM — experimental |
| --- | --- | --- |
| Input | Token sequence | Token sequence |
| Embedding | 128 dimensions | 128 dimensions |
| Feature extraction | GlobalAveragePooling1D | LSTM (128 units) |
| Dense layer | 128 units, ReLU | 128 units, ReLU |
| Dropout | 0.4 | 0.4 |
| Dense layer | 64 units, ReLU | 64 units, ReLU |
| Dropout | 0.3 | 0.3 |
| Classification | 27-unit softmax | 27-unit softmax |

## Model performance

Recorded results from the [training notebook](SupportSense_Neural_Network.ipynb), as presented in the workspace model comparison.

| Metric | ANN | LSTM |
| --- | ---: | ---: |
| Training accuracy | 99.80% | 99.46% |
| Validation accuracy | 99.40% | 98.67% |
| **Test accuracy** | **99.50%** | **98.57%** |
| Training loss | 0.0098 | 0.0271 |
| Validation loss | 0.0211 | 0.0827 |
| Test loss | 0.0160 | 0.0896 |

The ANN was selected because it achieved higher test accuracy on the notebook's held-out Bitext split. Training uses early stopping and learning-rate reduction. Training and validation metrics reflect the final logged epoch.

**Limitations:** These results measure the recorded dataset experiment, not performance on unknown customer domains. Softmax confidence is not a calibrated guarantee of correctness. The model can still return confident but incorrect labels for out-of-distribution inputs.

### Saved inference assets

| File | Purpose |
| --- | --- |
| `SupportSense_best_model.keras` | Trained ANN |
| `SupportSense_tokenizer.pkl` | Original fitted text tokenizer |
| `SupportSense_label_encoder.pkl` | Numerical-to-intent label mapping |
| `SupportSense_config.pkl` | Saved sequence and model configuration |

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router |
| UI and analytics | Framer Motion, GSAP, Recharts, Lucide |
| Data fetching and validation | TanStack Query, Zod |
| Backend | Python 3.11, FastAPI, Uvicorn, Pydantic |
| ML / NLP | TensorFlow 2.20, Keras, scikit-learn, NumPy, Pandas |
| Alternative interface | Streamlit |
| Testing | Pytest, Vitest, Playwright, TypeScript |
| Deployment | Netlify frontend, Docker-compatible Python API, Streamlit Community Cloud |

## Repository structure

~~~text
SupportSense/
├── src/                          # React workspace
│   ├── App.tsx                   # Routing and app shell
│   ├── Overview.tsx              # Dashboard
│   ├── Playground.tsx            # AI prediction interface
│   ├── Activity.tsx              # Analytics and history
│   ├── Dataset.tsx               # Dataset explorer
│   ├── Project.tsx               # Architecture, comparison and landing
│   ├── Developers.tsx            # API documentation and settings
│   ├── data.ts                   # API client and data utilities
│   └── workspace.tsx             # Workspace state
├── backend/
│   ├── main.py                   # FastAPI endpoints
│   ├── config.py                 # Environment configuration
│   ├── schemas.py                # Request / response validation
│   ├── services/
│   │   ├── inference.py          # TensorFlow inference
│   │   └── dataset.py            # Dataset processing
│   ├── tests/                    # Backend and parity tests
│   ├── Dockerfile
│   └── requirements.txt
├── tests/e2e/                    # Playwright browser tests
├── public/                       # Static assets
├── app.py                        # Original Streamlit app
├── SupportSense_Neural_Network.ipynb
├── SupportSense_best_model.keras
├── SupportSense_tokenizer.pkl
├── SupportSense_label_encoder.pkl
├── SupportSense_config.pkl
├── Bitext_Sample_Customer_Support_Training_Dataset_27K_responses-v11.csv
├── netlify.toml
├── vercel.json
├── package.json
├── pnpm-lock.yaml
├── requirements.txt
├── WORKSPACE.md
├── QA.md
└── README.md
~~~

## Quick start

### Prerequisites

- Python 3.11
- Node.js 22 and pnpm
- Git

Clone the repository:

~~~bash
git clone https://github.com/sovan2006/SupportSense.git
cd SupportSense
~~~

### 1. Run the FastAPI backend

From the repository root:

~~~bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload
~~~

For Windows PowerShell, activate with `.venv\Scripts\Activate.ps1`.

- API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs
- Health check: http://localhost:8000/health

### 2. Run the React workspace

Open a separate terminal at the repository root:

~~~bash
cp .env.example .env.local
pnpm install
pnpm dev
~~~

Open http://localhost:5173 in your browser.

### 3. Alternatively, run the original Streamlit application

Use a separate Python environment if desired:

~~~bash
python -m pip install -r requirements.txt
streamlit run app.py
~~~

Open http://localhost:8501.

### Environment configuration

| Variable | Default / behavior |
| --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000` |
| `SUPPORTSENSE_CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` |
| `SUPPORTSENSE_MAX_QUERY_LENGTH` | 2,000 characters (configurable up to 10,000) |
| `SUPPORTSENSE_MAX_BATCH_SIZE` | 16 queries (configurable up to 64) |

See [WORKSPACE.md](WORKSPACE.md) for the complete development and deployment guide.

## API reference

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Service readiness and request limits |
| GET | `/api/v1/model/info` | Loaded model metadata and layers |
| GET | `/api/v1/intents` | Actual model intent classes |
| POST | `/api/v1/predict` | Single-query classification |
| POST | `/api/v1/predict/batch` | Ordered batch classification |
| GET | `/api/v1/dataset/summary` | Dataset counts and distributions |
| GET | `/api/v1/dataset/samples` | Filtered, paginated dataset rows |
| GET | `/api/v1/dataset/export` | CSV export |

### Example: classify a customer query

~~~bash
curl -X POST http://localhost:8000/api/v1/predict \
  -H "Content-Type: application/json" \
  -d '{"query":"Why was my card payment declined?"}'
~~~

The API returns `intent`, `confidence` (0–1), `model`, `inference_time_ms`, and `input_token_count`. The documented parity test for this query returned `payment_issue` with approximately 98.77% confidence. Actual outputs depend on the model and input; confidence does not establish correctness.

Batch input uses the following format:

~~~json
{
  "queries": [
    {"query": "Why was my card payment declined?"},
    {"query": "How can I track my order?"}
  ]
}
~~~

## Deployment

### Frontend — Netlify

The included [netlify.toml](netlify.toml) configures:

- Build command: `pnpm build`
- Publish directory: `dist`
- Node.js: 22
- SPA redirects to `index.html`

Set `VITE_API_BASE_URL` to the public HTTPS URL of your FastAPI service before building. Rebuild the frontend when this variable changes.

### Backend — Docker / Python host

Build from the repository root:

~~~bash
docker build -f backend/Dockerfile -t supportsense-api .
docker run --rm -p 8000:8000 \
  -e SUPPORTSENSE_CORS_ORIGINS=https://supportsense-ai.netlify.app \
  supportsense-api
~~~

For a hosted service, expose HTTPS and configure the allowed frontend origins. Verify that `/health` returns `model_ready: true` before sending traffic. The Docker image includes the saved model and reference dataset.

### Streamlit

The independent Streamlit application uses `app.py` as its entry point and the root `requirements.txt`.

## Quality assurance

The repository's [QA evidence](QA.md) records:

| Verification | Recorded result |
| --- | --- |
| Backend and original Streamlit parity tests | 14 passed |
| TypeScript, Vitest and production build | Passed; 4 Vitest tests |
| Chromium end-to-end tests | 8 passed |

Reproduce locally:

~~~bash
python -m pip install -r backend/requirements-test.txt
# Optional: install root requirements for the Streamlit smoke test.
TF_NUM_INTRAOP_THREADS=2 TF_NUM_INTEROP_THREADS=2 python -m pytest backend/tests -q -s
pnpm verify
pnpm exec playwright install chromium
pnpm test:e2e
~~~

Recorded QA results are not a claim of independently verified hosted deployment, production load capacity, or formal accessibility conformance.

## Privacy and production considerations

- By default, prediction history is held in memory for the current browser tab; raw query text is excluded.
- Browser persistence and raw-query recording are separately opt-in settings.
- The API processes queries in memory and does not log query bodies.
- Load only trusted serialized pickle artifacts.
- Before production use, add appropriate authentication, rate limits, monitoring and domain-specific evaluation. CORS is not access control.

## Roadmap

- [x] ANN and LSTM training and comparison
- [x] Serialized model and Streamlit inference
- [x] FastAPI single and batch prediction endpoints
- [x] React workspace with analytics, history and dataset explorer
- [x] Netlify frontend deployment configuration
- [ ] Out-of-distribution and unknown-intent detection
- [ ] Confidence calibration and explainability
- [ ] Transformer-based experiments (BERT / RoBERTa)
- [ ] Multilingual evaluation
- [ ] Authentication and production model monitoring

## Author

**Sovan Barik** — B.Tech, Artificial Intelligence & Machine Learning

AI/ML engineering, neural networks, NLP, API development and model deployment.

[![GitHub](https://img.shields.io/badge/GitHub-sovan2006-181717?style=for-the-badge&logo=github)](https://github.com/sovan2006)

## License

The previous README described this project as MIT-licensed. A standalone license file is not currently present in the repository; confirm the applicable project and dataset terms before redistribution.

---

<div align="center">

If you find SupportSense AI useful, consider giving the [repository](https://github.com/sovan2006/SupportSense) a ⭐.

**Built by Sovan Barik**

</div>
