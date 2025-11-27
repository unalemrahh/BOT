
import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { TrendingUp, Activity, DollarSign, XCircle, ArrowUpCircle, ArrowDownCircle, PieChart, AlertOctagon, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { Trade } from '../types';

const Dashboard: React.FC = () => {
  const { trades, settings, prices, closeTrade, panicSell, isCloudActive } = useApp();
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [panicConfirm, setPanicConfirm] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const activeTrades = trades.filter(t => t.status === 'OPEN').sort((a, b) => b.openTime - a.openTime);
  const closedTrades = trades.filter(t => t.status === 'CLOSED');
  const totalPnl = trades.reduce((acc, t) => acc + (t.finalPnl || 0), 0);
  
  // Calculate Open P&L (Live)
  const totalOpenPnl = activeTrades.reduce((acc, trade) => {
    const current = prices[trade.symbol] || trade.entryPrice;
    const quantity = (trade.amount * trade.leverage) / trade.entryPrice;
    const diff = current - trade.entryPrice;
    const pnl = diff * quantity * (trade.side === 'LONG' ? 1 : -1);
    return acc + pnl;
  }, 0);

  // Calculate Win Rate
  const winningTrades = closedTrades.filter(t => (t.finalPnl || 0) > 0);
  const winRate = closedTrades.length > 0 
    ? (winningTrades.length / closedTrades.length) * 100 
    : 0;

  // Mock data for sparkline
  const equityData = Array.from({ length: 20 }, (_, i) => ({
    value: settings.walletBalance + (Math.sin(i) * 50) + (i * 2)
  }));

  const calculateLivePnl = (trade: Trade) => {
    const current = prices[trade.symbol] || trade.entryPrice;
    const quantity = (trade.amount * trade.leverage) / trade.entryPrice;
    const diff = current - trade.entryPrice;
    const pnl = diff * quantity * (trade.side === 'LONG' ? 1 : -1);
    const percent = (pnl / trade.amount) * 100;
    return { pnl, percent };
  };

  const getDuration = (start: number) => {
    const diff = currentTime - start;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) return `${hours}s ${minutes % 60}dk`;
    return `${minutes}dk`;
  };

  const handleClose = (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); 
    closeTrade(id, 'MANUAL');
  };

  const handlePanic = () => {
    if (panicConfirm) {
      panicSell();
      setPanicConfirm(false);
    } else {
      setPanicConfirm(true);
      setTimeout(() => setPanicConfirm(false), 3000); // Reset after 3 sec
    }
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER SECTION WITH PANIC BUTTON */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Piyasa Özeti</h1>
          <p className="text-gray-400 text-sm">Portföy durumunuz ve aktif işlemleriniz</p>
        </div>

        <div className="flex items-center gap-3">
          {activeTrades.length > 0 && (
            <button 
              onClick={handlePanic}
              className={`flex items-center px-4 py-2 rounded-lg font-bold transition-all shadow-lg ${
                panicConfirm 
                  ? 'bg-red-600 text-white animate-pulse' 
                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/50 hover:bg-rose-500 hover:text-white'
              }`}
            >
              <AlertOctagon className="w-5 h-5 mr-2" />
              {panicConfirm ? 'EMİN MİSİN? (TEKRAR BAS)' : 'TÜMÜNÜ KAPAT'}
            </button>
          )}
        </div>
      </div>

      {/* WARNING IF SERVER NOT CONNECTED BUT TRADING ENABLED */}
      {settings.tradingEnabled && !isCloudActive && (
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-4 flex items-start animate-pulse">
           <AlertOctagon className="w-6 h-6 text-orange-500 mr-3 shrink-0" />
           <div>
             <h3 className="text-orange-400 font-bold">Dikkat: Sunucu Bağlantısı Yok</h3>
             <p className="text-orange-200/70 text-sm">
               "Binance Emir İletimi" açık ancak Cloud Sunucusu bağlı değil. 
               Şu an yapılan işlemler Binance'e gitmez, sadece tarayıcıda simüle edilir. 
               Gerçek işlem için API Ayarları sayfasından sunucu URL'ini girin.
             </p>
           </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total P&L Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 text-sm font-medium">Toplam Gerçekleşen P&L</h3>
            <DollarSign className={`w-5 h-5 ${totalPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`} />
          </div>
          <div className={`text-2xl font-bold font-mono ${totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {totalPnl >= 0 ? '+' : ''}{totalPnl.toFixed(2)} USDT
          </div>
          <div className="mt-2 h-10 w-full">
             <ResponsiveContainer width="100%" height="100%">
                <LineChart data={equityData}>
                  <Line type="monotone" dataKey="value" stroke={totalPnl >= 0 ? '#10b981' : '#f43f5e'} strokeWidth={2} dot={false} />
                </LineChart>
             </ResponsiveContainer>
          </div>
        </div>

        {/* Active Trades Count */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 text-sm font-medium">Aktif İşlemler</h3>
            <Activity className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">{activeTrades.length}</div>
          <p className="text-xs text-gray-500 mt-2">Şu an açık olan pozisyonlar</p>
        </div>

        {/* Open P&L Card (Live) */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 text-sm font-medium">Açık İşlemler P&L</h3>
            <TrendingUp className={`w-5 h-5 ${totalOpenPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`} />
          </div>
          <div className={`text-2xl font-bold font-mono ${totalOpenPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
             {totalOpenPnl >= 0 ? '+' : ''}{totalOpenPnl.toFixed(2)} USDT
          </div>
          <p className="text-xs text-gray-500 mt-2">Canlı anlık kar/zarar durumu</p>
        </div>

        {/* Win Rate Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 text-sm font-medium">Kazanç Oranı</h3>
            <PieChart className="w-5 h-5 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {winRate.toFixed(1)}%
          </div>
          <div className="w-full bg-gray-800 rounded-full h-1.5 mt-3">
            <div className={`h-1.5 rounded-full ${winRate > 50 ? 'bg-emerald-500' : 'bg-orange-500'}`} style={{ width: `${winRate}%` }}></div>
          </div>
          <p className="text-xs text-gray-500 mt-2">{closedTrades.length} işlemden {winningTrades.length} kazanç</p>
        </div>
      </div>

      {/* Active Trades Preview */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-white">Aktif İşlemler</h3>
          <Link to="/trades" className="text-sm text-emerald-400 hover:text-emerald-300">Tümünü Gör</Link>
        </div>
        <div className="overflow-x-auto w-full pb-2">
          <table className="min-w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-800/50 text-gray-400 uppercase font-medium">
              <tr>
                <th className="px-6 py-3">Coin</th>
                <th className="px-6 py-3">Miktar</th>
                <th className="px-6 py-3">Yön</th>
                <th className="px-6 py-3 text-right">Giriş</th>
                <th className="px-6 py-3 text-right">Anlık</th>
                <th className="px-6 py-3 text-right">TP</th>
                <th className="px-6 py-3 text-right">SL</th>
                <th className="px-6 py-3 text-right">P&L %</th>
                <th className="px-6 py-3 text-right">P&L USDT</th>
                <th className="px-6 py-3">Durum</th>
                <th className="px-6 py-3">Süre</th>
                <th className="px-6 py-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {activeTrades.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-6 py-8 text-center text-gray-500">Aktif işlem yok.</td>
                </tr>
              ) : (
                activeTrades.slice(0, 10).map((trade) => {
                  const { pnl, percent } = calculateLivePnl(trade);
                  const currentPrice = prices[trade.symbol] || trade.entryPrice;
                  const pnlColor = pnl >= 0 ? 'text-emerald-400' : 'text-rose-400';

                  return (
                    <tr key={trade.id} className="hover:bg-gray-800/30 transition-colors">
                      <td className="px-6 py-4 font-bold text-white">{trade.symbol}</td>
                      <td className="px-6 py-4 font-mono text-gray-300">{trade.amount} USDT</td>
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
                        {percent.toFixed(2)}%
                      </td>
                      <td className={`px-6 py-4 text-right font-mono font-bold ${pnlColor}`}>
                        {pnl.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-emerald-400 text-xs font-bold animate-pulse">AÇIK</span>
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-400">
                        {getDuration(trade.openTime)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={(e) => handleClose(e, trade.id)}
                          className="text-rose-400 hover:text-rose-300 hover:bg-rose-400/10 p-2 rounded-full transition-colors cursor-pointer z-10 relative"
                          title="Kapat"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
