import React from 'react';
import { useApp } from '../context/AppContext';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, Activity, ChevronRight } from 'lucide-react';

interface CoinStats {
  symbol: string;
  totalTrades: number;
  wins: number;
  losses: number;
  totalPnl: number;
  lastTradeTime: number;
}

const CoinHistory: React.FC = () => {
  const { trades } = useApp();

  // Aggregate stats by coin
  const statsMap = trades.reduce<Record<string, CoinStats>>((acc, trade) => {
    if (!acc[trade.symbol]) {
      acc[trade.symbol] = {
        symbol: trade.symbol,
        totalTrades: 0,
        wins: 0,
        losses: 0,
        totalPnl: 0,
        lastTradeTime: 0
      };
    }
    
    const stat = acc[trade.symbol];
    stat.totalTrades += 1;
    stat.lastTradeTime = Math.max(stat.lastTradeTime, trade.openTime);

    if (trade.status === 'CLOSED') {
      const pnl = trade.finalPnl || 0;
      stat.totalPnl += pnl;
      if (pnl > 0) stat.wins += 1;
      else stat.losses += 1;
    }

    return acc;
  }, {});

  const coinList = (Object.values(statsMap) as CoinStats[]).sort((a, b) => b.lastTradeTime - a.lastTradeTime);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
         <h2 className="text-2xl font-bold text-white">Coin Bazlı Analiz</h2>
         <span className="text-gray-400 text-sm">{coinList.length} Coin Listeleniyor</span>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="min-w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-800/50 text-gray-400 uppercase font-medium">
              <tr>
                <th className="px-6 py-4">Coin</th>
                <th className="px-6 py-4 text-center">Toplam İşlem</th>
                <th className="px-6 py-4 text-center">Başarı (Win Rate)</th>
                <th className="px-6 py-4 text-right">Toplam P&L</th>
                <th className="px-6 py-4 text-right">Son İşlem</th>
                <th className="px-6 py-4 text-right">Detay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {coinList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">Henüz işlem geçmişi yok.</td>
                </tr>
              ) : (
                coinList.map((coin) => {
                  const closedCount = coin.wins + coin.losses;
                  const winRate = closedCount > 0 ? (coin.wins / closedCount) * 100 : 0;
                  const pnlColor = coin.totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400';

                  return (
                    <tr key={coin.symbol} className="hover:bg-gray-800/30 transition-colors group">
                      <td className="px-6 py-4 font-bold text-white flex items-center">
                        <div className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center mr-3 text-xs text-gray-400">
                          {coin.symbol.substring(0,1)}
                        </div>
                        {coin.symbol}
                      </td>
                      <td className="px-6 py-4 text-center text-gray-300 font-mono">
                        {coin.totalTrades}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex flex-col items-center justify-center">
                           <span className={`font-bold ${winRate >= 50 ? 'text-emerald-400' : 'text-orange-400'}`}>
                             %{winRate.toFixed(1)}
                           </span>
                           <span className="text-xs text-gray-500">
                             {coin.wins}W / {coin.losses}L
                           </span>
                        </div>
                      </td>
                      <td className={`px-6 py-4 text-right font-mono font-bold ${pnlColor}`}>
                        {coin.totalPnl >= 0 ? '+' : ''}{coin.totalPnl.toFixed(2)} USDT
                      </td>
                      <td className="px-6 py-4 text-right text-gray-500 text-xs">
                        {new Date(coin.lastTradeTime).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link 
                          to={`/coin/${coin.symbol}`}
                          className="inline-flex items-center justify-center p-2 bg-gray-800 hover:bg-blue-600/20 text-gray-400 hover:text-blue-400 rounded-lg transition-all"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </Link>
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

export default CoinHistory;