from fastapi import FastAPI, UploadFile, File, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import shutil
import os
from data_store import store
from transforms import apply_median_filter, apply_slope

app = FastAPI()

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "TimeSeries Analyzer API"}

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    try:
        # Save file to temp location
        file_location = f"temp_{file.filename}"
        with open(file_location, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Load into store
        store.load_data(file_location)
        
        return {"filename": file.filename, "summary": store.get_summary()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from typing import List, Optional, Dict, Any
from pydantic import BaseModel

class DataQuery(BaseModel):
    start: Optional[float] = None
    end: Optional[float] = None
    resolution: int = 100000
    columns: Optional[List[str]] = None
    normalize: Optional[Dict[str, Any]] = None

@app.post("/data")
def get_data(query: DataQuery):
    if store.df is None:
        raise HTTPException(status_code=400, detail="No data loaded")
    
    # If no range provided, use full range
    start = query.start
    end = query.end
    
    if start is None:
        start = store.df["timestamp"].min()
    if end is None:
        end = store.df["timestamp"].max()
        
    return store.get_downsampled_data(
        start, 
        end, 
        query.resolution, 
        query.columns, 
        query.normalize
    )

@app.post("/normalize")
def normalize(method: str = Body(...), columns: list[str] = Body(...), params: dict = Body(default={})):
    if store.df is None:
        raise HTTPException(status_code=400, detail="No data loaded")
    try:
        store.apply_normalization(method, columns, params)
        return {"status": "success", "summary": store.get_summary()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class TransformRequest(BaseModel):
    type: str
    column: str
    window: int

@app.post("/transform")
def transform(req: TransformRequest):
    if store.df is None:
        raise HTTPException(status_code=400, detail="No data loaded")
    
    try:
        column = req.column
        window = req.window
        if req.type == "median":
            store.df = apply_median_filter(store.df, column, window)
        elif req.type == "slope":
            store.df = apply_slope(store.df, column, window)
        else:
            raise HTTPException(status_code=400, detail="Unknown transform type")
            
        return {"status": "success", "summary": store.get_summary()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from fastapi.responses import FileResponse
import os

@app.get("/export")
def export_data():
    if store.df is None:
        raise HTTPException(status_code=400, detail="No data loaded")
    
    try:
        path = store.export_data()
        return FileResponse(path, filename="export.csv", media_type='text/csv', background=None)
        # Note: background task to delete file woud be good, but for simplicity we rely on OS or overwrite.
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
