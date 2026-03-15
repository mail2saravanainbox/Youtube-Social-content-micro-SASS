from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy import text
from backend.database import engine, Base
from backend.routers import auth_router, generate_router, history_router, admin_router

# Create all tables on startup
Base.metadata.create_all(bind=engine)

# Migrate: add new columns if they don't exist
_new_columns = [
    "ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0",
    "ALTER TABLE users ADD COLUMN first_name VARCHAR(100)",
    "ALTER TABLE users ADD COLUMN last_name VARCHAR(100)",
    "ALTER TABLE users ADD COLUMN mobile VARCHAR(20)",
    "ALTER TABLE users ADD COLUMN city VARCHAR(100)",
    "ALTER TABLE users ADD COLUMN address VARCHAR(255)",
    "ALTER TABLE users ADD COLUMN zip_code VARCHAR(20)",
]
with engine.connect() as conn:
    for stmt in _new_columns:
        try:
            conn.execute(text(stmt))
            conn.commit()
        except Exception:
            pass  # Column already exists

app = FastAPI(title="YouTube Content Generator", version="1.0.0")

import os
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "*").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(generate_router.router)
app.include_router(history_router.router)
app.include_router(admin_router.router)

# Serve frontend static files
app.mount("/static", StaticFiles(directory="frontend"), name="static")


@app.get("/")
def index():
    return FileResponse("frontend/landing.html")


@app.get("/login")
def login_page():
    return FileResponse("frontend/login.html")


@app.get("/dashboard")
def dashboard():
    return FileResponse("frontend/dashboard.html")


@app.get("/history")
def history():
    return FileResponse("frontend/history.html")


@app.get("/admin")
def admin():
    return FileResponse("frontend/admin.html")
