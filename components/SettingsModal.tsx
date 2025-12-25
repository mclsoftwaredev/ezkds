
import React, { useState, useEffect } from 'react';
import { X, Save, LogOut, RotateCcw, Volume2, Play, Palette, Check, Clock } from 'lucide-react';
import { AppSettings } from '../types';
import { SOUND_OPTIONS, playNotificationSound } from '../services/soundService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
  onLogout: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  appBackgroundColor: '#121212',
  ticketBackgroundColor: '#2d2d2d',
  lateTicketColor: '#e74c3c',
  lateThresholdMinutes: 5,
  soundEnabled: true,
  selectedSound: 'standard-beep',
  pollingInterval: 10,
  voiceAnnouncementsEnabled: true
};

// Curated Palette for Kitchen Displays (High contrast, clear semantic meanings)
const PRESET_COLORS = [
  '#121212', // Deep Black
  '#1a1a1a', // Soft Black
  '#2d2d2d', // KDS Grey
  '#4a4a4a', // Light Grey
  '#e74c3c', // Red (Alert)
  '#c0392b', // Dark Red
  '#e67e22', // Orange
  '#f1c40f', // Yellow
  '#2ecc71', // Green
  '#27ae60', // Dark Green
  '#3498db', // Blue
  '#2980b9', // Dark Blue
  '#9b59b6', // Purple
  '#8e44ad', // Dark Purple
  '#ecf0f1', // Whiteish
  '#95a5a6'  // Concrete
];

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  settings, 
  onSave,
  onLogout 
}) => {
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings);
  
  // State for the Inline Color Picker
  const [editingColor, setEditingColor] = useState<{
    field: keyof AppSettings,
    value: string
  } | null>(null);

  // Reset local state when opening
  useEffect(() => {
    if (isOpen) {
        setLocalSettings(settings);
        setEditingColor(null);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  const handleReset = () => {
      setLocalSettings(DEFAULT_SETTINGS);
      setEditingColor(null);
  };

  const handleTestSound = () => {
    playNotificationSound(localSettings.selectedSound);
  };

  // --- Color Picker Logic ---
  const startEditingColor = (field: keyof AppSettings) => {
    setEditingColor({
      field,
      value: localSettings[field] as string
    });
  };

  const cancelColorEdit = () => {
    setEditingColor(null);
  };

  const saveColorEdit = () => {
    if (editingColor) {
      setLocalSettings({ ...localSettings, [editingColor.field]: editingColor.value });
      setEditingColor(null);
    }
  };

  // Helper to render a color setting row with inline picker
  const renderColorSetting = (field: keyof AppSettings, label: string) => {
    const isEditing = editingColor?.field === field;
    // If editing, show the temp value, otherwise the saved local value
    const displayColor = isEditing ? editingColor.value : (localSettings[field] as string);

    return (
        <div className={`rounded border transition-all duration-200 ${isEditing ? 'bg-gray-800 border-gray-600 ring-1 ring-blue-500/50' : 'border-transparent hover:bg-gray-800/50'}`}>
            {/* Row Header */}
            <div className="flex items-center justify-between p-2">
                 <label className="text-sm text-gray-300 pl-2 font-medium">{label}</label>
                 {!isEditing && (
                     <button 
                        onClick={() => startEditingColor(field)}
                        className="flex items-center gap-3 px-3 py-1.5 bg-gray-800 rounded border border-gray-700 hover:border-gray-500 transition-colors group"
                     >
                        <div className="w-5 h-5 rounded border border-gray-600 shadow-sm" style={{ backgroundColor: displayColor }}></div>
                        <span className="text-xs font-mono text-gray-400 group-hover:text-white">{displayColor}</span>
                     </button>
                 )}
            </div>

            {/* Inline Picker Area */}
            {isEditing && (
                <div className="p-4 bg-black/40 border-t border-gray-700 flex flex-col gap-4 animate-in slide-in-from-top-2 fade-in duration-200">
                    
                    <div className="flex flex-col gap-3">
                        {/* Swatch Grid */}
                        <div className="grid grid-cols-8 gap-2">
                            {PRESET_COLORS.map(color => (
                                <button
                                    key={color}
                                    onClick={() => setEditingColor(prev => prev ? ({...prev, value: color}) : null)}
                                    className={`w-8 h-8 rounded-full border-2 shadow-sm transition-transform hover:scale-110 ${displayColor === color ? 'border-white scale-110 ring-2 ring-blue-500' : 'border-gray-600 hover:border-gray-400'}`}
                                    style={{ backgroundColor: color }}
                                    title={color}
                                />
                            ))}
                        </div>

                        {/* Manual Input */}
                        <div className="flex items-center gap-3 mt-2 bg-gray-900 p-2 rounded border border-gray-700">
                            <div 
                                className="w-8 h-8 rounded border border-gray-600"
                                style={{ backgroundColor: displayColor }}
                            />
                            <div className="flex-1">
                                <input 
                                    type="text" 
                                    value={displayColor}
                                    onChange={(e) => setEditingColor(prev => prev ? ({...prev, value: e.target.value}) : null)}
                                    className="w-full bg-transparent text-white font-mono text-sm focus:outline-none"
                                    placeholder="#000000"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 mt-1">
                        <button 
                            onClick={saveColorEdit}
                            className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold text-sm flex items-center justify-center gap-2"
                        >
                            <Check size={16} /> Ok
                        </button>
                        <button 
                            onClick={cancelColorEdit}
                            className="flex-1 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded font-bold text-sm flex items-center justify-center gap-2"
                        >
                            <X size={16} /> Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      
      <div className="bg-gray-900 w-full max-w-md rounded-xl border border-gray-700 shadow-2xl overflow-hidden relative flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-800">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Palette size={18} className="text-blue-400"/> Settings
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
          
          {/* Colors Section */}
          <div className="space-y-2">
             <h3 className="text-xs font-bold uppercase text-gray-500 tracking-wider mb-3 pl-2">
               Appearance
             </h3>
             
             {renderColorSetting('appBackgroundColor', 'App Background')}
             {renderColorSetting('ticketBackgroundColor', 'Ticket Card Background')}
          </div>

          {/* Timing Section */}
          <div className="space-y-4 pt-4 border-t border-gray-800">
             <h3 className="text-xs font-bold uppercase text-gray-500 tracking-wider pl-2">Timing & Alerts</h3>
             
             <div className="flex items-center justify-between px-2 py-1">
                 <label className="text-sm text-gray-300 font-medium">Late Threshold (min)</label>
                 <div className="flex items-center gap-2">
                    <input 
                        type="number" 
                        min="1" 
                        max="60"
                        value={localSettings.lateThresholdMinutes}
                        onChange={(e) => setLocalSettings({...localSettings, lateThresholdMinutes: parseInt(e.target.value) || 5})}
                        className="w-16 bg-gray-800 border border-gray-600 rounded p-1 text-right text-white focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                    />
                 </div>
             </div>

             {renderColorSetting('lateTicketColor', 'Late Ticket Header')}
          </div>

           {/* API Polling Section */}
           <div className="space-y-4 pt-4 border-t border-gray-800">
             <h3 className="text-xs font-bold uppercase text-gray-500 tracking-wider pl-2 flex items-center gap-2">
                 <Clock size={14} /> System
             </h3>
             
             <div className="flex items-center justify-between px-2 py-1">
                 <label className="text-sm text-gray-300 font-medium">API Polling Interval (sec)</label>
                 <div className="flex items-center gap-2">
                    <input 
                        type="number" 
                        min="5" 
                        max="300"
                        value={localSettings.pollingInterval || 10}
                        onChange={(e) => setLocalSettings({...localSettings, pollingInterval: Math.max(5, parseInt(e.target.value) || 10)})}
                        className="w-16 bg-gray-800 border border-gray-600 rounded p-1 text-right text-white focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                    />
                 </div>
             </div>
          </div>

           {/* Audio Section */}
           <div className="space-y-4 pt-4 border-t border-gray-800">
             <div className="flex justify-between items-center px-2">
                <h3 className="text-xs font-bold uppercase text-gray-500 tracking-wider flex items-center gap-2">
                    <Volume2 size={14} /> Sound Effects
                </h3>
                <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-400 mr-2 cursor-pointer" onClick={() => setLocalSettings({...localSettings, soundEnabled: !localSettings.soundEnabled})}>
                        {localSettings.soundEnabled ? 'On' : 'Off'}
                    </label>
                    <button 
                        onClick={() => setLocalSettings({...localSettings, soundEnabled: !localSettings.soundEnabled})}
                        className={`w-10 h-5 rounded-full transition-colors relative ${localSettings.soundEnabled ? 'bg-green-600' : 'bg-gray-700'}`}
                    >
                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-transform shadow-sm ${localSettings.soundEnabled ? 'left-6' : 'left-1'}`}></div>
                    </button>
                </div>
             </div>
             
             <div className={`px-2 transition-all duration-300 ${localSettings.soundEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none grayscale'}`}>
                 <div className="flex items-center gap-2">
                    <select
                        value={localSettings.selectedSound}
                        onChange={(e) => setLocalSettings({...localSettings, selectedSound: e.target.value})}
                        className="flex-1 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-sm text-white focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer hover:border-gray-500 transition-colors"
                    >
                        {SOUND_OPTIONS.map(sound => (
                            <option key={sound.id} value={sound.id}>{sound.name}</option>
                        ))}
                    </select>
                    <button
                        onClick={handleTestSound}
                        className="p-2 bg-gray-700 hover:bg-gray-600 text-white rounded border border-gray-600 hover:border-gray-500 transition-colors"
                        title="Test Sound"
                    >
                        <Play size={16} />
                    </button>
                 </div>
             </div>

             {/* Voice Announcements Toggle */}
             <div className="flex justify-between items-center px-2 pt-4 border-t border-gray-800">
                <label className="text-sm text-gray-300 font-medium">Voice Announcements</label>
                <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-400 mr-2 cursor-pointer" onClick={() => setLocalSettings({...localSettings, voiceAnnouncementsEnabled: !localSettings.voiceAnnouncementsEnabled})}>
                        {localSettings.voiceAnnouncementsEnabled ? 'On' : 'Off'}
                    </label>
                    <button
                        onClick={() => setLocalSettings({...localSettings, voiceAnnouncementsEnabled: !localSettings.voiceAnnouncementsEnabled})}
                        className={`w-10 h-5 rounded-full transition-colors relative ${localSettings.voiceAnnouncementsEnabled ? 'bg-green-600' : 'bg-gray-700'}`}
                    >
                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-transform shadow-sm ${localSettings.voiceAnnouncementsEnabled ? 'left-6' : 'left-1'}`}></div>
                    </button>
                </div>
             </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-800">
             <button 
                onClick={handleReset}
                className="text-xs text-gray-500 hover:text-white flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-800 transition-colors"
             >
                 <RotateCcw size={12} /> Reset Defaults
             </button>
             <button 
                onClick={handleSave}
                className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded font-bold flex items-center gap-2 shadow-lg transition-all hover:scale-105"
             >
                 <Save size={16} /> Save Changes
             </button>
          </div>

          {/* Danger Zone */}
          <div className="pt-6 border-t border-gray-800">
              <button 
                onClick={onLogout}
                className="w-full py-3 border border-red-900/30 bg-red-900/10 hover:bg-red-900/30 text-red-400 rounded flex items-center justify-center gap-2 font-bold transition-colors text-sm"
              >
                  <LogOut size={16} /> Disconnect & Log Out
              </button>
          </div>

        </div>
      </div>
    </div>
  );
};
