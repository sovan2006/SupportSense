# Verification record

## P0: Saved model and original application

Reproduce with `python -m pytest backend/tests -q -s` in the Python 3.11 environment described in [WORKSPACE.md](WORKSPACE.md). The test executes the original `predict_intent` function extracted from `app.py`, then posts the identical text to FastAPI using its ASGI test client. Labels must match exactly and probabilities must agree within `1e-6` absolute tolerance.

| Original query | Expected label · probability | FastAPI label · probability |
| --- | --- | --- |
| Why was my card payment declined? | `payment_issue` · 0.98773313 | `payment_issue` · 0.98773313 |
| I want to cancel my transfer | `delete_account` · 0.99888963 | `delete_account` · 0.99888963 |
| I don't recognize this transaction | `registration_problems` · 0.43721896 | `registration_problems` · 0.43721896 |
| How can I change my PIN? | `recover_password` · 0.99682438 | `recover_password` · 0.99682438 |
| My cash withdrawal failed | `check_cancellation_fee` · 0.75486255 | `check_cancellation_fee` · 0.75486255 |

These are parity checks, not ground-truth classifications. Some example queries fall outside the training domain. The repeated long-query case also matched, exercising post-truncation. The source notebook and Streamlit files, dataset, and model artifacts were compared byte-for-byte against upstream. The original Streamlit UI loaded and classified the card example in `streamlit.testing.v1.AppTest`.

## P1/P2: Application and data

| Severity | Reproduction | Expected and observed |
| --- | --- | --- |
| P0 | `python -m pytest backend/tests -q -s` | 14 passing backend tests. Model readiness, request validation, probability bounds, batch limits, busy/unavailable/failure errors, CSV pagination/counts/export, and original UI covered. |
| P1 | `pnpm verify` | Strict TypeScript, four Vitest tests, and Vite production build passed. The bundler reported a large entry-chunk warning. |
| P1 | `pnpm test:e2e` after `pnpm verify` | Eight Chromium tests passed against the built bundle. Overview at 360, 390, 768, 1024, 1440, and 1920 px had no horizontal document overflow. Lazy pages, keyboard search, example selection, input clearing, and disabled offline inference were exercised. |
| P2 | `pnpm test` | Confidence-band boundaries, percentages, real-record summaries, honest empty state, and CSV formula escaping passed. |

A local Linux CPU spot check with two TensorFlow intra/inter-op threads measured approximately 3.4 s for cold import plus model load, 684 MiB peak process RSS, and 100 ms for the first prediction. This was one sample without the HTTP server or dataset loaded, not a production benchmark. Profile the full container and concurrency on the actual host.

The live-browser test was skipped because this workspace was not connected to a running API host. The ASGI tests used the real TensorFlow artifacts. Hosted deployment, production limits, Lighthouse scores, animation frame rate, and formal accessibility conformance were not verified.
