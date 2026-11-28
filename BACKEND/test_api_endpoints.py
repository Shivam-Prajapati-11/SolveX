"""Comprehensive integration test for FastAPI backend with 21-Class LightGBM Classifier."""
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
        assert res.json()["model_type"] == "LightGBM"
        print("   [OK] Health check passed (LightGBM loaded)")

        print("\n2. Testing POST /api/predict-complaint (Audio Complaint)...")
        audio_payload = {"review": "The left side of my headphones has no sound."}
        res_audio = client.post("/api/predict-complaint", json=audio_payload)
        assert res_audio.status_code == 200
        data_a = res_audio.json()
        print("   Audio response:", data_a)
        assert data_a["category"] == "Audio Issue"
        assert data_a["department"] == "Technical Support"
        assert data_a["status"] == "Automatically Classified"
        assert data_a["confidence"] >= 0.70
        print("   [OK] Audio Complaint routed to Technical Support with status Automatically Classified")

        print("\n3. Testing POST /api/predict-complaint (Charging Complaint)...")
        charging_payload = {"review": "The device is not charging even after using the original charger."}
        res_charge = client.post("/api/predict-complaint", json=charging_payload)
        assert res_charge.status_code == 200
        data_c = res_charge.json()
        print("   Charging response:", data_c)
        assert data_c["category"] == "Charging Issue"
        assert data_c["department"] == "Technical Support"
        assert data_c["status"] == "Automatically Classified"
        assert data_c["confidence"] >= 0.70
        print("   [OK] Charging Complaint routed to Technical Support with status Automatically Classified")

        print("\n4. Testing POST /api/predict-complaint (Low Confidence / Vague Review)...")
        vague_payload = {"review": "Nice product."}
        res_vague = client.post("/api/predict-complaint", json=vague_payload)
        assert res_vague.status_code == 200
        data_v = res_vague.json()
        print("   Vague response:", data_v)
        assert data_v["category"] == "Needs Review"
        assert data_v["department"] is None  # MUST be null/None
        assert data_v["status"] == "Manual Review Required"
        assert data_v["confidence"] < 0.70
        print("   [OK] Vague Review rejected to Needs Review with department=None and status Manual Review Required")

        print("\n5. Testing Operational Department Routings & Destinations...")
        # 1. Product Quality & Warranty (Physical Damage)
        res_damage = client.post("/api/predict-complaint", json={"review": "The screen arrived shattered and physically cracked in the box."})
        assert res_damage.status_code == 200
        data_d = res_damage.json()
        print("   Physical Damage response:", data_d)
        assert data_d["department"] == "Product Quality & Warranty"
        assert data_d["category"] == "Physical Damage"
        assert data_d["status"] == "Automatically Classified"

        # 2. Order & Logistics (Delivery Issue)
        res_delivery = client.post("/api/predict-complaint", json={"review": "Delivery was late and courier never arrived."})
        assert res_delivery.status_code == 200
        data_del = res_delivery.json()
        print("   Delivery response:", data_del)
        assert data_del["department"] == "Order & Logistics"
        assert data_del["category"] == "Delivery Issue"
        assert data_del["status"] == "Automatically Classified"

        # 3. Customer Service & Returns (Return/Refund Issue)
        from utils.department_mapping import route_complaint, get_department_for_category
        cat_ret, dept_ret, status_ret, nr_ret = route_complaint("Return/Refund Issue", 0.95)
        assert dept_ret == "Customer Service & Returns"
        assert cat_ret == "Return/Refund Issue"
        assert nr_ret is False

        # 4. Technical Support (Battery Issue)
        cat_bat, dept_bat, status_bat, nr_bat = route_complaint("Battery Issue", 0.95)
        assert dept_bat == "Technical Support"
        assert cat_bat == "Battery Issue"
        assert nr_bat is False

        # 5. Special Destination: Irrelevant or Unclear -> Needs Review
        cat_irr, dept_irr, status_irr, nr_irr = route_complaint("Irrelevant or Unclear", 0.99)
        assert cat_irr == "Needs Review"
        assert dept_irr is None
        assert status_irr == "Manual Review Required"
        assert nr_irr is True

        # 6. Unknown Category Safe Handling
        cat_unk, dept_unk, status_unk, nr_unk = route_complaint("Some Random Unknown Class", 0.99)
        assert cat_unk == "Needs Review"
        assert dept_unk is None
        assert status_unk == "Manual Review Required"
        assert nr_unk is True
        print("   [OK] All 4 operational departments, Irrelevant or Unclear, and unknown category safely verified")

        print("\n6. Testing Centralized Category Mapping API...")
        res_map = client.get("/api/categories/mapping")
        assert res_map.status_code == 200
        map_data = res_map.json()
        assert len(map_data["departments"]) == 4
        assert "Technical Support" in map_data["departments"]
        assert "Order & Logistics" in map_data["departments"]
        assert "Product Quality & Warranty" in map_data["departments"]
        assert "Customer Service & Returns" in map_data["departments"]
        assert map_data["mapping"]["Audio Issue"] == "Technical Support"
        assert map_data["mapping"]["Charging Issue"] == "Technical Support"
        assert map_data["mapping"]["Battery Issue"] == "Technical Support"
        assert map_data["mapping"]["Delivery Issue"] == "Order & Logistics"
        assert map_data["mapping"]["Physical Damage"] == "Product Quality & Warranty"
        assert map_data["mapping"]["Return/Refund Issue"] == "Customer Service & Returns"
        assert "Irrelevant or Unclear" not in map_data["validComplaintCategories"]
        assert len(map_data["validComplaintCategories"]) == 21

        # Check each category maps to exactly one destination
        for c in map_data["validComplaintCategories"]:
            dest = map_data["mapping"][c]
            assert dest in map_data["departments"]
        print("   [OK] Centralized 21-category mapping verified (4 departments, 1 destination per category)")

        print("\n7. Testing Products & Orders Submission Flow...")
        res_prods = client.get("/api/products")
        assert res_prods.status_code == 200
        prods = res_prods.json()
        assert len(prods) >= 5
        p = prods[0]

        # Create Order
        res_order = client.post("/api/orders", json={
            "product_id": p["id"],
            "product_name": p["name"],
            "quantity": 1,
            "customer_id": "test-user-1",
            "customer_name": "Test Customer"
        })
        assert res_order.status_code == 200
        ord_data = res_order.json()

        # Submit Complaint for this order
        res_sub = client.post("/api/complaints", json={
            "order_id": ord_data["id"],
            "product_id": p["id"],
            "product_name": p["name"],
            "description": "Good product but okay.",
            "user_id": "test-user-1"
        })
        assert res_sub.status_code == 200
        cmp_data = res_sub.json()
        assert cmp_data["category"] == "Needs Review"
        assert cmp_data["department"] is None
        assert cmp_data["status"] == "Manual Review Required"
        print(f"   [OK] Complaint submitted: {cmp_data['id']} | Category: {cmp_data['category']} | Status: {cmp_data['status']}")

        print("\n8. Testing Manual Review Queue & Decision...")
        res_mr = client.get("/api/complaints/manual-review")
        assert res_mr.status_code == 200
        mr_queue = res_mr.json()
        assert len(mr_queue) > 0
        target_cmp = mr_queue[0]
        print(f"   [OK] Manual review queue contains {len(mr_queue)} items. Top item: {target_cmp['id']}")

        # Reviewer applies manual decision
        res_dec = client.post(f"/api/complaints/{target_cmp['id']}/manual-decision", json={
            "final_category": "Audio Issue",
            "reviewed_by": "QA Specialist Sarah"
        })
        assert res_dec.status_code == 200
        dec_data = res_dec.json()
        assert dec_data["finalDepartment"] == "Technical Support"
        assert dec_data["status"] == "Assigned"
        print(f"   [OK] Manual decision routed {target_cmp['id']} to {dec_data['finalDepartment']} with status {dec_data['status']}")

        print("\n=== ALL 21-CLASS BACKEND INTEGRATION TESTS PASSED SUCCESSFULLY! ===")

if __name__ == "__main__":
    test_endpoints()
