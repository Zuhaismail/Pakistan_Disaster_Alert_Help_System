from fastapi import APIRouter, Query
import requests
import os
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

GOOGLE_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY")
@router.get("/maps-key")
def get_maps_key():
    return {"key": GOOGLE_API_KEY}