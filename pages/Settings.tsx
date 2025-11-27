
import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { CoinProfile } from '../types';
import { Save, AlertTriangle, Play, RefreshCw, ArrowUpCircle, ArrowDownCircle, CheckSquare, Square, Plus, Trash2, Database, Link as LinkIcon } from 'lucide-react';

const Settings: React.FC = () => {
  const { settings, updateSettings, processSignal, prices, coinProfiles, updateCoinProfile, removeCoinProfile } = useApp();
  
  // Local state for form management
  const [localSettings, setLocalSettings] = useState(settings);
  const [saveStatus, setSaveStatus] = useState('');

  // Coin Profile State
  const [cpSymbol, setCpSymbol] = useState('');
  const [cpAmount, setCpAmount] = useState('100');
  const [cpLeverage, setCpLeverage] = useState('10');

  // Simulation States
  const [simSymbol, setSimSymbol] = useState('BTCUSDT');
  const [simSide, setSimSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [simAmount, setSimAmount] = useState('100');
  const [simIsMarket, setSimIsMarket] = useState(true);
  const [simPrice, setSimPrice] = useState('');
  const [simTp, setSimTp] = useState('');
  const [simSl, setSimSl] = useState('');

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  // Update simulation price input for visual feedback only
  useEffect(() => {
    if (!simIsMarket && prices[simSymbol] && !simPrice) {
      setSimPrice(prices[simSymbol].toString());
    }
  }, [simSymbol, prices]);

  const handleSave = () => {
    updateSettings(localSettings);
    setSaveStatus('Kaydedildi!');
    setTimeout(() => setSaveStatus(''), 2000);
  };

  const handleAddProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpSymbol) return;
    
    updateCoinProfile(cpSymbol.toUpperCase(), {
      symbol: cpSymbol.toUpperCase(),
      amount: parseFloat(cpAmount),
      leverage: parseFloat(cpLeverage),
      mode: 'CROSS'
    });
    
    setCpSymbol('');
    setCpAmount('100');
    setCpLeverage('10');
  };

  const generateJson = () => {
    const payload = {
      symbol: simSymbol,
      side: simSide,
      // If Market is selected, send 0. Logic in AppContext handles 0 as "Use Current Market Price"
      entry: simIsMarket ? 0 : Number(simPrice),
      amount: Number(simAmount),
      tp: simTp ? Number(simTp) : null,
      sl: simSl ? Number(simSl) : null
    };
    return JSON.stringify(payload, null, 2);
  };

  const handleTestSignal = () => {
    const json = generateJson();
    processSignal(json);
  };

  // Calculate Dynamic Webhook URL
  const getWebhookUrl = () => {
    if (!settings.cloudUrl || settings.cloudUrl.length < 5) {
      return "⚠️ Webhook kullanmak için 'API Bağlantısı' sayfasından sunucu adresi girin.";
    }
    // Remove trailing slash if exists
    const baseUrl = settings.cloudUrl.replace(/\/$/, '');
    return `${baseUrl}/webhook/v1/receive`;
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-24">
      <h2 className="text-2xl font-bold text-white">Genel Ayarlar & Simülasyon</h2>

      {/* Coin Specific Settings */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <div className="flex items-center mb-6">
          <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center text-purple-400 mr-4">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-white">Coin Bazlı Ayarlar</h3>
            <p className="text-sm text-gray-500">Belirli coinler için özel miktar ve kaldıraç tanımlayın</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
           {/* Add Form */}
           <div className="lg:col-span-1 bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <h4 className="text-white font-bold mb-4 text-sm">Yeni Profil Ekle / Güncelle</h4>
              <form onSubmit={handleAddProfile} className="space-y-3">
                <div>
                   <label className="text-xs text-gray-400">Coin Symbol (örn. BTCUSDT)</label>
                   <input 
                     required
                     type="text" 
                     value={cpSymbol}
                     onChange={e => setCpSymbol(e.target.value.toUpperCase())}
                     className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white uppercase text-sm"
                     placeholder="BTCUSDT"
                   />
                </div>
                <div>
                   <label className="text-xs text-gray-400">İşlem Miktarı (USDT)</label>
                   <input 
                     required
                     type="number" 
                     value={cpAmount}
                     onChange={e => setCpAmount(e.target.value)}
                     className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white text-sm"
                   />
                </div>
                <div>
                   <label className="text-xs text-gray-400">Kaldıraç (x)</label>
                   <input 
                     required
                     type="number" 
                     value={cpLeverage}
                     onChange={e => setCpLeverage(e.target.value)}
                     className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white text-sm"
                   />
                </div>
                <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded text-sm font-bold flex items-center justify-center">
                   <Plus className="w-4 h-4 mr-2" />
                   Kaydet
                </button>
              </form>
           </div>

           {/* List */}
           <div className="lg:col-span-2 bg-gray-800/30 rounded-lg border border-gray-700 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-700 bg-gray-800/50 flex justify-between items-center">
                 <span className="text-sm font-bold text-gray-300">Kayıtlı Profiller</span>
                 <span className="text-xs text-gray-500">{Object.keys(coinProfiles).length} Adet</span>
              </div>
              <div className="max-h-64 overflow-y-auto p-0">
                 {Object.keys(coinProfiles).length === 0 ? (
                    <div className="p-6 text-center text-gray-500 text-sm">Henüz özel ayar eklenmemiş. Varsayılan ayarlar kullanılır.</div>
                 ) : (
                   <table className="w-full text-sm text-left">
                      <thead className="text-xs text-gray-500 uppercase bg-gray-800/50">
                         <tr>
                            <th className="px-4 py-2">Coin</th>
                            <th className="px-4 py-2">Miktar</th>
                            <th className="px-4 py-2">Kaldıraç</th>
                            <th className="px-4 py-2 text-right">İşlem</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700">
                         {Object.values(coinProfiles).map((profile: CoinProfile) => (
                            <tr key={profile.symbol} className="hover:bg-gray-700/50">
                               <td className="px-4 py-2 font-bold text-white">{profile.symbol}</td>
                               <td className="px-4 py-2 text-gray-300">{profile.amount} USDT</td>
                               <td className="px-4 py-2 text-orange-400">x{profile.leverage}</td>
                               <td className="px-4 py-2 text-right">
                                  <button 
                                    onClick={() => removeCoinProfile(profile.symbol)}
                                    className="text-rose-500 hover:text-rose-400 p-1"
                                    title="Sil"
                                  >
                                     <Trash2 className="w-4 h-4" />
                                  </button>
                               </td>
                            </tr>
                         ))}
                      </tbody>
                   </table>
                 )}
              </div>
           </div>
        </div>
      </section>

      {/* Risk Management */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
         <div className="flex items-center mb-6">
          <div className="w-10 h-10 bg-orange-500/10 rounded-lg flex items-center justify-center text-orange-400 mr-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-white">Risk & Genel Ayarlar</h3>
            <p className="text-sm text-gray-500">Günlük limitler ve varsayılan değerler</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Günlük Zarar Limiti (USDT)</label>
            <input 
              type="number"
              value={localSettings.dailyLossLimit}
              onChange={(e) => setLocalSettings({...localSettings, dailyLossLimit: Number(e.target.value)})}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white"
            />
          </div>
          <div>
             <label className="block text-sm font-medium text-gray-400 mb-1">Günlük Max İşlem Sayısı</label>
             <input 
               type="number"
               value={localSettings.dailyTradeLimit}
               onChange={(e) => setLocalSettings({...localSettings, dailyTradeLimit: Number(e.target.value)})}
               className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white"
             />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Varsayılan Miktar (USDT)</label>
            <input 
               type="number"
               value={localSettings.defaultAmount}
               onChange={(e) => setLocalSettings({...localSettings, defaultAmount: Number(e.target.value)})}
               className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white"
             />
             <p className="text-xs text-gray-500 mt-1">Coin profili yoksa bu miktar kullanılır.</p>
          </div>
           <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Varsayılan Kaldıraç</label>
            <input 
               type="number"
               value={localSettings.defaultLeverage}
               onChange={(e) => setLocalSettings({...localSettings, defaultLeverage: Number(e.target.value)})}
               className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white"
             />
          </div>
        </div>
      </section>

      {/* TradingView Webhook Config & Simulation */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <div className="flex items-center mb-6">
          <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-400 mr-4">
            <RefreshCw className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-white">Webhook & Simülasyon</h3>
            <p className="text-sm text-gray-500">Sinyal entegrasyonu ve test işlemleri</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Webhook URL - DYNAMIC */}
          <div className="bg-gray-800/30 p-4 rounded-xl border border-gray-700">
            <label className="block text-sm font-medium text-gray-400 mb-2 flex items-center">
              <LinkIcon className="w-4 h-4 mr-2 text-emerald-500" />
              Sizin Webhook Adresiniz (Otomatik Oluşturulur)
            </label>
            <div className="flex flex-col space-y-2">
              <div className="flex">
                <input 
                  readOnly 
                  value={getWebhookUrl()} 
                  className={`flex-1 bg-gray-800 border border-gray-700 rounded-l-lg px-4 py-3 font-mono text-sm select-all ${!settings.cloudUrl ? 'text-rose-400 italic' : 'text-emerald-300'}`}
                />
                <button 
                   disabled={!settings.cloudUrl}
                   onClick={() => { navigator.clipboard.writeText(getWebhookUrl()); }}
                   className="bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2 rounded-r-lg text-sm border border-l-0 border-gray-700 font-medium"
                >
                  Kopyala
                </button>
              </div>
              <p className="text-xs text-gray-500">
                Bu adresi TradingView alarm mesajınızdaki Webhook URL kısmına yapıştırın.
                <br/>
                Adres "API Bağlantısı" sayfasındaki Sunucu URL'sine göre üretilir.
              </p>
            </div>
          </div>

          {/* Advanced Simulation Form */}
          <div className="bg-gray-800/30 border border-gray-800 rounded-xl p-4">
            <h4 className="text-white text-sm font-bold mb-4 flex items-center">
              <Play className="w-4 h-4 mr-2 text-emerald-500" />
              Sinyal Test Simülatörü
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              {/* Left Side: Form Controls */}
              <div className="space-y-3">
                 <div>
                    <label className="text-xs text-gray-500 block mb-1">Coin Symbol</label>
                    <input 
                      type="text" 
                      value={simSymbol}
                      onChange={e => setSimSymbol(e.target.value.toUpperCase())}
                      className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm uppercase"
                    />
                 </div>
                 
                 <div className="grid grid-cols-2 gap-2">
                    <button 
                      onClick={() => setSimSide('LONG')}
                      className={`flex items-center justify-center py-2 rounded text-sm font-bold transition-colors ${simSide === 'LONG' ? 'bg-emerald-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                      <ArrowUpCircle className="w-4 h-4 mr-1" /> LONG
                    </button>
                    <button 
                      onClick={() => setSimSide('SHORT')}
                      className={`flex items-center justify-center py-2 rounded text-sm font-bold transition-colors ${simSide === 'SHORT' ? 'bg-rose-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                      <ArrowDownCircle className="w-4 h-4 mr-1" /> SHORT
                    </button>
                 </div>

                 <div className="grid grid-cols-2 gap-2">
                   <div>
                      <label className="text-xs text-gray-500 block mb-1">Tutar (USDT)</label>
                      <input 
                        type="number" 
                        value={simAmount}
                        onChange={e => setSimAmount(e.target.value)}
                        className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
                      />
                   </div>
                    <div>
                      <label className="text-xs text-gray-500 block mb-1">Giriş Fiyatı</label>
                      <div className="relative">
                        <input 
                          type="number" 
                          disabled={simIsMarket}
                          value={simIsMarket ? '' : simPrice}
                          onChange={e => setSimPrice(e.target.value)}
                          placeholder={simIsMarket ? "Market Fiyatı" : "Fiyat girin"}
                          className={`w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm ${simIsMarket ? 'placeholder-gray-400 italic' : ''}`}
                        />
                        <button 
                          onClick={() => setSimIsMarket(!simIsMarket)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-xs flex items-center text-blue-400 hover:text-blue-300"
                        >
                          {simIsMarket ? <CheckSquare className="w-4 h-4 mr-1"/> : <Square className="w-4 h-4 mr-1"/>}
                          Market
                        </button>
                      </div>
                   </div>
                 </div>

                 <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-gray-500 block mb-1">Take Profit</label>
                      <input 
                        type="number" 
                        value={simTp}
                        onChange={e => setSimTp(e.target.value)}
                        placeholder="Opsiyonel"
                        className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
                      />
                   </div>
                    <div>
                      <label className="text-xs text-gray-500 block mb-1">Stop Loss</label>
                      <input 
                        type="number" 
                        value={simSl}
                        onChange={e => setSimSl(e.target.value)}
                        placeholder="Opsiyonel"
                        className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
                      />
                   </div>
                 </div>
              </div>

              {/* Right Side: JSON Preview */}
              <div className="flex flex-col h-full">
                <label className="text-xs text-gray-500 block mb-1">Oluşturulan JSON Önizleme</label>
                <div className="flex-1 bg-gray-950 border border-gray-800 rounded-lg p-3 overflow-hidden">
                  <pre className="text-xs text-emerald-400 font-mono whitespace-pre-wrap h-full overflow-auto">
                    {generateJson()}
                  </pre>
                </div>
                <button 
                  onClick={handleTestSignal}
                  className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-bold transition-colors flex items-center justify-center"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Simüle Et ve İşlem Aç
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Static Save Button */}
      <div className="mt-8 pt-6 border-t border-gray-800 flex justify-end sticky bottom-0 bg-gray-950 py-4 z-10">
        <button 
          onClick={handleSave}
          className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg flex items-center justify-center transition-all"
        >
          <Save className="w-5 h-5 mr-2" />
          {saveStatus || 'Ayarları Kaydet'}
        </button>
      </div>
    </div>
  );
};

export default Settings;
