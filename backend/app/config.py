import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "CloudSec Scanner"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    SECRET_KEY: str = os.getenv("SECRET_KEY", "b307cf0fa682138ad36f90dcd7bc87fa")
    
    # Database connections
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://cloudsec:cloudsec_db_pass@postgres:5432/cloudsec_db")
    
    # Celery Background pipeline
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://redis:6379/0")
    
    # Gemini Threat Evaluation Engine
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    class Config:
        env_file = ".env"

settings = Settings()
