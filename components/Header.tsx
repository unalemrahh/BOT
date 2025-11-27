
import React from 'react';
import { useApp } from '../context/AppContext';
import { Wifi, WifiOff, Menu, Cloud, Monitor } from 'lucide-react';

const Header: React.FC = () => {
  const { wsConnected, dailyStats, isSidebarOpen, toggleSidebar, lastCloudSync, isCloudActive } = useApp();

  return (
    <header 
      className={`h-16 bg-gray-900/80 backdrop-blur-md border-b border-gray-800 fixed top-0 right-0 z-30 px-4 md:px-8 flex items-center justify-between transition-all duration-300`}
      style={{ left: 0 }}
    >
      <div className={`hidden md:block absolute inset-y-0 left-0 bg-gray-900/0 transition-all duration-300 ${isSidebarOpen ? 'w-64' : 'w-20'}`}></div>
      
      <div className={`flex items-center w-full justify-between h-full z-10 transition-all duration-300 ${isSidebarOpen ? 'md:pl-64' : 'md:pl-20'}`}>
        
        <div className="flex items-center space-x-4">
           <button 
            onClick={toggleSidebar}
            className="md:hidden text-gray-400 hover:text-white focus:outline-none p-1 mr-2"
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="flex items-center text-sm">
            <div className="text-gray-400">
              Günlük P&L: <span className={`font-mono font-bold ${dailyStats.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {dailyStats.pnl > 0 ? '+' : ''}{dailyStats.pnl.toFixed(2)} USDT
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 md:space-x-4">
          
          {/* Cloud/Local Indicator */}
          <div className={`flex items-center px-3 py-1 rounded-full text-xs font-medium border ${isCloudActive ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-gray-700/30 border-gray-600 text-gray-400'}`}>
             {isCloudActive ? (
               <>
                 <Cloud className="w-3 h-3 mr-2" />
                 <span className="hidden md:inline">Cloud Bağlı {lastCloudSync ? '(Aktif)' : '(Bekliyor)'}</span>
                 <span className="md:hidden">Cloud</span>
               </>
             ) : (
               <>
                 <Monitor className="w-3 h-3 mr-2" />
                 <span className="hidden md:inline">Yerel (Offline)</span>
                 <span className="md:hidden">Local</span>
               </>
             )}
          </div>

          <div className={`flex items-center px-3 py-1 rounded-full text-xs font-medium ${wsConnected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
            {wsConnected ? <Wifi className="w-3 h-3 mr-2" /> : <WifiOff className="w-3 h-3 mr-2" />}
            <span className="hidden md:inline">{wsConnected ? 'Binance' : 'Disconnected'}</span>
          </div>
        </div>

      </div>
    </header>
  );
};

export default Header;
