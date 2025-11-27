import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { Trade, Signal, LogEntry, AppSettings, CoinProfile, TradeSide, WorkingMode } from '../types';
import { DEFAULT_SETTINGS, LOGIN_PASSWORD } from '../constants';

interface AppContextType {
  isLoggedIn: boolean;
  login: (pwd: string) => boolean;
  logout: () => void;
  trades: Trade[];
  signals: Signal[];
  logs: LogEntry[];
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  prices: Record<string, number>; // Live prices
  wsConnected: boolean;
  addManualTrade: (data: any) => void;
  closeTrade: (id: string, reason: 'MANUAL' | 'SYSTEM' | 'TP' | 'SL' | 'NEW_SIGNAL') => void;
  deleteTrade: (id: string) => void; 
  processSignal: (rawJson: string) => void;
  coinProfiles: Record<string, CoinProfile>;
  updateCoinProfile: (symbol: string, profile: CoinProfile) => void;
  removeCoinProfile: (symbol: string) => void;
  dailyStats: { trades: number; pnl: number };
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  lastCloudSync: number | null;
  isCloudActive: boolean;
  panicSell: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// LocalStorage Helper
const loadFromStorage = <T,>(key: string, defaultValue: T): T => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultValue;
  } catch (e) {
    console.error(`Error loading ${key} from storage`, e);
    return defaultValue;
  }
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Initialize state from LocalStorage
  const [isLoggedIn, setIsLoggedIn] = useState(() => loadFromStorage('isLoggedIn', false));
  const [trades, setTrades] = useState<Trade[]>(() => loadFromStorage('trades', []));
  const [signals, setSignals] = useState<Signal[]>(() => loadFromStorage('signals', []));
  const [logs, setLogs] = useState<LogEntry[]>(() => loadFromStorage('logs', []));
  const [settings, setSettings] = useState<AppSettings>(() => loadFromStorage('settings', DEFAULT_SETTINGS));
  const [coinProfiles, setCoinProfiles] = useState<Record<string, CoinProfile>>(() => loadFromStorage('coinProfiles', {}));
  
  // UI State
  const [isSidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [wsConnected, setWsConnected] = useState(false);
  
  // Cloud State
  const [lastCloudSync, setLastCloudSync] = useState<number | null>(null);
  const [isCloudActive, setIsCloudActive] = useState(false);

  // Refs for intervals/ws to avoid stale closures
  const wsRef = useRef<WebSocket | null>(null);
  const pollingRef = useRef<any>(null);

  // Save to LocalStorage on change (if not cloud)
  useEffect(() => {
    if (!isCloudActive) {
      localStorage.setItem('trades', JSON.stringify(trades));
      localStorage.setItem('signals', JSON.stringify(signals));
      localStorage.setItem('logs', JSON.stringify(logs));
      localStorage.setItem('settings', JSON.stringify(settings));
      localStorage.setItem('coinProfiles', JSON.stringify(coinProfiles));
    }
    localStorage.setItem('isLoggedIn', JSON.stringify(isLoggedIn));
  }, [trades, signals, logs, settings, isLoggedIn, coinProfiles, isCloudActive]);

  // Cloud Connection Logic
  useEffect(() => {
    // Determine if cloud is active based on URL presence
    const isValidCloud = settings.cloudUrl && settings.cloudUrl.length > 5;
    
    // Remove self-reference check to allow full-stack deployments
    setIsCloudActive(!!isValidCloud);

    if (isValidCloud) {
      // Start polling
      const poll = async () => {
        try {
          const res = await fetch(`${settings.cloudUrl}/api/state`);
          if (res.ok) {
            const data = await res.json();
            setTrades(data.trades);
            setSignals(data.signals);
            setLogs(data.logs);
            // Only update non-local settings from cloud if needed, but usually settings are synced 1-way or 2-way.
            // For now, let's assume cloud is source of truth for data, but settings might be mixed. 
            // To avoid overwriting API keys with stars, we merge carefully or skip sensitive fields if needed.
            // Here we just trust the cloud data for lists.
            setLastCloudSync(Date.now());
          }
        } catch (e) {
          console.error("Cloud poll error", e);
        }
      };
      
      poll(); // Initial
      pollingRef.current = setInterval(poll, 2000); // Poll every 2s
    } else {
      if (pollingRef.current) clearInterval(pollingRef.current);
      setLastCloudSync(null);
    }

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [settings.cloudUrl]);

  // WebSocket for Prices (Binance Futures Public Stream)
  useEffect(() => {
    const activeTrades = trades.filter(t => t.status === 'OPEN');
    
    // Create a set of symbols to track
    const rawSymbols = [...new Set(activeTrades.map(t => t.symbol))];
    
    // Default symbols if empty to keep dashboard alive
    if (rawSymbols.length === 0) rawSymbols.push('BTCUSDT', 'ETHUSDT');

    // Normalize symbols: lowercase and ensure 'usdt' suffix for WS
    const streams = rawSymbols.map((s: string) => {
      let symbol = s.toLowerCase();
      // Fix for manual entries like "MEW" -> "mewusdt"
      if (!symbol.endsWith('usdt') && !symbol.endsWith('busd')) {
        symbol += 'usdt';
      }
      return `${symbol}@aggTrade`; // Use aggTrade for faster updates on Futures
    }).join('/');

    // Use Binance FUTURES WebSocket (fstream) instead of Spot (stream)
    const wsUrl = `wss://fstream.binance.com/stream?streams=${streams}`;

    if (wsRef.current) wsRef.current.close();

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        // Handle both raw stream and combined stream format
        const data = message.data || message;
        
        if (data && data.s && data.p) {
          // data.s is usually uppercase from Binance (BTCUSDT)
          const symbol = data.s as string; 
          const price = parseFloat(data.p);

          setPrices(prev => {
            // Clearly define type to avoid TS7053 error
            const newState: Record<string, number> = { ...prev, [symbol]: price };
            
            // If we have a trade with "MEW" but received "MEWUSDT", update "MEW" too so UI works
            if (typeof symbol === 'string' && symbol.endsWith('USDT')) {
               const shortName = symbol.replace('USDT', '');
               newState[shortName] = price;
            }
            
            return newState;
          });
        }
      } catch (e) {
        console.error("WS Parse Error", e);
      }
    };

    return () => {
      ws.close();
    };
  }, [trades.length, trades.map(t => t.symbol).join(',')]);

  const login = (pwd: string) => {
    if (pwd === LOGIN_PASSWORD) {
      setIsLoggedIn(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsLoggedIn(false);
    setSidebarOpen(false);
  };

  const toggleSidebar = () => setSidebarOpen(!isSidebarOpen);

  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    // URL Cleaning: Remove trailing slash and ensure https
    if (newSettings.cloudUrl) {
      let url = newSettings.cloudUrl.trim();
      if (url && !url.startsWith('http')) {
        url = 'https://' + url;
      }
      if (url.endsWith('/')) {
        url = url.slice(0, -1);
      }
      newSettings.cloudUrl = url;
    }

    const updated = { ...settings, ...newSettings };
    setSettings(updated);

    // If cloud active, push settings
    if (isCloudActive && updated.cloudUrl) {
      try {
        await fetch(`${updated.cloudUrl}/api/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated)
        });
      } catch (e) {
        console.error("Failed to push settings to cloud", e);
      }
    }
  };

  const updateCoinProfile = (symbol: string, profile: CoinProfile) => {
    const updated = { ...coinProfiles, [symbol]: profile };
    setCoinProfiles(updated);
  };

  const removeCoinProfile = (symbol: string) => {
    const updated = { ...coinProfiles };
    delete updated[symbol];
    setCoinProfiles(updated);
  };

  // HELPER: Send command to cloud or execute locally
  const executeAction = async (endpoint: string, payload: any, localFallback: () => void) => {
    if (isCloudActive) {
      try {
        const res = await fetch(`${settings.cloudUrl}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Cloud request failed');
        // State will update on next poll
      } catch (e) {
        console.error(`Action ${endpoint} failed on cloud, falling back to local if applicable (warning: state desync)`, e);
        // Optional: Fallback to local? For now, better to fail or notify user. 
        // But for better UX if offline temporarily:
        localFallback(); 
      }
    } else {
      localFallback();
    }
  };

  const addManualTrade = (data: any) => {
    // Auto-uppercase
    const cleanData = { ...data, symbol: data.symbol.toUpperCase() };
    
    executeAction('/api/trade/manual', cleanData, () => {
      // Local Logic
      const newTrade: Trade = {
        id: Date.now().toString(),
        symbol: cleanData.symbol,
        side: cleanData.side,
        entryPrice: prices[cleanData.symbol] || 0, // Should get real price
        amount: parseFloat(cleanData.amount),
        leverage: parseFloat(cleanData.leverage),
        mode: 'CROSS',
        tp: cleanData.tp ? parseFloat(cleanData.tp) : null,
        sl: cleanData.sl ? parseFloat(cleanData.sl) : null,
        openTime: Date.now(),
        closeTime: null,
        status: 'OPEN',
        closeReason: null,
        closePrice: null,
        finalPnl: null,
        finalPnlPercent: null
      };
      setTrades([newTrade, ...trades]);
    });
  };

  const closeTrade = (id: string, reason: any) => {
    executeAction('/api/trade/close', { id, reason }, () => {
      setTrades(trades.map(t => {
        if (t.id === id) {
          const currentPrice = prices[t.symbol] || t.entryPrice;
          const quantity = (t.amount * t.leverage) / t.entryPrice;
          const diff = currentPrice - t.entryPrice;
          const pnl = diff * quantity * (t.side === 'LONG' ? 1 : -1);
          return {
            ...t,
            status: 'CLOSED',
            closeTime: Date.now(),
            closePrice: currentPrice,
            closeReason: reason,
            finalPnl: pnl,
            finalPnlPercent: (pnl / t.amount) * 100
          };
        }
        return t;
      }));
    });
  };

  const deleteTrade = (id: string) => {
     if (isCloudActive) {
        fetch(`${settings.cloudUrl}/api/trade/${id}`, { method: 'DELETE' }).catch(console.error);
     } else {
        setTrades(trades.filter(t => t.id !== id));
     }
  };

  const panicSell = () => {
    executeAction('/api/trade/panic', {}, () => {
      setTrades(trades.map(t => {
        if (t.status === 'OPEN') {
          return {
             ...t,
             status: 'CLOSED',
             closeTime: Date.now(),
             closeReason: 'MANUAL', // Panic is manual
             closePrice: prices[t.symbol] || t.entryPrice,
             finalPnl: 0, // Approx
             finalPnlPercent: 0
          }
        }
        return t;
      }));
    });
  };

  const processSignal = (rawJson: string) => {
    try {
      const data = JSON.parse(rawJson);
      const symbol = data.symbol.toUpperCase();
      const cleanData = { ...data, symbol };

      // If we have a webhook url (cloud), send it there to simulate real webhook
      if (isCloudActive) {
         fetch(`${settings.cloudUrl}/webhook/v1/receive`, {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify(cleanData)
         }).catch(console.error);
      } else {
        // Local simulation
        const side = cleanData.side;
        const price = cleanData.entry || prices[symbol] || 0;
        
        const profile = coinProfiles[symbol];
        const amount = profile?.amount || settings.defaultAmount;
        const leverage = profile?.leverage || settings.defaultLeverage;

        const newTrade: Trade = {
          id: Date.now().toString(),
          symbol,
          side,
          entryPrice: price,
          amount,
          leverage,
          mode: 'CROSS',
          tp: cleanData.tp,
          sl: cleanData.sl,
          openTime: Date.now(),
          closeTime: null,
          status: 'OPEN',
          closeReason: null,
          closePrice: null,
          finalPnl: null,
          finalPnlPercent: null
        };
        
        setTrades([newTrade, ...trades]);
        setSignals([{
          id: Date.now().toString(),
          symbol,
          side,
          entry: price,
          tp: cleanData.tp || 0,
          sl: cleanData.sl || 0,
          timestamp: Date.now(),
          raw: rawJson
        }, ...signals]);
      }
    } catch (e) {
      console.error("Signal parse error", e);
    }
  };

  // Calculated Stats
  const closedTrades = trades.filter(t => t.status === 'CLOSED');
  const today = new Date().setHours(0,0,0,0);
  const todayTrades = closedTrades.filter(t => t.closeTime && t.closeTime > today);
  
  const dailyStats = {
    trades: todayTrades.length,
    pnl: todayTrades.reduce((acc, t) => acc + (t.finalPnl || 0), 0)
  };

  return (
    <AppContext.Provider value={{
      isLoggedIn,
      login,
      logout,
      trades,
      signals,
      logs,
      settings,
      updateSettings,
      prices,
      wsConnected,
      addManualTrade,
      closeTrade,
      deleteTrade,
      processSignal,
      coinProfiles,
      updateCoinProfile,
      removeCoinProfile,
      dailyStats,
      isSidebarOpen,
      toggleSidebar,
      setSidebarOpen,
      lastCloudSync,
      isCloudActive,
      panicSell
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};