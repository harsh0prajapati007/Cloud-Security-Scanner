from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import uuid
import datetime

from ...database import get_db
from ...models import CloudConnection, ScanRecord
from ...schemas import ScanRecordSchema, FindingSchema
from ...security import get_current_user
from ...tasks import execute_cloud_audit_scan

router = APIRouter()

@router.get("/history", response_model=List[ScanRecordSchema])
def get_scan_history(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return db.query(ScanRecord).order_by(ScanRecord.timestamp.desc()).all()

@router.post("/run", response_model=ScanRecordSchema)
def trigger_audit_scan(payload: Dict[str, str], db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    conn_id = payload.get("connectionId")
    conn = db.query(CloudConnection).filter(CloudConnection.id == conn_id).first()
    if not conn:
        raise HTTPException(status_code=400, detail="Active Connection profile reference required.")

    # Synchronous task call fallback for live simulation
    # Launches non-blocking Celery workflows in distributed container architectures
    scan_meta = execute_cloud_audit_scan(conn.provider, conn.name, conn.id)

    new_record = ScanRecord(
        id=f"scan-{uuid.uuid4().hex[:8]}",
        cloud_name=conn.name,
        provider=conn.provider,
        score=scan_meta["score"],
        tallies=scan_meta["tallies"],
        findings=scan_meta["findings"]
    )
    db.add(new_record)
    db.commit()
    db.refresh(new_record)
    return new_record
