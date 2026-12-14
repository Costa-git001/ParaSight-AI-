"""API tests. TC-xx ids refer to Appendix A of the project proposal (see docs/TEST_PLAN.md)."""
from app.services.detector import RawDetection

from .conftest import FixedDetector, make_field


def upload(client, data=None, name="field.png", **form):
    return client.post("/api/v1/predictions", files={"file": (name, data or make_field(), "image/png")}, data=form)


def test_health_reports_model(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["model_version"] == "test-fixed-1"
    assert r.json()["is_demo_model"] is False


def test_tc06_valid_image_returns_prediction(client):
    r = upload(client)
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["parasite_present"] is True
    assert body["predicted_class"] == "giardia"
    assert body["confidence_score"] == 0.91
    assert body["model_version"] == "test-fixed-1"
    assert body["status"] == "pending_review"
    assert body["detections"][0]["bbox"] == [10, 10, 60, 50]
    assert 0 < body["detections"][0]["bbox_norm"][2] <= 1
    assert body["processing_time_ms"] >= 0


def test_tc03_roi_offsets_boxes_back_to_original(client):
    r = upload(client, roi_x=100, roi_y=50, roi_width=300, roi_height=200)
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["roi"] == {"x": 100, "y": 50, "width": 300, "height": 200}
    assert body["detections"][0]["bbox"] == [110, 60, 160, 100]


def test_tc03_partial_roi_rejected(client):
    assert upload(client, roi_x=10).status_code == 400


def test_tc04_unsupported_file_type_rejected(client):
    r = client.post("/api/v1/predictions", files={"file": ("notes.txt", b"hello world", "text/plain")})
    assert r.status_code == 415
    assert "Unsupported" in r.json()["detail"]


def test_tc04_fake_extension_rejected(client):
    r = client.post("/api/v1/predictions", files={"file": ("x.png", b"%PDF-1.4 not an image", "image/png")})
    assert r.status_code == 415


def test_tc05_oversized_image_rejected(client):
    big = b"\xff\xd8" + b"0" * (2 * 1024 * 1024)
    r = client.post("/api/v1/predictions", files={"file": ("big.jpg", big, "image/jpeg")})
    assert r.status_code == 413


def test_tc07_low_confidence_flagged(make_client):
    c = make_client(FixedDetector([RawDetection("entamoeba_histolytica", 0.31, 0, 0, 40, 40)]))
    body = upload(c).json()
    assert body["low_confidence"] is True
    assert body["parasite_present"] is False
    assert "manual review" in body["message"].lower()


def test_no_detection_is_negative_with_caveat(make_client):
    c = make_client(FixedDetector([]))
    body = upload(c).json()
    assert body["predicted_class"] == "no_parasite_detected"
    assert body["confidence_score"] is None
    assert "does not rule out" in body["message"]


def test_tc09_accept_review(client):
    pid = upload(client).json()["prediction_id"]
    r = client.post(f"/api/v1/predictions/{pid}/review", json={"reviewer_name": "Dr Lab", "decision": "accepted"})
    assert r.status_code == 200
    assert r.json()["status"] == "accepted"
    assert r.json()["reviews"][0]["reviewed_at"]


def test_tc10_reject_with_comment_and_correction(client):
    pid = upload(client).json()["prediction_id"]
    r = client.post(f"/api/v1/predictions/{pid}/review", json={
        "reviewer_name": "Dr Lab", "decision": "rejected", "corrected_class": "entamoeba_histolytica",
        "comment": "Round cyst with 4 nuclei"})
    body = r.json()
    assert body["status"] == "rejected"
    assert body["reviews"][0]["comment"] == "Round cyst with 4 nuclei"
    assert body["reviews"][0]["corrected_class"] == "entamoeba_histolytica"


def test_review_rejects_unknown_class(client):
    pid = upload(client).json()["prediction_id"]
    r = client.post(f"/api/v1/predictions/{pid}/review", json={"reviewer_name": "x", "decision": "rejected", "corrected_class": "malaria"})
    assert r.status_code == 422


def test_reviewer_token_enforced(settings, monkeypatch, make_client):
    monkeypatch.setenv("PARASIGHT_REVIEWER_TOKEN", "s3cret")
    from app.config import Settings
    from app.main import create_app
    from fastapi.testclient import TestClient
    with TestClient(create_app(Settings(), detector=FixedDetector())) as c:
        pid = upload(c).json()["prediction_id"]
        body = {"reviewer_name": "x", "decision": "accepted"}
        assert c.post(f"/api/v1/predictions/{pid}/review", json=body).status_code == 401
        ok = c.post(f"/api/v1/predictions/{pid}/review", json=body, headers={"X-Reviewer-Token": "s3cret"})
        assert ok.status_code == 200


def test_tc11_pdf_and_json_report(client):
    pid = upload(client).json()["prediction_id"]
    client.post(f"/api/v1/predictions/{pid}/review", json={"reviewer_name": "Dr <b>Lab</b>", "decision": "accepted", "comment": "a & b <i>"})
    pdf = client.get(f"/api/v1/reports/{pid}")
    assert pdf.status_code == 200
    assert pdf.content[:4] == b"%PDF"
    js = client.get(f"/api/v1/reports/{pid}?format=json").json()
    assert js["prediction"]["predicted_class"] == "giardia"
    assert js["prediction"]["status"] == "accepted"


def test_tc12_retrieve_previous_record_and_images(client):
    pid = upload(client, name="slide42.png").json()["prediction_id"]
    r = client.get(f"/api/v1/predictions/{pid}")
    assert r.json()["original_filename"] == "slide42.png"
    assert client.get(f"/api/v1/predictions/{pid}/image").headers["content-type"] == "image/png"
    assert client.get(f"/api/v1/predictions/{pid}/annotated").status_code == 200
    lst = client.get("/api/v1/predictions").json()
    assert lst["total"] == 1 and lst["items"][0]["prediction_id"] == pid


def test_delete_removes_record_and_file(client, settings):
    pid = upload(client).json()["prediction_id"]
    assert len(list(settings.upload_dir.iterdir())) == 1
    assert client.delete(f"/api/v1/predictions/{pid}").status_code == 204
    assert client.get(f"/api/v1/predictions/{pid}").status_code == 404
    assert list(settings.upload_dir.iterdir()) == []


def test_stats(client):
    upload(client)
    s = client.get("/api/v1/stats").json()
    assert s["total"] == 1 and s["pending_review"] == 1 and s["by_class"] == {"giardia": 1}


def test_parasites_knowledge_base(client):
    data = client.get("/api/v1/parasites").json()
    assert [c["key"] for c in data["classes"]] == ["cryptosporidium", "entamoeba_histolytica", "giardia"]
    assert all(s["features"] for c in data["classes"] for s in c["stages"])


def test_exif_metadata_stripped(client, settings):
    import io

    from PIL import Image
    img = Image.new("RGB", (200, 200), (200, 200, 200))
    exif = Image.Exif()
    exif[0x010E] = "patient John Doe"  # ImageDescription
    buf = io.BytesIO()
    img.save(buf, format="JPEG", exif=exif)
    upload(client, data=buf.getvalue(), name="p.jpg")
    stored = next(settings.upload_dir.iterdir())
    assert b"John Doe" not in stored.read_bytes()


def test_demo_detector_finds_object_and_is_flagged(demo_client):
    body = upload(demo_client).json()
    assert body["is_demo_model"] is True
    assert "NOT A TRAINED MODEL" in body["model_version"]
    assert body["detections"], "demo detector should find the synthetic cyst"
    x1, y1, x2, y2 = body["detections"][0]["bbox"]
    assert x1 < 260 and x2 > 350 and y1 < 210 and y2 > 270
    assert body["low_confidence"] is True  # demo output always requires manual review
