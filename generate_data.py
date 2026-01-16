import polars as pl
import numpy as np

def generate_large_csv(filename="large_data.csv", rows=1000000):
    print(f"Generating {rows} rows...")
    x = np.arange(rows)
    y1 = np.sin(x * 0.0001) + np.random.normal(0, 0.1, rows)
    y2 = np.cos(x * 0.0005) * 5 + np.random.normal(0, 0.5, rows)
    y3 = x * 0.00001 + np.random.normal(0, 0.01, rows)

    df = pl.DataFrame({
        "timestamp": x,
        "sensor_a": y1,
        "sensor_b": y2,
        "sensor_c": y3
    })
    
    df.write_csv(filename)
    print(f"Saved to {filename}")

if __name__ == "__main__":
    generate_large_csv()
