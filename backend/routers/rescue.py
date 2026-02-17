from fastapi import APIRouter, Query
from backend.db import get_db_connection

router = APIRouter(prefix="/rescue", tags=["Rescue Services"])

@router.get("/")
def get_rescue_services(
    province: str | None = Query(None),
    city: str | None = Query(None),
    service: str | None = Query(None)
):
    conn = get_db_connection()
    cur = conn.cursor()

    query = "SELECT * FROM rescue_contacts WHERE 1=1"
    values = []

    if province:
        query += " AND province = %s"
        values.append(province)

    if city:
        query += " AND city = %s"
        values.append(city)

    if service:
        query += " AND %s = ANY(services)"
        values.append(service)

    query += " ORDER BY is_emergency DESC"

    cur.execute(query, values)
    rows = cur.fetchall()

    columns = [desc[0] for desc in cur.description]
    result = [dict(zip(columns, row)) for row in rows]

    cur.close()
    conn.close()

    return result