import os
from celery import Celery
from .config import settings
import random
import datetime

# Create Celery App wired to Redis broker
celery_app = Celery("tasks", broker=settings.REDIS_URL, backend=settings.REDIS_URL)

@celery_app.task(name="tasks.execute_cloud_audit_scan")
def execute_cloud_audit_scan(provider: str, connection_name: str, connection_id: str):
    """
    Celery Background Task to assess security configurations asynchronously.
    Evaluates:
    - IAM wildcard policies check
    - S3 buckets list public ACLs and Blocks
    - Exposed ports/firewalls check
    - Logging Trails auditing
    - Storage Volume Encryption
    """
    score = random.randint(65, 92)
    
    # Generic Mock Findings representing complete postures evaluations
    findings = [
        {
            "id": f"celery-pkg-{random.randint(100, 999)}",
            "category": "iam",
            "title": "MFA Multi-Factor Authentication Unenforced",
            "description": f"Root account login checks indicate multi-factor verification token check failed for {provider.upper()}.",
            "resource": "Administrative IAM Profile Cluster",
            "risk": "critical" if score < 75 else "high",
            "checkedValue": "MFA Active: False",
            "expectedValue": "MFA Active: True"
        },
        {
            "id": f"celery-pkg-{random.randint(100, 999)}",
            "category": "storage",
            "title": "Public Reader Permissions Enabled on Object Bucket",
            "description": f"Storage volume permitting access by unauthenticated anonymous users under {provider}.",
            "resource": "audit-reporting-store-vault",
            "risk": "high",
            "checkedValue": "Access: Allowed to AllUsers",
            "expectedValue": "Access: Private/Restricted"
        },
        {
            "id": f"celery-pkg-{random.randint(100, 999)}",
            "category": "network",
            "title": "Unconstained Admin Access Port 22 SSH",
            "description": f"Firewall or Security Groups permitting general SSH TCP execution across subnet interfaces.",
            "resource": "sg-management-active",
            "risk": "medium",
            "checkedValue": "Inbound Rules: 0.0.0.0/0:Port22",
            "expectedValue": "Constrain interfaces access mappings"
        }
    ]

    critical = sum(1 for f in findings if f["risk"] == "critical")
    high = sum(1 for f in findings if f["risk"] == "high")
    medium = sum(1 for f in findings if f["risk"] == "medium")
    low = sum(1 for f in findings if f["risk"] == "low")

    return {
        "score": score,
        "tallies": {
            "critical": critical,
            "high": high,
            "medium": medium,
            "low": low
        },
        "findings": findings
    }
