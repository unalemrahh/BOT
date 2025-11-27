import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Activity, Settings, List, BarChart2, Zap, LogOut, FileText, ChevronLeft, ChevronRight, X, Coins, Network } from 'lucide-react';
import { useApp } from '../context/AppContext';

const Sidebar: React.FC = () => {
  const { pathname } = useLocation();
  const { logout, isSidebarOpen, toggleSidebar } = useApp();

  const navItems = [
    { path: '/', label: 'Ana Panel', icon: LayoutDashboard },
    { path: '/trades', label: 'Tüm İşlemler', icon: List },
    { path: '/signals', label: 'Sinyaller', icon: Activity },
    { path: '/stats', label: 'İstatistikler', icon: BarChart2 },
    { path: '/coins', label: 'Coin Analizi', icon: Coins },
    { path: '/api-settings', label: 'API Bağlantısı', icon: Network },
    { path: '/logs', label: 'Loglar', icon: FileText },
    { path: '/settings', label: 'Ayarlar', icon: Settings },
  ];

  // Mobile: Sidebar is fixed overlay with backdrop.
  // Desktop: Sidebar is fixed left, pushes content.
  
  return (
    <>
      {/* Mobile Overlay Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/70 z-40 md:hidden transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={toggleSidebar}
      />

      <div 
        className={`
          fixed top-0 left-0 h-screen bg-gray-900 border-r border-gray-800 flex flex-col z-50 transition-all duration-300
          ${isSidebarOpen ? 'w-64 translate-x-0' : '-translate-x-full md:translate-x-0 md:w-20'}
        `}
      >
        <div className={`h-16 flex items-center border-b border-gray-800 relative ${isSidebarOpen ? 'px-6' : 'px-6 md:justify-center md:px-0'}`}>
          <img 
            src="./logo.png" 
            alt="Logo" 
            className={`w-8 h-8 rounded-full object-cover border-2 border-emerald-500/50 ${isSidebarOpen ? 'mr-3' : ''}`}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextElementSibling?.classList.remove('hidden');
            }}
          />
          <Zap className={`w-6 h-6 text-emerald-500 hidden ${isSidebarOpen ? 'mr-2' : ''}`} />

          {isSidebarOpen && (
            <h1 className="text-xl font-bold text-white tracking-wider transition-opacity duration-200">UNALBOT</h1>
          )}
          
          {/* Close Button (Mobile) */}
           <button 
            onClick={toggleSidebar}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 md:hidden"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Collapse Button (Desktop) */}
          <button 
            onClick={toggleSidebar}
            className="absolute -right-3 top-1/2 -translate-y-1/2 bg-gray-800 border border-gray-700 rounded-full p-1 text-gray-400 hover:text-white transition-colors z-50 hidden md:flex"
          >
            {isSidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto overflow-x-hidden">
          {navItems.map((item) => {
            const isActive = pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => { if(window.innerWidth < 768) toggleSidebar(); }}
                title={!isSidebarOpen ? item.label : ''}
                className={`flex items-center px-3 py-3 rounded-lg transition-colors duration-200 whitespace-nowrap ${
                  isActive 
                    ? 'bg-gray-800 text-emerald-400' 
                    : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                } ${!isSidebarOpen ? 'md:justify-center' : ''}`}
              >
                <Icon className={`w-5 h-5 min-w-[1.25rem] ${isSidebarOpen ? 'mr-3' : 'md:mr-0'}`} />
                {isSidebarOpen && <span className="font-medium transition-opacity duration-200">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <button 
            onClick={logout}
            title={!isSidebarOpen ? 'Çıkış Yap' : ''}
            className={`flex items-center w-full px-4 py-2 text-sm text-rose-400 bg-rose-400/10 hover:bg-rose-400/20 rounded-lg transition-colors whitespace-nowrap ${!isSidebarOpen ? 'md:justify-center md:px-0' : ''}`}
          >
            <LogOut className={`w-4 h-4 min-w-[1rem] ${isSidebarOpen ? 'mr-2' : 'md:mr-0'}`} />
            {isSidebarOpen && <span>Çıkış Yap</span>}
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;