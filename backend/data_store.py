import polars as pl
import numpy as np
from pathlib import Path
from typing import Optional, List, Dict, Any

class DataStore:
    def __init__(self):
        self.df: Optional[pl.DataFrame] = None
        self.file_path: Optional[str] = None
        # Cache for optimizations if needed

    def load_data(self, file_path: str):
        """
        Loads a CSV or Parquet file into Polars DataFrame.
        """
        self.file_path = file_path
        try:
            if file_path.endswith(".parquet"):
                self.df = pl.read_parquet(file_path)
            else:
                # Scan CSV with FORCED FLOAT SCHEMA to prevent type inference issues
                # Polars may infer as int if it sees zeros first, then null decimals later
                # Read with maximum schema length to avoid premature type decisions
                q = pl.scan_csv(file_path, ignore_errors=True, infer_schema_length=10000)
                self.df = q.collect()
                
                # FORCE all non-timestamp columns to Float64 after initial read
                # This prevents the "null conversion" bug where leading zeros cause int inference
                for col in self.df.columns:
                    if col != self.df.columns[0]:  # Skip first column (will be timestamp)
                        try:
                            self.df = self.df.with_columns(pl.col(col).cast(pl.Float64, strict=False))
                        except:
                            pass  # If cast fails, leave as-is
            
            # FORCE first column as timestamp
            if self.df is not None and len(self.df.columns) > 0:
                first_col = self.df.columns[0]
                if first_col != "timestamp":
                    self.df = self.df.rename({first_col: "timestamp"})
            
            # Ensure timestamp processing
            # 1. Try to cast to datetime if it's a string
            # 2. Sort by timestamp to ensure correct plotting/windowing
            if self.df is not None:
                schema = self.df.schema
                ts_type = schema["timestamp"]
                
                # If it's string (Utf8), try to parse
                if ts_type == pl.String or ts_type == pl.Utf8:
                    try:
                        # Try automatic parsing first
                        # We use a temporary selection to check null count
                        auto_parsed = self.df.select(pl.col("timestamp").str.to_datetime(strict=False))
                        
                        if auto_parsed["timestamp"].null_count() > (self.df.height * 0.1):
                             # Auto-parsing failed significantly, try common formats
                             # DataTest.csv uses M/D/Y H:M
                             formats = ["%m/%d/%Y %H:%M", "%m/%d/%y %H:%M", "%d/%m/%Y %H:%M"]
                             best_parsed = None
                             best_nulls = self.df.height
                             
                             for fmt in formats:
                                 trial = self.df.select(pl.col("timestamp").str.to_datetime(fmt, strict=False))
                                 n = trial["timestamp"].null_count()
                                 if n < best_nulls:
                                     best_nulls = n
                                     best_parsed = trial
                                 if n == 0:
                                     break
                             
                             if best_parsed is not None:
                                 self.df = self.df.with_columns(best_parsed["timestamp"].alias("timestamp"))
                        else:
                             self.df = self.df.with_columns(auto_parsed["timestamp"].alias("timestamp"))
                        
                        # Drop rows where timestamp is null (failed parse)
                        self.df = self.df.drop_nulls(subset=["timestamp"])
                    except Exception as e:
                        print(f"Warning parsing timestamp: {e}")

                # Ensure it is sorted
                self.df = self.df.sort("timestamp")
                
                # Identify sensor columns
                data_cols = [c for c in self.df.columns if c != "timestamp"]
                
                # We no longer fill_null(0) or interpolate here. 
                # Let the raw data (including nulls) flow to the downsampler.
                # ScatterGL in Plotly will handle gaps, or we can use 'connectgaps' if needed.
                # However, DataTest.csv has actual 1.25 values that were being wiped.
                     
                # Convert to milliseconds (int64) for easier math/binning if needed, 
                # but Plotly likes Dates OR numbers.
                # Downsampling logic uses (timestamp - start) / step.
                # If timestamp is Datetime, (-) returns Duration.
                # Dividing Duration by float (step) might be tricky in some Polars versions without casting.
                # Let's cast to Int64 (micro/milliseconds) for backend math safety.
                # But we might want to return ISO strings to frontend?
                # Actually, Plotly is faster with numeric timestamps (epochs).
                # Let's cast to Int64 (epoch microseconds usually in Polars).
                if self.df.schema["timestamp"] in (pl.Datetime, pl.Date):
                     self.df = self.df.with_columns(pl.col("timestamp").cast(pl.Int64).alias("timestamp"))
                     
                # If it's already Int/Float, perfect.
        except Exception as e:
            print(f"Error loading data: {e}")
            raise e

    def get_summary(self) -> Dict[str, Any]:
        if self.df is None:
            return {}
        return {
            "columns": self.df.columns,
            "rows": self.df.height,
            "schema": str(self.df.schema)
        }

    def get_downsampled_data(
        self, 
        start: float, 
        end: float, 
        resolution: int = 5000, 
        columns: List[str] = None,
        normalize_params: Dict[str, Any] = None
    ) -> Dict[str, List[Any]]:
        """
        Returns downsampled data.
        normalized_params: { "method": "zscore"|"minmax", "min": 0, "max": 1 }
        """
        if self.df is None:
            return {}

        # Filter by range
        filtered = self.df.filter(
            (pl.col("timestamp") >= start) & (pl.col("timestamp") <= end)
        )
        
        # Select specific columns + timestamp
        if columns is not None:
            # If columns is empty list [], we select ONLY timestamp
            cols_to_select = ["timestamp"] + [c for c in columns if c in filtered.columns]
            filtered = filtered.select(cols_to_select)

        # Apply Normalization ON THE FLY (before downsampling for accuracy, or after for speed?)
        # applying before is better for accuracy but slower.
        # Let's apply before.
        if normalize_params:
            method = normalize_params.get("method")
            target_cols = [c for c in filtered.columns if c != "timestamp"]
            
            if method == "zscore":
                filtered = filtered.with_columns([
                    ((pl.col(c) - pl.col(c).mean()) / pl.col(c).std()).alias(c) 
                    for c in target_cols
                ])
            elif method == "minmax":
                t_min = normalize_params.get("min", 0.0)
                t_max = normalize_params.get("max", 1.0)
                filtered = filtered.with_columns([
                     (((pl.col(c) - pl.col(c).min()) / (pl.col(c).max() - pl.col(c).min())) * (t_max - t_min) + t_min).alias(c)
                     for c in target_cols
                ])

        row_count = filtered.height
        
        # INCREASE PASS-THROUGH THRESHOLD TO 100,000
        # If dataset is small enough, return RAW data with NO processing.
        if row_count <= 100000:
            return filtered.with_columns(
                 pl.col("timestamp").cast(pl.Datetime("us")).dt.to_string()
            ).to_dict(as_series=False)
            
        # ONLY if dataset is massive (>100k) do we downsample.
        # This preserves "spikiness" and "actual data" perfectly for 99% of user files.
        step = (end - start) / resolution
        binned = filtered.with_row_index("orig_idx").with_columns(
            ((pl.col("timestamp") - start) / step).cast(pl.Int64).alias("bin")
        )

        data_cols = [c for c in filtered.columns if c != "timestamp"]
        keep_indices = []
        
        for col in data_cols:
            indices = (
                binned.group_by("bin")
                .agg([
                    pl.col("orig_idx").filter(pl.col(col) == pl.col(col).min()).first().alias("min_idx"),
                    pl.col("orig_idx").filter(pl.col(col) == pl.col(col).max()).first().alias("max_idx")
                ])
                .select(["min_idx", "max_idx"])
                .melt()
                .select("value")
                .drop_nulls()
                .to_series()
                .to_list()
            )
            keep_indices.extend(indices)
            
        unique_indices = sorted(list(set(keep_indices)))
        final_downsampled = binned.filter(pl.col("orig_idx").is_in(unique_indices)).sort("orig_idx")
        
        return final_downsampled.select(["timestamp"] + data_cols).with_columns(
            pl.col("timestamp").cast(pl.Datetime("us")).dt.to_string()
        ).to_dict(as_series=False)

    def export_data(self) -> str:
        """
        Exports the current dataframe (with transforms) to a CSV file.
        Returns the path to the temporary CSV file.
        """
        if self.df is None:
            raise ValueError("No data to export")
            
        export_path = f"export_{np.random.randint(0, 10000)}.csv"
        # We want to export the actual data, presumably with original timestamp format if possible
        # But we cast timestamp to int64. Let's output it as is, or maybe convert back?
        # User asked for X axis format "MM/DD/YY HH:MM", so maybe export readable?
        # Let's keep it simple for now and export as is, or try to convert back to ISO if it was int.
        # For this tool, let's just export what we have.
        self.df.write_csv(export_path)
        return export_path

    def apply_normalization(self, method: str, columns: List[str], params: Dict[str, float] = None):
         # Legacy destructive method - kept for compatibility but preferred is on-the-fly
         pass

# Global instance
store = DataStore()
