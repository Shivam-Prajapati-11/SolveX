"""Orders router for Customer Purchase and Order Tracking flow."""
import uuid
from typing import Optional
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, Query
from models.database import get_db, DBWrapper
from routers.auth import get_optional_current_user

router = APIRouter(prefix="/orders", tags=["orders"])

class CreateOrderSchema(BaseModel):
    product_id: str
    product_name: Optional[str] = None
    quantity: Optional[int] = 1
    customer_id: Optional[str] = None
    customer_name: Optional[str] = None

@router.get("")
def list_orders(
    customer_id: Optional[str] = Query(None, alias="userId"),
    customer_id_alt: Optional[str] = Query(None, alias="customer_id"),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    target_id = customer_id or customer_id_alt
    if not target_id and current_user and current_user.get("role") != "admin":
        target_id = current_user.get("id")

    query = "SELECT * FROM orders"
    params = ()
    if target_id:
        query += " WHERE customer_id = ?"
        params = (target_id,)

    query += " ORDER BY created_at DESC"
    rows = db.execute(query, params).fetchall()
    return rows

@router.post("")
def create_order(
    data: CreateOrderSchema,
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    # Lookup product details
    prod = db.execute("SELECT * FROM products WHERE id = ?", (data.product_id,)).fetchone()
    if not prod:
        raise HTTPException(status_code=404, detail="Product not found")

    order_id = f"ORD-{uuid.uuid4().hex[:6].upper()}"
    cust_id = data.customer_id or (current_user.get("id") if current_user else "user-1")
    cust_name = data.customer_name or (current_user.get("name") if current_user else "Customer")
    prod_name = data.product_name or prod["name"]
    qty = max(1, data.quantity or 1)
    total = round(prod["price"] * qty, 2)

    db.execute(
        """INSERT INTO orders (id, customer_id, customer_name, product_id, product_name, quantity, total_amount, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'Delivered')""",
        (order_id, cust_id, cust_name, data.product_id, prod_name, qty, total)
    )
    db.commit()

    created = db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    return created
