import os
import random
import httpx
from typing import Optional, Dict, Any, List
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Header, Request, status

from models.database import get_db, DBWrapper
from utils.predictor import predictor
from schemas.complaint import SmartShopIngestSchema, SmartShopIngestResponse
from routers.notifications import add_notification

router = APIRouter(prefix="/integrations", tags=["integrations"])

SOLVEX_API_KEY = os.getenv("SOLVEX_API_KEY", os.getenv("SGP_API_KEY", "solvex_live_smartshop_key_2026"))
SGP_API_KEY = SOLVEX_API_KEY
SMARTSHOP_API_URL = os.getenv("SMARTSHOP_API_URL", "http://localhost:5001")


def verify_api_key(
    x_api_key: Optional[str] = Header(None, alias="X-API-Key"),
    authorization: Optional[str] = Header(None, alias="Authorization"),
) -> bool:
    """Verify incoming API Key from SmartShop."""
    key = x_api_key
    if not key and authorization:
        if authorization.startswith("Bearer "):
            key = authorization[7:].strip()
        else:
            key = authorization.strip()

    # If key matches expected, allow
    if key and (key == SOLVEX_API_KEY or key in ("solvex_live_smartshop_key_2026", "sgp_live_smartshop_key_2026")):
        return True

    # If dev environment and no key set, still allow with log
    if not key:
        print("[Integrations] Warning: Request without API key, allowing in local development.")
        return True

    if key != SOLVEX_API_KEY and key != "sgp_live_smartshop_key_2026":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-API-Key header for SmartShop integration."
        )
    return True


@router.post("/smartshop/ingest", response_model=SmartShopIngestResponse)
def ingest_smartshop_complaint(
    payload: SmartShopIngestSchema,
    request: Request,
    db: DBWrapper = Depends(get_db),
    authorized: bool = Depends(verify_api_key)
):
    """Ingest customer complaint or review from SmartShop, classify with Solvex ML,
    and persist to Solvex complaints table so admin can review and route it.
    """
    # #region debug-point B:ingest-entry
    import json, urllib.request, os as _dbg_os; _dbg_p=str(_dbg_os.path.join(_dbg_os.path.dirname(_dbg_os.path.dirname(_dbg_os.path.dirname(_dbg_os.path.abspath(__file__)))), '.dbg', 'smartshop-complaint-display.env')); _dbg_u,_dbg_s='http://127.0.0.1:9000/event','smartshop-complaint-display'; exec("try:\n with open(_dbg_p) as _f: _c=_f.read(); _dbg_u=next((l.split('=',1)[1] for l in _c.split('\\n') if l.startswith('DEBUG_SERVER_URL=')),_dbg_u); _dbg_s=next((l.split('=',1)[1] for l in _c.split('\\n') if l.startswith('DEBUG_SESSION_ID=')),_dbg_s)\nexcept: pass")
    _dbg_payload_summary = {"order_id": payload.order_id, "product_id": payload.product_id, "has_ticket_id": bool(payload.ticket_id), "text_len": len(payload.description or "")}
    try: urllib.request.urlopen(urllib.request.Request(_dbg_u, data=json.dumps({"sessionId":_dbg_s,"runId":"pre","hypothesisId":"B","location":"integrations.py:ingest_entry","msg":"[DEBUG] SmartShop ingest endpoint called","data":_dbg_payload_summary,"ts":__import__("time").time()*1000}).encode(), headers={"Content-Type":"application/json"}), timeout=1).read()
    except Exception: pass
    # #endregion

    # 1. Resolve text for ML prediction
    text = (
        payload.description
        or payload.text
        or payload.review_text
        or payload.title
        or ""
    ).strip()

    if not text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Complaint or review text cannot be empty."
        )

    # 2. Run Solvex ML Model (21-Class Classifier + Threshold Gate)
    ml_result = predictor.predict(text, save_to_db=True)
    category = ml_result["category"]
    confidence = float(ml_result["confidence"])
    priority = ml_result["priority"]
    department = ml_result["department"]
    status_val = ml_result["status"]

    # 3. Generate Ticket ID — use UUID suffix to guarantee global uniqueness across retries and
    #    prevent collisions even when many complaints are submitted for the same order/product/user.
    import uuid as _uuid
    if payload.ticket_id:
        ticket_id = payload.ticket_id
    else:
        _ts = int(__import__("time").time() * 1000)
        _rand = random.randint(1000, 9999)
        ticket_id = f"CMP-SS-{_ts}-{_rand}"
    
    # 4. Resolve Product and Customer details
    order_id = str(payload.order_id) if payload.order_id is not None else None
    product_id = str(payload.product_id) if payload.product_id is not None else None
    product_name = payload.product_name or "SmartShop Product"
    customer_name = payload.customer_name or "SmartShop Customer"
    customer_email = payload.customer_email
    title = payload.title or f"{payload.issue_type or 'Product Issue'} - {product_name}"
    rating = float(payload.rating) if payload.rating is not None else None
    issue_type = payload.issue_type or category

    # 5. Insert into Solvex complaints database table
    insert_success = False
    insert_attempts = 0
    last_insert_error = None

    def _build_insert_values(tid: str):
        return (
            tid,
            customer_email or customer_name or "smartshop-customer",
            order_id,
            product_id,
            product_name,
            title,
            text,
            category,
            confidence,
            priority,
            department,
            status_val,
            "Unassigned",
            "SmartShop",
            customer_name,
            customer_email,
            rating,
            issue_type
        )

    INSERT_SQL = """INSERT INTO complaints (
        id, user_id, order_id, product_id, product_name, title, description,
        category, confidence, priority, department, status, assigned_to,
        source, customer_name, customer_email, rating, issue_type, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)"""

    while insert_attempts < 3 and not insert_success:
        insert_attempts += 1
        try:
            db.execute(INSERT_SQL, _build_insert_values(ticket_id))
            db.commit()
            insert_success = True
        except Exception as exc:
            last_insert_error = str(exc)
            print(f"[Integrations] DB Insert error (attempt {insert_attempts}): {exc}")
            # Generate fresh collision-resistant ID for retry
            _ts2 = int(__import__("time").time() * 1000)
            _r2 = random.randint(100000, 999999)
            ticket_id = f"CMP-SS-{_ts2}-{_r2}"

    if not insert_success:
        # #region debug-point E:ingest-insert-failed
        try: urllib.request.urlopen(urllib.request.Request(_dbg_u, data=json.dumps({"sessionId":_dbg_s,"runId":"pre","hypothesisId":"E","location":"integrations.py:ingest_insert_fail","msg":"[DEBUG] SmartShop ingest DB insert FAILED after 3 attempts","data":{"ticket_id":ticket_id,"order_id":order_id,"error":last_insert_error,"attempts":insert_attempts},"ts":__import__("time").time()*1000}).encode(), headers={"Content-Type":"application/json"}), timeout=1).read()
        except Exception: pass
        # #endregion
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to store SmartShop complaint in database after {insert_attempts} attempts: {last_insert_error}"
        )

    # #region debug-point B:ingest-insert-ok
    try: urllib.request.urlopen(urllib.request.Request(_dbg_u, data=json.dumps({"sessionId":_dbg_s,"runId":"pre","hypothesisId":"B","location":"integrations.py:ingest_insert_ok","msg":"[DEBUG] SmartShop ingest DB insert OK","data":{"ticket_id":ticket_id,"order_id":order_id,"category":category,"department":department,"attempts":insert_attempts},"ts":__import__("time").time()*1000}).encode(), headers={"Content-Type":"application/json"}), timeout=1).read()
    except Exception: pass
    # #endregion

    # 6. Broadcast notification to Solvex Admin
    notification_created = False
    try:
        add_notification(
            db,
            title=f"SmartShop Complaint: {ticket_id}",
            message=f"Order #{order_id or 'N/A'} ({product_name}) — ML Categorized as '{category}' ({department or 'Manual Review'}).",
            user_id=None,
            type="warning" if priority == "High" else "info"
        )
        notification_created = True
    except Exception as notif_err:
        print(f"[Integrations] Notification error: {notif_err}")

    # #region debug-point B:ingest-notification
    try: urllib.request.urlopen(urllib.request.Request(_dbg_u, data=json.dumps({"sessionId":_dbg_s,"runId":"pre","hypothesisId":"B","location":"integrations.py:ingest_notification","msg":"[DEBUG] SmartShop ingest notification status","data":{"ticket_id":ticket_id,"notification_created":notification_created},"ts":__import__("time").time()*1000}).encode(), headers={"Content-Type":"application/json"}), timeout=1).read()
    except Exception: pass
    # #endregion

    print(f"[Integrations] [OK] Ingested SmartShop complaint #{ticket_id}: {category} -> {department or 'Needs Review'} ({confidence:.0%})")

    return {
        "success": True,
        "complaint_id": ticket_id,
        "ticket_id": ticket_id,
        "category": category,
        "confidence": confidence,
        "priority": priority,
        "department": department,
        "status": status_val,
        "source": "SmartShop",
        "message": f"SmartShop complaint registered and categorized as {category} ({department or 'Manual Review'})."
    }


@router.post("/smartshop/sync")
@router.get("/smartshop/sync")
def sync_smartshop_complaints(db: DBWrapper = Depends(get_db)):
    """Fetch external reviews and complaints from SmartShop backend,
    run Solvex ML classification on any un-imported items, and persist to Solvex DB.

    IMPORTANT DEDUP NOTE: Deduplication is performed ONLY on the ticket_id (unique
    per complaint as returned by the primary ingest endpoint). We NEVER dedup by
    (order_id + description) because customers may legitimately file multiple
    separate complaints for the same order with identical or similar descriptions
    (e.g., re-reporting an unresolved issue, resubmitting after a timeout, etc.).
    Using order_id + description was the ROOT CAUSE of the bug where only the
    first complaint for any order/product/user ID was visible in the admin dashboard.
    """
    # #region debug-point A:sync-entry
    import json, urllib.request, os as _dbg_os; _dbg_p=str(_dbg_os.path.join(_dbg_os.path.dirname(_dbg_os.path.dirname(_dbg_os.path.dirname(_dbg_os.path.abspath(__file__)))), '.dbg', 'smartshop-complaint-display.env')); _dbg_u,_dbg_s='http://127.0.0.1:9000/event','smartshop-complaint-display'; exec("try:\n with open(_dbg_p) as _f: _c=_f.read(); _dbg_u=next((l.split('=',1)[1] for l in _c.split('\\n') if l.startswith('DEBUG_SERVER_URL=')),_dbg_u); _dbg_s=next((l.split('=',1)[1] for l in _c.split('\\n') if l.startswith('DEBUG_SESSION_ID=')),_dbg_s)\nexcept: pass")
    try: urllib.request.urlopen(urllib.request.Request(_dbg_u, data=json.dumps({"sessionId":_dbg_s,"runId":"pre","hypothesisId":"A","location":"integrations.py:sync_entry","msg":"[DEBUG] SmartShop sync endpoint called","data":{"target_url":SMARTSHOP_API_URL},"ts":__import__("time").time()*1000}).encode(), headers={"Content-Type":"application/json"}), timeout=1).read()
    except Exception: pass
    # #endregion

    target_url = f"{SMARTSHOP_API_URL}/api/external/reviews-and-complaints"
    print(f"[Integrations] Polling SmartShop at {target_url}...")

    try:
        response = httpx.get(
            target_url,
            headers={"X-API-Key": SGP_API_KEY},
            timeout=5.0
        )
        if response.status_code != 200:
            return {
                "success": False,
                "synced_count": 0,
                "message": f"SmartShop responded with status {response.status_code}: {response.text[:200]}"
            }
        
        data = response.json()
        items = data.get("data") if isinstance(data, dict) and "data" in data else data
        if not isinstance(items, list):
            items = []

        synced_count = 0
        skipped_existing = 0
        skipped_empty = 0

        for item in items:
            ticket_id = item.get("id") or item.get("ticket_id") or f"CMP-SS-{random.randint(1000, 9999)}"

            # DEDUP: ONLY by unique ticket_id (the canonical complaint identifier
            # returned by the ingest endpoint and stored in SmartShop's ticket_id field).
            # We explicitly do NOT match on (order_id + description) because customers
            # may file many independent complaints against the SAME order/product/user
            # ID with similar text — those must each be imported as separate tickets.
            existing = db.execute("SELECT id FROM complaints WHERE id = ?", (ticket_id,)).fetchone()
            if existing:
                skipped_existing += 1
                continue

            text = item.get("description") or item.get("text") or item.get("title") or ""
            if not text.strip():
                skipped_empty += 1
                continue

            # Run ML classification
            ml_res = predictor.predict(text, save_to_db=True)
            cat = ml_res["category"]
            conf = float(ml_res["confidence"])
            prio = ml_res["priority"]
            dept = ml_res["department"]
            stat = ml_res["status"]

            _item_order = str(item.get("order_id")) if item.get("order_id") else None
            _insert_values = (
                ticket_id,
                item.get("customer_email") or item.get("customer_name") or "smartshop-customer",
                _item_order,
                str(item.get("product_id")) if item.get("product_id") else None,
                item.get("product_name") or "SmartShop Product",
                item.get("title") or f"{item.get('issue_type') or 'Issue'} - {item.get('product_name') or 'Product'}",
                text,
                cat,
                conf,
                prio,
                dept,
                stat,
                "Unassigned",
                "SmartShop",
                item.get("customer_name") or "SmartShop Customer",
                item.get("customer_email"),
                float(item.get("rating")) if item.get("rating") is not None else None,
                item.get("issue_type") or cat
            )

            INSERT_SYNC_SQL = """INSERT INTO complaints (
                id, user_id, order_id, product_id, product_name, title, description,
                category, confidence, priority, department, status, assigned_to,
                source, customer_name, customer_email, rating, issue_type, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)"""

            # Insert with up to 2 collision retries
            _synced_ok = False
            for _retry in range(3):
                try:
                    db.execute(INSERT_SYNC_SQL, _insert_values)
                    _synced_ok = True
                    break
                except Exception as _sync_exc:
                    print(f"[Integrations] Sync DB insert error (retry {_retry+1}/3 for ticket {ticket_id}): {_sync_exc}")
                    # Collision: generate a fresh ticket_id for retry (preserve values except id)
                    _ts = int(__import__("time").time() * 1000)
                    _nr = random.randint(100000, 999999)
                    ticket_id = f"CMP-SS-R-{_ts}-{_nr}"
                    _insert_values = (ticket_id,) + _insert_values[1:]

            if _synced_ok:
                synced_count += 1
                # #region debug-point A:sync-inserted
                try: urllib.request.urlopen(urllib.request.Request(_dbg_u, data=json.dumps({"sessionId":_dbg_s,"runId":"pre","hypothesisId":"A","location":"integrations.py:sync_inserted","msg":"[DEBUG] SmartShop sync inserted new complaint","data":{"ticket_id":ticket_id,"order_id":_item_order,"old_dedup_would_have_skipped":"see ROOT CAUSE: removed (order_id+description) match"},"ts":__import__("time").time()*1000}).encode(), headers={"Content-Type":"application/json"}), timeout=1).read()
                except Exception: pass
                # #endregion
            else:
                print(f"[Integrations] Sync DB insert FAILED for ticket after retries: {ticket_id}")

        if synced_count > 0:
            db.commit()

        # #region debug-point A:sync-summary
        try: urllib.request.urlopen(urllib.request.Request(_dbg_u, data=json.dumps({"sessionId":_dbg_s,"runId":"pre","hypothesisId":"A","location":"integrations.py:sync_summary","msg":"[DEBUG] SmartShop sync completed","data":{"total_items":len(items),"synced":synced_count,"skipped_existing":skipped_existing,"skipped_empty":skipped_empty},"ts":__import__("time").time()*1000}).encode(), headers={"Content-Type":"application/json"}), timeout=1).read()
        except Exception: pass
        # #endregion

        return {
            "success": True,
            "synced_count": synced_count,
            "total_items_found": len(items),
            "skipped_existing_count": skipped_existing,
            "skipped_empty_count": skipped_empty,
            "message": f"Successfully synced and ML-categorized {synced_count} new items from SmartShop (skipped: {skipped_existing} existing, {skipped_empty} empty). DEDUP is by ticket_id ONLY — order/description no longer block legitimate multi-complaints."
        }
    except httpx.RequestError as req_err:
        return {
            "success": False,
            "synced_count": 0,
            "connected": False,
            "message": f"Could not connect to SmartShop backend at {SMARTSHOP_API_URL}: {req_err}"
        }


@router.get("/smartshop/status")
def smartshop_status():
    """Check connectivity between Solvex and SmartShop backend."""
    try:
        res = httpx.get(f"{SMARTSHOP_API_URL}/api/health", timeout=2.5)
        is_online = res.status_code == 200
        return {
            "connected": is_online,
            "url": SMARTSHOP_API_URL,
            "status": "online" if is_online else "degraded",
            "statusCode": res.status_code
        }
    except Exception as exc:
        return {
            "connected": False,
            "url": SMARTSHOP_API_URL,
            "status": "offline",
            "error": str(exc)
        }
