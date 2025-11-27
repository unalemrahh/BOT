import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip } from 'recharts';
import { CoinProfile, WorkingMode } from '../types';
import { Target, Clock, TrendingUp, Activity } from 'lucide-react';

const CoinDetail: React.FC = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const { trades, prices, coinProfiles, updateCoinProfile } = useApp();
  
  const [profileForm, setProfileForm] = useState<CoinProfile>(
    coinProfiles[symbol || ''] || { symbol: symbol || '', amount: 100, leverage: 10, mode: 'CROSS' }
  );

  const coinTrades = trades.filter(t => t.symbol === symbol).sort((a, b) => b.openTime - a.openTime);
  const currentPrice = prices[symbol || ''] || 0;

  // Calculate Coin Specific Stats
  const closedTrades = coinTrades.filter(t => t.status === 'CLOSED');
  const totalPnl = closedTrades.reduce((acc, t) => acc + (t.finalPnl || 0), 0);
  const wins = closedTrades.filter(t => (t.finalPnl || 0) > 0).length;
  const losses = closedTrades.filter(t => (t.finalPnl || 0) <= 0).length;
  const winRate = closedTrades.length > 0 ? (wins / closedTrades.length) * 100 : 0;
  
  const avgDurationMs = closedTrades.reduce((acc, t) => acc + (t.closeTime! - t.openTime), 0) / (closedTrades.length || 1);
  const avgDurationMin = Math.floor(avgDurationMs / 60000);

  // Mock price history since we don't have OHLCV storage in this frontend-only demo
  const mockChartData = Array.from({ length: 50 }, (_, i) => ({
    time: i,
    price: currentPrice * (1 + (Math.random() * 0.02 - 0.01))
  }));

  const handleSaveProfile = () => {
    if (symbol) {
      // Always save as CROSS
      updateCoinProfile(symbol, { ...profileForm, mode: 'CROSS' });
    }
  };

  if (!symbol) return <div>Coin bulunamadı</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white">{symbol}</h2>
          <p className="text-gray-400 text-sm mt-1">Coin Detayları ve Performansı</p>
        </div>
        <div className="text-right">
           <div className="text-2xl font-mono text-emerald-400 font-bold">${currentPrice.toFixed(4)}</div>
           <span className="text-xs text-gray-500 animate-pulse">Canlı Fiyat (WebSocket)</span>
        </div>
      </div>

      {/* Coin Specific Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
         <div className="bg-gray-900 p-4 rounded-xl border border-gray-800">
            <div className="flex items-center justify-between mb-2">
               <span className="text-gray-500 text-xs uppercase font-bold">Toplam P&L</span>
               <TrendingUp className={`w-4 h-4 ${totalPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`} />
            </div>
            <div className={`text-xl font-bold font-mono ${totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
               {totalPnl >= 0 ? '+' : ''}{totalPnl.toFixed(2)} USDT
            </div>
         </div>

         <div className="bg-gray-900 p-4 rounded-xl border border-gray-800">
            <div className="flex items-center justify-between mb-2">
               <span className="text-gray-500 text-xs uppercase font-bold">Win Rate</span>
               <Target className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-xl font-bold text-white">
               %{winRate.toFixed(1)}
            </div>
            <div className="text-xs text-gray-500 mt-1">{wins} Kazanç / {losses} Kayıp</div>
         </div>

         <div className="bg-gray-900 p-4 rounded-xl border border-gray-800">
            <div className="flex items-center justify-between mb-2">
               <span className="text-gray-500 text-xs uppercase font-bold">Toplam İşlem</span>
               <Activity className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-xl font-bold text-white">
               {coinTrades.length}
            </div>
            <div className="text-xs text-gray-500 mt-1">{coinTrades.filter(t => t.status === 'OPEN').length} Aktif</div>
         </div>

         <div className="bg-gray-900 p-4 rounded-xl border border-gray-800">
            <div className="flex items-center justify-between mb-2">
               <span className="text-gray-500 text-xs uppercase font-bold">Ort. Süre</span>
               <Clock className="w-4 h-4 text-orange-500" />
            </div>
            <div className="text-xl font-bold text-white">
               {avgDurationMin} dk
            </div>
            <div className="text-xs text-gray-500 mt-1">Pozisyonda kalma</div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Section */}
        <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-xl p-6 min-h-[400px]">
           <h3 className="text-gray-400 mb-4">Canlı Fiyat (Simüle 1m)</h3>
           <div className="h-[350px]">
             <ResponsiveContainer width="100%" height="100%">
               <LineChart data={mockChartData}>
                 <YAxis domain={['auto', 'auto']} hide />
                 <XAxis hide />
                 <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#fff' }} formatter={(value: number) => value.toFixed(4)} />
                 <Line type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} dot={false} />
               </LineChart>
             </ResponsiveContainer>
           </div>
        </div>

        {/* Profile Settings */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Coin Profili</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Özel İşlem Miktarı (USDT)</label>
              <input 
                type="number" 
                value={profileForm.amount} 
                onChange={e => setProfileForm({...profileForm, amount: Number(e.target.value)})}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Kaldıraç</label>
              <input 
                type="number" 
                value={profileForm.leverage} 
                onChange={e => setProfileForm({...profileForm, leverage: Number(e.target.value)})}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white"
              />
            </div>
             <div>
              <label className="block text-sm text-gray-400 mb-1">Mod</label>
              <div className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-gray-500 text-sm cursor-not-allowed">
                CROSS (Sabit)
              </div>
            </div>
            <button onClick={handleSaveProfile} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded font-bold mt-2">
              Profili Kaydet
            </button>
          </div>
        </div>
      </div>

      {/* History for this coin */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 bg-gray-800/50 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Geçmiş İşlemler ({symbol})</h3>
          <span className="text-xs text-gray-500">{coinTrades.length} Kayıt</span>
        </div>
        <div className="overflow-x-auto w-full pb-2">
            <table className="min-w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-gray-800/50 text-gray-400 uppercase">
                <tr>
                    <th className="px-6 py-3">Side</th>
                    <th className="px-6 py-3 text-right">Giriş</th>
                    <th className="px-6 py-3 text-right">Kapanış</th>
                    <th className="px-6 py-3 text-right">P&L</th>
                    <th className="px-6 py-3 text-right">Reason</th>
                    <th className="px-6 py-3 text-right">Time</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                {coinTrades.map(t => (
                    <tr key={t.id} className="hover:bg-gray-800/30">
                    <td className={`px-6 py-3 font-bold ${t.side === 'LONG' ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {t.side} <span className="text-gray-500 text-xs font-normal">x{t.leverage}</span>
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-gray-300">{t.entryPrice.toFixed(4)}</td>
                    <td className="px-6 py-3 text-right font-mono text-gray-300">{t.closePrice ? t.closePrice.toFixed(4) : '-'}</td>
                    <td className={`px-6 py-3 text-right font-mono font-bold ${Number(t.finalPnl) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {t.finalPnl ? t.finalPnl.toFixed(2) : '...'}
                    </td>
                    <td className="px-6 py-3 text-right text-gray-400">{t.closeReason || (t.status === 'OPEN' ? 'AÇIK' : '-')}</td>
                    <td className="px-6 py-3 text-right text-gray-500">{new Date(t.openTime).toLocaleString()}</td>
                    </tr>
                ))}
                {coinTrades.length === 0 && (
                    <tr><td colSpan={6} className="text-center py-4 text-gray-500">İşlem yok</td></tr>
                )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default CoinDetail;