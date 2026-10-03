"""Centralized Department Mapping and Routing Configuration for 21-Class Classifier.

Routing Rules:
1. Model classifies review across 21 valid complaint categories.
2. If confidence >= threshold:
   - Category = predicted complaint category
   - Department = mapped department (Technical Support, Product Support, Order / Delivery Team)
   - Status = 'Automatically Classified'
   - needs_review = False
3. If confidence < threshold:
   - Category = 'Needs Review'
   - Department = None
   - Status = 'Manual Review Required'
   - needs_review = True
4. 'Irrelevant or Unclear' is NEVER predicted or returned.
"""

from __future__ import annotations
import os
from typing import Optional, Dict, Tuple, Any

# 1. Official 21-Category to Department Mapping
DEPARTMENT_MAP: Dict[str, str] = {
    # TECHNICAL SUPPORT (10 categories)
    "Audio Issue": "Technical Support",
    "Charging Issue": "Technical Support",
    "Connectivity Issue": "Technical Support",
    "Battery Issue": "Technical Support",
    "Display Issue": "Technical Support",
    "Software Issue": "Technical Support",
    "Compatibility Issue": "Technical Support",
    "Performance Issue": "Technical Support",
    "Feature Issue": "Technical Support",
    "Power Issue": "Technical Support",

    # PRODUCT SUPPORT (6 categories)
    "Defective Product": "Product Support",
    "Physical Damage": "Product Support",
    "Build Quality Issue": "Product Support",
    "Product Quality Issue": "Product Support",
    "Product Information Issue": "Product Support",
    "Warranty/Service Issue": "Product Support",

    # ORDER / DELIVERY TEAM (5 categories)
    "Return/Refund Issue": "Order / Delivery Team",
    "Packaging Issue": "Order / Delivery Team",
    "Missing Item": "Order / Delivery Team",
    "Delivery Issue": "Order / Delivery Team",
    "Wrong Product": "Order / Delivery Team",
}

# 2. Priority Mapping by Category
PRIORITY_MAP: Dict[str, str] = {
    "Battery Issue": "High",
    "Charging Issue": "Medium",
    "Power Issue": "Medium",
    "Performance Issue": "Medium",
    "Connectivity Issue": "Medium",
    "Software Issue": "Medium",
    "Display Issue": "Medium",
    "Audio Issue": "Medium",
    "Defective Product": "High",
    "Physical Damage": "High",
    "Build Quality Issue": "Medium",
    "Product Quality Issue": "Medium",
    "Missing Item": "High",
    "Delivery Issue": "Medium",
    "Wrong Product": "Medium",
    "Packaging Issue": "Medium",
    "Compatibility Issue": "Medium",
    "Feature Issue": "Medium",
    "Product Information Issue": "Medium",
    "Return/Refund Issue": "Medium",
    "Warranty/Service Issue": "Medium",
    "Needs Review": "Low",
}

# 3. Operational Departments List
OPERATIONAL_DEPARTMENTS = [
    "Technical Support",
    "Product Support",
    "Order / Delivery Team"
]

# 4. Valid routable complaint categories (strictly 21 categories)
VALID_COMPLAINT_CATEGORIES = list(DEPARTMENT_MAP.keys())

# 5. Default Confidence Threshold (Experimental validation approved 0.70)
DEFAULT_CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.70"))

def get_configured_confidence_threshold() -> float:
    """Retrieve current confidence threshold from ENV."""
    try:
        return float(os.getenv("CONFIDENCE_THRESHOLD", "0.70"))
    except ValueError:
        return 0.70

def get_department_for_category(category: str) -> Optional[str]:
    """Return mapped department for valid 21 category, or None for 'Needs Review'."""
    return DEPARTMENT_MAP.get(category, None)

def route_complaint(
    prediction: str,
    confidence: float,
    threshold: Optional[float] = None
) -> Tuple[str, Optional[str], str, bool]:
    """Determine final category, department, status, and needs_review flag.
    
    Returns:
        (category, department, status, needs_review)
    """
    if threshold is None:
        threshold = get_configured_confidence_threshold()

    if confidence >= threshold and prediction in DEPARTMENT_MAP:
        category = prediction
        department = DEPARTMENT_MAP[category]
        status = "Automatically Classified"
        needs_review = False
    else:
        category = "Needs Review"
        department = None
        status = "Manual Review Required"
        needs_review = True

    return category, department, status, needs_review
