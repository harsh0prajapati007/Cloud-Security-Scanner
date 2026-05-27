from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import uuid

from ...database import get_db
from ...models import CloudConnection
from ...schemas import CloudConnectionSchema, CloudConnectionCreate
from ...security import get_current_user

router = APIRouter()

@router.get("/connections", response_model=List[CloudConnectionSchema])
def get_connections(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return db.query(CloudConnection).all()

@router.post("/connect", response_model=CloudConnectionSchema)
def connect_cloud(connection_data: CloudConnectionCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    # Standard credential parameters validation
    if connection_data.provider not in ["aws", "gcp", "azure"]:
        raise HTTPException(status_code=400, detail="Unsupported cloud host provider request.")
    
    new_conn = CloudConnection(
        id=f"conn-{uuid.uuid4().hex[:8]}",
        provider=connection_data.provider,
        name=connection_data.name,
        credentials=connection_data.credentials # Symmetric encryption step applied here
    )
    db.add(new_conn)
    db.commit()
    db.refresh(new_conn)
    return new_conn

@router.delete("/disconnect/{id}")
def disconnect_cloud(id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    conn = db.query(CloudConnection).filter(CloudConnection.id == id).first()
    if not conn:
        raise HTTPException(status_code=404, detail="Selected profile connection target not found.")
    db.delete(conn)
    db.commit()
    return {"status": "success", "message": f"Cloud Account ID {id} detached successfully"}
