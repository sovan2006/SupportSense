import ast
import csv
import io

import pytest
from fastapi.testclient import TestClient

from backend.config import MAX_BATCH_SIZE, MAX_QUERY_LENGTH, ROOT
from backend.main import app

EXAMPLES = [
    "Why was my card payment declined?",
    "I want to cancel my transfer",
    "I don't recognize this transaction",
    "How can I change my PIN?",
    "My cash withdrawal failed",
]


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as client:
        assert client.get("/health").json()["model_ready"]
        yield client


@pytest.fixture(scope="module")
def original(client):
    # Execute the actual original inference function, without executing Streamlit UI.
    service = client.app.state.inference
    tree = ast.parse((ROOT / "app.py").read_text())
    fn = next(node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == "predict_intent")
    context = dict(np=service.np, model=service.model, tokenizer=service.tokenizer,
                   label_encoder=service.encoder, pad_sequences=service.pad, MAX_LENGTH=service.max_length)
    exec(compile(ast.Module(body=[fn], type_ignores=[]), "app.py", "exec"), context)
    return context["predict_intent"]


@pytest.mark.parametrize("text", [*EXAMPLES, "where is my order " * 38 + "123!?"])
def test_streamlit_parity(client, original, text):
    expected_intent, expected_confidence = original(text)
    response = client.post("/api/v1/predict", json={"query": text})
    assert response.status_code == 200
    actual = response.json()
    print(f"{text[:40]} | expected {expected_intent}: {expected_confidence:.8f} | API {actual['intent']}: {actual['confidence']:.8f}")
    assert actual["intent"] == expected_intent
    assert actual["confidence"] == pytest.approx(expected_confidence, abs=1e-6)
    assert 0 <= actual["confidence"] <= 1
    assert actual["inference_time_ms"] > 0
    assert actual["input_token_count"] == len(client.app.state.inference.tokenizer.texts_to_sequences([text])[0])


def test_metadata_and_dataset(client):
    model = client.get("/api/v1/model/info").json()
    assert model["model"] == "ANN" and model["parameter_count"] == 291227
    assert model["max_sequence_length"] == 30 and model["vocabulary_limit"] == 10000
    assert model["embedding_dimensions"] == 128
    assert len(client.get("/api/v1/intents").json()["intents"]) == model["intent_count"] == 27
    data = client.get("/api/v1/dataset/summary").json()
    assert data["samples"] == 26872
    assert all(sum(data[key].values()) == data["samples"] for key in ("categories", "intents", "text_lengths"))
    params = {"category": "ORDER", "intent": "cancel_order", "page_size": 1}
    one = client.get("/api/v1/dataset/samples", params=params).json()
    two = client.get("/api/v1/dataset/samples", params={**params, "page": 2}).json()
    assert one["rows"][0]["id"] != two["rows"][0]["id"]
    assert one["rows"][0]["intent"] == "cancel_order"
    out = client.get("/api/v1/dataset/export", params=params)
    assert len(list(csv.DictReader(io.StringIO(out.text)))) == one["total"]


@pytest.mark.parametrize("text", ["", " \n\t", "private " * MAX_QUERY_LENGTH, 5])
def test_invalid_queries(client, text):
    response = client.post("/api/v1/predict", json={"query": text})
    assert response.status_code == 422
    assert set(response.json()["error"]) == {"code", "message", "fields"}


def test_batch(client):
    pair = [{"query": text} for text in EXAMPLES[:2]]
    assert len(client.post("/api/v1/predict/batch", json={"queries": pair}).json()) == 2
    assert client.post("/api/v1/predict/batch", json={"queries": pair * MAX_BATCH_SIZE + pair}).status_code == 422


def test_unavailable_busy_and_failure(client, monkeypatch):
    service = client.app.state.inference
    url = "/api/v1/predict"
    query = {"query": EXAMPLES[0]}
    with service.lock:
        assert client.post(url, json=query).status_code == 429
    try:
        client.app.state.inference = None
        assert not client.get("/health").json()["model_ready"]
        assert client.post(url, json=query).status_code == 503
    finally:
        client.app.state.inference = service
    def fail(_query):
        raise RuntimeError(EXAMPLES[0])
    monkeypatch.setattr(service, "_predict_one", fail)
    response = client.post(url, json=query)
    assert response.status_code == 500
    assert EXAMPLES[0] not in response.text


def test_original_streamlit_smoke():
    testing = pytest.importorskip("streamlit.testing.v1")
    ui = testing.AppTest.from_file(str(ROOT / "app.py"), default_timeout=30).run()
    assert not ui.exception and not ui.error
    ui.text_area[0].set_value(EXAMPLES[0])
    ui.button[0].click().run()
    assert not ui.exception and not ui.error
    assert any("payment_issue" in element.value for element in ui.markdown)
