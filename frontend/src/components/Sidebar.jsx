import React, { useState, useEffect } from 'react';
import useStore from '../store/useStore';
import { Upload, Settings, Activity, BarChart2, Search } from 'lucide-react';

export default function Sidebar() {
    const {
        upload, transform, normalize,
        selectedSensors, toggleSensor,
        setDisplayNormalization, normalizationParams,
        fileInfo, isLoading
    } = useStore();

    // Transform State
    const [tCol, setTCol] = useState('');
    const [tType, setTType] = useState('median');
    const [tWindow, setTWindow] = useState(10);

    // Norm State (View Mode)
    const [viewNorm, setViewNorm] = useState(false);
    const [nMethod, setNMethod] = useState('zscore');
    const [nMin, setNMin] = useState(0);
    const [nMax, setNMax] = useState(1);

    // Search State
    const [searchQuery, setSearchQuery] = useState('');

    const handleUpload = (e) => {
        if (e.target.files?.[0]) {
            upload(e.target.files[0]);
        }
    };

    const handleNormChange = (enabled, method, min, max) => {
        setViewNorm(enabled);
        if (enabled) {
            setDisplayNormalization({ method, min, max });
        } else {
            setDisplayNormalization(null);
        }
    };

    // Update store when params change if enabled
    useEffect(() => {
        if (viewNorm) {
            setDisplayNormalization({ method: nMethod, min: nMin, max: nMax });
        }
    }, [nMethod, nMin, nMax, viewNorm, setDisplayNormalization]);


    const columns = fileInfo?.columns || [];
    const sensors = columns.filter(c => c !== 'timestamp');

    // Filter sensors based on search query
    const filteredSensors = searchQuery.trim()
        ? sensors.filter(s => s.toLowerCase().includes(searchQuery.toLowerCase()))
        : sensors;

    return (
        <div className="w-full h-full bg-slate-900 border-r border-slate-700 p-4 flex flex-col gap-6 overflow-y-auto">
            <h1 className="text-xl font-bold flex items-center gap-2 text-blue-400">
                <Activity /> Analyzer
            </h1>

            {/* Upload */}
            <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
                <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Upload size={16} /> Import Data
                </h2>
                <input
                    type="file"
                    accept=".csv,.parquet"
                    onChange={handleUpload}
                    className="block w-full text-sm text-slate-400
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-full file:border-0
                        file:text-sm file:font-semibold
                        file:bg-blue-600 file:text-white
                        hover:file:bg-blue-700
                    "
                />
                {fileInfo && (
                    <div className="mt-2 text-xs text-slate-500">
                        {fileInfo.rows} rows, {columns.length} cols
                    </div>
                )}
            </div>

            {/* Sensor Selection */}
            {sensors.length > 0 && (
                <div className="p-4 bg-slate-800 rounded-lg border border-slate-700 flex flex-col gap-3">
                    <h2 className="text-sm font-semibold flex items-center gap-2">
                        <Activity size={16} /> Select Sensors ({filteredSensors.length})
                    </h2>

                    {/* Search Input */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                        <input
                            type="text"
                            placeholder="Search sensors..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                        {filteredSensors.length > 0 ? (
                            filteredSensors.map(sensor => (
                                <label key={sensor} className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer hover:text-white">
                                    <input
                                        type="checkbox"
                                        checked={selectedSensors.includes(sensor)}
                                        onChange={() => toggleSensor(sensor)}
                                        className="rounded bg-slate-700 border-slate-600 text-blue-600 focus:ring-blue-500"
                                    />
                                    {sensor}
                                </label>
                            ))
                        ) : (
                            <div className="text-xs text-slate-500 text-center py-4">
                                No sensors match "{searchQuery}"
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Normalization (View Mode) */}
            <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
                <div className="flex justify-between items-center mb-3">
                    <h2 className="text-sm font-semibold flex items-center gap-2">
                        <BarChart2 size={16} /> Auto-Scale
                    </h2>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={viewNorm} onChange={(e) => handleNormChange(e.target.checked, nMethod, nMin, nMax)} />
                        <div className="w-9 h-5 bg-slate-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                </div>

                {viewNorm && (
                    <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-top-2">
                        <select className="bg-slate-700 p-2 rounded text-sm" value={nMethod} onChange={e => setNMethod(e.target.value)}>
                            <option value="zscore">Z-Score (Standard)</option>
                            <option value="minmax">MinMax</option>
                        </select>

                        {nMethod === 'minmax' && (
                            <div className="flex gap-2 items-center">
                                <input type="number" className="bg-slate-700 p-2 rounded text-sm w-full" value={nMin} onChange={e => setNMin(Number(e.target.value))} placeholder="Min" />
                                <span>-</span>
                                <input type="number" className="bg-slate-700 p-2 rounded text-sm w-full" value={nMax} onChange={e => setNMax(Number(e.target.value))} placeholder="Max" />
                            </div>
                        )}
                        <div className="text-xs text-slate-500 italic">
                            Normalizes display only. Data remains unchanged.
                        </div>
                    </div>
                )}
            </div>

            {/* Transforms (Permanent) */}
            <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
                <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Settings size={16} /> Transforms
                </h2>
                <div className="flex flex-col gap-3">
                    <select className="bg-slate-700 p-2 rounded text-sm" value={tCol} onChange={e => setTCol(e.target.value)}>
                        <option value="">Select Column</option>
                        {columns.map(c => c !== 'timestamp' && <option key={c} value={c}>{c}</option>)}
                    </select>
                    <div className="flex gap-2">
                        <select className="bg-slate-700 p-2 rounded text-sm flex-1" value={tType} onChange={e => setTType(e.target.value)}>
                            <option value="median">Median</option>
                            <option value="slope">Slope</option>
                        </select>
                        <input
                            type="number"
                            className="bg-slate-700 p-2 rounded text-sm w-20"
                            value={tWindow}
                            onChange={e => setTWindow(Number(e.target.value))}
                            placeholder="Win"
                        />
                    </div>
                    <button
                        onClick={() => transform(tType, tCol, tWindow)}
                        disabled={!tCol || isLoading}
                        className="bg-green-600 hover:bg-green-700 text-white py-1 px-3 rounded text-sm disabled:opacity-50"
                    >
                        Apply Transform
                    </button>
                </div>
            </div>

            <button
                onClick={useStore(state => state.exportData)}
                disabled={!fileInfo || isLoading}
                className="bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-300 py-2 rounded text-sm w-full flex items-center justify-center gap-2"
            >
                <Upload size={16} className="rotate-180" /> Export CSV
            </button>
        </div>
    );
}
