"""
HajjTrack API Gateway - Configuration Management
Centralized configuration with validation and secret management
"""

import os
from typing import List
from pydantic_settings import BaseSettings
from pydantic import validator, Field


class Settings(BaseSettings):
    """Application settings with validation"""
    
    # Application
    APP_NAME: str = "HajjTrack API Gateway"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = Field(default=False, env="DEBUG")
    ENVIRONMENT: str = Field(default="production", env="ENVIRONMENT")
    
    # Supabase
    SUPABASE_URL: str = Field(..., env="SUPABASE_URL")
    SUPABASE_SERVICE_ROLE_KEY: str = Field(..., env="SUPABASE_SERVICE_ROLE_KEY")
    
    # CORS
    ALLOWED_ORIGINS: str = Field(
        default="https://hajjtrack.com,https://admin.hajjtrack.com",
        env="ALLOWED_ORIGINS"
    )
    
    # MQTT
    MQTT_BROKER: str = Field(default="mqtt-broker", env="MQTT_BROKER")
    MQTT_PORT: int = Field(default=8883, env="MQTT_PORT")
    MQTT_USERNAME: str = Field(default="api_gateway", env="MQTT_USERNAME")
    MQTT_PASSWORD: str = Field(..., env="MQTT_PASSWORD")
    MQTT_USE_TLS: bool = Field(default=True, env="MQTT_USE_TLS")
    MQTT_CA_CERT_PATH: str = Field(default="/certs/ca.crt", env="MQTT_CA_CERT_PATH")
    MQTT_TOPIC_PANIC: str = Field(default="hajjtrack/iot/panic", env="MQTT_TOPIC_PANIC")
    MQTT_TOPIC_TELEMETRY: str = Field(default="hajjtrack/iot/telemetry", env="MQTT_TOPIC_TELEMETRY")
    
    # Rate Limiting
    RATE_LIMIT_PER_MINUTE: int = Field(default=60, env="RATE_LIMIT_PER_MINUTE")
    RATE_LIMIT_PER_HOUR: int = Field(default=1000, env="RATE_LIMIT_PER_HOUR")
    
    # Security
    JWT_SECRET_KEY: str = Field(..., env="JWT_SECRET_KEY")
    JWT_ALGORITHM: str = Field(default="HS256", env="JWT_ALGORITHM")
    JWT_EXPIRATION_MINUTES: int = Field(default=30, env="JWT_EXPIRATION_MINUTES")
    
    # Timeouts
    REQUEST_TIMEOUT: int = Field(default=30, env="REQUEST_TIMEOUT")
    DATABASE_TIMEOUT: int = Field(default=10, env="DATABASE_TIMEOUT")
    
    # Logging
    LOG_LEVEL: str = Field(default="INFO", env="LOG_LEVEL")
    LOG_FORMAT: str = Field(default="json", env="LOG_FORMAT")
    
    # Monitoring
    SENTRY_DSN: str = Field(default="", env="SENTRY_DSN")
    ENABLE_METRICS: bool = Field(default=True, env="ENABLE_METRICS")
    
    @validator("ALLOWED_ORIGINS")
    def parse_allowed_origins(cls, v) -> List[str]:
        """Parse comma-separated origins"""
        return [origin.strip() for origin in v.split(",") if origin.strip()]
    
    @validator("ENVIRONMENT")
    def validate_environment(cls, v):
        """Validate environment value"""
        allowed = ["development", "staging", "production"]
        if v not in allowed:
            raise ValueError(f"ENVIRONMENT must be one of {allowed}")
        return v
    
    @validator("LOG_LEVEL")
    def validate_log_level(cls, v):
        """Validate log level"""
        allowed = ["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]
        if v.upper() not in allowed:
            raise ValueError(f"LOG_LEVEL must be one of {allowed}")
        return v.upper()
    
    class Config:
        env_file = ".env"
        case_sensitive = True


# Singleton instance
settings = Settings()


def get_settings() -> Settings:
    """Get application settings"""
    return settings
