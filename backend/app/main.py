from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database.session import engine, Base
from .api.endpoints import router

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI First CRM - Backend")

# Allow CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")

@app.get("/health")
def health_check():
    return {"status": "healthy"}
