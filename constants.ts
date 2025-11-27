
export const APP_NAME = "UNALBOT";
export const LOGIN_PASSWORD = "78";

export const DEFAULT_SETTINGS = {
  tradingEnabled: false, // Default: OFF (Safety first)
  
  cloudUrl: "", // User must provide this for cross-device sync
  cloudApiKey: "",

  walletBalance: 1000,
  defaultAmount: 100,
  defaultLeverage: 10,
  defaultMode: 'CROSS' as const,
  dailyLossLimit: 500,
  dailyTradeLimit: 50,
  // webhookUrl removed
  apiKey: "",
  secretKey: "",
  signalTemplate: "{{strategy.order.action}} {{ticker}} Entry:{{strategy.order.price}} TP:{{strategy.order.alert_message}}",
};

// Mock initial signal template for parsing
export const DEFAULT_SIGNAL_TEMPLATE = `
{
  "symbol": "BTCUSDT",
  "side": "LONG",
  "entry": 65000,
  "tp": 66000,
  "sl": 64000
}
`;
