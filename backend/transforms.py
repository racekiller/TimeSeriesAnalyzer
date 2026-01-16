import polars as pl

def apply_median_filter(df: pl.DataFrame, column: str, window_size: int) -> pl.DataFrame:
    """
    Applies rolling median filter.
    """
    if column not in df.columns:
        return df
        
    return df.with_columns(
        pl.col(column).rolling_median(window_size).alias(f"{column}_median")
    )

def apply_slope(df: pl.DataFrame, column: str, window_size: int) -> pl.DataFrame:
    """
    Calculates slope (derivative) over a window.
    Simple approach: (y_end - y_start) / (x_end - x_start) or linear regression slope.
    For performance, we'll use a simple difference divided by step approx.
    """
    if column not in df.columns:
        return df
    
    # Simple derivative: diff(n) / diff_x(n)
    # Or rolling slope.
    # Let's do a simple diff for now as "slope"
    return df.with_columns(
        (pl.col(column).diff(n=window_size) / pl.col("timestamp").diff(n=window_size)).fill_null(0).alias(f"{column}_slope")
    )
