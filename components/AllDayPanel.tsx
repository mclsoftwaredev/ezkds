
import React, { useMemo } from 'react';
import { Order } from '../types';
import { X, ChefHat } from 'lucide-react';

interface AllDayPanelProps {
  orders: Order[];
  isOpen: boolean;
  onClose: () => void;
}

export const AllDayPanel: React.FC<AllDayPanelProps> = ({ orders, isOpen, onClose }) => {
  const aggregatedItems = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach(order => {
      order.line_items.forEach(item => {
        // Simple aggregation by name. In a real app, you might group by variation_id + modifiers.
        const key = item.name;
        const qty = parseInt(item.quantity, 10) || 1;
        counts[key] = (counts[key] || 0) + qty;
      });
    });
    // Sort by count descending
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [orders]);

  // Determine panel visibility classes
  const visibilityClass = isOpen ? 'translate-x-0' : 'translate-x-full';

  return (
    <div className={`fixed top-16 bottom-0 right-0 w-80 bg-kds-panel border-l border-gray-700 shadow-2xl transform transition-transform duration-300 z-40 flex flex-col ${visibilityClass}`}>
      <div className="p-4 bg-gray-800 border-b border-gray-700 flex justify-between items-center">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <ChefHat size={20} />
          All Day Count
        </h2>
        <button onClick={onClose} className="text-gray-400 hover:text-white">
          <X size={24} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {aggregatedItems.length === 0 ? (
           <div className="text-gray-500 text-center mt-10 italic">No active items to cook.</div>
        ) : (
          <ul className="space-y-2">
            {aggregatedItems.map(([name, count]) => (
              <li key={name} className="flex justify-between items-center p-3 bg-gray-700/50 rounded border border-gray-600">
                <span className="text-gray-200 font-medium text-lg truncate pr-2">{name}</span>
                <span className="text-kds-yellow font-bold text-2xl">{count}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
