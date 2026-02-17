from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta
import os


from backend.db import get_db_connection

router = APIRouter(prefix="/auth", tags=["Auth"])

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = os.getenv("JWT_SECRET")
if not SECRET_KEY:
    raise RuntimeError("JWT_SECRET is not set")

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60


# =====================
# HELPERS
# =====================
def hash_password(password: str):
    # bcrypt supports max 72 bytes, so we limit manually
    if len(password.encode("utf-8")) > 72:
        raise HTTPException(status_code=400, detail="Password too long (max 72 bytes)")
    return pwd_context.hash(password)


def verify_password(password: str, hashed: str):
    return pwd_context.verify(password, hashed)


# =====================
# MODELS
# =====================
class Signup(BaseModel):
    full_name: str
    email: EmailStr
    password: str


class Login(BaseModel):
    email: EmailStr
    password: str


# =====================
# SIGNUP
# =====================
@router.post("/signup")
def signup(data: Signup):
    conn = None
    cursor = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # Check if email already exists
        cursor.execute("SELECT id FROM users WHERE email=%s", (data.email,))
        if cursor.fetchone():
            raise HTTPException(status_code=409, detail="Email already exists")

        # Hash password
        hashed_password = hash_password(data.password)

        # Insert new user
        cursor.execute(
            """
            INSERT INTO users (full_name, email, password_hash)
            VALUES (%s, %s, %s)
            """,
            (data.full_name, data.email, hashed_password)
        )

        conn.commit()
        return {"message": "Signup successful"}

    except HTTPException:
        raise

    except Exception as e:
        print("SIGNUP ERROR:", e)
        raise HTTPException(status_code=500, detail="Internal Server Error")

    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


# =====================
# LOGIN
# =====================
@router.post("/login")
def login(data: Login):
    conn = None
    cursor = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # Fetch user credentials
        cursor.execute(
            "SELECT id, password_hash FROM users WHERE email=%s",
            (data.email,)
        )
        user = cursor.fetchone()

        if not user or not verify_password(data.password, user[1]):
            raise HTTPException(status_code=401, detail="Invalid email or password")

        # Create JWT token
        payload = {
            "user_id": str(user[0]),
            "exp": datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        }

        token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

        return {
            "access_token": token,
            "token_type": "bearer"
        }

    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()