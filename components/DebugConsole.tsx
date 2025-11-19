
import React, { useState, useEffect, useRef } from 'react';
import { ApiLogEntry } from '../types';
import { X, Trash2, ArrowDown, Activity } from 'lucide-react';
import { subscribeToApiLogs } from '../services/squareService';

interface DebugConsoleProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DebugConsole: React.FC<DebugConsoleProps> = ({ isOpen, onClose }) => {
  const [logs, setLogs] = useState<ApiLogEntry[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeToApiLogs((log) => {
        setLogs(prev => [...prev, log]);
        // Auto scroll
        setTimeout(() => {
            endRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    });
    return unsubscribe;
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 h-96 bg-gray-900 border-t-2 border-gray-600 shadow-2xl z-[60] flex flex-col animate-in slide-in-from-bottom-10 duration-300">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
         <div className="flex items-center gap-2 text-green-400 font-mono font-bold">
            <Activity size={16} />
            <span>Square API Traffic (Production)</span>
            <span className="px-2 py-0.5 bg-black/30 rounded text-xs text-gray-400">{logs.length} Events</span>
         </div>
         <div className="flex items-center gap-2">
            <button onClick={() => setLogs([])} className="p-1.5 hover:bg-red-900/50 rounded text-gray-400 hover:text-red-400" title="Clear Logs">
                <Trash2 size={16} />
            </button>
            <button onClick={onClose} className="p-1.5 hover:bg-gray-700 rounded text-gray-400 hover:text-white">
                <X size={18} />
            </button>
         </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-4 bg-[#0d0d0d]">
         {logs.length === 0 && (
            <div className="text-center text-gray-600 mt-10">Waiting for API calls...</div>
         )}
         {logs.map(log => (
            <div key={log.id} className="border-l-2 border-gray-700 pl-3 py-1 group hover:border-blue-500 transition-colors">
               <div className="flex items-center gap-3 mb-1">
                  <span className="text-gray-500">{log.timestamp.split('T')[1].split('.')[0]}</span>
                  <span className={`font-bold px-1.5 rounded ${
                      log.status >= 400 ? 'bg-red-900 text-red-300' : 
                      log.method === 'GET' ? 'bg-blue-900/50 text-blue-300' : 'bg-green-900/50 text-green-300'
                  }`}>
                      {log.method} {log.status > 0 ? log.status : ''}
                  </span>
                  <span className="text-gray-300">{log.endpoint}</span>
               </div>
               <pre className="text-gray-400 overflow-x-auto whitespace-pre-wrap break-all bg-black/30 p-2 rounded border border-gray-800/50">
                   {JSON.stringify(log.data, null, 2)}
               </pre>
            </div>
         ))}
         <div ref={endRef} />
      </div>
    </div>
  );
};
