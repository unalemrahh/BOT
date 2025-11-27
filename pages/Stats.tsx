import React from 'react';
import { useApp } from '../context/AppContext';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Target, ShieldAlert, ListChecks } from 'lucide-react';

const Stats: React.FC = () => {
  const { trades } = useApp();

  const closedTrades = trades.filter(t => t.status === 'CLOSED');
  const winningTrades = closedTrades.filter(t => (t.finalPnl || 0) > 0);
  const losingTrades = closedTrades.filter(t => (t.finalPnl || 0) <= 0);

  const winRate = closedTrades.length > 0 ? (winningTrades.length / closedTrades.length) * 100 : 0;
  const totalProfit = winningTrades.reduce((acc, t) => acc + (t.finalPnl || 0), 0);
  const totalLoss = losingTrades.reduce((acc, t) => acc + (t.finalPnl || 0), 0);

  // TP / SL Counts
  const tpCount = closedTrades.filter(t => t.closeReason === 'TP').length;
  const slCount = closedTrades.filter(t => t.closeReason === 'SL').length;

  // Data for Pie Chart (Win vs Loss)
  const pieData = [
    { name: 'Kazanç', value: winningTrades.length },
    { name: 'Kayıp', value: losingTrades.length },
  ];
  const COLORS = ['#10b981', '#f43f5e'];

  // Data for Reason Chart
  const reasonCounts = closedTrades.reduce((acc: any, t) => {
    const reason = t.closeReason || 'UNKNOWN';
    acc[reason] = (acc[reason] || 0) + 1;
    return acc;
  }, {});
  const barData = Object.keys(reasonCounts).map(key => ({
    name: key,
    count: reasonCounts[key]
  }));

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Performans Analizi</h2>

      {/* Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800">
          <div className="text-gray-500 text-sm">Başarı Oranı</div>
          <div className="text-3xl font-bold text-white mt-2">{winRate.toFixed(1)}%</div>
        </div>
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800">
          <div className="text-gray-500 text-sm">Toplam İşlem</div>
          <div className="text-3xl font-bold text-white mt-2">{closedTrades.length}</div>
        </div>
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800">
          <div className="text-gray-500 text-sm">Toplam Kazanç</div>
          <div className="text-3xl font-bold text-emerald-400 mt-2">+{totalProfit.toFixed(2)}</div>
        </div>
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800">
          <div className="text-gray-500 text-sm">Toplam Kayıp</div>
          <div className="text-3xl font-bold text-rose-400 mt-2">{totalLoss.toFixed(2)}</div>
        </div>
      </div>

      {/* TP / SL Breakdown Card */}
      <div className="bg-gray-900 p-6 rounded-xl border border-gray-800">
        <h3 className="text-lg font-medium text-white mb-6">İşlem Kapanış Detayları</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Total Closed */}
          <div className="flex items-center p-4 bg-gray-800/30 rounded-xl border border-gray-800/50">
            <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 mr-4">
              <ListChecks className="w-6 h-6" />
            </div>
            <div>
              <div className="text-gray-400 text-xs uppercase font-bold tracking-wider">Kapanan İşlemler</div>
              <div className="text-2xl font-bold text-white">{closedTrades.length}</div>
              <div className="text-xs text-gray-500 mt-1">Tamamlanan döngü</div>
            </div>
          </div>

          {/* TP Count */}
          <div className="flex items-center p-4 bg-gray-800/30 rounded-xl border border-gray-800/50">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400 mr-4">
              <Target className="w-6 h-6" />
            </div>
            <div>
              <div className="text-gray-400 text-xs uppercase font-bold tracking-wider">Take Profit (TP)</div>
              <div className="text-2xl font-bold text-emerald-400">{tpCount}</div>
              <div className="text-xs text-gray-500 mt-1">
                {closedTrades.length > 0 ? ((tpCount / closedTrades.length) * 100).toFixed(1) : 0}% Oran
              </div>
            </div>
          </div>

          {/* SL Count */}
          <div className="flex items-center p-4 bg-gray-800/30 rounded-xl border border-gray-800/50">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-400 mr-4">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="text-gray-400 text-xs uppercase font-bold tracking-wider">Stop Loss (SL)</div>
              <div className="text-2xl font-bold text-rose-400">{slCount}</div>
              <div className="text-xs text-gray-500 mt-1">
                 {closedTrades.length > 0 ? ((slCount / closedTrades.length) * 100).toFixed(1) : 0}% Oran
              </div>
            </div>
          </div>

        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Win/Loss Ratio */}
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800 min-h-[300px]">
          <h3 className="text-lg font-medium text-white mb-4">Kazanma / Kaybetme Dağılımı</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#fff' }} />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Close Reason Distribution */}
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800 min-h-[300px]">
          <h3 className="text-lg font-medium text-white mb-4">Kapanış Sebepleri</h3>
          <div className="h-64">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart data={barData}>
                 <XAxis dataKey="name" stroke="#9ca3af" />
                 <YAxis stroke="#9ca3af" allowDecimals={false}/>
                 <Tooltip cursor={{fill: '#374151'}} contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#fff' }} />
                 <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
               </BarChart>
             </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Stats;