from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session
from pydantic import BaseModel
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import User, Generation

router = APIRouter(prefix="/api/admin", tags=["admin"])


def require_admin(current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


class TierUpdate(BaseModel):
    tier: str  # 'free' or 'pro'


class CreditsUpdate(BaseModel):
    credits: int


# --- Stats ---

@router.get("/stats")
def get_stats(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    total_users = db.query(func.count(User.id)).scalar()
    pro_users = db.query(func.count(User.id)).filter(User.tier == "pro").scalar()
    free_users = db.query(func.count(User.id)).filter(User.tier == "free").scalar()
    total_generations = db.query(func.count(Generation.id)).scalar()
    return {
        "total_users": total_users,
        "pro_users": pro_users,
        "free_users": free_users,
        "total_generations": total_generations,
    }


# --- Users ---

@router.get("/users")
def list_users(
    page: int = 1,
    limit: int = 20,
    search: str = "",
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    limit = min(limit, 100)
    offset = (page - 1) * limit
    query = db.query(User)
    if search:
        query = query.filter(User.email.ilike(f"%{search}%"))
    total = query.count()
    users = query.order_by(User.created_at.desc()).offset(offset).limit(limit).all()

    items = []
    for u in users:
        gen_count = db.query(func.count(Generation.id)).filter(Generation.user_id == u.id).scalar()
        items.append({
            "id": u.id,
            "email": u.email,
            "first_name": u.first_name or "",
            "last_name": u.last_name or "",
            "mobile": u.mobile or "",
            "city": u.city or "",
            "address": u.address or "",
            "zip_code": u.zip_code or "",
            "tier": u.tier,
            "credits_remaining": u.credits_remaining,
            "is_admin": bool(u.is_admin),
            "generations_count": gen_count,
            "created_at": u.created_at.isoformat(),
        })

    return {"items": items, "total": total, "page": page, "limit": limit}


@router.put("/users/{user_id}/tier")
def update_tier(
    user_id: int,
    body: TierUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    if body.tier not in ("free", "pro"):
        raise HTTPException(status_code=400, detail="tier must be 'free' or 'pro'")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.tier = body.tier
    db.commit()
    return {"ok": True, "tier": user.tier}


@router.put("/users/{user_id}/credits")
def update_credits(
    user_id: int,
    body: CreditsUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.credits_remaining = body.credits
    db.commit()
    return {"ok": True, "credits_remaining": user.credits_remaining}


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own admin account")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
