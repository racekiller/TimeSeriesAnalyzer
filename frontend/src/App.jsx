import React from 'react';
import Sidebar from './components/Sidebar';
import TimeSeriesChart from './components/Chart';

function App() {
  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans">
      <Sidebar />
      <div className="flex-1 h-full overflow-hidden relative">
        <TimeSeriesChart />
      </div>
    </div>
  );
}

export default App;
