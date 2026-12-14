from datetime import date, timedelta

from fastapi.testclient import TestClient


def login_as(client: TestClient, username: str, password: str) -> None:
    res = client.post("/api/auth/login", json={"username": username, "password": password})
    assert res.status_code == 200


def test_logs_require_auth(client: TestClient) -> None:
    assert client.get("/api/logs/history").status_code == 401
    assert (
        client.post("/api/logs", json={"date": "12-12-2026", "minutes": 60}).status_code == 401
    )


def test_date_and_minutes_validation(client: TestClient) -> None:
    login_as(client, "alice", "alice-pass")

    # Invalid calendar date
    res_invalid_cal = client.post("/api/logs", json={"date": "31-02-2026", "minutes": 60})
    assert res_invalid_cal.status_code == 422

    # Wrong format
    res_wrong_fmt = client.post("/api/logs", json={"date": "2026-12-12", "minutes": 60})
    assert res_wrong_fmt.status_code == 422

    # Future date
    tomorrow = (date.today() + timedelta(days=1)).strftime("%d-%m-%Y")
    res_future = client.post("/api/logs", json={"date": tomorrow, "minutes": 60})
    assert res_future.status_code == 400
    assert "Future dates" in res_future.json()["detail"]

    # Invalid minutes (not multiple of 30, 0, > 1440)
    assert client.post("/api/logs", json={"date": "10-12-2026", "minutes": 0}).status_code == 422
    assert client.post("/api/logs", json={"date": "10-12-2026", "minutes": 45}).status_code == 422
    assert (
        client.post("/api/logs", json={"date": "10-12-2026", "minutes": 1470}).status_code == 422
    )


def test_duplicate_date_conflict_and_overwrite(client: TestClient) -> None:
    login_as(client, "alice", "alice-pass")

    first = client.post("/api/logs", json={"date": "10-12-2026", "minutes": 90})
    assert first.status_code == 200
    assert first.json()["minutes"] == 90
    assert first.json()["month_label"] == "Dec 26"

    # Duplicate submit with overwrite=False (default) returns 409 without modifying DB
    conflict = client.post("/api/logs", json={"date": "10-12-2026", "minutes": 180})
    assert conflict.status_code == 409
    assert conflict.json() == {
        "detail": "An entry already exists for this date.",
        "existing_minutes": 90,
    }

    # Explicit overwrite=True replaces existing minutes
    overwritten = client.post(
        "/api/logs",
        json={"date": "10-12-2026", "minutes": 180, "overwrite": True},
    )
    assert overwritten.status_code == 200
    assert overwritten.json()["minutes"] == 180
    assert overwritten.json()["id"] == first.json()["id"]

    # Subsequent submit on the same date must prompt 409 again (never auto-add)
    second_conflict = client.post("/api/logs", json={"date": "10-12-2026", "minutes": 60})
    assert second_conflict.status_code == 409
    assert second_conflict.json() == {
        "detail": "An entry already exists for this date.",
        "existing_minutes": 180,
    }

    second_overwrite = client.post(
        "/api/logs",
        json={"date": "10-12-2026", "minutes": 60, "overwrite": True},
    )
    assert second_overwrite.status_code == 200
    assert second_overwrite.json()["minutes"] == 60


def test_history_grouping_edit_delete_and_user_isolation(client: TestClient) -> None:
    # Alice logs work in Nov and Dec 2026
    login_as(client, "alice", "alice-pass")
    res_nov = client.post("/api/logs", json={"date": "15-11-2026", "minutes": 120})
    res_dec_1 = client.post("/api/logs", json={"date": "01-12-2026", "minutes": 90})
    res_dec_2 = client.post("/api/logs", json={"date": "12-12-2026", "minutes": 270})
    assert res_nov.status_code == 200
    assert res_dec_1.status_code == 200
    assert res_dec_2.status_code == 200
    alice_log_id = res_dec_2.json()["id"]

    history = client.get("/api/logs/history")
    assert history.status_code == 200
    months = history.json()["months"]
    assert len(months) == 2
    assert months[0]["month_key"] == "2026-12"
    assert months[0]["label"] == "Dec 26"
    assert months[0]["total_minutes"] == 360
    assert [d["date"] for d in months[0]["days"]] == ["12-12-2026", "01-12-2026"]

    assert months[1]["month_key"] == "2026-11"
    assert months[1]["label"] == "Nov 26"
    assert months[1]["total_minutes"] == 120

    # Switch to Bob: must not see Alice's data or modify/delete it
    client.post("/api/auth/logout")
    login_as(client, "bob", "bob-pass")

    bob_history = client.get("/api/logs/history")
    assert bob_history.status_code == 200
    assert bob_history.json()["months"] == []

    assert client.put(f"/api/logs/{alice_log_id}", json={"minutes": 60}).status_code == 404
    assert client.delete(f"/api/logs/{alice_log_id}").status_code == 404

    # Bob can log on the exact same date independently
    bob_dec = client.post("/api/logs", json={"date": "12-12-2026", "minutes": 60})
    assert bob_dec.status_code == 200
    assert bob_dec.json()["minutes"] == 60

    # Switch back to Alice: edit and delete still work cleanly
    client.post("/api/auth/logout")
    login_as(client, "alice", "alice-pass")

    edit_res = client.put(f"/api/logs/{alice_log_id}", json={"minutes": 180})
    assert edit_res.status_code == 200
    assert edit_res.json()["minutes"] == 180

    del_res = client.delete(f"/api/logs/{alice_log_id}")
    assert del_res.status_code == 200

    alice_history_after = client.get("/api/logs/history").json()["months"]
    assert alice_history_after[0]["total_minutes"] == 90
    assert len(alice_history_after[0]["days"]) == 1
