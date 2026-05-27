def test_user_compliance_auth_register(client):
    """Verifies registration and correct bearer jwt generation mechanisms."""
    payload = {"username": "secops_lead", "password": "SuperSecurePassword1!"}
    res = client.post("/api/auth/register", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

def test_user_compliance_auth_login_fail(client):
    """Verifies that invalid password attempts trigger a 401 code gracefully."""
    payload = {"username": "secops_lead", "password": "WrongPasswordAttempt"}
    res = client.post("/api/auth/login", json=payload)
    assert res.status_code == 401
