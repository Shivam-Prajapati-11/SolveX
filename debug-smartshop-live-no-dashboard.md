# Debug Session: smartshop-live-no-dashboard

Status: **[OPEN]**

## Bug Description
Despite applying the dedup-clause fix, Supabase-merge fix, collision-hardening fix, and passing all 3 synthetic E2E tests — when a real user actually submits a complaint through the live SmartShop frontend/backend, the complaint does **NOT** appear in the Solvex admin dashboard's ComplaintManagement page. Synthetic tests (which mocked sync via `httpx.get` patch and used FastAPI `TestClient` in-process) passed, so the bug lives in a REAL-TIME path that the synthetic tests did not exercise end-to-end: either the SmartShop→Solvex HTTP transmit, the actual Solvex backend listener, or the admin frontend's default filters.

## Symptoms (Actual vs Expected)
| Aspect | Expected | Actual |
|--------|----------|--------|
| SmartShop `POST /api/complaints` submission | Complaint is (a) stored in SmartShop Supabase, (b) pushed live to Solvex `/ingest`, (c) returned by Solvex `GET /api/complaints`, (d) rendered as a row in Solvex admin ComplaintManagement table | User reports **(d) never happens** after submitting from SmartShop. |
| Solvex `GET /api/complaints` | Returns all rows including SmartShop source ones | Unknown (needs runtime check — test passed with direct API call but real dashboard may apply default frontend filters) |
| Notifications | Notifications fire only for rows actually inserted into `complaints` table | Prior report said notifications DO appear without dashboard rows, but current user report is silent on notifications — focus on "complaint row not in dashboard" |

## Reproduction Steps (for runtime evidence)
1. Ensure SmartShop backend is listening on `http://localhost:5001`
2. Ensure Solvex backend is listening on `http://localhost:5000`
3. Ensure TRAE Debug Server is capturing for session `smartshop-live-no-dashboard`
4. In SmartShop frontend or via curl, submit 2 distinct complaints against the SAME order_id
5. Immediately query Solvex `GET /api/complaints` with and without source filter
6. Open Solvex admin ComplaintManagement page (or check exact query it sends)
7. Inspect NDJSON log events for:
   - SmartShop transmit request status to `/integrations/smartshop/ingest`
   - Solvex ingest entry + DB insert ok/fail events
   - Solvex GET complaint filter params actually sent by frontend

---

## Falsifiable Hypotheses

| ID | Hypothesis | Likelihood | How to Falsify (Instrumentation / Observation Point) |
|----|-----------|-----------|------------------------------------------------------|
| **F** | **SmartShop HTTP transmit to Solvex fails at runtime.** Solvex backend isn't actually running on port 5000, or `SGP_API_URL`/`ML_API_URL` env vars in SmartShop `.env` point somewhere wrong/empty, or API key differs between envs, or axios 8 s timeout fires. The complaint is saved to SmartShop's Supabase locally but never reaches Solvex ingest. Synthetic `TestClient` tests bypassed the real axios transmit layer entirely so they couldn't catch this. | **HIGH** | Check: (i) `sgpIntegrationService.sendComplaintToSGP()` HTTP status + response body logged at D:transmit-sgp and D:sgp-response debug points in SmartShop. (ii) Does Solvex backend show B:ingest-entry for the complaint? |
| **G** | **Frontend ComplaintManagement applies a HARDCODED DEFAULT FILTER that excludes SmartShop complaints** (e.g., `status != "Needs Review"`, or `source != "SmartShop"`, or `department != null` filter that matches nothing for `category="Needs Review"`). Direct GET in tests used no filters, so they saw the rows, but the React page sends different query params. | **HIGH** | Inspect exact URL + query string sent by ComplaintManagement `complaintService.getAll(filters)` call; compare against a direct manual `curl` to the same endpoint with no filters. If `curl` shows rows but page doesn't, this is confirmed. |
| **H** | **API-key / authorization mismatch on the real Solvex ingest path.** SmartShop uses `SGP_API_KEY=solvex_key_2026` but Solvex integration endpoint expects `sgp_live_smartshop_key_2026` (or vice versa, because each has a DIFFERENT default fallback in code and they're not reading from a shared `.env`). Ingest returns HTTP 401 Unauthorized which axios swallows, complaint never inserts, but since SmartShop's local `createComplaint` still proceeds with a fallback local ticket + stores to Supabase, the user "sees" the complaint in *their* SmartShop history, while a notification from some other notif-insert path may or may not fire. | **MEDIUM** | Check B:ingest-entry at Solvex side — if event never fires despite SmartShop D:transmit-sgp firing, it's a transport/auth issue. Also log response statusCode + error message in D:sgp-response. |
| **I** | **Ticket_id returned by Solvex ingest vs what SmartShop stores in Supabase are different,** causing the later Solvex `sync` to think the ticket is "new" every time but some downstream layer (or dedup inside GET /api/complaints we missed) drops them. The `exportRecentForSGP` emits `id: c.ticket_id` (from SmartShop Supabase), but ingest returned a DIFFERENT `ticket_id` in its response body and SmartShop never updated its stored `ticket_id` to match Solvex's canonical one — so the sync endpoint's "only by ticket_id" dedup fails to match, and the complaint is re-inserted with a new ID repeatedly OR marked skipped when it shouldn't. | **MEDIUM** | Cross-reference D:create-saved's `savedToSupabase.ticket_id` (SmartShop side) against B:ingest-insert-ok's `ticket_id` (Solvex side). They must be equal for sync to later recognise the row. Also check `sgpIntegrationService` response handling — does it overwrite the locally-generated ticket_id with whatever Solvex returns? Look at `createComplaint` assignment of `ticket_id = sgp_response.data.ticket_id || …`. |
| **J** | **SQLite / Postgres mismatch between test and live.** Test uses SQLite `app.db` in current directory of the test runner. Live Solvex backend may have `DATABASE_URL` env set to a PostgreSQL Supabase URL and writes to a DIFFERENT database than the one the test modified. Or vice-versa: Solvex writes to SQLite but the ComplaintManagement frontend's `complaintService.getAll` points to a different backend base URL (Vite proxy misconfigured). | **LOW-MEDIUM** | Compare: Solvex `[Startup] Initializing database…` log line + `app.db` file modification time after ingest vs a direct `SELECT count(*) FROM complaints WHERE source='SmartShop'` SQL run against both live DB connection AND any configured `DATABASE_URL`. Also check Frontend `.env` `VITE_API_BASE_URL` or vite.config proxy target. |

---

## Evidence Log

| Hyp ID | Status (Pending/Confirmed/Rejected) | Evidence (NDJSON log lines / runtime observation) |
|--------|--------------------------------------|---------------------------------------------------|
| F | Pending | — |
| G | Pending | — |
| H | Pending | — |
| I | Pending | — |
| J | Pending | — |

---

## Root Cause Conclusion
TBD after runtime evidence.

## Fix Applied
TBD after runtime evidence.

## Post-Fix Verification
Pre-fix NDJSON vs Post-fix NDJSON comparison will be placed here.

## Cleanup
**Pending user confirmation.** Instrumentation and debug environment cleanup performed only after user selects status A (Fixed).
