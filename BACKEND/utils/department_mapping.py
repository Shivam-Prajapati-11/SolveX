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
from typing import Optional, Dict, Tuple, Any, List

# 1. Official 21-Category to Department Mapping
# Exactly 4 operational departments and 1 special destination (Needs Review)
DEPARTMENT_MAP: Dict[str, str] = {
    # Department 1: Technical Support (10 categories)
    "Battery Issue": "Technical Support",
    "Charging Issue": "Technical Support",
    "Power Issue": "Technical Support",
    "Performance Issue": "Technical Support",
    "Connectivity Issue": "Technical Support",
    "Software Issue": "Technical Support",
    "Display Issue": "Technical Support",
    "Audio Issue": "Technical Support",
    "Compatibility Issue": "Technical Support",
    "Feature Issue": "Technical Support",

    # Department 2: Order & Logistics (4 categories)
    "Delivery Issue": "Order & Logistics",
    "Packaging Issue": "Order & Logistics",
    "Missing Item": "Order & Logistics",
    "Wrong Product": "Order & Logistics",

    # Department 3: Product Quality & Warranty (5 categories)
    "Physical Damage": "Product Quality & Warranty",
    "Defective Product": "Product Quality & Warranty",
    "Build Quality Issue": "Product Quality & Warranty",
    "Product Quality Issue": "Product Quality & Warranty",
    "Warranty/Service Issue": "Product Quality & Warranty",

    # Department 4: Customer Service & Returns (2 categories)
    "Return/Refund Issue": "Customer Service & Returns",
    "Product Information Issue": "Customer Service & Returns",
}

# Special Destination
SPECIAL_DESTINATION = "Needs Review"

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
    "Irrelevant or Unclear": "Low",
}

# 3. Operational Departments List (strictly 4 operational departments)
OPERATIONAL_DEPARTMENTS: List[str] = [
    "Technical Support",
    "Order & Logistics",
    "Product Quality & Warranty",
    "Customer Service & Returns",
]

# 4. Valid routable complaint categories (strictly 21 categories)
VALID_COMPLAINT_CATEGORIES = list(DEPARTMENT_MAP.keys())

# Validation check to ensure every category has exactly one valid destination
def validate_department_mapping() -> bool:
    if len(OPERATIONAL_DEPARTMENTS) != 4:
        raise ValueError(f"Expected 4 operational departments, got {len(OPERATIONAL_DEPARTMENTS)}")
    if len(DEPARTMENT_MAP) != 21:
        raise ValueError(f"Expected 21 complaint categories, got {len(DEPARTMENT_MAP)}")
    for cat, dept in DEPARTMENT_MAP.items():
        if dept not in OPERATIONAL_DEPARTMENTS:
            raise ValueError(f"Category '{cat}' is mapped to invalid department '{dept}'")
    return True

validate_department_mapping()

# 5. Default Confidence Threshold (Experimental validation approved 0.70)
DEFAULT_CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.70"))

# 6. Unified Department Group Aliases (Bridging legacy admin departments with ML operational departments)
DEPARTMENT_GROUPS: Dict[str, List[str]] = {
    "technical support": ["Technical Support", "IT Support", "IT"],
    "order & logistics": ["Order & Logistics", "Order / Delivery Team", "Logistics", "Fulfillment", "Delivery", "Packaging"],
    "product quality & warranty": ["Product Quality & Warranty", "Product Support", "QA Team", "QA", "Quality Assurance", "Warranty"],
    "customer service & returns": ["Customer Service & Returns", "Returns", "Customer Service", "Service"],
    # Aliases for backward compatibility with existing admin accounts
    "order / delivery team": ["Order & Logistics", "Order / Delivery Team", "Logistics", "Fulfillment", "Returns", "Delivery"],
    "product support": ["Product Quality & Warranty", "Product Support", "Service"],
    "qa team": ["QA Team", "QA", "Quality Assurance", "Product Quality & Warranty"],
    "logistics": ["Logistics", "Order & Logistics", "Order / Delivery Team"],
    "fulfillment": ["Fulfillment", "Order & Logistics", "Order / Delivery Team"],
    "returns": ["Returns", "Customer Service & Returns", "Order & Logistics", "Order / Delivery Team"],
    "service": ["Service", "Product Quality & Warranty", "Customer Service & Returns", "Product Support"],
    "it support": ["IT Support", "Technical Support", "IT"],
    "operations": [
        "Technical Support", "Order & Logistics", "Product Quality & Warranty",
        "Customer Service & Returns", "Product Support", "Order / Delivery Team",
        "QA Team", "Logistics", "Fulfillment", "Returns", "Service", "Operations"
    ],
    "manual review": ["Manual Review", "Needs Review", "Unassigned"],
    "needs review": ["Needs Review", "Manual Review", "Unassigned"],
}

def get_matching_departments(department: Optional[str]) -> Optional[List[str]]:
    """
    Returns a list of matching department names for filtering queries.
    If department is None, 'All', or 'General', returns None (no department filter).
    If department is in DEPARTMENT_GROUPS, returns that group plus the department itself.
    """
    if not department:
        return None
    d = department.strip()
    if d.lower() in ("all", "general", "administrator"):
        return None
    
    group = DEPARTMENT_GROUPS.get(d.lower())
    if group:
        # Include original name and all group members
        res = list(dict.fromkeys([d] + group))
        return res
    return [d]

def build_department_sql_clause(department: Optional[str], col_name: str = "department", is_pg: bool = False) -> Tuple[str, List[Any]]:
    """
    Build SQL WHERE clause fragment and params for department filtering.
    Handles 'Manual Review' / 'None' null checks as well as multi-department alias matching.
    """
    depts = get_matching_departments(department)
    if depts is None:
        return "", []
    
    d_lower = department.lower().strip()
    if d_lower in ("manual review", "needs review", "unassigned", "null", "none"):
        return f" AND ({col_name} IS NULL OR {col_name} = 'Manual Review' OR {col_name} = 'Needs Review' OR {col_name} = 'Unassigned')", []

    placeholder = "%s" if is_pg else "?"
    placeholders = ", ".join([f"LOWER({placeholder})" for _ in depts])
    clause = f" AND LOWER({col_name}) IN ({placeholders})"
    return clause, depts

def get_configured_confidence_threshold() -> float:
    """Retrieve current confidence threshold from ENV."""
    try:
        return float(os.getenv("CONFIDENCE_THRESHOLD", "0.70"))
    except ValueError:
        return 0.70

def get_department_for_category(category: str) -> Optional[str]:
    """Return mapped department for valid 21 category, or None for 'Needs Review'."""
    clean_cat = (category or "").strip()
    return DEPARTMENT_MAP.get(clean_cat, None)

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

    clean_pred = (prediction or "").strip()

    # Special destination: Irrelevant or Unclear strictly routes to Needs Review
    if clean_pred == "Irrelevant or Unclear":
        return "Needs Review", None, "Manual Review Required", True

    if clean_pred in DEPARTMENT_MAP:
        if confidence >= threshold:
            category = clean_pred
            department = DEPARTMENT_MAP[clean_pred]
            status = "Automatically Classified"
            needs_review = False
        else:
            category = "Needs Review"
            department = None
            status = "Manual Review Required"
            needs_review = True
    else:
        # Unexpected or unmapped category: safely route to Needs Review with warning
        import logging
        logging.getLogger("department_mapping").warning(
            f"[DepartmentMapping] Unexpected/unmapped category received: {prediction!r}. Routing safely to Needs Review."
        )
        category = "Needs Review"
        department = None
        status = "Manual Review Required"
        needs_review = True

    return category, department, status, needs_review
