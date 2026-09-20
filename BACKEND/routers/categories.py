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
            {"id": "cat-1", "name": "Battery Issue", "description": "Power and battery problems", "priority": "High", "department": "QA Team"},
            {"id": "cat-2", "name": "Delivery Issue", "description": "Shipping delays", "priority": "Medium", "department": "Logistics"},
            {"id": "cat-3", "name": "Packaging Issue", "description": "Torn or damaged packaging", "priority": "Medium", "department": "Logistics"},
            {"id": "cat-4", "name": "Physical Damage", "description": "Broken or cracked product", "priority": "High", "department": "QA Team"}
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
