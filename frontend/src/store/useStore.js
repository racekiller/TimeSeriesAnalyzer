import { create } from 'zustand';
import { uploadFile, fetchData, applyTransform, normalizeData } from '../lib/api';

const useStore = create((set, get) => ({
    fileInfo: null,
    data: null, // Current visible data
    isLoading: false,
    error: null,

    // UI State
    selectedSensors: [],
    normalizationParams: null, // { method: 'zscore' } or { method: 'minmax', min:0, max:1 }

    // Actions
    upload: async (file) => {
        set({ isLoading: true, error: null });
        try {
            const res = await uploadFile(file);
            const columns = res.summary.columns;
            // Default: Do NOT select any sensors. Let user choose.
            // const sensors = columns.filter(c => c !== 'timestamp'); 

            set({ fileInfo: res.summary, selectedSensors: [] });

            // Fetch initial data? No, valid charts needs sensors.
            // Actually, if we fetch with no columns, we just get timestamp axis?
            // Let's just set Data to valid empty structure or not fetch yet.
            // But user might want to see the time range at least.
            // Let's fetch just timestamp?
            // backend get_downsampled_data handles columns=None as "all", so we need to pass empty list to get only timestamp?
            // Our backend logic: "if columns: select(timestamp + columns)".
            // So if we pass [], we get [timestamp].
            const data = await fetchData(undefined, undefined, 100000, [], null);
            set({ data, isLoading: false });
        } catch (err) {
            set({ error: err.message, isLoading: false });
        }
    },

    toggleSensor: async (sensor) => {
        const { selectedSensors, data } = get();
        let newSensors;
        if (selectedSensors.includes(sensor)) {
            newSensors = selectedSensors.filter(s => s !== sensor);
        } else {
            newSensors = [...selectedSensors, sensor];
        }
        set({ selectedSensors: newSensors });
        get().refetch(); // Reload data with new selection
    },

    setDisplayNormalization: async (params) => {
        // params: null (off) or { method: 'zscore' } etc.
        set({ normalizationParams: params });
        get().refetch();
    },

    refetch: async (start, end) => {
        const { selectedSensors, normalizationParams } = get();
        // If start/end not provided, use current range from data ?? 
        // Or if simple refetch, just use undefined (full) if not zoomed.
        // But for zoom persistence, we might need to store range in store too.
        // For now, let's just pass what's given.

        try {
            const data = await fetchData(start, end, 100000, selectedSensors, normalizationParams);
            set({ data });
        } catch (err) {
            console.error(err);
        }
    },

    transform: async (type, column, window) => {
        set({ isLoading: true });
        try {
            const previousColumns = get().fileInfo?.columns || [];
            const res = await applyTransform(type, column, window);

            // Identify new column(s)
            const currentColumns = res.summary.columns;
            console.log("Current columns:", currentColumns);

            const newCols = currentColumns.filter(c => !previousColumns.includes(c));
            console.log("New cols found:", newCols);

            // Auto-select new columns
            if (newCols.length > 0) {
                set(state => ({
                    fileInfo: res.summary,
                    selectedSensors: [...state.selectedSensors, ...newCols]
                }));
            } else {
                set({ fileInfo: res.summary });
            }

            get().refetch();
            set({ isLoading: false });
        } catch (err) {
            set({ error: err.message, isLoading: false });
        }
    },

    exportData: async () => {
        set({ isLoading: true });
        try {
            const blob = await exportData(); // API call
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `export_${Date.now()}.csv`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            set({ isLoading: false });
        } catch (err) {
            set({ error: err.message, isLoading: false });
        }
    },

    // Legacy destructive normalization (still supported via transform API logic if needed, 
    // but user asked for View Normalization)
    normalize: async (method, columns, params) => {
        // We will repurpose this to set VIEW MODE normalization if "Normalize Display" is checked
        // But Sidebar might call setDisplayNormalization directly.
        // If this is the "Normalize All" button that PERMANENTLY changes data:
        set({ isLoading: true });
        try {
            const res = await normalizeData(method, columns, params);
            set({ fileInfo: res.summary });
            get().refetch();
            set({ isLoading: false });
        } catch (err) {
            set({ error: err.message, isLoading: false });
        }
    }
}));

export default useStore;
