import pickle
from threading import Lock
from time import perf_counter

from ..config import MODEL_FILE, ROOT
from ..schemas import Prediction


class BusyError(Exception):
    pass


def read_trusted_pickle(name: str):
    # These fixed paths refer only to checked-in artifacts, never user input.
    with (ROOT / f"SupportSense_{name}.pkl").open("rb") as file:
        return pickle.load(file)


class Inference:
    def __init__(self):
        import numpy as np
        import tensorflow as tf
        from tensorflow.keras.preprocessing.sequence import pad_sequences

        self.np = np
        self.pad = pad_sequences
        self.model = tf.keras.models.load_model(MODEL_FILE)
        self.tokenizer = read_trusted_pickle("tokenizer")
        self.encoder = read_trusted_pickle("label_encoder")
        self.config = read_trusted_pickle("config")
        self.max_length = int(self.config["max_length"])
        self.intents = [str(label) for label in self.encoder.classes_]
        self.layers = [
            {
                "name": layer.name,
                "type": layer.__class__.__name__,
                "output_shape": list(layer.output.shape),
                "parameters": layer.count_params(),
                "configuration": {
                    key: value for key, value in layer.get_config().items()
                    if key in {"input_dim", "output_dim", "units", "activation", "rate"}
                },
            }
            for layer in self.model.layers
        ]
        layer_types = {layer["type"] for layer in self.layers}
        self.name = "ANN" if "GlobalAveragePooling1D" in layer_types else "LSTM" if "LSTM" in layer_types else self.model.name
        if self.model.input_shape[-1] != self.max_length or self.model.output_shape[-1] != len(self.intents):
            raise ValueError("Model shape does not match the tokenizer configuration and label encoder.")
        self.lock = Lock()

    def info(self) -> dict:
        embedding = next(layer for layer in self.layers if layer["type"] == "Embedding")
        return {
            "ready": True,
            "model": self.name,
            "file": MODEL_FILE.name,
            "file_size_bytes": MODEL_FILE.stat().st_size,
            "intent_count": len(self.intents),
            "max_sequence_length": self.max_length,
            "vocabulary_limit": self.tokenizer.num_words,
            "vocabulary_size": len(self.tokenizer.word_index),
            "oov_token": self.tokenizer.oov_token,
            "embedding_dimensions": embedding["configuration"]["output_dim"],
            "parameter_count": self.model.count_params(),
            "input_shape": list(self.model.input_shape),
            "output_shape": list(self.model.output_shape),
            "layers": self.layers,
        }

    def predict(self, queries: list[str]) -> list[Prediction]:
        if not self.lock.acquire(blocking=False):
            raise BusyError()
        try:
            return [self._predict_one(query) for query in queries]
        finally:
            self.lock.release()

    def _predict_one(self, text: str) -> Prediction:
        start = perf_counter()
        sequence = self.tokenizer.texts_to_sequences([text])
        padded = self.pad(sequence, maxlen=self.max_length, padding="post", truncating="post")
        probabilities = self.model.predict(padded, verbose=0)
        predicted_class = self.np.argmax(probabilities[0])
        predicted_intent = self.encoder.inverse_transform([predicted_class])[0]
        confidence = float(probabilities[0][predicted_class])
        return Prediction(
            intent=str(predicted_intent),
            confidence=confidence,
            model=self.name,
            inference_time_ms=(perf_counter() - start) * 1000,
            input_token_count=len(sequence[0]),
        )
