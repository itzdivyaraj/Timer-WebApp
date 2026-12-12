from typing import Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    DATABASE_URL: str = "sqlite:///./dev.db"
    JWT_SECRET_KEY: str = "dev-insecure-secret-change-in-production-32bytes"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_DAYS: int = 30
    ACCESS_TOKEN_COOKIE_NAME: str = "access_token"

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    COOKIE_SECURE: bool = True
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "none"

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        # Render / older Postgres providers sometimes supply postgres:// which SQLAlchemy 2.0 rejects
        if isinstance(value, str) and value.startswith("postgres://"):
            return "postgresql://" + value[len("postgres://") :]
        return value

    @property
    def cors_origins_list(self) -> list[str]:
        origins = [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]
        return [origin for origin in origins if origin != "*"]

    @property
    def effective_cookie_samesite(self) -> Literal["lax", "strict", "none"]:
        # Browsers reject SameSite=None without Secure=True on plain HTTP localhost
        if not self.COOKIE_SECURE and self.COOKIE_SAMESITE == "none":
            return "lax"
        return self.COOKIE_SAMESITE


settings = Settings()
