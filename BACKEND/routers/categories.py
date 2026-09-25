import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from models.database import get_db, DBWrapper

router = APIRouter(prefix="/categories", tags=["categories"])

class CategorySchema(BaseModel):
    name: str
    description: Optional[str] = ""
    priority: Optional[str] = "Medium"
    department: Optional[str] = "General"

@router.get("")
def get_categories(db: DBWrapper = Depends(get_db)):
    rows = db.execute("SELECT * FROM categories").fetchall()
    if not rows:
        return [
            {"id": "cat-1", "name": "Battery Issue", "description": "Battery life or condition problems", "priority": "Medium", "department": "General"},
            {"id": "cat-2", "name": "Charging Issue", "description": "Charging or charger problems", "priority": "Medium", "department": "General"},
            {"id": "cat-3", "name": "Power Issue", "description": "Powering on, off, or staying powered", "priority": "Medium", "department": "General"},
            {"id": "cat-4", "name": "Performance Issue", "description": "Slow, lagging, or freezing performance", "priority": "Medium", "department": "General"},
            {"id": "cat-5", "name": "Connectivity Issue", "description": "Network or device connection problems", "priority": "Medium", "department": "General"},
            {"id": "cat-6", "name": "Software Issue", "description": "Software, firmware, or application problems", "priority": "Medium", "department": "General"},
            {"id": "cat-7", "name": "Display Issue", "description": "Screen or display problems", "priority": "Medium", "department": "General"},
            {"id": "cat-8", "name": "Audio Issue", "description": "Speaker, microphone, or sound problems", "priority": "Medium", "department": "General"},
            {"id": "cat-9", "name": "Physical Damage", "description": "Physical damage to the product", "priority": "Medium", "department": "General"},
            {"id": "cat-10", "name": "Defective Product", "description": "Unspecified product failure", "priority": "Medium", "department": "General"},
            {"id": "cat-11", "name": "Build Quality Issue", "description": "Construction or durability problems", "priority": "Medium", "department": "General"},
            {"id": "cat-12", "name": "Product Quality Issue", "description": "General product quality complaints", "priority": "Medium", "department": "General"},
            {"id": "cat-13", "name": "Packaging Issue", "description": "Packaging or protection problems", "priority": "Medium", "department": "General"},
            {"id": "cat-14", "name": "Delivery Issue", "description": "Shipping or delivery problems", "priority": "Medium", "department": "General"},
            {"id": "cat-15", "name": "Wrong Product", "description": "Received a different product or variant", "priority": "Medium", "department": "General"},
            {"id": "cat-16", "name": "Missing Item", "description": "Expected item or accessory is missing", "priority": "Medium", "department": "General"},
            {"id": "cat-17", "name": "Compatibility Issue", "description": "Product does not work with another system", "priority": "Medium", "department": "General"},
            {"id": "cat-18", "name": "Feature Issue", "description": "Specific advertised feature does not work", "priority": "Medium", "department": "General"},
            {"id": "cat-19", "name": "Product Information Issue", "description": "Listing or specification information is incorrect", "priority": "Medium", "department": "General"},
            {"id": "cat-20", "name": "Return/Refund Issue", "description": "Return or refund problems", "priority": "Medium", "department": "General"},
            {"id": "cat-21", "name": "Warranty/Service Issue", "description": "Warranty, repair, or service problems", "priority": "Medium", "department": "General"},
            {"id": "cat-22", "name": "Irrelevant or Unclear", "description": "Positive, unclear, or unclassifiable review", "priority": "Low", "department": "General"},
        ]
    return [{"id": r["id"], "name": r["name"], "description": r["description"], "priority": r["priority"], "department": r["department"]} for r in rows]

@router.post("")
def create_category(data: CategorySchema, db: DBWrapper = Depends(get_db)):
    cat_id = str(uuid.uuid4())
    db.execute(
        "INSERT INTO categories (id, name, description, priority, department) VALUES (?, ?, ?, ?, ?)",
        (cat_id, data.name, data.description, data.priority, data.department)
    )
    db.commit()
    return {"id": cat_id, "name": data.name, "description": data.description, "priority": data.priority, "department": data.department}

@router.put("/{category_id}")
def update_category(category_id: str, data: CategorySchema, db: DBWrapper = Depends(get_db)):
    db.execute(
        "UPDATE categories SET name=?, description=?, priority=?, department=? WHERE id=?",
        (data.name, data.description, data.priority, data.department, category_id)
    )
    db.commit()
    return {"id": category_id, "name": data.name, "description": data.description, "priority": data.priority, "department": data.department}

@router.delete("/{category_id}")
def delete_category(category_id: str, db: DBWrapper = Depends(get_db)):
    db.execute("DELETE FROM categories WHERE id=?", (category_id,))
    db.commit()
    return {"message": "Category deleted", "id": category_id}
