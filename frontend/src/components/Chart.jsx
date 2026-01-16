import React, { useState, useEffect, useRef } from 'react';
import Plot from 'react-plotly.js';
import useStore from '../store/useStore';

export default function TimeSeriesChart() {
    const { data, refetch, isLoading } = useStore();
    const [range, setRange] = useState(null);
    const debounceRef = useRef(null);

    // Convert data to Plotly traces
    const traces = React.useMemo(() => {
        if (!data) return [];
        return Object.keys(data).filter(k => k !== 'timestamp').map(col => ({
            x: data.timestamp,
            y: data[col],
            type: 'scatter', // Use SVG for better "exact" look on standard files
            mode: 'lines',
            name: col,
            connectgaps: true, // Crucial for matching Excel baseline look
            line: { width: 1.5, shape: 'linear' },
            hovertemplate: '<b>%{fullData.name}</b><br>' +
                'Time: %{x|%Y-%m-%d %H:%M:%S}<br>' +
                'Value: %{y:.4f}<extra></extra>'
        }));
    }, [data]);

    const [yRange, setYRange] = useState(null);

    const handleRelayout = (event) => {
        // Check if zoom event
        if (event['xaxis.range[0]'] && event['xaxis.range[1]']) {
            const startStr = event['xaxis.range[0]'];
            const endStr = event['xaxis.range[1]'];
            setRange([startStr, endStr]);

            // Calculate visible Y range
            // Dates are strings or timestamps. Plotly event dates are strings (ISO).
            // Data timestamps are ISO strings.
            try {
                const startTs = new Date(startStr).getTime();
                const endTs = new Date(endStr).getTime();

                let min = Infinity;
                let max = -Infinity;
                let hasData = false;

                Object.keys(data).forEach(key => {
                    if (key === 'timestamp') return;
                    const values = data[key];
                    // Iterate to find visible values. 
                    // Optimization: Use binary search if large, but here array filter is okay for reasonable size.
                    // The data array might be large (5000 pts).
                    for (let i = 0; i < data.timestamp.length; i++) {
                        const t = new Date(data.timestamp[i]).getTime();
                        if (t >= startTs && t <= endTs) {
                            const v = values[i];
                            if (v < min) min = v;
                            if (v > max) max = v;
                            hasData = true;
                        }
                    }
                });

                if (hasData && min !== Infinity && max !== -Infinity) {
                    // Add 5% padding
                    const padding = (max - min) * 0.05;
                    setYRange([min - padding, max + padding]);
                }
            } catch (e) {
                console.error("Error scaling Y axis", e);
            }

            // Debounce fetch
            if (debounceRef.current) clearTimeout(debounceRef.current);
            debounceRef.current = setTimeout(() => {
                refetch(startStr, endStr);
            }, 300); // 300ms debounce
        } else if (event['xaxis.autorange'] === true) {
            setRange(null);
            setYRange(null);
            refetch(); // Reset to full
        }
    };

    return (
        <div className="w-full h-full p-4 relative">
            {isLoading && (
                <div className="absolute top-4 right-4 z-10 bg-blue-600 text-white px-3 py-1 rounded shadow animate-pulse">
                    Loading Data...
                </div>
            )}
            <Plot
                data={traces}
                layout={{
                    title: 'Time Series Analysis',
                    hovermode: 'closest',
                    xaxis: {
                        title: 'Time',
                        range: range,
                        // type: 'linear', // REMOVED to allow date detection
                        tickformat: '%m/%d/%y %H:%M'
                    },
                    yaxis: {
                        title: 'Value',
                        automargin: true,
                        // range: yRange, // Explicit range if set
                        // autorange: !yRange, // Use auto if no explicit range
                        range: yRange || undefined,
                        autorange: !yRange,
                        fixedrange: false
                    },
                    autosize: true,
                    dragmode: 'zoom',
                    margin: { l: 50, r: 20, t: 40, b: 40 },
                    paper_bgcolor: 'rgba(0,0,0,0)',
                    plot_bgcolor: 'rgba(0,0,0,0)',
                    font: { color: '#e2e8f0' },
                    showlegend: true,
                    legend: { orientation: 'h', y: 1.1 }
                }}
                useResizeHandler={true}
                style={{ width: '100%', height: '100%' }}
                onRelayout={handleRelayout}
            />
        </div>
    );
}
