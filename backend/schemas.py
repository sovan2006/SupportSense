from pydantic import BaseModel, Field, field_validator

from .config import MAX_BATCH_SIZE, MAX_QUERY_LENGTH


class PredictionRequest(BaseModel):
    query: str = Field(min_length=1, max_length=MAX_QUERY_LENGTH, strict=True)

    @field_validator("query")
    @classmethod
    def nonblank(cls, query: str) -> str:
        if not query.strip():
            raise ValueError("Enter a nonblank customer query.")
        return query


class BatchRequest(BaseModel):
    queries: list[PredictionRequest] = Field(min_length=1, max_length=MAX_BATCH_SIZE)


class Prediction(BaseModel):
    intent: str
    confidence: float = Field(ge=0, le=1)
    model: str
    inference_time_ms: float = Field(ge=0)
    input_token_count: int = Field(ge=0)
