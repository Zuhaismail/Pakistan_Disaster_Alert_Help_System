from fastapi import APIRouter, Query
import requests
import os
from dotenv import load_dotenv
from pathlib import Path

# -----------------------------
# LOAD .ENV EXPLICITLY
# -----------------------------
current_dir = Path(__file__).resolve().parent
backend_dir = current_dir.parent
dotenv_path = backend_dir / ".env"

if not load_dotenv(dotenv_path):
    print("⚠️ Warning: .env file not loaded from:", dotenv_path)

WEATHER_KEY = os.getenv("WEATHER_KEY")
BASE_URL = "https://api.openweathermap.org/data/2.5"

if not WEATHER_KEY:
    raise ValueError(f"WEATHER_KEY not found in .env at {dotenv_path}")

router = APIRouter()

# -----------------------------
# UTILITIES
# -----------------------------

def kelvin_to_celsius(k):
    return round(k - 273.15, 1)

def get_today_data(city):
    url = f"{BASE_URL}/weather?q={city}&appid={WEATHER_KEY}"
    res = requests.get(url)
    res.raise_for_status()
    data = res.json()
    return {
        "city": data["name"],
        "temp": kelvin_to_celsius(data["main"]["temp"]),
        "humidity": data["main"]["humidity"],
        "wind": data["wind"]["speed"],
        "condition": data["weather"][0]["main"],
        "icon": data["weather"][0]["icon"],
    }

def get_forecast_data(city):
    url = f"{BASE_URL}/forecast?q={city}&appid={WEATHER_KEY}"
    res = requests.get(url)
    res.raise_for_status()
    data = res.json()

    daily_map = {}
    for item in data["list"]:
        date = item["dt_txt"].split(" ")[0]

        if date not in daily_map:
            min_t = kelvin_to_celsius(item["main"]["temp_min"])
            max_t = kelvin_to_celsius(item["main"]["temp_max"])

        daily_map[date] = {
            "dt": item["dt"],
            "temp": {
                "min": min_t,
                "max": max_t,
                "day": round((min_t + max_t) / 2, 1)
            },
            "humidity": item["main"]["humidity"],
            "wind_speed": item["wind"]["speed"],
            "condition": item["weather"][0]["main"],
            "icon": item["weather"][0]["icon"],
            "precip": item.get("pop", 0)
        }

    return {"daily": list(daily_map.values())[:7]}

def get_location_data(lat, lon):
    url = f"{BASE_URL}/weather?lat={lat}&lon={lon}&appid={WEATHER_KEY}"
    res = requests.get(url)
    res.raise_for_status()
    data = res.json()
    return {
        "city": data["name"],
        "temp": kelvin_to_celsius(data["main"]["temp"]),
        "humidity": data["main"]["humidity"],
        "wind": data["wind"]["speed"],
        "condition": data["weather"][0]["main"],
        "icon": data["weather"][0]["icon"],
    }

# -----------------------------
# ROUTES
# -----------------------------

@router.get("/location")
def weather_by_location(
    lat: float = None, 
    lon: float = None, 
    city: str = None
):
    """
    Get weather by either coordinates OR city.
    Priority: city if provided, else lat/lon.
    """
    try:
        if city:
            # Search by city
            today = get_today_data(city)
            forecast = get_forecast_data(city)
        elif lat is not None and lon is not None:
            # Search by coordinates
            today = get_location_data(lat, lon)
            forecast = get_forecast_data(today["city"])
        else:
            # Default fallback if nothing provided
            today = get_today_data("Karachi")
            forecast = get_forecast_data("Karachi")

        return {"today": today, "forecast": forecast}

    except requests.exceptions.HTTPError as e:
        return {"error": str(e)}







