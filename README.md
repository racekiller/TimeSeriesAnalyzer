# Time Series Analyzer

A web-based application for analyzing and visualizing time series data with support for real-time transformations, dynamic scaling, and high-fidelity visualization.

## Features

- **Raw Data Fidelity**: Displays up to 100,000 data points with 1:1 accuracy
- **CSV/Parquet Support**: Load time series data from CSV or Parquet files
- **Dynamic Transformations**: Apply median filters and slope calculations on the fly
- **Interactive Visualization**: 
  - Dynamic Y-axis scaling on zoom
  - Precise hover tooltips with exact timestamps and values
  - Smooth trend line rendering
- **Data Export**: Export processed data as CSV

## Tech Stack

### Backend
- FastAPI
- Polars (high-performance data processing)
- Python 3.11+

### Frontend
- React + Vite
- Plotly.js (interactive charts)
- Zustand (state management)
- TailwindCSS

## Setup

### Prerequisites
- Python 3.11+
- Node.js 18+

### Installation

1. **Backend Setup**
```bash
cd backend
pip install -r requirements.txt
```

2. **Frontend Setup**
```bash
cd frontend
npm install
```

### Running the Application

1. **Start Backend** (from project root)
```bash
cd venv
.\Scripts\python -m uvicorn main:app --app-dir ..\backend --reload --port 8001
```

2. **Start Frontend** (from project root)
```bash
cd frontend
npm run dev
```

3. **Access Application**
Open your browser to `http://localhost:5173`

## Usage

1. Upload a CSV or Parquet file with time series data
2. Select sensor columns to visualize
3. Apply transforms (median filter, slope) as needed
4. Zoom and pan to explore your data
5. Export processed data

## Data Format

CSV files should have:
- First column: Timestamp (supports multiple formats including M/D/Y)
- Remaining columns: Sensor values (numeric)

Example:
```csv
Date,Sensor1,Sensor2
1/1/2018 0:00,10.5,20.3
1/1/2018 1:00,11.2,19.8
```

## License

MIT

## Version

Current stable version: v1.0.0 (January 2026)
