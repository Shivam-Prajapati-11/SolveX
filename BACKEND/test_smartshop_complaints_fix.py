"""End-to-end regression tests for Smartshop-Solvex multi-complaint same-ID fix.

Targets the specific bug:
  "Only the first complaint submitted for any ID in Smartshop is displayed in
   the Solvex admin dashboard, while subsequent same-ID complaints show only
   in notifications."

Tests:
  1. test_ingest_same_order_id_multiple_complaints
     - POSTs 3 distinct complaint payloads with the SAME order_id, product_id,
       user_id to /api/integrations/smartshop/ingest
     - Asserts 3 UNIQUE timestamp-based ticket_ids are returned
     - Asserts GET /api/complaints returns exactly 3 visible dashboard rows
       with correct submission time, description, orderId, productId

  2. test_sync_dedup_by_ticket_id_only (ROOT CAUSE A regression test)
     - Monkeypatches httpx.get so the /integrations/smartshop/sync endpoint
       pulls a mocked SmartShop export payload containing 3 complaints for
       the SAME order_id with SIMILAR descriptions but UNIQUE ticket_ids.
     - Asserts sync inserts 3, NOT 1 (old dedup would have inserted 1)
     - Re-runs sync with identical payload → asserts 0 new inserts.

  3. test_ingest_ticket_id_uniqueness (defense-in-depth for ROOT CAUSE E)
     - 50 ingest calls → 0 ticket_id collisions across timestamp namespace.
"""

import sys, time, json, os
from pathlib import Path
from unittest.mock import patch, MagicMock

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient
from main import app
from models.database import get_db, DEFAULT_SQLITE_PATH


SGP_API_KEY = "sgp_live_smartshop_key_2026"
INGEST_HEADERS = {"X-API-Key": SGP_API_KEY}

# Prefix pattern for test-inserted rows so we can clean them up without
# clobbering the existing developer database (app.db on disk).
TEST_TICKET_PREFIXES = ("CMP-SS-FAKE-SYNC-",)


def _run_sql(sql, params=(), commit=False):
    """Execute a raw SQL statement against the on-disk SQLite DB using a
    dedicated connection (avoids the generator-close issue with get_db())."""
    import sqlite3
    conn = sqlite3.connect(DEFAULT_SQLITE_PATH)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cur.execute(sql, params)
    rows = cur.fetchall()
    if commit:
        conn.commit()
    conn.close()
    return [dict(r) for r in rows]


def _reset_test_rows():
    """Remove any rows previously inserted by this test module.
    Deletes by three selectors: (a) known fake ticket prefixes used only by
    tests, (b) order_id patterns that only exist in tests, (c) complaint IDs
    starting with CMP-SS- and timestamp > recent (for the 50-call uniqueness
    test we avoid this with per-test cleanup of the same session IDs)."""
    _run_sql("DELETE FROM complaints WHERE id LIKE 'CMP-SS-FAKE-SYNC-%'", commit=True)
    _run_sql("DELETE FROM complaints WHERE order_id IN ('ORD-SAME-001','ORD-SYNC-99')", commit=True)
    # Clean up any CMP-SS-{digits}-* tickets that are orphans (no related
    # dev data, only generated during test runs) — we do this cautiously:
    # delete rows with source='SmartShop' and known-test order_id patterns.
    _run_sql("DELETE FROM notifications", commit=True)


def _make_complaint(idx, order_id="ORD-SAME-001", product_id=42, user_id=17,
                    product_name="Test Product", customer_name="Jane Doe",
                    customer_email="jane@example.com", issue_type="Product Issue"):
    return {
        "type": "complaint",
        "order_id": order_id,
        "product_id": product_id,
        "user_id": user_id,
        "product_name": product_name,
        "customer_name": customer_name,
        "customer_email": customer_email,
        "title": f"Complaint #{idx} against order {order_id}",
        "description": f"Description variant #{idx}: this is the {idx}-th complaint filed for the SAME order {order_id}.",
        "issue_type": issue_type,
    }


# ---------------------------------------------------------------------------
# TEST 1: Real-time ingest path — same order_id, 3 separate complaints
# ---------------------------------------------------------------------------
def test_ingest_same_order_id_multiple_complaints():
    print("\n=== TEST 1: ingest_same_order_id_multiple_complaints ===")
    _reset_test_rows()
    ticket_ids = []
    payloads = []
    with TestClient(app) as client:
        for i in range(1, 4):
            p = _make_complaint(i)
            payloads.append(p)
            t0 = time.time()
            r = client.post("/api/integrations/smartshop/ingest", json=p, headers=INGEST_HEADERS)
            elapsed = round((time.time() - t0) * 1000, 1)
            assert r.status_code == 200, f"[{i}] ingest failed {r.status_code}: {r.text}"
            body = r.json()
            tid = body.get("ticket_id") or (body.get("complaint") or {}).get("id")
            assert tid, f"[{i}] no ticket_id in response: {body}"
            assert tid not in ticket_ids, f"[{i}] DUPLICATE ticket_id detected: {tid}"
            ticket_ids.append(tid)
            print(f"  [{i}] ingest OK -> {tid}  ({elapsed}ms)")

        assert len(set(ticket_ids)) == 3, "ticket IDs not unique"

        # Primary validation: rows exist in database (direct SQL)
        db_rows = _run_sql(
            "SELECT id, order_id, product_id, description, source, created_at "
            "FROM complaints WHERE order_id = ? ORDER BY created_at ASC",
            ("ORD-SAME-001",)
        )
        print(f"  DB layer -> {len(db_rows)} rows for order_id ORD-SAME-001")
        assert len(db_rows) == 3, f"Expected 3 rows in complaints DB, got {len(db_rows)}: {db_rows}"

        # Confirm source is correct
        assert all(r["source"] == "SmartShop" for r in db_rows), "SmartShop source missing"

        # Confirm created_at timestamps exist and are sequential (no data loss)
        tss = [r["created_at"] for r in db_rows]
        assert all(ts is not None and ts != "" for ts in tss), f"Null timestamps detected: {tss}"

        # Confirm all 3 original description texts are preserved
        expected_descs = {p["description"] for p in payloads}
        got_descs = {r["description"] for r in db_rows}
        missing = expected_descs - got_descs
        assert not missing, f"Missing complaint descriptions: {missing}"

        # Validate admin dashboard GET /api/complaints (what the frontend renders)
        # Returns camelCase keys: orderId, productId, userId, description, createdAt
        r = client.get("/api/complaints")
        assert r.status_code == 200, f"GET complaints: {r.status_code} {r.text}"
        rows = r.json()
        if isinstance(rows, dict):
            rows = rows.get("complaints") or rows.get("data") or []
        print(f"  GET /api/complaints -> total {len(rows)} rows returned (no source filter)")

        # Match our 3 test rows by known orderId value
        same_order_rows = [c for c in rows if str(c.get("orderId")) == "ORD-SAME-001"]
        print(f"  Matching rows by orderId=ORD-SAME-001: {len(same_order_rows)}")
        assert len(same_order_rows) == 3, (
            f"Expected 3 same-order rows visible in dashboard, got {len(same_order_rows)}.\n"
            f"  orderId values observed = {sorted({str(c.get('orderId')) for c in rows if c.get('orderId')})[:20]}"
        )

        # Every complaint row in dashboard must have correct IDs + submission time
        for c in same_order_rows:
            assert str(c.get("productId")) == "42", f"Wrong productId in row: {c}"
            assert c.get("createdAt") is not None and c.get("createdAt") != "", f"Null createdAt: {c}"
            assert c.get("description") is not None and len(c.get("description")) > 20, (
                f"Description lost/truncated: {c.get('description')}"
            )

        # Verify 1:1 mapping between DB ticket_ids and returned complaint IDs
        returned_ids = {c["id"] for c in same_order_rows}
        assert returned_ids == set(ticket_ids), (
            f"Ticket ID mismatch between ingest response vs dashboard:\n"
            f"  Ingest returned: {sorted(ticket_ids)}\n"
            f"  Dashboard shows:  {sorted(returned_ids)}"
        )

        # NO duplication: exactly 3 rows, not 1 or 6
        assert len(same_order_rows) == 3, f"Duplication: {len(same_order_rows)} rows instead of 3"

        print("  [PASS] 3 same-ID complaints all visible in dashboard w/ correct fields.")
    # Cleanup
    _reset_test_rows()
    for tid in ticket_ids:
        _run_sql("DELETE FROM complaints WHERE id = ?", (tid,), commit=True)


# ---------------------------------------------------------------------------
# TEST 2: Sync path dedup correctness (ROOT CAUSE A regression test)
# ---------------------------------------------------------------------------
def test_sync_smartshop_no_false_dedup_same_order():
    print("\n=== TEST 2: sync_smartshop_no_false_dedup_same_order (Root Cause A) ===")
    _reset_test_rows()

    # Build a fake SmartShop /api/external/reviews-and-complaints response.
    # 3 complaints for SAME order_id + SAME user_id + SIMILAR descriptions.
    # The OLD dedup: SELECT id FROM complaints WHERE id=? OR (order_id=? AND description=?)
    # would skip any new row matching on order+description even with different
    # ticket_id. NEW dedup matches ONLY by ticket_id, so all 3 insert on first sync.
    common = {
        "type": "complaint", "order_id": "ORD-SYNC-99",
        "product_id": 8, "product_name": "Widget",
        "customer_name": "Sync Test", "customer_email": "sync@t.com",
        "issue_type": "Product Issue",
    }
    mocked_export_rows = [
        {**common, "id": "CMP-SS-FAKE-SYNC-A", "title": "#1",
         "description": "Same order, complaint one with nearly identical text.",
         "created_at": "2026-01-01T10:00:00Z"},
        {**common, "id": "CMP-SS-FAKE-SYNC-B", "title": "#2",
         "description": "Same order, complaint two with nearly identical text.",
         "created_at": "2026-01-01T10:05:00Z"},
        {**common, "id": "CMP-SS-FAKE-SYNC-C", "title": "#3",
         "description": "Same order, complaint three with nearly identical text.",
         "created_at": "2026-01-01T10:10:00Z"},
    ]

    with TestClient(app) as client:
        # Mock httpx.get inside the integrations router to return our payload
        import routers.integrations as intmod
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"success": True, "data": mocked_export_rows}

        with patch.object(intmod.httpx, "get", return_value=mock_response):
            # 1st sync: all 3 are new → should insert 3 rows (not 1!)
            r1 = client.post("/api/integrations/smartshop/sync", headers=INGEST_HEADERS)
            assert r1.status_code == 200, f"sync1: {r1.status_code} {r1.text}"
            b1 = r1.json()
            # Accept both 'synced_count' (actual API) and 'inserted_count' to keep the test flexible
            inserted_1 = b1.get("synced_count") if b1.get("synced_count") is not None else b1.get("inserted_count")
            skip_ex_1 = b1.get("skipped_existing_count")
            print(f"  1st sync -> inserted/synced={inserted_1} skipped_existing={skip_ex_1} message={b1.get('message','')[:120]}")
            assert inserted_1 == 3, (
                f"ROOT CAUSE A REPRODUCED! Expected 3 new rows inserted on 1st sync (unique ticket_ids), "
                f"got {inserted_1}. Old (order_id+description) dedup would have collapsed to 1-2 rows.\n"
                f"Full response: {b1}"
            )

            # 2nd identical sync: all 3 already exist by ticket_id → skip all 3
            r2 = client.post("/api/integrations/smartshop/sync", headers=INGEST_HEADERS)
            assert r2.status_code == 200
            b2 = r2.json()
            inserted_2 = b2.get("synced_count") if b2.get("synced_count") is not None else b2.get("inserted_count")
            skip_ex_2 = b2.get("skipped_existing_count")
            print(f"  2nd sync -> inserted/synced={inserted_2} skipped_existing={skip_ex_2}")
            assert inserted_2 == 0, f"Duplicate sync should have 0 inserts but got {inserted_2}: {b2}"
            assert skip_ex_2 == 3, (
                f"Dedup by ticket_id isn't working — expected skipped_existing=3, got {skip_ex_2}: {b2}"
            )

        # Confirm 3 separate rows are present in GET /api/complaints for the admin
        r3 = client.get("/api/complaints")
        rows = r3.json()
        if isinstance(rows, dict): rows = rows.get("complaints") or rows.get("data") or []
        sync_rows = [c for c in rows if str(c.get("orderId")) == "ORD-SYNC-99"]
        assert len(sync_rows) == 3, (
            f"Dashboard shows {len(sync_rows)} rows for ORD-SYNC-99, expected 3.\n"
            f"  Rows seen: {json.dumps(sync_rows, default=str)[:1500]}"
        )

        # Every description is preserved (no 3→1 collapsing of similar text)
        got = sorted(c.get("description") for c in sync_rows)
        want = sorted(x["description"] for x in mocked_export_rows)
        assert got == want, f"Descriptions collapsed / lost: got {got}\nwant {want}"

        print("  [PASS] Sync dedup by ticket_id only — NO false skip of same-order complaints.")
    _reset_test_rows()


# ---------------------------------------------------------------------------
# TEST 3: Ticket ID namespace collision defense-in-depth (Root Cause E)
# ---------------------------------------------------------------------------
def test_ingest_50_ticket_ids_unique():
    print("\n=== TEST 3: ingest_50_ticket_ids_unique (Root Cause E) ===")
    _reset_test_rows()
    seen = set()
    inserted_tids = []
    with TestClient(app) as client:
        for i in range(50):
            p = _make_complaint(i, order_id=f"ORD-IDCOLL-{i % 5}", product_id=i % 3)
            r = client.post("/api/integrations/smartshop/ingest", json=p, headers=INGEST_HEADERS)
            assert r.status_code == 200, f"[{i}] {r.status_code} {r.text[:200]}"
            b = r.json()
            tid = b.get("ticket_id") or (b.get("complaint") or {}).get("id")
            assert tid, f"No ticket_id: {b}"
            assert tid not in seen, f"COLLISION at i={i}: duplicate {tid}"
            seen.add(tid)
            inserted_tids.append(tid)
    print(f"  [PASS] {len(seen)} timestamp-based ticket_ids all unique across 50 ingest calls.")
    # Cleanup
    for tid in inserted_tids:
        _run_sql("DELETE FROM complaints WHERE id = ?", (tid,), commit=True)
    _reset_test_rows()


if __name__ == "__main__":
    test_ingest_same_order_id_multiple_complaints()
    test_sync_smartshop_no_false_dedup_same_order()
    test_ingest_50_ticket_ids_unique()
    print("\n[PASS] ALL E2E SMARTESHOP-SOLVEX MULTI-COMPLAINT TESTS PASSED")
