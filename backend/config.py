"""
MindGrow Backend — Centralised Configuration (Neon DB Edition)
"""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # ── Neon PostgreSQL ───────────────────────────────────────
    database_url: str   # postgresql+asyncpg://...

    # ── App Security ──────────────────────────────────────────
    secret_key: str = "change-me-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    # ── AI / ML APIs ──────────────────────────────────────────
    gemini_api_key: str = ""
    openai_api_key: str = ""

    # ── Voice Pipeline ────────────────────────────────────────
    elevenlabs_api_key: str = ""
    elevenlabs_voice_id: str = "EXAVITQu4vr4xnSDxMaL"

    # ── File Storage ──────────────────────────────────────────
    storage_path: str = "./uploads"
    storage_base_url: str = "http://localhost:8000/uploads"

    # ── App Config ────────────────────────────────────────────
    app_env: str = "development"
    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    allowed_origins: str = "http://localhost:3000,http://localhost:8080,http://localhost:5173,http://127.0.0.1:5173"

    # ── ML Model Paths ────────────────────────────────────────
    yolo_model_path: str = "./ml_pipeline/models/yolov8n.pt"
    cnn_model_path: str = "./ml_pipeline/models/mobilenet_traits.pt"

    @property
    def origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",")]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()
