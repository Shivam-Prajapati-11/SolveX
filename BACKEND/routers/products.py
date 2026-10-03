"""Products router for Customer Store/Browse flow."""
from fastapi import APIRouter, Depends, HTTPException
from models.database import get_db, DBWrapper

router = APIRouter(prefix="/products", tags=["products"])

@router.get("")
def list_products(db: DBWrapper = Depends(get_db)):
    rows = db.execute("SELECT * FROM products ORDER BY id ASC").fetchall()
    return rows

@router.get("/{product_id}")
def get_product(product_id: str, db: DBWrapper = Depends(get_db)):
    row = db.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Product not found")
    return row
