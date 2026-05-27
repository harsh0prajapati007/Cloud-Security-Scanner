import pytest

def test_aws_sts_assumelogic(client):
    """Verifies connecting cloud target profiles handles credentials blocks symmetrically."""
    # First sign up or authorize session
    conn_data = {
        "provider": "aws",
        "name": "Production-Sec-VPC",
        "credentials": {"roleArn": "arn:aws:iam::123456789012:role/SecurityScannerReader"}
    }
    res = client.post("/api/clouds/connect", json=conn_data)
    assert res.status_code == 200
    conn_record = res.json()
    assert conn_record["provider"] == "aws"
    assert conn_record["name"] == "Production-Sec-VPC"
    assert "id" in conn_record

def test_compliance_posture_scanner_triggers(client):
    """Verifies scanning connected credentials builds results containing score delta."""
    # Retrieve connection profiles
    res_conns = client.get("/api/clouds/connections")
    assert res_conns.status_code == 200
    conns = res_conns.json()
    assert len(conns) > 0
    target_conn_id = conns[0]["id"]

    # Trigger scanner runs
    res_scan = client.post("/api/scanner/run", json={"connectionId": target_conn_id})
    assert res_scan.status_code == 200
    scan_results = res_scan.json()
    assert "score" in scan_results
    assert 0 <= scan_results["score"] <= 100
    assert "tallies" in scan_results
    assert len(scan_results["findings"]) > 0
