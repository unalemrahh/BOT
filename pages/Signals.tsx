import React from 'react';
import { useApp } from '../context/AppContext';
import { Clock, Terminal } from 'lucide-react';

const Signals: React.FC = () => {
  const { signals } = useApp();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Gelen Sinyaller</h2>
        <span className="bg-gray-800 text-gray-400 px-3 py-1 rounded-full text-xs">Toplam: {signals.length}</span>
      </div>

      <div className="grid gap-4">
        {signals.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-gray-900/50 rounded-xl border border-gray-800 border-dashed">
            Henüz sinyal gelmedi. Ayarlar sayfasından test sinyali gönderebilirsiniz.
          </div>
        ) : (
          signals.map((signal) => (
            <div key={signal.id} className="bg-gray-900 border border-gray-800 rounded-xl p-4 hover:border-gray-700 transition-colors relative overflow-hidden group">
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${signal.side === 'LONG' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
              <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 ml-2">
                
                <div className="flex items-center space-x-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg ${signal.side === 'LONG' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                    {signal.symbol.substring(0, 1)}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-bold text-white text-lg">{signal.symbol}</h3>
                      <span className={`px-2 py-0.5 text-xs font-bold rounded ${signal.side === 'LONG' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                        {signal.side}
                      </span>
                    </div>
                    <div className="flex items-center text-gray-500 text-xs mt-1">
                      <Clock className="w-3 h-3 mr-1" />
                      {new Date(signal.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6 text-sm font-mono">
                  <div>
                    <span className="text-gray-500 text-xs block">Sinyal Entry</span>
                    <span className="text-gray-300">{signal.entry}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 text-xs block">TP</span>
                    <span className="text-emerald-400">{signal.tp}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 text-xs block">SL</span>
                    <span className="text-rose-400">{signal.sl}</span>
                  </div>
                </div>

                <div className="hidden md:block">
                  <button onClick={() => alert(JSON.stringify(JSON.parse(signal.raw), null, 2))} className="text-gray-600 hover:text-gray-400">
                    <Terminal className="w-5 h-5" />
                  </button>
                </div>

              </div>
              
              <div className="mt-3 pt-3 border-t border-gray-800/50 text-xs text-gray-600 font-mono truncate">
                RAW: {signal.raw}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Signals;