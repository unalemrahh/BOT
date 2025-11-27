
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const axios = require('axios');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

console.log("Baslatiliyor... Port:", PORT);

// --- IN-MEMORY DATABASE ---
let state = {
  trades: [],
  signals: [],
  logs: [],
  settings: {
    tradingEnabled: false,
    dailyLossLimit: 500,
    dailyTradeLimit: 50,
    apiKey: '',
    secretKey: '',
    defaultAmount: 100,
    defaultLeverage: 10
  },
  coinProfiles: {}
};

// Cache for Symbol Step Sizes (Precision)
let symbolStepSizes = {}; 

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));

// Serve Static Files from Frontend Build (dist)
app.use(express.static(path.join(__dirname, '../dist')));

// --- HELPER FUNCTIONS ---

const addLog = (level, message) => {
  const log = {
    id: uuidv4(),
    timestamp: Date.now(),
    level,
    message
  };
  state.logs = [log, ...state.logs.slice(0, 999)];
  console.log(`[${level}] ${message}`);
};

// Binance Signature Helper
const binanceRequest = async (endpoint, method = 'GET', params = {}) => {
  if (!state.settings.apiKey || !state.settings.secretKey) {
    throw new Error("API Key veya Secret Key eksik.");
  }

  const baseUrl = 'https://fapi.binance.com'; // Futures API
  const timestamp = Date.now();
  let queryString = Object.keys(params).map(key => `${key}=${params[key]}`).join('&');
  if (queryString) queryString += '&';
  queryString += `timestamp=${timestamp}`;

  const signature = crypto.createHmac('sha256', state.settings.secretKey).update(queryString).digest('hex');
  const fullQuery = `${queryString}&signature=${signature}`;

  try {
    const config = {
      method,
      url: `${baseUrl}${endpoint}?${fullQuery}`,
      headers: {
        'X-MBX-APIKEY': state.settings.apiKey
      }
    };
    const response = await axios(config);
    return response.data;
  } catch (error) {
    if (error.response) {
       throw new Error(error.response.data.msg || "Binance API Error");
    }
    throw error;
  }
};

// Get Exchange Info to determine Step Size (Precision)
const getStepSize = async (symbol) => {
  if (symbolStepSizes[symbol]) return symbolStepSizes[symbol];

  try {
    const response = await axios.get('https://fapi.binance.com/fapi/v1/exchangeInfo');
    const symbolData = response.data.symbols.find(s => s.symbol === symbol);
    
    if (symbolData) {
      const lotSizeFilter = symbolData.filters.find(f => f.filterType === 'LOT_SIZE');
      if (lotSizeFilter) {
        const stepSize = parseFloat(lotSizeFilter.stepSize);
        symbolStepSizes[symbol] = stepSize;
        return stepSize;
      }
    }
    return 0.001; 
  } catch (e) {
    console.error("Error fetching exchange info:", e.message);
    return 0.001; 
  }
};

// Helper to round quantity based on step size
const formatQuantity = (quantity, stepSize) => {
  const precision = Math.round(-Math.log10(stepSize));
  const factor = Math.pow(10, precision);
  const rounded = Math.floor(quantity * factor) / factor;
  
  if (stepSize >= 1) return Math.floor(quantity).toString();
  
  return rounded.toFixed(precision);
};

// Get Current Price
const getPrice = async (symbol) => {
  try {
    const res = await axios.get(`https://fapi.binance.com/fapi/v1/ticker/price?symbol=${symbol}`);
    return parseFloat(res.data.price);
  } catch (e) {
    return 0;
  }
};

// Place TP/SL Orders on Binance
const placeTpSlOrders = async (symbol, side, tp, sl) => {
  if (!state.settings.tradingEnabled) return;

  // IMPORTANT: 'side' here refers to the Position Side (LONG/SHORT)
  // If LONG, exit is SELL. If SHORT, exit is BUY.
  const exitSide = side === 'LONG' ? 'SELL' : 'BUY';

  try {
    // 1. Place Stop Loss
    if (sl && sl > 0) {
      await binanceRequest('/fapi/v1/order', 'POST', {
        symbol,
        side: exitSide,
        type: 'STOP_MARKET',
        stopPrice: sl,
        closePosition: 'true',
        timeInForce: 'GTC'
      });
      addLog('INFO', `Binance SL Emri Girildi: ${symbol} @ ${sl}`);
    }

    // 2. Place Take Profit
    if (tp && tp > 0) {
      await binanceRequest('/fapi/v1/order', 'POST', {
        symbol,
        side: exitSide,
        type: 'TAKE_PROFIT_MARKET',
        stopPrice: tp,
        closePosition: 'true',
        timeInForce: 'GTC'
      });
      addLog('INFO', `Binance TP Emri Girildi: ${symbol} @ ${tp}`);
    }

  } catch (e) {
    addLog('ERROR', `TP/SL Emirleri Girilemedi (${symbol}): ${e.message}`);
  }
};

// Cancel All Open Orders
const cancelOpenOrders = async (symbol) => {
  if (!state.settings.tradingEnabled) return;
  try {
    await binanceRequest('/fapi/v1/allOpenOrders', 'DELETE', { symbol });
  } catch (e) {
    console.error("Cancel orders failed:", e.message);
  }
};

// Close Trade Logic
const executeCloseTrade = async (tradeId, reason) => {
  const tradeIndex = state.trades.findIndex(t => t.id === tradeId && t.status === 'OPEN');
  if (tradeIndex === -1) return;

  const trade = state.trades[tradeIndex];
  const currentPrice = await getPrice(trade.symbol);
  
  const quantity = (trade.amount * trade.leverage) / trade.entryPrice;
  const diff = currentPrice - trade.entryPrice;
  const pnl = diff * quantity * (trade.side === 'LONG' ? 1 : -1);
  const pnlPercent = (pnl / trade.amount) * 100;

  if (state.settings.tradingEnabled && reason !== 'EXTERNAL') {
     try {
       await cancelOpenOrders(trade.symbol);
       const positions = await binanceRequest('/fapi/v2/positionRisk', 'GET', { symbol: trade.symbol });
       const position = positions.find(p => parseFloat(p.positionAmt) !== 0);
       
       if (position) {
         const amt = parseFloat(position.positionAmt);
         const sideToClose = amt > 0 ? 'SELL' : 'BUY';
         
         await binanceRequest('/fapi/v1/order', 'POST', {
            symbol: trade.symbol,
            side: sideToClose,
            type: 'MARKET',
            quantity: Math.abs(amt),
            reduceOnly: 'true'
         });
         addLog('SUCCESS', `Binance Pozisyon Kapatıldı: ${trade.symbol}`);
       }
     } catch (e) {
       addLog('ERROR', `Binance Kapatma Hatası: ${e.message}`);
     }
  }

  state.trades[tradeIndex] = {
    ...trade,
    status: 'CLOSED',
    closeTime: Date.now(),
    closePrice: currentPrice,
    closeReason: reason,
    finalPnl: pnl,
    finalPnlPercent: pnlPercent
  };

  if (reason === 'EXTERNAL') {
    addLog('WARNING', `GÖZCÜ TESPİTİ: ${trade.symbol} işlemi borsada kapanmış. Sistem güncellendi.`);
  } else {
    addLog('INFO', `İşlem Kapatıldı (${reason}): ${trade.symbol} PNL: ${pnl.toFixed(2)}`);
  }
};

// --- THE WATCHER ---
const startWatcher = () => {
  setInterval(async () => {
    if (!state.settings.tradingEnabled || !state.settings.apiKey) return;
    const openLocalTrades = state.trades.filter(t => t.status === 'OPEN');
    if (openLocalTrades.length === 0) return;

    try {
      const allPositions = await binanceRequest('/fapi/v2/positionRisk', 'GET');
      for (const localTrade of openLocalTrades) {
        const remotePos = allPositions.find(p => p.symbol === localTrade.symbol);
        let isClosedRemotely = false;

        if (!remotePos) {
           isClosedRemotely = true; 
        } else {
           const amt = parseFloat(remotePos.positionAmt);
           if (amt === 0) {
             isClosedRemotely = true;
           } else if (localTrade.side === 'LONG' && amt < 0) {
             isClosedRemotely = true;
           } else if (localTrade.side === 'SHORT' && amt > 0) {
             isClosedRemotely = true;
           }
        }

        if (isClosedRemotely) {
          await executeCloseTrade(localTrade.id, 'EXTERNAL');
        }
      }
    } catch (e) {}
  }, 10000);
};

// --- ROUTES ---

app.get('/api/state', (req, res) => {
  res.json({
    trades: state.trades,
    signals: state.signals,
    logs: state.logs,
    settings: { ...state.settings, secretKey: '***' }
  });
});

app.post('/api/settings', (req, res) => {
  const newSettings = req.body;
  state.settings = { ...state.settings, ...newSettings };
  addLog('INFO', 'Ayarlar güncellendi.');
  res.json({ success: true });
});

app.post('/webhook/v1/receive', async (req, res) => {
  const data = req.body;
  
  if (!data.symbol || !data.side) {
    return res.status(400).json({ error: "Invalid data" });
  }

  const symbol = data.symbol.toUpperCase();
  const side = data.side.toUpperCase(); // Expect LONG or SHORT
  
  // Convert LONG -> BUY, SHORT -> SELL for Binance
  let binanceSide = side;
  if (side === 'LONG') binanceSide = 'BUY';
  if (side === 'SHORT') binanceSide = 'SELL';
  
  const existing = state.trades.find(t => t.symbol === symbol && t.status === 'OPEN');
  if (existing) {
    await executeCloseTrade(existing.id, 'NEW_SIGNAL');
  }

  const currentPrice = await getPrice(symbol);
  const amount = data.amount || state.settings.defaultAmount;
  const leverage = state.settings.defaultLeverage;
  const tp = data.tp ? parseFloat(data.tp) : null;
  const sl = data.sl ? parseFloat(data.sl) : null;
  
  if (state.settings.tradingEnabled) {
    try {
      try {
          await binanceRequest('/fapi/v1/leverage', 'POST', { symbol, leverage });
      } catch (err) { console.log("Leverage set error", err.message); }

      const stepSize = await getStepSize(symbol);
      const rawQty = (amount * leverage) / currentPrice;
      const qty = formatQuantity(rawQty, stepSize);
      
      console.log(`Symbol: ${symbol}, Side: ${side}, BinanceSide: ${binanceSide}, Qty: ${qty}`);

      // Use binanceSide (BUY/SELL) here
      await binanceRequest('/fapi/v1/order', 'POST', {
        symbol,
        side: binanceSide,
        type: 'MARKET',
        quantity: qty
      });
      addLog('SUCCESS', `Binance Market Emri: ${symbol} ${binanceSide} (Qty: ${qty})`);
      
      // Pass original 'side' (LONG/SHORT) because this function logic expects it
      await placeTpSlOrders(symbol, side, tp, sl);

    } catch (e) {
      addLog('ERROR', `Binance Emir Hatası: ${e.message}`);
    }
  }

  const newTrade = {
    id: uuidv4(),
    symbol,
    side, // Store as LONG/SHORT
    entryPrice: currentPrice,
    amount,
    leverage,
    mode: 'CROSS',
    tp: tp,
    sl: sl,
    openTime: Date.now(),
    closeTime: null,
    status: 'OPEN',
    closeReason: null,
    closePrice: null,
    finalPnl: null,
    finalPnlPercent: null
  };

  state.trades.unshift(newTrade);
  state.signals.unshift({
    id: uuidv4(),
    symbol,
    side,
    entry: data.entry || currentPrice,
    tp: tp || 0,
    sl: sl || 0,
    timestamp: Date.now(),
    raw: JSON.stringify(data)
  });

  res.json({ success: true, tradeId: newTrade.id });
});

app.post('/api/trade/manual', async (req, res) => {
  const data = req.body;
  const symbol = data.symbol.toUpperCase();
  const side = data.side.toUpperCase(); // Expect LONG or SHORT
  
  const currentPrice = await getPrice(symbol);
  const tp = data.tp ? parseFloat(data.tp) : null;
  const sl = data.sl ? parseFloat(data.sl) : null;
  
  const newTrade = {
    id: uuidv4(),
    symbol,
    side: side, // Store as LONG/SHORT
    entryPrice: currentPrice,
    amount: parseFloat(data.amount),
    leverage: parseFloat(data.leverage),
    mode: 'CROSS',
    tp: tp,
    sl: sl,
    openTime: Date.now(),
    closeTime: null,
    status: 'OPEN',
    closeReason: null,
    closePrice: null,
    finalPnl: null,
    finalPnlPercent: null
  };
  
  if (state.settings.tradingEnabled) {
      try {
        let binanceSide = side;
        if (side === 'LONG') binanceSide = 'BUY';
        if (side === 'SHORT') binanceSide = 'SELL';

        const stepSize = await getStepSize(symbol);
        const rawQty = (newTrade.amount * newTrade.leverage) / currentPrice;
        const qty = formatQuantity(rawQty, stepSize);

        await binanceRequest('/fapi/v1/order', 'POST', {
            symbol,
            side: binanceSide,
            type: 'MARKET',
            quantity: qty
        });
        addLog('SUCCESS', `Binance Manuel İşlem: ${symbol} ${binanceSide}`);
        
        await placeTpSlOrders(symbol, side, tp, sl);
      } catch(e) {
        addLog('ERROR', `Binance Manuel Hata: ${e.message}`);
      }
  }

  state.trades.unshift(newTrade);
  addLog('SUCCESS', `Manuel İşlem Kaydedildi: ${symbol}`);
  res.json({ success: true });
});

app.post('/api/trade/close', async (req, res) => {
  const { id, reason } = req.body;
  await executeCloseTrade(id, reason);
  res.json({ success: true });
});

app.delete('/api/trade/:id', (req, res) => {
  state.trades = state.trades.filter(t => t.id !== req.params.id);
  res.json({ success: true });
});

app.post('/api/trade/panic', async (req, res) => {
  addLog('WARNING', 'PANİK BUTONU TETİKLENDİ!');
  let closedCount = 0;

  if (state.settings.tradingEnabled) {
    try {
      const positions = await binanceRequest('/fapi/v2/positionRisk', 'GET');
      const openPositions = positions.filter(p => parseFloat(p.positionAmt) !== 0);

      for (const pos of openPositions) {
        try {
          await cancelOpenOrders(pos.symbol);
          const amt = parseFloat(pos.positionAmt);
          const sideToClose = amt > 0 ? 'SELL' : 'BUY'; 
          await binanceRequest('/fapi/v1/order', 'POST', {
            symbol: pos.symbol,
            side: sideToClose,
            type: 'MARKET',
            quantity: Math.abs(amt),
            reduceOnly: 'true'
          });
          closedCount++;
        } catch (innerErr) {
          console.error(`Panic close error for ${pos.symbol}:`, innerErr.message);
        }
      }
    } catch (e) {
       return res.status(500).json({ error: e.message });
    }
  }

  const openLocalTrades = state.trades.filter(t => t.status === 'OPEN');
  for (const trade of openLocalTrades) {
    trade.status = 'CLOSED';
    trade.closeReason = 'PANIC_SELL';
    trade.closeTime = Date.now();
  }

  res.json({ success: true, closedCount });
});

// CATCH-ALL Route for SPA (Must be last)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startWatcher();
});
