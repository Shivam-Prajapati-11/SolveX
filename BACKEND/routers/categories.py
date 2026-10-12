import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from models.database import get_db, DBWrapper, DEFAULT_ML_CATEGORIES
from routers.auth import get_optional_current_user, require_general_admin

router = APIRouter(prefix="/categories", tags=["categories"])

class CategorySchema(BaseModel):
    name: str
    description: Optional[str] = ""
    priority: Optional[str] = "Medium"
    department: Optional[str] = "General"

@router.get("")
def get_categories(
    department: Optional[str] = Query(None, description="Filter categories by department"),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    # Enforce strict department isolation for department-scoped admins
    if current_user and current_user.get("role") == "admin":
        user_dept = current_user.get("department")
        if user_dept and user_dept not in ("General", "IT") and current_user.get("email") != "admin@example.com":
            department = user_dept

    dept_clause = " WHERE LOWER(department) = LOWER(?)" if department else ""
    dept_params = (department,) if department else ()

    # Priority ordering: High (1) -> Medium (2) -> Low (3)
    order_clause = """
        ORDER BY 
            CASE 
                WHEN LOWER(priority) = 'high' THEN 1 
                WHEN LOWER(priority) = 'medium' THEN 2 
                ELSE 3 
            END ASC,
            name ASC
    """
    rows = db.execute(f"SELECT * FROM categories{dept_clause} {order_clause}", dept_params).fetchall()
    if not rows:
        cats = [c for c in DEFAULT_ML_CATEGORIES if not department or c.get("department", "").lower() == department.lower()]
        prio_order = {"high": 1, "medium": 2, "low": 3}
        return sorted(cats, key=lambda c: (prio_order.get(c.get("priority", "medium").lower(), 2), c.get("name", "")))
    return [{"id": r["id"], "name": r["name"], "description": r["description"], "priority": r["priority"], "department": r["department"]} for r in rows]

@router.post("/sync")
def sync_categories(
    admin: dict = Depends(require_general_admin),
    db: DBWrapper = Depends(get_db)
):
    """Sync all ML model categories into the database table. Only General Admin allowed."""
    for cat in DEFAULT_ML_CATEGORIES:
        if db.is_pg:
            cat_sql = """
                INSERT INTO categories (id, name, description, priority, department)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (name) DO UPDATE SET
                    description = EXCLUDED.description,
                    priority = EXCLUDED.priority,
                    department = EXCLUDED.department
            """
        else:
            cat_sql = """
                INSERT INTO categories (id, name, description, priority, department)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(name) DO UPDATE SET
                    description = excluded.description,
                    priority = excluded.priority,
                    department = excluded.department
            """
        try:
            db.execute(cat_sql, (cat["id"], cat["name"], cat["description"], cat["priority"], cat["department"]))
        except Exception:
            pass
    db.commit()
    rows = db.execute("SELECT * FROM categories ORDER BY name ASC").fetchall()
    return {"message": "Successfully synchronized categories", "count": len(rows), "categories": rows}

@router.post("")
def create_category(
    data: CategorySchema,
    admin: dict = Depends(require_general_admin),
    db: DBWrapper = Depends(get_db)
):
    cat_id = str(uuid.uuid4())
    db.execute(
        "INSERT INTO categories (id, name, description, priority, department) VALUES (?, ?, ?, ?, ?)",
        (cat_id, data.name, data.description, data.priority, data.department)
    )
    db.commit()
    return {"id": cat_id, "name": data.name, "description": data.description, "priority": data.priority, "department": data.department}

@router.put("/{category_id}")
def update_category(
    category_id: str,
    data: CategorySchema,
    admin: dict = Depends(require_general_admin),
    db: DBWrapper = Depends(get_db)
):
    db.execute(
        "UPDATE categories SET name=?, description=?, priority=?, department=? WHERE id=?",
        (data.name, data.description, data.priority, data.department, category_id)
    )
    db.commit()
    return {"id": category_id, "name": data.name, "description": data.description, "priority": data.priority, "department": data.department}

@router.delete("/{category_id}")
def delete_category(
    category_id: str,
    admin: dict = Depends(require_general_admin),
    db: DBWrapper = Depends(get_db)
):
    db.execute("DELETE FROM categories WHERE id=?", (category_id,))
    db.commit()
    return {"message": "Category deleted", "id": category_id}
