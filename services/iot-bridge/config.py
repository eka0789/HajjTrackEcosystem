"""
HajjTrack IoT Bridge - Configuration Management
Centralized configuration with validation
"""

import os
from pydantic_settings import BaseSettings
from pydantic import validator, Field


class Settings(BaseSettings):
    """Application settings with validation"""
    
    # Application
    APP_NAME: str = "HajjTrack IoT Bridge"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = Field(default=False, env="DEBUG")
    ENVIRONMENT: str = Field(default="production", env="ENVIRONMENT")
    
    # Supabase
    SUPABASE_URL: str = Field(..., env="SUPABASE_URL")
    SUPABASE_SERVICE_ROLE_KEY: str = Field(..., env="SUPABASE_SERVICE_ROLE_KEY")
    
    # MQTT
    MQTT_BROKER: str = Field(default="mqtt-broker", env="MQTT_BROKER")
    MQTT_PORT: int = Field(default=8883, env="MQTT_PORT")
    MQTT_USERNAME: str = Field(default="iot_bridge", env="MQTT_USERNAME")
    MQTT_PASSWORD: str = Field(..., env="MQTT_PASSWORD")
    MQTT_USE_TLS: bool = Field(default=True, env="MQTT_USE_TLS")
    MQTT_CA_CERT_PATH: str = Field(default="/certs/ca.crt", env="MQTT_CA_CERT_PATH")
    
    # IoT API Security
    IOT_API_KEY: str = Field(..., env="IOT_API_KEY")
    
    # Rate Limiting
    RATE_LIMIT_PER_MINUTE: int = Field(default=120, env="RATE_LIMIT_PER_MINUTE")
    
    # Logging
    LOG_LEVEL: str = Field(default="INFO", env="LOG_LEVEL")
    LOG_FORMAT: str = Field(default="json", env="LOG_FORMAT")
    
    # Monitoring
    SENTRY_DSN: str = Field(default="", env="SENTRY_DSN")
    
    @validator("ENVIRONMENT")
    def validate_environment(cls, v):
        """Validate environment value"""
        allowed = ["development", "staging", "production"]
        if v not in allowed:
            raise ValueError(f"ENVIRONMENT must be one of {allowed}")
        return v
    
    @validator("IOT_API_KEY")
    def validate_api_key(cls, v):
        """Ensure API key is set and strong"""
        if not v or len(v) < 32:
            raise ValueError("IOT_API_KEY must be at least 32 characters")
        return v
    
    class Config:
        env_file = ".env"
        case_sensitive = True


# Singleton instance
settings = Settings()


def get_settings() -> Settings:
    """Get application settings"""
    return settings
