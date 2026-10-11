"""Live probe: inspect Solvex on-disk app.db to confirm Hypothesis K (scoped-admin
hides department=NULL SmartShop "Needs Review" complaints from the dashboard)."""
import sqlite3, json, os
DB_PATH = os.path.join(os.path.dirname(__file__), "app.db")
conn = sqlite3.connect(DB_PATH)
conn.row_factory = sqlite3.Row
cur = conn.cursor()

print("== Registered Solvex users ==")
rows = cur.execute("SELECT id, email, role, department FROM users").fetchall()
for r in rows:
    dept = r["department"]
    email = r["email"]
    scoped = (
        r["role"] == "admin"
        and email != "admin@example.com"
        and dept
        and dept not in ("General", "IT", "Administrator", "All")
    )
    print(f"  id={r['id']:<4} role={r['role']:<8} dept={dept!r:<30} email={email:<40} SCOPED_ADMIN_HIDDENS_NULLS={scoped}")

print("\n== Complaints summary ==")
cc_all = cur.execute('SELECT COUNT(*) AS c FROM complaints').fetchone()["c"]
cc_shop = cur.execute('SELECT COUNT(*) AS c FROM complaints WHERE source="SmartShop"').fetchone()["c"]
cc_null = cur.execute('SELECT COUNT(*) AS c FROM complaints WHERE department IS NULL').fetchone()["c"]
cc_shop_null = cur.execute('SELECT COUNT(*) AS c FROM complaints WHERE source="SmartShop" AND department IS NULL').fetchone()["c"]
print(f"  All complaints:           {cc_all}")
print(f"  SmartShop source:         {cc_shop}")
print(f"  department IS NULL:       {cc_null}")
print(f"  SmartShop + dept NULL:    {cc_shop_null}")

print("\n== Per-source breakdown: total vs department=NULL (hidden from scoped admin) ==")
for r in cur.execute('SELECT COALESCE(source,"Solvex Web") as src, COUNT(*) as cnt, SUM(CASE WHEN department IS NULL THEN 1 ELSE 0 END) as null_dept FROM complaints GROUP BY COALESCE(source,"Solvex Web")').fetchall():
    pct_hidden = round(100.0*r["null_dept"]/r["cnt"], 1) if r["cnt"] else 0
    print(f"  {r['src']:<20}: total={r['cnt']:<4} dept_null (hidden from scoped admin)={r['null_dept']:<4} hidden_pct={pct_hidden}%")

print("\n== Hypothetical scenario: scoped admin with department='Technical Support' calls GET /api/complaints ==")
# build_department_sql_clause("Technical Support") -> LOWER(department) IN ('technical support','qa team','it support','it')
# department=NULL rows are NOT matched by this IN clause -> filtered out
q_ts = cur.execute("SELECT COUNT(*) as c FROM complaints WHERE source='SmartShop' AND department IS NULL").fetchone()["c"]
q_all = cur.execute("SELECT COUNT(*) as c FROM complaints WHERE source='SmartShop'").fetchone()["c"]
print(f"  SmartShop complaints that scoped Technical-Support admin CAN'T see (dept=NULL Needs Review): {q_ts} / {q_all}")
if q_ts > 0:
    print(f"  -> HYPOTHESIS K CONFIRMED BY DB STATE! {q_ts} SmartShop complaints are INVISIBLE to scoped admins because backend filter excludes department=NULL.")
    # sample 5
    samples = cur.execute('SELECT id, order_id, title, category, department, source, created_at FROM complaints WHERE source="SmartShop" AND department IS NULL LIMIT 5').fetchall()
    print(f"  Sample hidden rows:")
    for s in samples:
        print(f"    - {s['id']} order={s['order_id']} cat={s['category']!r} title={s['title']!r}")
else:
    print("  K not confirmed in current DB state - no hidden SmartShop rows.")

# SmartShop export endpoint probe
print("\n== SmartShop export /api/external/reviews-and-complaints HTTP probe ==")
import urllib.request
try:
    req = urllib.request.Request("http://localhost:5001/api/external/reviews-and-complaints", headers={"X-API-Key": "sgp_live_smartshop_key_2026"})
    with urllib.request.urlopen(req, timeout=5) as resp:
        data = json.loads(resp.read().decode())
        items = data.get("data", data) if isinstance(data, dict) else data
        print(f"  HTTP 200 OK, total items exported: {len(items)}")
        types = {}
        for it in items:
            t = it.get("type", "unknown")
            types[t] = types.get(t, 0) + 1
        print(f"  Breakdown by type: {types}")
        complaints = [i for i in items if i.get("type") == "complaint"]
        if complaints:
            order_ids = sorted({c.get("order_id") for c in complaints})
            print(f"  Distinct order_ids in complaint export: {order_ids[:20]}")
            print(f"  First 3 complaints ids: {[c.get('id') for c in complaints[:3]]}")
except Exception as e:
    print(f"  PROBE FAIL: {e}")

# Now test what a scoped TECH SUPPORT admin sees vs admin@example.com
print("\n== Live API probe: GET /api/complaints as Technical-Support-scoped JWT vs no filter ==")
def probe(params, label):
    import urllib.parse
    qs = urllib.parse.urlencode(params) if params else ""
    url = f"http://localhost:5000/api/complaints" + (f"?{qs}" if qs else "")
    try:
        with urllib.request.urlopen(url, timeout=8) as r:
            rows = json.loads(r.read().decode())
            rows = rows.get("complaints") or rows.get("data") or rows if isinstance(rows, dict) else rows
            shop_rows = [c for c in rows if str(c.get("source","")).lower()=="smartshop"]
            print(f"  [{label}] total={len(rows)} smartshop_source_rows={len(shop_rows)}")
            if len(shop_rows):
                print(f"    first 3 smartshop orderIds: {[c.get('orderId') for c in shop_rows[:3]]}")
    except Exception as e:
        print(f"  [{label}] FAIL: {e}")

probe({}, "NO FILTER (anonymous)")
probe({"department": "Technical Support"}, "DEPT FILTER 'Technical Support' (simulates scoped admin)")
probe({"department": "Needs Manual Review"}, "DEPT FILTER 'Needs Manual Review' (show dept NULL)")
conn.close()
print("\n-- end probe --")
