"""Run this once to promote a user to admin: python make_admin.py your@email.com"""
import sys
from backend.database import SessionLocal
from backend.models import User

if len(sys.argv) < 2:
    print("Usage: python make_admin.py your@email.com")
    sys.exit(1)

email = sys.argv[1]
db = SessionLocal()
user = db.query(User).filter(User.email == email).first()

if not user:
    print(f"No user found with email: {email}")
    db.close()
    sys.exit(1)

user.is_admin = True
db.commit()
print(f"✓ {email} is now an admin. Go to http://localhost:8000/admin")
db.close()
