from pydantic import BaseModel, Field
from typing import Dict, List, Optional
import datetime

class UserBase(BaseModel):
    username: str

class UserCreate(UserBase):
    password: str

class UserLogin(UserBase):
    password: str

class TokenSchema(BaseModel):
    access_token: str
    token_type: str

class CloudConnectionSchema(BaseModel):
    id: str
    provider: str
    name: str
    connected_at: datetime.datetime

    class Config:
        from_attributes = True

class CloudConnectionCreate(BaseModel):
    provider: str
    name: str
    credentials: Dict[str, str]

class FindingSchema(BaseModel):
    id: str
    category: str
    title: str
    description: str
    resource: str
    risk: str
    checkedValue: str
    expectedValue: str

class ScanRecordSchema(BaseModel):
    id: str
    cloud_name: str
    provider: str
    score: int
    timestamp: datetime.datetime
    tallies: Dict[str, int]
    findings: List[FindingSchema]

    class Config:
        from_attributes = True
