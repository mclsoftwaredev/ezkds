
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Order, OrderState, KdsStats, AppSettings } from './types';
import { connectSquare, generateMockIncomingOrder, completeOAuthFlow, fetchActiveOrders, hasValidConfig, getRedirectUri, isSandboxMode, setManualRedirectUri, getSquareAppId, toggleMockMode, isMockModeEnabled } from './services/squareService';
import { analyzeKitchenLoad, speakKitchenSummary, stopSpeaking } from './services/geminiService';
import { playNotificationSound } from './services/soundService';
import { TicketCard } from './components/TicketCard';
import { StatsBar } from './components/StatsBar';
import { GeminiAssistant } from './components/GeminiAssistant';
import { RecallModal } from './components/RecallModal';
import { AllDayPanel } from './components/AllDayPanel';
import { SettingsModal } from './components/SettingsModal';
import { DebugConsole } from './components/DebugConsole';
import { LayoutGrid, Wifi, AlertTriangle, Copy, ShieldCheck, TestTube, Edit2, Check, X as XIcon, Rocket, PlayCircle, LogOut } from 'lucide-react';

const DEFAULT_SETTINGS: AppSettings = {
  appBackgroundColor: '#121212',
  ticketBackgroundColor: '#2d2d2d',
  lateTicketColor: '#e74c3c',
  lateThresholdMinutes: 5,
  soundEnabled: true,
  selectedSound: 'standard-beep',
  pollingInterval: 10
};

const App: React.FC = () => {
  const [isMock, setIsMock] = useState(isMockModeEnabled());
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [sessionStartTime, setSessionStartTime] = useState<string | undefined>(undefined);
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  
  // Track previous order count to trigger sounds
  const prevOrderCountRef = useRef(0);

  // UI States
  const [aiSummary, setAiSummary] = useState<string>('');
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);

  const [showRecall, setShowRecall] = useState(false);
  const [showAllDay, setShowAllDay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [loginError, setLoginError] = useState<string>('');

  // Configuration Edit Mode
  const [isEditingUri, setIsEditingUri] = useState(false);
  const [manualUri, setManualUri] = useState(getRedirectUri());

  // Settings State
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Load Settings on Mount
  useEffect(() => {
      const saved = localStorage.getItem('ezkds_settings');
      if (saved) {
          try {
              setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
          } catch (e) {
              console.error("Failed to parse settings", e);
          }
      }
  }, []);

  const handleSaveSettings = (newSettings: AppSettings) => {
      setSettings(newSettings);
      localStorage.setItem('ezkds_settings', JSON.stringify(newSettings));
  };

  // Sound Trigger Effect
  useEffect(() => {
    if (orders.length > prevOrderCountRef.current) {
      if (settings.soundEnabled && isConnected) {
        playNotificationSound(settings.selectedSound);
      }
    }
    prevOrderCountRef.current = orders.length;
  }, [orders.length, settings.soundEnabled, settings.selectedSound, isConnected]);

  // Use State-based logout instead of hard reload
  const handleLogout = () => {
      setIsConnected(false);
      setAccessToken(null);
      setSessionStartTime(undefined);
      setOrders([]);
      setCompletedOrders([]);
      setLoginError('');
      setIsMock(false);
      toggleMockMode(false);
      prevOrderCountRef.current = 0;
      
      // Clean URL params (remove ?code=...) without reloading
      window.history.replaceState({}, document.title, window.location.pathname);
  };

  const handleEnterDemoMode = () => {
      toggleMockMode(true);
      setIsMock(true);
      setIsConnecting(true);
      setSessionStartTime(new Date().toISOString());
      connectSquare().then((result) => {
          if (result && typeof result === 'object') {
             setAccessToken(result.accessToken);
             setIsConnected(true);
             setOrders([generateMockIncomingOrder()]);
          }
          setIsConnecting(false);
      });
  };

  const handleExitDemoMode = () => {
      handleLogout();
  };

  // 1. Check for OAuth Callback on Mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    
    // If in Mock Mode, auto connect
    if (isMock) {
        setIsConnecting(true);
        setSessionStartTime(new Date().toISOString());
        connectSquare().then((result) => {
             if (result && typeof result === 'object') {
                setAccessToken(result.accessToken);
                setIsConnected(true);
                setOrders([generateMockIncomingOrder()]);
             }
             setIsConnecting(false);
        });
        return;
    }
    
    if (code) {
      // Clear URL to look clean
      window.history.replaceState({}, document.title, window.location.pathname);
      
      const finalizeLogin = async () => {
        setIsConnecting(true);
        setLoginError('');
        try {
            const creds = await completeOAuthFlow(code);
            setAccessToken(creds.accessToken);
            setSessionStartTime(new Date().toISOString()); // START SESSION TIMER
            setIsConnected(true);
        } catch (err: any) {
            console.error(err);
            setLoginError(`Login Failed: ${err.message || "Unknown backend error"}`);
        } finally {
            setIsConnecting(false);
        }
      };
      finalizeLogin();
    }
  }, []); // Only run on mount

  // 2. Poll for orders if connected (with Configurable Interval)
  useEffect(() => {
    if (!isConnected || !accessToken) return;

    const pollFunction = async () => {
        try {
            // Fetch orders from API, passing sessionStartTime to scope query
            const newOrders = await fetchActiveOrders(accessToken, sessionStartTime);
            
            if (newOrders.length > 0) {
                setOrders(prevOrders => {
                    // 1. Determine which IDs we already know about (Active or Completed/Bumped)
                    const activeIds = new Set(prevOrders.map(o => o.id));
                    const bumpedIds = new Set(completedOrders.map(o => o.id));
                    
                    // 2. Filter new incoming data
                    //    - Must not be in active list (duplicates)
                    //    - Must not be in completed list (already bumped locally)
                    const uniqueNew = newOrders.filter(o => 
                        !activeIds.has(o.id) && !bumpedIds.has(o.id)
                    );

                    if (uniqueNew.length > 0) {
                      return [...prevOrders, ...uniqueNew];
                    }
                    return prevOrders;
                });
            }
        } catch (e) {
            console.error("Polling error", e);
        }
    };

    // Poll immediately on connect/interval change
    pollFunction();

    // Set up interval based on settings
    const intervalMs = (settings.pollingInterval || 10) * 1000;
    const pollInterval = setInterval(pollFunction, intervalMs);

    return () => clearInterval(pollInterval);
  }, [isConnected, accessToken, sessionStartTime, completedOrders, settings.pollingInterval]);


  // Handle Square Login
  const handleConnect = async () => {
    if (!hasValidConfig()) {
        setLoginError("Configuration Missing: Please update SQUARE_APP_ID in services/squareService.ts");
        return;
    }

    setIsConnecting(true);
    setLoginError('');
    try {
      const result = await connectSquare();
      if (result) {
          setAccessToken(result.accessToken);
          setSessionStartTime(new Date().toISOString()); // START SESSION TIMER
          setIsConnected(true);
          // Seed with one initial order if mocking
          setOrders([generateMockIncomingOrder()]);
      }
    } catch (error) {
      console.error("Failed to connect", error);
      setLoginError("Connection failed. See console.");
    } finally {
      setIsConnecting(false);
    }
  };

  // Bump Logic
  const handleBump = useCallback((orderId: string) => {
    setOrders(prev => {
      const order = prev.find(o => o.id === orderId);
      if (!order) return prev;
      
      const completedOrder = { ...order, state: OrderState.COMPLETED };
      setCompletedOrders(c => [...c, completedOrder]);
      return prev.filter(o => o.id !== orderId);
    });
    
    // Update ref so decrementing doesn't trigger sound on next poll
    setTimeout(() => {
      prevOrderCountRef.current = Math.max(0, prevOrderCountRef.current - 1);
    }, 100);
  }, []);

  // Recall Logic
  const handleRecall = useCallback((orderId: string) => {
    setCompletedOrders(prev => {
      const order = prev.find(o => o.id === orderId);
      if (!order) return prev;
      
      const activeOrder = { ...order, state: OrderState.OPEN };
      
      setOrders(currentOrders => {
        const newOrders = [...currentOrders, activeOrder];
        return newOrders.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      });

      return prev.filter(o => o.id !== orderId);
    });
    setShowRecall(false);
  }, []);

  // Simulate External Order Ingress (Polling)
  const simulateNewOrder = useCallback(() => {
    const newOrder = generateMockIncomingOrder();
    setOrders(prev => [...prev, newOrder]);
  }, []);

  // Stats Calculation
  const stats: KdsStats = {
    openTicketCount: orders.length,
    completedCount: completedOrders.length,
    avgBumpTime: completedOrders.length > 0 
      ? completedOrders.reduce((acc, o) => {
          const duration = (Date.now() - new Date(o.created_at).getTime()) / 1000;
          return acc + duration;
        }, 0) / completedOrders.length 
      : 0
  };

  // AI Handler
  const handleAiAnalysis = async () => {
    if (isAiOpen && isAiSpeaking) {
        stopSpeaking();
        setIsAiSpeaking(false);
        setIsAiOpen(false);
        return;
    }

    setIsAiOpen(true);
    setIsAiLoading(true);
    setAiSummary('');
    stopSpeaking();

    try {
      const result = await analyzeKitchenLoad(orders);
      setAiSummary(result);
      setIsAiLoading(false);
      setIsAiSpeaking(true);
      await speakKitchenSummary(result);
      setIsAiSpeaking(false);

    } catch (e) {
      setAiSummary("Could not analyze kitchen load.");
      setIsAiLoading(false);
      setIsAiSpeaking(false);
    }
  };

  const handleStopSpeaking = () => {
    stopSpeaking();
    setIsAiSpeaking(false);
  };

  const saveManualUri = () => {
      if (manualUri.startsWith('blob:')) {
          alert("You cannot save a 'blob:' URL. Please enter a valid https:// URL.");
          return;
      }
      setManualRedirectUri(manualUri);
      setIsEditingUri(false);
  };
  
  // Landing Screen
  if (!isConnected && !isMock) {
    const isConfigured = hasValidConfig();
    const isSandbox = isSandboxMode();
    const currentUri = getRedirectUri();
    const isBlobUrl = currentUri.startsWith('blob:') || window.location.hostname.includes('webcontainer') || window.location.hostname.includes('idx');
    const appId = getSquareAppId();

    return (
      <div className="min-h-screen bg-kds-dark flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-kds-panel border border-gray-700 rounded-xl shadow-2xl p-8 text-center">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center shadow-inner border border-gray-700">
              <LayoutGrid size={40} className="text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-black text-white mb-2">EZ KDS</h1>
          <p className="text-gray-400 mb-8">Professional Kitchen Display System.</p>
          
          {/* Mode Indicator */}
          <div className={`mb-6 flex items-center justify-center gap-2 text-sm font-bold uppercase tracking-widest py-2 rounded border ${isSandbox ? 'bg-blue-900/20 border-blue-600 text-blue-400' : 'bg-green-900/20 border-green-600 text-green-400'}`}>
             {isSandbox ? <TestTube size={16} /> : <ShieldCheck size={16} />}
             {isSandbox ? 'Sandbox Mode' : 'Production Mode'}
          </div>

          {loginError && (
            <div className="mb-4 p-3 bg-red-900/30 border border-red-500/50 rounded text-red-200 text-xs text-left font-mono break-all">
                {loginError}
            </div>
          )}

          {/* App ID Warning */}
          {!isConfigured && (
             <div className="mb-6 p-4 bg-yellow-900/20 border border-yellow-600/50 rounded-lg text-left">
                <h3 className="text-yellow-400 font-bold flex items-center gap-2 mb-2 text-sm">
                    <AlertTriangle size={16} /> Missing App ID
                </h3>
                <p className="text-gray-300 text-xs mb-2">
                    Please edit <code className="bg-black/50 px-1 rounded text-yellow-200">services/squareService.ts</code>
                </p>
                <p className="text-gray-400 text-[10px]">
                   Current Value: {appId.substring(0, 15)}...
                </p>
             </div>
          )}

          {isBlobUrl && (
              <div className="mb-6 p-4 bg-purple-900/20 border border-purple-500/50 rounded-lg text-left shadow-lg">
                <h3 className="text-purple-300 font-bold flex items-center gap-2 mb-2 text-sm">
                    <Rocket size={16} /> Deployment Required
                </h3>
                <p className="text-gray-300 text-xs mb-3">
                   Square OAuth does not work in this preview window because the URL is temporary.
                </p>
                <div className="bg-black/40 p-3 rounded border border-purple-500/20">
                   <p className="text-white text-sm font-bold mb-1">Action Required:</p>
                   <ol className="text-xs text-gray-300 list-decimal pl-4 space-y-1">
                       <li>Click <strong>Deploy App</strong> (Top Right).</li>
                       <li>Open the new Deployed URL.</li>
                       <li>Add that URL to Square Dashboard.</li>
                   </ol>
                </div>
             </div>
          )}

          <button
            onClick={handleConnect}
            disabled={isConnecting || !isConfigured || isBlobUrl}
            className={`w-full py-4 font-bold rounded-lg transition-all flex items-center justify-center gap-3 text-lg ${
                !isConfigured || isBlobUrl
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                : 'bg-white hover:bg-gray-200 text-black'
            }`}
          >
            {isConnecting ? (
               <div className="animate-spin w-6 h-6 border-4 border-gray-400 border-t-black rounded-full" />
            ) : (
               <>
                 <div className={`w-6 h-6 text-xs rounded font-mono font-bold flex items-center justify-center ${!isConfigured || isBlobUrl ? 'bg-gray-600 text-gray-400' : 'bg-black text-white'}`}>S</div>
                 Connect with Square
               </>
            )}
          </button>

          <button 
            onClick={handleEnterDemoMode}
            className="w-full mt-3 py-2 bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 rounded border border-gray-700 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
          >
             <PlayCircle size={14} />
             Try Demo Mode
          </button>
          
          {!isSandbox && isConfigured && (
            <p className="text-xs text-gray-500 mt-4 italic">
                Requires <strong>Production</strong> Square Account.
            </p>
          )}

          <div className="mt-8 pt-6 border-t border-gray-700 text-left">
            <div className="flex justify-between items-center mb-2">
                <p className={`text-xs font-bold uppercase tracking-widest ${isBlobUrl ? 'text-purple-400' : 'text-gray-500'}`}>
                    Redirect URI Configuration
                </p>
                {!isEditingUri && (
                    <button onClick={() => setIsEditingUri(true)} className="text-xs text-kds-blue hover:underline flex items-center gap-1">
                        <Edit2 size={10} /> Edit
                    </button>
                )}
            </div>
            
            <div className={`bg-black/40 rounded p-3 border relative ${isBlobUrl ? 'border-purple-500/50' : 'border-gray-700/50'}`}>
                {isEditingUri ? (
                    <div className="flex items-center gap-2">
                        <input 
                            type="text" 
                            value={manualUri} 
                            onChange={(e) => setManualUri(e.target.value)}
                            className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-white font-mono"
                            placeholder="https://your-app-url.com"
                            autoFocus
                        />
                        <button onClick={saveManualUri} className="p-1 bg-green-600 text-white rounded hover:bg-green-500"><Check size={14} /></button>
                        <button onClick={() => setIsEditingUri(false)} className="p-1 bg-red-600 text-white rounded hover:bg-red-500"><XIcon size={14} /></button>
                    </div>
                ) : (
                    <div className="flex items-center gap-2">
                        <code className={`text-xs font-mono flex-1 break-all ${isBlobUrl ? 'text-purple-400' : 'text-kds-blue'}`} title={getRedirectUri()}>
                            {getRedirectUri()}
                        </code>
                        <button 
                            onClick={() => navigator.clipboard.writeText(getRedirectUri())}
                            className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white transition-colors flex-shrink-0"
                            title="Copy to clipboard"
                        >
                            <Copy size={14} />
                        </button>
                    </div>
                )}
                
                <p className="text-[10px] text-gray-500 mt-2 leading-tight">
                    1. Copy this exact URL.<br/>
                    2. Paste into Square Dashboard &gt; OAuth.<br/>
                    3. Ensure App ID matches environment.
                </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main KDS Screen
  return (
    <div 
      className="min-h-screen text-gray-100 flex flex-col relative overflow-hidden transition-colors duration-300"
      style={{ backgroundColor: settings.appBackgroundColor }}
    >
      <StatsBar 
        stats={stats} 
        onSimulateOrder={simulateNewOrder} 
        onToggleAI={handleAiAnalysis}
        onToggleHistory={() => setShowRecall(true)}
        onToggleAllDay={() => setShowAllDay(!showAllDay)}
        onOpenSettings={() => setShowSettings(true)}
        onToggleDebug={() => setShowDebug(!showDebug)}
        aiLoading={isAiLoading}
        showAllDay={showAllDay}
      />

      {/* Demo Mode Banner */}
      {isMock && (
        <div className="bg-indigo-900/30 border-b border-indigo-500/30 px-4 py-1 flex justify-between items-center">
            <span className="text-xs text-indigo-300 font-bold uppercase tracking-widest flex items-center gap-2">
                <PlayCircle size={12} /> Demo Mode Active
            </span>
            <button 
                onClick={handleExitDemoMode}
                className="text-xs text-gray-400 hover:text-white flex items-center gap-1 hover:bg-white/10 px-2 py-0.5 rounded transition-colors"
            >
                <LogOut size={12} /> Exit Demo
            </button>
        </div>
      )}

      <div className={`flex-1 p-4 overflow-y-auto transition-all duration-300 ${showAllDay ? 'mr-80' : ''} ${showDebug ? 'pb-96' : ''}`}>
        {orders.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-600 animate-in fade-in zoom-in duration-500">
             <div className="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center mb-6">
               <Wifi size={48} className="opacity-50" />
             </div>
             <h2 className="text-2xl font-bold text-gray-500">No Active Tickets</h2>
             <p className="text-gray-600 mt-2">
                {isConnected ? "Waiting for orders..." : "System Offline"}
             </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-20">
            {orders.map(order => (
              <div key={order.id} className="h-full">
                <TicketCard 
                    order={order} 
                    onBump={handleBump} 
                    cardBgColor={settings.ticketBackgroundColor}
                    lateColor={settings.lateTicketColor}
                    lateThresholdMinutes={settings.lateThresholdMinutes}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overlays */}
      <GeminiAssistant 
        summary={aiSummary} 
        isOpen={isAiOpen} 
        onClose={() => { setIsAiOpen(false); stopSpeaking(); setIsAiSpeaking(false); }} 
        isSpeaking={isAiSpeaking}
        onStopSpeaking={handleStopSpeaking}
      />
      
      <RecallModal 
        completedOrders={completedOrders}
        isOpen={showRecall}
        onClose={() => setShowRecall(false)}
        onRecall={handleRecall}
      />

      <AllDayPanel 
        orders={orders}
        isOpen={showAllDay}
        onClose={() => setShowAllDay(false)}
      />

      <SettingsModal 
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onSave={handleSaveSettings}
        onLogout={handleLogout}
      />

      <DebugConsole 
        isOpen={showDebug}
        onClose={() => setShowDebug(false)}
      />
    </div>
  );
};

export default App;
