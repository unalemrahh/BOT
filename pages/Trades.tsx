import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Trade, TradeSide, WorkingMode } from '../types';
import { XCircle, ArrowUpCircle, ArrowDownCircle, PlayCircle, X, Trash2 } from 'lucide-react';

const Trades: React.FC = () => {
  const { trades, prices, closeTrade, deleteTrade, addManualTrade } = useApp();
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Update time every minute for duration calculation
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Manual Trade Form State
  const [form, setForm] = useState({
    symbol: 'BTCUSDT',
    side: 'LONG' as TradeSide,
    amount: '100',
    leverage: '10',
    tp: '',
    sl: '',
  });

  const filteredTrades = trades.filter(t => {
    if (filter === 'OPEN') return t.status === 'OPEN';
    if (filter === 'CLOSED') return t.status === 'CLOSED';
    return true;
  }).sort((a, b) => b.openTime - a.openTime); // Newest first

  const handleClose = (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // Ensure click doesn't bubble
    closeTrade(id, 'MANUAL');
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteTrade(id);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addManualTrade({ ...form, mode: 'CROSS' }); // Force Cross
    setShowModal(false);
  };

  // Helper for live PNL calculation for display in table
  const calculateLivePnl = (trade: Trade) => {
    if (trade.status === 'CLOSED') return { pnl: trade.finalPnl, percent: trade.finalPnlPercent };
    
    const current = prices[trade.symbol] || trade.entryPrice;
    const quantity = (trade.amount * trade.leverage) / trade.entryPrice;
    const diff = current - trade.entryPrice;
    const pnl = diff * quantity * (trade.side === 'LONG' ? 1 : -1);
    const percent = (pnl / trade.amount) * 100;
    return { pnl, percent };
  };

  const getDuration = (start: number, end: number | null) => {
    const endTime = end || currentTime;
    const diff = endTime - start;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}g ${hours % 24}s`;
    if (hours > 0) return `${hours}s ${minutes % 60}dk`;
    return `${minutes}dk`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex space-x-2 bg-gray-900 p-1 rounded-lg border border-gray-800">
          {(['ALL', 'OPEN', 'CLOSED'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                filter === f ? 'bg-gray-800 text-white shadow' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {f === 'ALL' ? 'Tümü' : f === 'OPEN' ? 'Aktif' : 'Geçmiş'}
            </button>
          ))}
        </div>
        
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium"
        >
          <PlayCircle className="w-4 h-4 mr-2" />
          Manuel İşlem Ekle
        </button>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto w-full pb-4">
          <table className="min-w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-800/50 text-gray-400 uppercase font-medium">
              <tr>
                <th className="px-6 py-4">Coin</th>
                <th className="px-6 py-4">Miktar</th>
                <th className="px-6 py-4">Yön</th>
                <th className="px-6 py-4 text-right">Giriş</th>
                <th className="px-6 py-4 text-right">Anlık</th>
                <th className="px-6 py-4 text-right">TP</th>
                <th className="px-6 py-4 text-right">SL</th>
                <th className="px-6 py-4 text-right">P&L %</th>
                <th className="px-6 py-4 text-right">P&L USDT</th>
                <th className="px-6 py-4">Durum</th>
                <th className="px-6 py-4">Süre</th>
                <th className="px-6 py-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {filteredTrades.map((trade) => {
                const { pnl, percent } = calculateLivePnl(trade);
                const currentPrice = prices[trade.symbol] || trade.closePrice || trade.entryPrice;
                const pnlColor = (pnl || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400';

                return (
                  <tr key={trade.id} className="hover:bg-gray-800/30 transition-colors">
                    <td className="px-6 py-4 font-bold text-white">
                      {trade.symbol}
                    </td>
                    <td className="px-6 py-4 font-mono text-gray-300">
                      {trade.amount} USDT
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-bold ${trade.side === 'LONG' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                        {trade.side === 'LONG' ? <ArrowUpCircle className="w-3 h-3 mr-1" /> : <ArrowDownCircle className="w-3 h-3 mr-1" />}
                        {trade.side} x{trade.leverage}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-gray-300">{trade.entryPrice.toFixed(4)}</td>
                    <td className="px-6 py-4 text-right font-mono text-gray-300">{currentPrice.toFixed(4)}</td>
                    
                    <td className="px-6 py-4 text-right font-mono text-emerald-400">{trade.tp || '-'}</td>
                    <td className="px-6 py-4 text-right font-mono text-rose-400">{trade.sl || '-'}</td>

                    <td className={`px-6 py-4 text-right font-mono font-bold ${pnlColor}`}>
                      {percent ? percent.toFixed(2) : '0.00'}%
                    </td>
                    <td className={`px-6 py-4 text-right font-mono font-bold ${pnlColor}`}>
                      {pnl ? pnl.toFixed(2) : '0.00'}
                    </td>
                    
                    <td className="px-6 py-4">
                      {trade.status === 'OPEN' ? (
                        <span className="text-emerald-400 text-xs font-bold animate-pulse">AÇIK</span>
                      ) : (
                        <span className="text-gray-500 flex flex-col">
                          <span className="text-xs font-bold">KAPALI</span>
                          <span className="text-[10px]">{trade.closeReason}</span>
                        </span>
                      )}
                    </td>
                     <td className="px-6 py-4 text-xs text-gray-400">
                      {getDuration(trade.openTime, trade.closeTime)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {trade.status === 'OPEN' ? (
                        <button 
                          onClick={(e) => handleClose(e, trade.id)}
                          className="text-rose-400 hover:text-rose-300 hover:bg-rose-400/10 p-2 rounded-full transition-colors cursor-pointer z-10 relative"
                          title="Kapat"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      ) : (
                        <button 
                          onClick={(e) => handleDelete(e, trade.id)}
                          className="text-gray-500 hover:text-rose-400 hover:bg-rose-400/10 p-2 rounded-full transition-colors cursor-pointer z-10 relative"
                          title="Kaydı Sil"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredTrades.length === 0 && (
                <tr>
                  <td colSpan={12} className="px-6 py-12 text-center text-gray-500">İşlem bulunamadı.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Trade Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">Manuel İşlem Ekle</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Symbol</label>
                  <input required type="text" value={form.symbol} onChange={e => setForm({...form, symbol: e.target.value.toUpperCase()})} className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Side</label>
                  <select value={form.side} onChange={e => setForm({...form, side: e.target.value as TradeSide})} className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white">
                    <option value="LONG">LONG</option>
                    <option value="SHORT">SHORT</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Amount (USDT)</label>
                  <input required type="number" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Leverage</label>
                  <input required type="number" value={form.leverage} onChange={e => setForm({...form, leverage: e.target.value})} className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white" />
                </div>
              </div>
               <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">TP (Optional)</label>
                  <input type="number" step="0.0001" value={form.tp} onChange={e => setForm({...form, tp: e.target.value})} className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white" placeholder="Otomatik" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">SL (Optional)</label>
                  <input type="number" step="0.0001" value={form.sl} onChange={e => setForm({...form, sl: e.target.value})} className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white" placeholder="Otomatik" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Mode</label>
                <div className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-gray-400 text-sm cursor-not-allowed">
                   CROSS (Sabit)
                </div>
              </div>
              
              <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-lg mt-4 transition-colors">
                İşlemi Aç
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Trades;