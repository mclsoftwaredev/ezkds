import React from 'react';
import { Sparkles, X, Volume2 } from 'lucide-react';

interface GeminiAssistantProps {
  summary: string;
  isOpen: boolean;
  onClose: () => void;
  isSpeaking: boolean;
  onStopSpeaking: () => void;
}

export const GeminiAssistant: React.FC<GeminiAssistantProps> = ({ 
  summary, 
  isOpen, 
  onClose, 
  isSpeaking,
  onStopSpeaking
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed bottom-6 right-6 max-w-md w-full z-50 animate-in slide-in-from-bottom-10 fade-in duration-300">
      <div className="bg-gray-900 border border-purple-500/50 rounded-xl shadow-2xl p-0 overflow-hidden relative">
        
        {/* Header */}
        <div className="bg-purple-900/20 p-3 flex items-center justify-between border-b border-purple-500/30">
          <div className="flex items-center gap-2 text-purple-300 font-bold">
            <Sparkles size={18} />
            <span>Kitchen Intelligence</span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 text-lg text-gray-100 font-medium leading-relaxed relative">
           {summary ? (
            <div>
                <p className="mb-4">{summary}</p>
                {isSpeaking && (
                    <div className="flex items-center gap-3 text-purple-400 text-xs font-bold uppercase tracking-widest bg-purple-900/20 p-2 rounded border border-purple-500/20">
                        <div className="flex items-end gap-1 h-4">
                            <div className="w-1 bg-purple-400 animate-[bounce_1s_infinite] h-2"></div>
                            <div className="w-1 bg-purple-400 animate-[bounce_1.2s_infinite] h-4"></div>
                            <div className="w-1 bg-purple-400 animate-[bounce_0.8s_infinite] h-3"></div>
                            <div className="w-1 bg-purple-400 animate-[bounce_1.1s_infinite] h-2"></div>
                        </div>
                        <span>Reading Out Loud...</span>
                        <button 
                            onClick={onStopSpeaking}
                            className="ml-auto p-1 hover:bg-purple-800/50 rounded text-purple-200"
                        >
                            <Volume2 size={16} />
                        </button>
                    </div>
                )}
            </div>
           ) : (
            <p className="text-gray-500 italic flex items-center gap-2">
                <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
                Analyzing tickets...
            </p>
           )}
        </div>
      </div>
    </div>
  );
};