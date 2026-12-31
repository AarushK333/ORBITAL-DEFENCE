
from fastapi import FastAPI

app = FastAPI(
    title="ORBITAL DEFENCE",
    description="Space Collision Prediction and Mission Planning System",
    version="0.1.0"
)

@app.get("/")
def home():
    return {
        "project": "ORBITAL DEFENCE",
        "status": "Online",
        "message": "Space surveillance system is starting up!"
    }

@app.get("/health")
def health():
    return {"status": "healthy"}
