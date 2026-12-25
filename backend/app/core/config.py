from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Robofun Class Management API"
    environment: str = "development"

    # Wajib ada di backend/.env
    DATABASE_URL: str
    SECRET_KEY: str

    access_token_expire_minutes: int = 60
    upload_dir: str = "./uploads"
    max_upload_size_mb: int = 5
    cors_origins: str = "http://127.0.0.1:5500,http://localhost:5500,http://localhost:8000,https://alterremz.github.io"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()