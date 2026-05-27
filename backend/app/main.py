from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import uvicorn

from . import models, schemas, database, security
from .api import auth, connections, scanner
from .config import settings

# Initialize Database tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(
    title="Cloud Intelligence Posture & Security Compliance Scanner",
    description="Automated multi-cloud audit API service supporting IAM reviews, public buckets, and security group firewall rules evaluations",
    version="1.0.4"
)

# CORS configurations for modern frontend routing
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount modular router groups
app.include_router(auth.router, prefix="/api/auth", tags=["System Authentication"])
app.include_router(connections.router, prefix="/api/clouds", tags=["Cloud Credential Connections"])
app.include_router(scanner.router, prefix="/api/scanner", tags=["Compliance Posture Audit Scanner"])

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "CloudSec Intelligence Core", "version": "1.0.4"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
