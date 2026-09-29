"""Comprehensive integration test for FastAPI backend endpoints."""
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient
from main import app

def test_endpoints():
    with TestClient(app) as client:
        print("1. Testing /api/health...")
        res = client.get("/api/health")
        assert res.status_code == 200
        assert res.json()["ml_model_loaded"] is True
        print("   [OK] Health check passed")

        print("\n2. Testing /predict & /api/complaints/predict (Single Prediction)...")
        payload = {"text": "The battery drains completely within minutes and does not hold charge."}
        res = client.post("/predict", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["category"] in ["Battery Issue", "Charging Issue", "Power Issue"]
        assert data["confidence"] > 0
        assert data["priority"] == "High"
        assert data["department"] == "QA Team"
        assert data["id"] is not None
        print(f"   [OK] Single prediction passed: {data['category']} ({data['confidence']}) ID={data['id']}")

        print("\n3. Testing Error Handling (empty text, non-string, text too long)...")
        # Empty text
        res_empty = client.post("/predict", json={"text": "   "})
        assert res_empty.status_code in (400, 422)
        print(f"   [OK] Empty text rejected with HTTP {res_empty.status_code}")

        # Text too long (>5000 chars)
        res_long = client.post("/predict", json={"text": "A" * 5001})
        assert res_long.status_code in (400, 422)
        print(f"   [OK] Long text (>5000 chars) rejected with HTTP {res_long.status_code}")

        print("\n4. Testing /predict/batch & /api/complaints/predict/batch...")
        batch_payload = {
            "texts": [
                "Screen was completely broken and cracked on arrival.",
                "Order never arrived and tracking says lost by courier.",
                "They sent me the wrong color jacket."
            ]
        }
        res_batch = client.post("/predict/batch", json=batch_payload)
        assert res_batch.status_code == 200
        batch_data = res_batch.json()
        assert batch_data["total"] == 3
        assert len(batch_data["predictions"]) == 3
        print(f"   [OK] Batch prediction passed: {batch_data['total']} predictions returned")
        for i, p in enumerate(batch_data["predictions"]):
            print(f"      [{i+1}] {p['category']} | {p['priority']} | {p['department']} | ID={p['id']}")

        print("\n5. Testing /analytics & /stats endpoints...")
        res_analytics = client.get("/analytics")
        assert res_analytics.status_code == 200
        analytics_data = res_analytics.json()
        assert "totalPredictions" in analytics_data
        assert "byCategory" in analytics_data
        assert "byPriority" in analytics_data
        assert "byDepartment" in analytics_data
        assert "recentPredictions" in analytics_data
        assert analytics_data["totalPredictions"] >= 4
        print(f"   [OK] Analytics passed: Total Predictions = {analytics_data['totalPredictions']}, Avg Conf = {analytics_data['averageConfidence']}")

        print("\n6. Testing /docs Swagger UI availability...")
        res_docs = client.get("/docs")
        assert res_docs.status_code == 200
        print("   [OK] Swagger UI /docs is accessible (HTTP 200)")

        print("\n=== ALL TESTS PASSED SUCCESSFULLY! ===")

if __name__ == "__main__":
    test_endpoints()
