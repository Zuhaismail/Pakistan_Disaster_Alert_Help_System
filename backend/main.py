

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import weather
from .routers import hospitals
from .routers import rescue
from .routers import geocode
from .routers import alerts
from .routers import mapkey
from .routers import geocodealert
from .routers import auth


app = FastAPI()

# ✅ Allow CORS from frontend
origins = [
    "http://127.0.0.1:5500",  # your frontend address
    "http://localhost:5500",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(weather.router, prefix="/weather")
app.include_router(hospitals.router, prefix="/api")
app.include_router(geocode.router)
app.include_router(rescue.router)
app.include_router(alerts.router)
app.include_router(mapkey.router)
app.include_router(geocodealert.router)
app.include_router(auth.router)


