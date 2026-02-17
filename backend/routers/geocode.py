from fastapi import APIRouter, Query
import requests
import os

router = APIRouter()

GOOGLE_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY")

@router.get("/geocode")
def geocode_address(address: str = Query(...)):
    url = "https://maps.googleapis.com/maps/api/geocode/json"

    params = {
        "address": address,
        "key": GOOGLE_API_KEY
    }

    response = requests.get(url, params=params)
    data = response.json()

    if data["status"] != "OK":
        return {"error": "Location not found"}

    location = data["results"][0]["geometry"]["location"]

    return {
        "lat": location["lat"],
        "lng": location["lng"]
    }