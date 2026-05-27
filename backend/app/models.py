from sqlalchemy import Column, Integer, String, Boolean, JSON, ForeignKey, DateTime
from sqlalchemy.orm import relationship
import datetime
from .database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    pwd_hash = Column(String, nullable=False)

class CloudConnection(Base):
    __tablename__ = "cloud_connections"
    id = Column(String, primary_key=True, index=True)
    provider = Column(String, nullable=False) # aws, gcp, azure
    name = Column(String, nullable=False)
    credentials = Column(JSON, nullable=False) # Encrypted credentials block
    connected_at = Column(DateTime, default=datetime.datetime.utcnow)

class ScanRecord(Base):
    __tablename__ = "scan_records"
    id = Column(String, primary_key=True, index=True)
    cloud_name = Column(String, nullable=False)
    provider = Column(String, nullable=False)
    score = Column(Integer, nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    tallies = Column(JSON, nullable=False) # {"critical": X, "high": Y, "medium": Z, "low": W}
    findings = Column(JSON, nullable=False) # Raw structured findings json list
