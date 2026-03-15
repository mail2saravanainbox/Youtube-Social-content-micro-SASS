from datetime import datetime
from pydantic import BaseModel, EmailStr


# Auth
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    mobile: str
    city: str
    address: str
    zip_code: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: int
    email: str
    tier: str
    credits_remaining: int
    created_at: datetime

    model_config = {"from_attributes": True}


# Generation
class GenerateRequest(BaseModel):
    input_type: str  # 'url' or 'topic'
    input_value: str


class GenerationOut(BaseModel):
    id: int
    input_type: str
    input_value: str
    twitter_post: str | None
    linkedin_post: str | None
    instagram_caption: str | None
    short_description: str | None
    created_at: datetime
    credits_remaining: int | None = None

    model_config = {"from_attributes": True}


# History
class HistoryList(BaseModel):
    items: list[GenerationOut]
    total: int
    page: int
    limit: int
