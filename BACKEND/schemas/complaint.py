from typing import Optional, List, Any
from pydantic import BaseModel, Field, field_validator, model_validator

class PredictionRequest(BaseModel):
    text: Optional[str] = None
    review: Optional[str] = None
    review_text: Optional[str] = None
    review_id: Optional[Any] = None
    product_id: Optional[Any] = None
    rating: Optional[Any] = None

    @model_validator(mode="before")
    @classmethod
    def resolve_text_field(cls, data: Any) -> Any:
        if isinstance(data, dict):
            # Prioritize text, then review, then review_text
            resolved = data.get("text") or data.get("review") or data.get("review_text")
            if resolved:
                data["text"] = str(resolved).strip()
            elif "text" not in data or data["text"] is None:
                data["text"] = ""
        return data

class BatchPredictionRequest(BaseModel):
    texts: List[str] = Field(..., description="List of review or complaint texts to classify")

    @model_validator(mode="after")
    def validate_texts(self) -> "BatchPredictionRequest":
        if not self.texts:
            raise ValueError("texts must be a non-empty list of strings")
        if len(self.texts) > 100:
            raise ValueError("Batch size exceeds maximum limit of 100 texts per request")
        return self

class PredictionResponse(BaseModel):
    id: Optional[str] = None
    category: str
    confidence: float
    priority: str
    department: Optional[str] = None
    status: Optional[str] = "Pending"
    needsReview: bool = False
    severity_score: Optional[float] = None

class BatchPredictionResponse(BaseModel):
    predictions: List[PredictionResponse]
    total: int
    flaggedForReviewCount: int = 0

# Endpoint required specifically in Section 18:
# POST /api/predict-complaint
# Request: {"review": "The battery drains very quickly."}
# Response: {"category": "Battery Issue", "confidence": 0.94, "department": "Technical Support", "status": "Pending"}
class PredictComplaintRequest(BaseModel):
    review: str = Field(..., description="Customer review text to classify")

    @field_validator("review")
    @classmethod
    def validate_review(cls, v: str) -> str:
        if not isinstance(v, str):
            raise ValueError("Review must be a string")
        v_stripped = v.strip()
        if not v_stripped:
            raise ValueError("Review cannot be empty or whitespace only")
        if len(v) > 5000:
            raise ValueError("Review exceeds maximum allowed length of 5000 characters")
        return v

class PredictComplaintResponse(BaseModel):
    category: str
    confidence: float
    department: Optional[str] = None
    status: str

class SubmitComplaintSchema(BaseModel):
    title: Optional[str] = "Customer Review"
    description: Optional[str] = ""
    text: Optional[str] = None
    review: Optional[str] = None
    userId: Optional[str] = None
    user_id: Optional[str] = None
    userEmail: Optional[str] = None
    userName: Optional[str] = None
    order_id: Optional[str] = None
    product_id: Optional[str] = None
    product_name: Optional[str] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    department: Optional[str] = None
    confidence: Optional[float] = None

class ComplaintResponse(BaseModel):
    id: str
    userId: Optional[str] = None
    order_id: Optional[str] = None
    product_id: Optional[str] = None
    product_name: Optional[str] = None
    title: str
    description: str
    category: str
    confidence: float
    priority: str
    department: Optional[str] = None
    status: str
    assignedTo: Optional[str] = "Unassigned"
    createdAt: str
    reviewed_by: Optional[str] = None
    final_category: Optional[str] = None
    final_department: Optional[str] = None
    resolved_at: Optional[str] = None

class StatusUpdateSchema(BaseModel):
    status: str
    note: Optional[str] = None
    assignedTo: Optional[str] = None

class ManualReviewDecisionSchema(BaseModel):
    final_category: str = Field(..., description="Manually chosen category for the unclear/low-confidence review")
    final_department: Optional[str] = Field(None, description="Department (auto-mapped if omitted)")
    reviewed_by: Optional[str] = Field(None, description="Name or ID of reviewer")
    notes: Optional[str] = Field(None, description="Optional reviewer notes")

class CommentCreateSchema(BaseModel):
    text: str

class ComplaintUpdateSchema(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    department: Optional[str] = None
    status: Optional[str] = None

class SmartShopIngestSchema(BaseModel):
    type: Optional[str] = "complaint"  # 'complaint' or 'review'
    order_id: Optional[Any] = None
    product_id: Optional[Any] = None
    product_name: Optional[str] = "Product"
    customer_name: Optional[str] = "SmartShop Customer"
    customer_email: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    text: Optional[str] = None
    review_text: Optional[str] = None
    issue_type: Optional[str] = None
    rating: Optional[Any] = None
    ticket_id: Optional[str] = None

class SmartShopIngestResponse(BaseModel):
    success: bool = True
    complaint_id: str
    ticket_id: str
    category: str
    confidence: float
    priority: str
    department: Optional[str] = None
    status: str
    source: str = "SmartShop"
    message: str = "Complaint ingested and categorized successfully"
