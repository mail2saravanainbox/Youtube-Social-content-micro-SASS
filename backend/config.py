from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    anthropic_api_key: str
    secret_key: str
    database_url: str = "sqlite:///./saas.db"
    access_token_expire_days: int = 7
    free_tier_credits: int = 5

    class Config:
        env_file = ".env"


settings = Settings()
