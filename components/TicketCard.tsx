import React, { useState, useEffect, useMemo } from 'react';
import { Order } from '../types';
import { Clock, AlertCircle, CheckCircle2, ShoppingBag, Truck, Utensils } from 'lucide-react';

interface TicketCardProps {
  order: Order;
  onBump: (orderId: string) => void;
  cardBgColor: string;
  lateColor: string;
  lateThresholdMinutes: number;
}

export const TicketCard: React.FC<TicketCardProps> = ({ 
  order, 
  onBump, 
  cardBgColor, 
  lateColor, 
  lateThresholdMinutes 
}) => {
  const [elapsed, setElapsed] = useState(0);

  // Calculate elapsed time in seconds
  useEffect(() => {
    const startTime = new Date(order.created_at).getTime();
    const updateTimer = () => {
      const now = Date.now();
      setElapsed(Math.floor((now - startTime) / 1000));
    };

    updateTimer(); // Initial call
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [order.created_at]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Color coding based on wait time
  const headerStyle = useMemo(() => {
    const minutes = elapsed / 60;
    
    // Critical Late (Custom Color)
    if (minutes >= lateThresholdMinutes) {
        return {
            backgroundColor: lateColor,
            color: 'white',
            animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
        };
    }
    
    // Warning (Approaching threshold - 75% of way there)
    if (minutes >= lateThresholdMinutes * 0.75) {
        return {
            backgroundColor: '#f1c40f', // Always yellow for warning
            color: 'black'
        };
    }
    
    // Standard (Blue default)
    return {
        backgroundColor: '#3498db',
        color: 'white'
    };
  }, [elapsed, lateColor, lateThresholdMinutes]);

  // Fulfillment Badge Logic
  const renderFulfillmentBadge = () => {
      const type = order.fulfillment_type;
      
      // IF NO TYPE IS RETURNED, DO NOT SHOW BADGE
      if (!type) return null;

      let bgClass = "bg-green-600";
      let icon = <Utensils size={14} />;
      
      if (type === 'Pick Up') {
          bgClass = "bg-orange-600";
          icon = <ShoppingBag size={14} />;
      } else if (type === 'Delivery') {
          bgClass = "bg-purple-600";
          icon = <Truck size={14} />;
      } else if (type === 'Shipment') {
          bgClass = "bg-blue-600";
          icon = <Truck size={14} />;
      }
      
      return (
          <div className={`flex items-center gap-1 px-2 py-0.5 rounded text-white text-xs font-bold uppercase tracking-wide shadow-sm border border-white/20 ${bgClass}`}>
              {icon} {type}
          </div>
      );
  };

  return (
    <div 
      className="flex flex-col h-full border rounded-lg overflow-hidden shadow-lg min-h-[300px] transition-all duration-300 border-gray-700"
      style={{ backgroundColor: cardBgColor }}
    >
      {/* Header */}
      <div 
        className="p-3 flex justify-between items-start transition-colors duration-300 gap-2"
        style={headerStyle}
      >
        <div className="flex-1 overflow-hidden">
            <div className="font-bold text-xl truncate leading-tight">
            {order.ticket_name || order.id.substring(0, 6)}
            </div>
            <div className="mt-1 min-h-[20px]">
                {renderFulfillmentBadge()}
            </div>
        </div>
        
        <div className="flex items-center gap-1 font-mono font-semibold text-lg bg-black/20 px-2 py-1 rounded flex-shrink-0">
          <Clock size={16} />
          {formatTime(elapsed)}
        </div>
      </div>

      {/* Items List */}
      <div className="flex-1 p-4 overflow-y-auto">
        {order.note && (
            <div className="mb-4 p-2 bg-yellow-900/40 border border-yellow-600/50 rounded text-yellow-200 text-sm font-bold flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                {order.note}
            </div>
        )}

        <ul className="space-y-4">
          {order.line_items.map((item, idx) => (
            <li key={`${item.uid}-${idx}`} className="text-gray-200 border-b border-gray-700 pb-3 last:border-0 last:pb-0">
              <div className="flex items-start gap-3">
                <span className="text-2xl font-black min-w-[1.5rem] text-center leading-none mt-0.5">{item.quantity}</span>
                <div className="flex-1">
                  <div className="text-lg font-bold leading-tight tracking-tight">{item.name}</div>
                  
                  {/* Variations & Modifiers Container */}
                  {(item.variation_name || (item.modifiers && item.modifiers.length > 0)) && (
                    <div className="mt-1 pl-1 border-l-2 border-gray-600 space-y-0.5">
                      
                      {/* Variation - Cyan/Blue */}
                      {item.variation_name && (
                        <div className="text-cyan-300 text-sm uppercase font-bold tracking-wide pl-1">
                          {item.variation_name}
                        </div>
                      )}

                      {/* Modifiers - Red */}
                      {item.modifiers && item.modifiers.length > 0 && (
                          item.modifiers.map((mod, mIdx) => (
                            <div key={mIdx} className="text-red-400 text-sm uppercase font-bold tracking-wide pl-1">
                              {mod.name}
                            </div>
                          ))
                      )}
                    </div>
                  )}

                  {/* Notes */}
                  {item.note && (
                    <div className="mt-2 text-yellow-400 text-sm italic flex items-start gap-1 bg-yellow-900/20 p-1.5 rounded border border-yellow-700/30">
                      <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                      <span>{item.note}</span>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Footer / Bump Button */}
      <div className="p-3 border-t border-gray-700 bg-black/20">
        <button
          onClick={() => onBump(order.id)}
          className="w-full py-3 bg-gray-700 hover:bg-green-600 hover:text-white text-gray-300 rounded-md font-bold text-xl uppercase tracking-wider transition-colors duration-200 flex items-center justify-center gap-2 group"
        >
          <span className="group-hover:scale-110 transition-transform duration-200"><CheckCircle2 size={24} /></span>
          Bump
        </button>
      </div>
    </div>
  );
};