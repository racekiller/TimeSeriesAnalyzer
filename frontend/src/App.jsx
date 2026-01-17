import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import TimeSeriesChart from './components/Chart';

function App() {
  const [sidebarWidth, setSidebarWidth] = useState(320); // 320px default (80 * 4)
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = () => {
    setIsDragging(true);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      const newWidth = Math.max(240, Math.min(600, e.clientX)); // Min 240px, Max 600px
      setSidebarWidth(newWidth);
    }
  };

  React.useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, sidebarWidth]);

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans select-none">
      <div style={{ width: `${sidebarWidth}px` }} className="relative">
        <Sidebar />
        {/* Resize Handle */}
        <div
          onMouseDown={handleMouseDown}
          className="absolute top-0 right-0 w-1 h-full cursor-col-resize bg-slate-700 hover:bg-blue-500 transition-colors group"
        >
          <div className="absolute top-1/2 right-0 -translate-y-1/2 w-1 h-12 bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>
      <div className="flex-1 h-full overflow-hidden relative">
        <TimeSeriesChart />
      </div>
    </div>
  );
}

export default App;
