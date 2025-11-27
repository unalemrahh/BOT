
export type TradeSide = 'LONG' | 'SHORT';
export type TradeStatus = 'OPEN' | 'CLOSED';
export type CloseReason = 'TP' | 'SL' | 'NEW_SIGNAL' | 'MANUAL' | 'SYSTEM' | null;
export type WorkingMode = 'CROSS' | 'ISOLATED';

export interface Trade {
  id: string;
  symbol: string;
  side: TradeSide;
  entryPrice: number;
  amount: number; // Margin USDT
  leverage: number;
  mode: WorkingMode;
  tp: number | null;
  sl: number | null;
  openTime: number;
  closeTime: number | null;
  status: TradeStatus;
  closeReason: CloseReason;
  closePrice: number | null;
  finalPnl: number | null;
  finalPnlPercent: number | null;
}

export interface Signal {
  id: string;
  symbol: string;
  side: TradeSide;
  entry: number; // Signal entry (not used for actual trade entry)
  tp: number;
  sl: number;
  timestamp: number;
  raw: string;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  level: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  message: string;
}

export interface AppSettings {
  tradingEnabled: boolean; // Master Switch for Binance Execution
  
  // Server Settings
  cloudUrl: string; // URL of your backend API (Node.js, Python, Firebase function url etc.)
  cloudApiKey: string; // Auth token for your own backend
  
  walletBalance: number;
  defaultAmount: number;
  defaultLeverage: number;
  defaultMode: WorkingMode;
  dailyLossLimit: number; // in USDT
  dailyTradeLimit: number; // count
  // WebhookUrl removed, calculated dynamically from cloudUrl
  apiKey: string;
  secretKey: string;
  signalTemplate: string;
}

export interface CoinProfile {
  symbol: string;
  amount?: number;
  leverage?: number;
  mode?: WorkingMode;
}

export interface MarketTicker {
  s: string; // Symbol
  p: string; // Price
  P: string; // Percentage change (24h) - optional for mark price stream but good if available
}
