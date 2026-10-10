# Debug Session: smartshop-complaint-display
- **Status**: [OPEN]
- **Issue**: Only the FIRST complaint submitted for any ID in Smartshop is displayed in Solvex admin dashboard; subsequent complaints for same ID only appear in user notifications and are NOT visible in admin dashboard.
- **Debug Server**: http://127.0.0.1:9000/event
- **Log File**: .dbg/trae-debug-log-smartshop-complaint-display.ndjson

## Reproduction Steps
1. Start Smartshop backend and login as customer
2. Submit complaint #1 for Order ID ORD-7001 → Observe: appears in Solvex dashboard ✓
3. Submit complaint #2 (different text) for SAME Order ID ORD-7001 → Observe: notification created but complaint NOT in Solvex dashboard ✗
4. Submit complaint #3 for same user/order → Same failure

## Hypotheses & Verification
| ID | Hypothesis | Likelihood | Effort | Evidence |
|----|------------|------------|--------|----------|
| A | Sync endpoint dedup logic `(order_id = ? AND description = ?)` matches same-order complaints incorrectly even with different descriptions, causing skip on sync poll | High | Low | Pending |
| B | Ingest endpoint silently fails for subsequent same-ID complaints due to unhandled DB constraint or state bug; notifications still fire because code is after commit | Medium | Low | Pending |
| C | GET complaints API or Frontend filter has implicit dedup per order_id/user_id showing only first match | Medium | Low | Pending |
| D | Smartshop sendComplaintToSGP only transmits first complaint per order due to cached state or missing payload field | Medium | Low | Pending |
| E | Ticket ID collision handling generates duplicate key that causes INSERT failure on DB side, notification fires from error-handler path incorrectly | Low | Low | Pending |

## Log Evidence
[To be populated after instrumentation runs]

## Verification Conclusion
[To be populated after pre/post fix comparison]
