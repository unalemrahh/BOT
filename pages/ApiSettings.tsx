
import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Save, Shield, Server, Zap, Info, AlertTriangle, Power, Globe } from 'lucide-react';

const ApiSettings: React.FC = () => {
  const { settings, updateSettings, wsConnected, isCloudActive } = useApp();
  const [localSettings, setLocalSettings] = useState(settings);
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleSave = () => {
    updateSettings(localSettings);
    setSaveStatus('Kaydedildi!');
    setTimeout(() => setSaveStatus(''), 2000);
  };

  const toggleTrading = () => {
    const newState = !localSettings.tradingEnabled;
    setLocalSettings({ ...localSettings, tradingEnabled: newState });
    updateSettings({ ...localSettings, tradingEnabled: newState });
  };
  
  return (
    <div className="max-w-6xl mx-auto pb-12 space-y-8">
      
      <div className="flex items-center justify-between">
        <div>
           <h2 className="text-2xl font-bold text-white">Sistem Bağlantıları</h2>
           <p className="text-gray-400 text-sm mt-1">Veritabanı ve Borsa Entegrasyonu</p>
        </div>
        <div className={`flex items-center px-4 py-2 rounded-lg text-sm font-bold border ${wsConnected ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'}`}>
           <Server className="w-4 h-4 mr-2" />
           {wsConnected ? 'Public Data Bağlı' : 'Bağlantı Kesik'}
        </div>
      </div>

      {/* TRADING SWITCH */}
      <div className={`border rounded-xl p-6 transition-all duration-500 ${localSettings.tradingEnabled ? 'bg-emerald-900/20 border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.15)]' : 'bg-gray-900 border-gray-700'}`}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${localSettings.tradingEnabled ? 'bg-emerald-500 text-white animate-pulse' : 'bg-gray-800 text-gray-500'}`}>
              <Power className="w-6 h-6" />
            </div>
            <div>
              <h3 className={`font-bold ${localSettings.tradingEnabled ? 'text-emerald-400' : 'text-gray-300'}`}>
                Binance Emir İletimi
              </h3>
              <p className="text-gray-500 text-xs mt-1">
                {localSettings.tradingEnabled ? "AKTİF: Emirler borsaya iletiliyor." : "KAPALI: Sadece simülasyon."}
              </p>
            </div>
          </div>
          <button onClick={toggleTrading} className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${localSettings.tradingEnabled ? 'bg-emerald-600' : 'bg-gray-700'}`}>
            <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${localSettings.tradingEnabled ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Column: Connection Settings */}
        <div className="space-y-6">
          
          {/* Backend API Config */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="text-lg font-medium text-white mb-4 flex items-center">
               <Globe className="w-5 h-5 mr-2 text-blue-500" />
               Sunucu (Backend) Bağlantısı
            </h3>
            
            <div className={`bg-blue-900/20 border border-blue-900/50 rounded-lg p-3 mb-4 text-xs ${isCloudActive ? 'text-blue-200' : 'text-gray-400'}`}>
               {isCloudActive 
                 ? "Sistem şu an sunucu üzerinden çalışıyor. Veriler cihazlar arası senkronize."
                 : "Sunucu adresi girilmediği için tarayıcı hafızası kullanılıyor. Sekmeyi kapatırsanız veriler işlemeye devam etmez."}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">API URL (Backend Adresi)</label>
                <input 
                  type="text"
                  value={localSettings.cloudUrl}
                  onChange={(e) => setLocalSettings({...localSettings, cloudUrl: e.target.value})}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm placeholder-gray-600"
                  placeholder="https://api.myserver.com"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  <span className="text-rose-400 font-bold">DİKKAT:</span> Buraya "unalbot.netlify.app" yazmayınız. Buraya verileri işleyen Node.js/Python sunucu adresinizi girin.
                </p>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Sunucu API Key (Opsiyonel)</label>
                <input 
                  type="password"
                  value={localSettings.cloudApiKey}
                  onChange={(e) => setLocalSettings({...localSettings, cloudApiKey: e.target.value})}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
                />
              </div>
            </div>
          </div>

          {/* Binance API Config */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="text-lg font-medium text-white mb-6 flex items-center">
               <Shield className="w-5 h-5 mr-2 text-emerald-500" />
               Binance API Kimlik Bilgileri
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">API Key</label>
                <input 
                  type="password"
                  value={localSettings.apiKey}
                  onChange={(e) => setLocalSettings({...localSettings, apiKey: e.target.value})}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                  placeholder="Binance API Key"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Secret Key</label>
                <input 
                  type="password"
                  value={localSettings.secretKey}
                  onChange={(e) => setLocalSettings({...localSettings, secretKey: e.target.value})}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                  placeholder="Binance Secret Key"
                />
              </div>
            </div>
          </div>

          <button 
            onClick={handleSave}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg flex items-center justify-center transition-all"
          >
            <Save className="w-5 h-5 mr-2" />
            {saveStatus || 'Tüm Ayarları Kaydet'}
          </button>
        </div>

        {/* Right Column: Info */}
        <div className="space-y-6">
           <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
             <h3 className="text-lg font-medium text-white mb-4 flex items-center">
               <Zap className="w-5 h-5 mr-2 text-yellow-500" />
               Nasıl Çalışır?
            </h3>
            <div className="space-y-4 text-sm text-gray-300">
               <div className="p-3 bg-gray-800 rounded border border-gray-700">
                  <div className="flex items-center mb-2">
                     <Globe className="w-4 h-4 text-blue-400 mr-2" />
                     <h4 className="text-white font-bold">Netlify (Frontend)</h4>
                  </div>
                  <p className="text-gray-400 text-xs">
                    Şu an bulunduğun site. Burası sadece bir <b>Ekran</b>dır. Verileri gösterir. Tarayıcıyı kapatırsan burası durur.
                  </p>
               </div>
               
               <div className="flex justify-center">
                  <Server className="w-5 h-5 text-gray-600" />
               </div>

               <div className="p-3 bg-blue-900/20 rounded border border-blue-800/30">
                  <div className="flex items-center mb-2">
                     <Server className="w-4 h-4 text-blue-400 mr-2" />
                     <h4 className="text-blue-400 font-bold">Backend (Sunucu)</h4>
                  </div>
                  <p className="text-gray-400 text-xs">
                    Botun 7/24 çalışması, TP/SL kontrolü yapması ve verileri saklaması için bir "API Sunucusu" gerekir.
                    <br/><br/>
                    Sol taraftaki <b>API URL</b> kısmına sunucu adresini girdiğinde, bu panel otomatik olarak oraya bağlanır.
                  </p>
               </div>
            </div>
           </div>

           <div className="bg-orange-900/20 border border-orange-900/50 rounded-xl p-4 flex items-start">
              <AlertTriangle className="w-5 h-5 text-orange-500 mr-3 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-orange-400 font-bold text-sm">Önemli Uyarı</h4>
                <p className="text-orange-200/70 text-xs mt-1">
                  "unalbot.netlify.app" adresi bir sunucu değildir. Burayı API URL olarak kullanmayın. Kendi sunucunuz yoksa sistem yerel hafızada (Demo Modu) çalışmaya devam eder.
                </p>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};

export default ApiSettings;
