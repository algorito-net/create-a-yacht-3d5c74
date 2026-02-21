from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routers import yachts, bookings


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title="AzureSail API",
    description="Backend API for AzureSail Yacht Rental Company",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(yachts.router, prefix="/api/yachts", tags=["yachts"])
app.include_router(bookings.router, prefix="/api/bookings", tags=["bookings"])


@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "ok", "service": "azuresail-api"}