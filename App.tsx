import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Trades from './pages/Trades';
import Signals from './pages/Signals';
import Stats from './pages/Stats';
import Settings from './pages/Settings';
import ApiSettings from './pages/ApiSettings';
import Logs from './pages/Logs';
import CoinDetail from './pages/CoinDetail';
import CoinHistory from './pages/CoinHistory';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoggedIn, isSidebarOpen } = useApp();
  if (!isLoggedIn) return <Navigate to="/login" />;
  return (
    <div className="h-screen w-full bg-gray-950 flex overflow-hidden">
      <Sidebar />
      
      {/* Main Content Area */}
      {/* On Mobile: ml-0 because sidebar is overlay. On Desktop: ml-64 or ml-20 depending on state */}
      <div 
        className={`flex-1 flex flex-col transition-all duration-300 w-full ml-0 ${isSidebarOpen ? 'md:ml-64' : 'md:ml-20'}`}
      >
        <Header />
        
        {/* Scrollable Main Content */}
        <main className="flex-1 p-4 md:p-8 mt-16 overflow-y-auto scroll-smooth">
          {children}
        </main>
      </div>
    </div>
  );
};

const AppRoutes = () => {
  const { isLoggedIn } = useApp();

  return (
    <Routes>
      <Route path="/login" element={isLoggedIn ? <Navigate to="/" /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/trades" element={<ProtectedRoute><Trades /></ProtectedRoute>} />
      <Route path="/signals" element={<ProtectedRoute><Signals /></ProtectedRoute>} />
      <Route path="/stats" element={<ProtectedRoute><Stats /></ProtectedRoute>} />
      <Route path="/coins" element={<ProtectedRoute><CoinHistory /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      <Route path="/api-settings" element={<ProtectedRoute><ApiSettings /></ProtectedRoute>} />
      <Route path="/logs" element={<ProtectedRoute><Logs /></ProtectedRoute>} />
      <Route path="/coin/:symbol" element={<ProtectedRoute><CoinDetail /></ProtectedRoute>} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AppProvider>
  );
};

export default App;