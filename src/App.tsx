import { useState, useEffect } from 'react';
import * as Lucide from 'lucide-react';
import { 
  DeviceType, 
  LauncherSettings, 
  OpenWindow, 
  SystemApp, 
  IconRadiusType, 
  LayoutDensityType, 
  IconSizeType, 
  DockPositionType 
} from './types';
import { DeviceSimulator } from './components/DeviceSimulator';
import { SettingsPanel } from './components/SettingsPanel';

// Default list of pre-installed apps
const INITIAL_SYSTEM_APPS: SystemApp[] = [
  {
    id: 'terminal',
    name: 'Consola Terminal',
    icon: 'Terminal',
    color: 'bg-gradient-to-tr from-zinc-850 via-zinc-900 to-stone-900',
    isNative: true,
    nativeId: 'terminal',
    category: 'system'
  },
  {
    id: 'notes',
    name: 'Bloc de Notas',
    icon: 'FileText',
    color: 'bg-gradient-to-tr from-amber-500 to-orange-650',
    isNative: true,
    nativeId: 'notes',
    category: 'productivity'
  },
  {
    id: 'music',
    name: 'Sonic Player',
    icon: 'Music',
    color: 'bg-gradient-to-tr from-purple-600 to-pink-600',
    isNative: true,
    nativeId: 'music',
    category: 'entertainment'
  },
  {
    id: 'weather',
    name: 'Previsión Clima',
    icon: 'CloudSun',
    color: 'bg-gradient-to-tr from-cyan-400 via-sky-500 to-indigo-600',
    isNative: true,
    nativeId: 'weather',
    category: 'utilities'
  },
  {
    id: 'caox',
    name: 'Caox AI Chat',
    icon: 'MessageSquareText',
    color: 'bg-gradient-to-tr from-indigo-500 via-fuchsia-600 to-pink-500',
    isNative: true,
    nativeId: 'caox',
    category: 'productivity'
  },
  {
    id: 'calculator',
    name: 'Calculadora',
    icon: 'Percent',
    color: 'bg-gradient-to-tr from-teal-400 to-emerald-600',
    isNative: true,
    nativeId: 'calculator',
    category: 'utilities'
  },
  {
    id: 'paint',
    name: 'Dibujo AuraPaint',
    icon: 'Palette',
    color: 'bg-gradient-to-tr from-red-500 via-rose-500 to-coral-600',
    isNative: true,
    nativeId: 'paint',
    category: 'productivity'
  },
  {
    id: 'settings',
    name: 'Efectos & Temas',
    icon: 'Sliders',
    color: 'bg-gradient-to-tr from-slate-600 via-slate-700 to-zinc-800',
    isNative: true,
    nativeId: 'settings',
    category: 'system'
  }
];

// Initial preloaded external quick launcher shortcuts
const INITIAL_WEB_SHORTCUTS: SystemApp[] = [
  {
    id: 'web-wikipedia',
    name: 'Wikipedia',
    icon: 'Globe',
    color: 'bg-gradient-to-tr from-slate-200 via-slate-300 to-zinc-400 text-slate-800',
    isNative: false,
    url: 'https://es.wikipedia.org',
    category: 'web'
  },
  {
    id: 'web-youtube',
    name: 'YouTube',
    icon: 'Video',
    color: 'bg-gradient-to-tr from-red-650 to-red-800',
    isNative: false,
    url: 'https://www.youtube.com',
    category: 'web'
  },
  {
    id: 'web-google',
    name: 'Google',
    icon: 'Search',
    color: 'bg-gradient-to-tr from-blue-550 via-yellow-550 to-emerald-555',
    isNative: false,
    url: 'https://www.google.com',
    category: 'web'
  }
];

const DEFAULT_SETTINGS: LauncherSettings = {
  deviceType: 'pc',
  wallpaper: 'cosmic',
  blurLevel: 10,
  opacityLevel: 75,
  accentColor: 'violet',
  iconRadius: 'xl',
  layoutDensity: 'comfortable',
  hideLabels: false,
  iconSize: 'md',
  dockPosition: 'bottom',
  enableSound: true,
  notchToggle: true,
  showDesktopWidgets: true
};

export default function App() {
  const [settings, setSettings] = useState<LauncherSettings>(DEFAULT_SETTINGS);
  const [appsList, setAppsList] = useState<SystemApp[]>([]);
  
  // State for Windows Manager on Desktop / Mobile layers
  const [openWindows, setOpenWindows] = useState<OpenWindow[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  
  // Tab selector for Left control cabinet
  const [activeTab, setActiveTab] = useState<'settings' | 'info' | 'apps'>('settings');

  // Load state from localStorage on Mount
  useEffect(() => {
    // 1. Settings load
    const savedSettings = localStorage.getItem('aura_launcher_settings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }

    // 2. Apps and short-cuts load
    const savedCustomApps = localStorage.getItem('aura_custom_apps');
    let customList: SystemApp[] = [];
    if (savedCustomApps) {
      customList = JSON.parse(savedCustomApps);
    }
    setAppsList([...INITIAL_SYSTEM_APPS, ...INITIAL_WEB_SHORTCUTS, ...customList]);
  }, []);

  const updateSettings = (newSettings: Partial<LauncherSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      localStorage.setItem('aura_launcher_settings', JSON.stringify(updated));
      return updated;
    });
  };

  const handleTriggerDesktopMode = () => {
    updateSettings({ deviceType: 'pc' });

    const caoxApp = appsList.find(a => a.id === 'caox' || a.nativeId === 'caox');
    const weatherApp = appsList.find(a => a.id === 'weather' || a.nativeId === 'weather');

    setOpenWindows(prev => {
      const updatedWindows = [...prev];

      const openAppInWindows = (app: SystemApp, x: number, y: number, width: number, height: number) => {
        const existingIdx = updatedWindows.findIndex(w => w.id === app.id);
        if (existingIdx !== -1) {
          updatedWindows[existingIdx] = {
            ...updatedWindows[existingIdx],
            isMinimized: false,
          };
        } else {
          const maxZ = updatedWindows.length > 0 ? Math.max(...updatedWindows.map(w => w.zIndex)) + 1 : 10;
          updatedWindows.push({
            id: app.id,
            title: app.name,
            x,
            y,
            width,
            height,
            isMaximized: false,
            isMinimized: false,
            zIndex: maxZ
          });
        }
      };

      if (caoxApp) {
        openAppInWindows(caoxApp, 20, 40, 360, 350);
      }
      if (weatherApp) {
        openAppInWindows(weatherApp, 400, 60, 360, 340);
      }

      return updatedWindows;
    });

    if (caoxApp) {
      setActiveWindowId(caoxApp.id);
    }
  };

  // Shortcut creators helper
  const handleAddCustomApp = (newApp: Omit<SystemApp, 'id'>) => {
    const formatted: SystemApp = {
      ...newApp,
      id: `custom-app-${Date.now()}`
    };

    // Save in separate local list to preserve native templates
    const savedCustomApps = localStorage.getItem('aura_custom_apps');
    let list: SystemApp[] = [];
    if (savedCustomApps) {
      list = JSON.parse(savedCustomApps);
    }
    const updatedCustoms = [...list, formatted];
    localStorage.setItem('aura_custom_apps', JSON.stringify(updatedCustoms));

    setAppsList([...INITIAL_SYSTEM_APPS, ...INITIAL_WEB_SHORTCUTS, ...updatedCustoms]);
  };

  const handleRemoveCustomApp = (id: string) => {
    const savedCustomApps = localStorage.getItem('aura_custom_apps');
    if (savedCustomApps) {
      const list: SystemApp[] = JSON.parse(savedCustomApps);
      const filtered = list.filter(app => app.id !== id);
      localStorage.setItem('aura_custom_apps', JSON.stringify(filtered));
      setAppsList([...INITIAL_SYSTEM_APPS, ...INITIAL_WEB_SHORTCUTS, ...filtered]);
    }
    
    // Auto terminate active windows pointing to deleted shortcut
    setOpenWindows(prev => prev.filter(w => w.id !== id));
    if (activeWindowId === id) {
      setActiveWindowId(null);
    }
  };

  const clearAllSettingsToDefault = () => {
    localStorage.removeItem('aura_launcher_settings');
    localStorage.removeItem('aura_custom_apps');
    localStorage.removeItem('aura_notes');
    setSettings(DEFAULT_SETTINGS);
    setAppsList([...INITIAL_SYSTEM_APPS, ...INITIAL_WEB_SHORTCUTS]);
    setOpenWindows([]);
    setActiveWindowId(null);
  };

  const getAccentTagColor = () => {
    switch (settings.accentColor) {
      case 'amber': return 'bg-amber-500 text-amber-950 border-amber-400/20';
      case 'sky': return 'bg-sky-400 text-sky-950 border-sky-400/20';
      case 'emerald': return 'bg-emerald-500 text-emerald-950 border-emerald-400/20';
      case 'rose': return 'bg-rose-500 text-rose-950 border-rose-400/20';
      case 'purple': return 'bg-purple-500 text-purple-950 border-purple-400/20';
      case 'fuchsia': return 'bg-fuchsia-500 text-fuchsia-950 border-fuchsia-400/20';
      default: return 'bg-violet-600 text-violet-50 border-violet-400/20';
    }
  };

  return (
    <div className="min-h-screen frosted-glass-bg text-slate-100 flex flex-col md:flex-row font-sans gap-2 p-1.5 md:p-3 overflow-x-hidden antialiased">
      {/* =========================================================================
         LEFT COLUMN - MASTER CONTROL COCKPIT
         ========================================================================= */}
      <aside className="w-full md:w-80 shrink-0 bg-white/10 rounded-3xl border border-white/20 flex flex-col shadow-2xl backdrop-blur-xl shrink-0 p-4 space-y-4 max-h-[100vh] overflow-y-auto scrollbar-none">
        
        {/* Cockpit Header Branding */}
        <div className="flex items-center space-x-3 pb-2 border-b border-white/10 select-none text-left">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center text-white font-extrabold shadow-lg shadow-purple-650/40">
            <Lucide.Cpu size={20} className="animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-black tracking-widest uppercase text-pink-300 block leading-none">Aura Sandbox</span>
            <h1 className="text-sm font-black tracking-tight text-white mt-1">Multi-Launcher OS</h1>
          </div>
        </div>

        {/* Quick Escritorio Launcher Action */}
        <button
          id="btn-escritorio"
          onClick={handleTriggerDesktopMode}
          className="w-full flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-indigo-500/20 to-pink-500/20 hover:from-indigo-500/30 hover:to-pink-500/30 border border-white/15 hover:border-white/25 text-white cursor-pointer transition-all duration-300 shadow-md group transform hover:-translate-y-0.5 active:translate-y-0"
        >
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-pink-300 group-hover:rotate-6 transition-transform">
              <Lucide.Monitor size={16} />
            </div>
            <div className="text-left leading-normal">
              <span className="text-xs font-bold block text-white">Escritorio</span>
              <span className="text-[8.5px] text-pink-200 block font-medium">Lanzar Caox y Clima</span>
            </div>
          </div>
          <Lucide.ArrowRight size={13} className="text-white/50 group-hover:text-white group-hover:translate-x-0.5 transition-transform" />
        </button>

        {/* Rapid Tab Switches */}
        <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 text-[10px] select-none font-bold">
          <button 
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-1 px-2.5 rounded-lg transition-all flex items-center justify-center space-x-1 cursor-pointer ${activeTab === 'settings' ? 'bg-white/20 border border-white/20 text-white shadow' : 'text-slate-350 hover:text-slate-100'}`}
          >
            <Lucide.Sliders size={12} /> <span>Estilos</span>
          </button>
          <button 
            onClick={() => setActiveTab('apps')}
            className={`flex-1 py-1 px-2.5 rounded-lg transition-all flex items-center justify-center space-x-1 cursor-pointer ${activeTab === 'apps' ? 'bg-white/20 border border-white/20 text-white shadow' : 'text-slate-350 hover:text-slate-100'}`}
          >
            <Lucide.Link2 size={12} /> <span>Anclajes</span>
          </button>
          <button 
            onClick={() => setActiveTab('info')}
            className={`flex-1 py-1 px-2.5 rounded-lg transition-all flex items-center justify-center space-x-1 cursor-pointer ${activeTab === 'info' ? 'bg-white/20 border border-white/20 text-white shadow' : 'text-slate-350 hover:text-slate-100'}`}
          >
            <Lucide.HelpCircle size={12} /> <span>Guía</span>
          </button>
        </div>

        {/* Tab routing container */}
        <div className="flex-1 flex flex-col justify-between overflow-hidden">
          
          {activeTab === 'settings' && (
            <SettingsPanel 
              settings={settings}
              updateSettings={updateSettings}
              appsList={appsList}
              onAddCustomApp={handleAddCustomApp}
              onRemoveCustomApp={handleRemoveCustomApp}
            />
          )}

          {activeTab === 'apps' && (
            <div className="space-y-4 overflow-y-auto max-h-[460px] scrollbar-none text-left p-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Accesos Pinned</span>
              <p className="text-[10px] text-slate-500 leading-normal">Aquí puedes ver o eliminar shortcuts creados. En el simulador de PC podrás lanzar tus accesos en marcos de simulación virtual; en móviles/tablets se abrirán en una nueva ventana.</p>
              
              <div className="space-y-2 mt-2">
                {appsList.map(item => (
                  <div key={item.id} className="flex items-center justify-between p-2.5 bg-slate-950/40 rounded-xl border border-white/5">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className={`w-7.5 h-7.5 ${item.color} rounded-lg flex items-center justify-center text-white shadow`}>
                        <Lucide.Layers size={13} />
                      </div>
                      <div className="truncate text-left leading-normal">
                        <span className="text-[11px] font-bold text-slate-200 block truncate">{item.name}</span>
                        <span className="text-[7.5px] uppercase tracking-wider text-purple-400 font-bold block">{item.isNative ? 'SISTEMA NATIVO' : 'ENLACE WEB'}</span>
                      </div>
                    </div>

                    {!item.isNative && (
                      <button 
                        onClick={() => handleRemoveCustomApp(item.id)}
                        className="p-1 px-2 text-[9px] bg-red-950/20 text-red-400 border border-red-900/15 hover:bg-red-900/20 rounded-md transition"
                        title="Borrar acceso"
                      >
                        <Lucide.X size={10} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'info' && (
            <div className="space-y-4 text-xs text-slate-350 pr-1.5 max-h-[430px] overflow-y-auto scrollbar-none text-left leading-relaxed">
              <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5 space-y-2">
                <span className="text-[10px] font-bold text-slate-200 block uppercase tracking-wider">¿Cómo Diseñar?</span>
                <p className="text-[10px]">Toca los modos en la barra superior del escritorio para alternar instantáneamente de un Computador a un AuraPad o AuraPhone.</p>
                <div className="border-t border-white/5 my-1" />
                <p className="text-[10px]"><span className="font-bold text-white">Consola Terminal:</span> Usa comandos reales como <code className="text-emerald-400 font-mono text-[9px] bg-black/40 px-1 py-0.5 rounded">neofetch</code>, <code className="text-emerald-400 font-mono text-[9px] bg-black/40 px-1 py-0.5 rounded">help</code>, <code className="text-emerald-400 font-mono text-[9px] bg-black/40 px-1 py-0.5 rounded">theme</code>, o <code className="text-emerald-400 font-mono text-[9px] bg-black/40 px-1 py-0.5 rounded">addapp</code>.</p>
                <div className="border-t border-white/5 my-1" />
                <p className="text-[10px]"><span className="font-bold text-white">Notas Pad & Paint:</span> Todas tus notas y dibujos se guardan en el navegador. Puedes exportar tus bocetos en formato foto conservando un trazo nítido.</p>
              </div>

              <div className="bg-purple-950/25 p-3 rounded-xl border border-purple-800/10 space-y-1.5 text-center">
                <Lucide.SlidersHorizontal className="mx-auto text-purple-400" size={18} />
                <h4 className="text-[10px] font-bold uppercase text-purple-300">Sandbox Persistente</h4>
                <p className="text-[9px] text-slate-400">Todos los accesos rápidos que ancles, fondos cargados y notas creadas se conservan a nivel de persistencia en tu navegador.</p>
              </div>

              <button 
                onClick={clearAllSettingsToDefault}
                className="w-full py-2 bg-slate-950 hover:bg-red-950 hover:text-red-300 hover:border-red-900/30 transition-all text-slate-500 font-bold border border-white/5 text-[9px] uppercase tracking-wider rounded-xl cursor-not-allowed select-none cursor-pointer"
              >
                Limpiar Memoria Sandbox
              </button>
            </div>
          )}

          {/* Process Counter Bottom */}
          <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[9px] text-slate-500 font-bold uppercase tracking-wider select-none shrink-0 select-none">
            <span className="flex items-center space-x-1">
              <Lucide.AppWindow size={11} className="text-blue-400" />
              <span>Procesos: {openWindows.length} activos</span>
            </span>
            <div className={`px-2 py-0.5 border rounded-full text-[8px] truncate max-w-[120px] ${getAccentTagColor()}`}>
              Tema: {settings.accentColor}
            </div>
          </div>
        </div>
      </aside>

      {/* =========================================================================
         RIGHT COLUMN - PREMIUM SIMULATION BEAKER
         ========================================================================= */}
      <main className="flex-1 bg-white/5 rounded-3xl border border-white/10 flex flex-col justify-between overflow-hidden relative p-4 h-full shadow-2xl backdrop-blur-md">
        {/* Dynamic decorative backdrop subtle colors glow */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-purple-600/20 rounded-full filter blur-[120px] pointer-events-none pulse-slow-glow transition-all" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/5 rounded-full filter blur-[120px] pointer-events-none pulse-slow-glow transition-all" style={{ animationDelay: '3s' }} />

        {/* Global Beaker Quick Control Toggle Header */}
        <div className="h-10 border-b border-white/5 flex items-center justify-between px-3 select-none mb-3 shrink-0 z-40 select-none">
          <div className="flex items-center space-x-1.5 shrink-0 select-none">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
            <span className="text-[9px] tracking-widest font-black uppercase text-slate-400">Canal Simulador Activo</span>
          </div>

          <div className="flex items-center bg-slate-950/80 p-1.5 rounded-2xl border border-white/10 gap-1 select-none">
            {[
              { d: 'pc', label: 'Escritorio PC', icon: <Lucide.Monitor size={12} /> },
              { d: 'tablet', label: 'AuraPad', icon: <Lucide.Tablet size={12} /> },
              { d: 'phone', label: 'AuraPhone', icon: <Lucide.Smartphone size={12} /> }
            ].map(item => (
              <button
                key={item.d}
                onClick={() => updateSettings({ deviceType: item.d as DeviceType })}
                className={`py-1 px-3 rounded-xl text-[10px] uppercase tracking-wider font-extrabold flex items-center space-x-1.5 cursor-pointer select-none transition-all ${
                  settings.deviceType === item.d 
                    ? 'bg-purple-650 text-white shadow-xl ring-1 ring-white/10 font-bold' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>

          {/* Quick status indicators info */}
          <div className="hidden sm:flex items-center space-x-3 text-[10px] font-bold text-slate-500">
            <span className="flex items-center space-x-1">
              <Lucide.Tv size={11} className="text-purple-400" />
              <span>Full Scale</span>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white/5 text-[8px] uppercase tracking-wide border border-white/5 text-slate-400">Responsive</span>
          </div>
        </div>

        {/* Dynamic simulator loader center */}
        <div className="flex-1 flex items-center justify-center relative w-full h-full overflow-hidden select-none">
          <DeviceSimulator 
            settings={settings}
            updateSettings={updateSettings}
            appsList={appsList}
            onAddCustomApp={handleAddCustomApp}
            onRemoveCustomApp={handleRemoveCustomApp}
            openWindows={openWindows}
            setOpenWindows={setOpenWindows}
            activeWindowId={activeWindowId}
            setActiveWindowId={setActiveWindowId}
            activeTab={activeTab}
          />
        </div>

        {/* Global Footer Credits */}
        <footer className="h-6 mt-3 pt-2 text-center text-[9px] border-t border-white/5 text-slate-600 font-semibold select-none leading-none flex justify-between items-center z-40">
          <span>Aura Operating System Launcher. Hecho con ❤️ para la Web Interactiva.</span>
          <span className="hidden sm:inline font-mono text-purple-500">v4.0.2 LTS Sandbox Live</span>
        </footer>
      </main>
    </div>
  );
}
