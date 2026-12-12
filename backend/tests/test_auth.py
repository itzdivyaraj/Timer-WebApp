from fastapi.testclient import TestClient


def test_me_requires_authentication(client: TestClient) -> None:
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_login_invalid_credentials(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={"username": "alice", "password": "wrong-password"},
    )
    assert response.status_code == 401


def test_login_me_and_logout_flow(client: TestClient) -> None:
    login_res = client.post(
        "/api/auth/login",
        json={"username": "alice", "password": "alice-pass"},
    )
    assert login_res.status_code == 200
    assert login_res.json() == {"username": "alice"}
    assert "access_token" in login_res.cookies

    set_cookie_header = login_res.headers.get("set-cookie", "").lower()
    assert "httponly" in set_cookie_header

    me_res = client.get("/api/auth/me")
    assert me_res.status_code == 200
    assert me_res.json() == {"username": "alice"}

    logout_res = client.post("/api/auth/logout")
    assert logout_res.status_code == 200

    me_after_logout = client.get("/api/auth/me")
    assert me_after_logout.status_code == 401


def test_register_endpoint_not_exposed(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={"username": "charlie", "password": "secret"},
    )
    assert response.status_code == 404
