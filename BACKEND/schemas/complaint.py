from pydantic import BaseModel, Field, field_validator
from typing import Optional, List

class PredictionRequest(BaseModel):
    text: str = Field(..., description="Review or complaint text to classify")

    @field_validator("text")
    @classmethod
    def validate_text(cls, v: str) -> str:
        if not isinstance(v, str):
            raise ValueError("Input text must be a string")
        v_stripped = v.strip()
        if not v_stripped:
            raise ValueError("Complaint text cannot be empty or whitespace only")
        if len(v) > 5000:
            raise ValueError("Complaint text exceeds maximum allowed length of 5000 characters")
        return v

class BatchPredictionRequest(BaseModel):
    texts: List[str] = Field(..., description="List of review or complaint texts to classify")

    @field_validator("texts")
    @classmethod
    def validate_texts(cls, v: List[str]) -> List[str]:
        if not isinstance(v, list) or len(v) == 0:
            raise ValueError("texts must be a non-empty list of strings")
        if len(v) > 100:
            raise ValueError("Batch size exceeds maximum limit of 100 texts per request")
        validated = []
        for i, text in enumerate(v):
            if not isinstance(text, str):
                raise ValueError(f"Item at index {i} must be a string")
            text_stripped = text.strip()
            if not text_stripped:
                raise ValueError(f"Item at index {i} cannot be empty or whitespace only")
            if len(text) > 5000:
                raise ValueError(f"Item at index {i} exceeds maximum allowed length of 5000 characters")
            validated.append(text)
        return validated

class PredictionResponse(BaseModel):
    id: Optional[str] = None
    category: str
    confidence: float
    priority: str
    department: str
    needsReview: bool = False

class BatchPredictionResponse(BaseModel):
    predictions: List[PredictionResponse]
    total: int
    flaggedForReviewCount: int = 0

class SubmitComplaintSchema(BaseModel):
    title: Optional[str] = "Complaint Issue"
    description: Optional[str] = ""
    text: Optional[str] = None
    userId: Optional[str] = None
    user_id: Optional[str] = None
    userEmail: Optional[str] = None
    userName: Optional[str] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    department: Optional[str] = None
    confidence: Optional[float] = None

class ComplaintResponse(BaseModel):
    id: str
    userId: Optional[str] = None
    title: str
    description: str
    category: str
    confidence: float
    priority: str
    department: str
    status: str
    assignedTo: Optional[str] = "Unassigned"
    createdAt: str

class StatusUpdateSchema(BaseModel):
    status: str
    note: Optional[str] = None
    assignedTo: Optional[str] = None

class CommentCreateSchema(BaseModel):
    text: str

class ComplaintUpdateSchema(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    department: Optional[str] = None
    status: Optional[str] = None
