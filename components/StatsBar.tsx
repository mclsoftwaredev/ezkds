
import React from 'react';
import { KdsStats, AppSettings } from '../types';
import { Activity, CheckCircle, Clock, History, ChefHat, Settings, Terminal, AudioLines } from 'lucide-react';
import { isMockModeEnabled } from '../services/squareService';

interface StatsBarProps {
  stats: KdsStats;
  onSimulateOrder: () => void;
  onToggleVoice: () => void;
  onToggleHistory: () => void;
  onToggleAllDay: () => void;
  onOpenSettings: () => void;
  onToggleDebug: () => void;
  voiceEnabled: boolean;
  showAllDay: boolean;
}

export const StatsBar: React.FC<StatsBarProps> = ({
  stats,
  onSimulateOrder,
  onToggleVoice,
  onToggleHistory,
  onToggleAllDay,
  onOpenSettings,
  onToggleDebug,
  voiceEnabled,
  showAllDay
}) => {
  const isMock = isMockModeEnabled();

  const formatAvgTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}m ${s}s`;
  };

  return (
    <div className="h-16 bg-kds-dark border-b border-gray-700 flex items-center justify-between px-6 sticky top-0 z-50 shadow-md">
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white rounded flex items-center justify-center">
                <span className="text-black font-black text-xs">EZ</span>
            </div>
            <div className="text-xl font-black text-white tracking-tight">KDS</div>
        </div>
        
        <div className="hidden lg:flex items-center gap-6 text-gray-400 text-sm font-mono border-l border-gray-700 pl-6">
          <div className="flex items-center gap-2" title="Open Tickets">
            <Activity size={16} className="text-kds-blue" />
            <span>OPEN: <span className="text-white font-bold text-lg">{stats.openTicketCount}</span></span>
          </div>
          <div className="flex items-center gap-2" title="Completed Today">
            <CheckCircle size={16} className="text-kds-green" />
            <span>DONE: <span className="text-white font-bold text-lg">{stats.completedCount}</span></span>
          </div>
          <div className="flex items-center gap-2" title="Average Bump Time">
            <Clock size={16} className="text-kds-yellow" />
            <span>AVG: <span className="text-white font-bold text-lg">{formatAvgTime(stats.avgBumpTime)}</span></span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
         {/* Tools */}
         <div className="flex bg-gray-800 rounded-lg p-1 gap-1 mr-2">
            <button 
                onClick={onToggleAllDay}
                className={`flex items-center gap-2 px-3 py-1.5 rounded transition-colors text-xs font-bold uppercase tracking-wide ${showAllDay ? 'bg-gray-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}
            >
                <ChefHat size={14} /> All Day
            </button>
            <button 
                onClick={onToggleHistory}
                className="flex items-center gap-2 px-3 py-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors text-xs font-bold uppercase tracking-wide"
            >
                <History size={14} /> Recall
            </button>
         </div>

         {/* Voice Announcements Toggle */}
         <button
          onClick={onToggleVoice}
          className={`p-3 rounded-lg transition-all shadow-lg ${
            voiceEnabled
              ? 'bg-green-600 hover:bg-green-500 text-white'
              : 'bg-red-600 hover:bg-red-500 text-white'
          }`}
          title={voiceEnabled ? 'Voice Announcements: ON' : 'Voice Announcements: OFF'}
        >
          <AudioLines size={20} />
        </button>

        {/* Mock Only Add Order Button */}
        {isMock && (
            <button
            onClick={onSimulateOrder}
            className="px-4 py-2 bg-kds-blue hover:bg-blue-600 text-white rounded shadow-lg text-xs font-bold uppercase tracking-wider transition-colors"
            >
            + Order
            </button>
        )}

        {/* Settings & Debug */}
        <div className="flex items-center gap-2 ml-2 border-l border-gray-700 pl-4">
            {!isMock && (
                <button 
                    onClick={onToggleDebug}
                    className="p-2 text-gray-400 hover:text-green-400 hover:bg-gray-800 rounded transition-colors"
                    title="Open API Debug Console"
                >
                    <Terminal size={18} />
                </button>
            )}
            <button 
                onClick={onOpenSettings}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
            >
                <Settings size={18} />
            </button>
        </div>
      </div>
    </div>
  );
};
