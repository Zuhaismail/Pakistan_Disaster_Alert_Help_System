from fastapi import APIRouter
import json
from backend.db import get_db_connection  # ✅ use your existing DB function

router = APIRouter()

# -------------------------------
# Route 1: Get alerts from JSON file
# -------------------------------
@router.get("/district-alerts-json")
def get_district_alerts_json():
    try:
        with open("backend/data/district_alerts.json", "r", encoding="utf-8") as f:
            data = json.load(f)
        return data
    except FileNotFoundError:
        return {"error": "district_alerts.json not found"}

# -------------------------------
# Route 2: Get alerts from database
# -------------------------------
@router.get("/district-alerts-db")
def get_district_alerts_db():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # Fetch all alerts from main_alert table, newest first
        cursor.execute("SELECT * FROM main_alert ORDER BY alert_date DESC;")
        rows = cursor.fetchall()

        # Get column names to convert rows to dict
        colnames = [desc[0] for desc in cursor.description]
        alerts = [dict(zip(colnames, row)) for row in rows]

        cursor.close()
        conn.close()
        return alerts
    except Exception as e:
        return {"error": str(e)}