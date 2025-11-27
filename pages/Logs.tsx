import React from 'react';
import { useApp } from '../context/AppContext';

const Logs: React.FC = () => {
  const { logs } = useApp();

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'ERROR': return 'text-rose-500';
      case 'WARNING': return 'text-orange-500';
      case 'SUCCESS': return 'text-emerald-500';
      default: return 'text-blue-400';
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-800 bg-gray-800/50">
        <h2 className="text-lg font-bold text-white">Sistem Logları</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-4 font-mono text-sm space-y-1">
        {logs.map((log) => (
          <div key={log.id} className="flex space-x-3 hover:bg-white/5 p-1 rounded">
            <span className="text-gray-600 select-none">{new Date(log.timestamp).toLocaleTimeString()}</span>
            <span className={`font-bold w-20 ${getLevelColor(log.level)}`}>[{log.level}]</span>
            <span className="text-gray-300 break-all">{log.message}</span>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="text-center text-gray-500 py-10">Henüz log kaydı yok.</div>
        )}
      </div>
    </div>
  );
};

export default Logs;