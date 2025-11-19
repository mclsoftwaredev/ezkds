
import React from 'react';
import { Order } from '../types';
import { RotateCcw, X, History } from 'lucide-react';

interface RecallModalProps {
  completedOrders: Order[];
  isOpen: boolean;
  onClose: () => void;
  onRecall: (orderId: string) => void;
}

export const RecallModal: React.FC<RecallModalProps> = ({ completedOrders, isOpen, onClose, onRecall }) => {
  if (!isOpen) return null;

  // Show most recent first
  const sortedHistory = [...completedOrders].sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-kds-panel w-full max-w-3xl max-h-[80vh] rounded-xl border border-gray-700 flex flex-col shadow-2xl">
        <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-800 rounded-t-xl">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
             <History size={24} className="text-kds-blue" /> 
             Completed Orders
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-700 rounded-full text-gray-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#1a1a1a]">
          {sortedHistory.length === 0 ? (
            <div className="text-center text-gray-500 py-12 flex flex-col items-center gap-2">
                <History size={48} strokeWidth={1} />
                <p>No completed orders in session history.</p>
            </div>
          ) : (
            sortedHistory.map(order => (
              <div key={order.id} className="flex items-center justify-between bg-kds-panel border border-gray-700 p-4 rounded-lg hover:border-gray-600 transition-colors">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-xl text-white">{order.ticket_name || order.id}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-900/50 text-green-400 border border-green-800">COMPLETED</span>
                  </div>
                  <div className="text-sm text-gray-400 mt-1">
                    Time: {new Date(order.created_at).toLocaleTimeString()} • Items: {order.line_items.length} • Total: ${(order.total_money.amount / 100).toFixed(2)}
                  </div>
                  <div className="text-xs text-gray-500 mt-1 truncate max-w-md">
                    {order.line_items.map(i => i.name).join(', ')}
                  </div>
                </div>
                <button 
                  onClick={() => onRecall(order.id)}
                  className="px-5 py-2.5 bg-gray-700 hover:bg-kds-blue hover:text-white text-gray-200 rounded-lg font-bold transition-all flex items-center gap-2 shadow-lg"
                >
                  <RotateCcw size={18} /> Recall
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
