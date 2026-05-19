import React, { useState, useEffect, useRef } from 'react';
import * as Lucide from 'lucide-react';
import { 
  LauncherSettings, 
  OpenWindow, 
  SystemApp, 
  DeviceType,
  NoteItem 
} from '../types';
import { 
  TerminalApp, 
  NotesApp, 
  MusicPlayerApp, 
  WeatherApp, 
  CalculatorApp, 
  PaintApp,
  CaoxApp,
  DynamicIcon,
  MUSIC_PLAYLIST
} from './MiniApps';

interface DeviceSimulatorProps {
  settings: LauncherSettings;
  updateSettings: (s: Partial<LauncherSettings>) => void;
  appsList: SystemApp[];
  onAddCustomApp: (app: Omit<SystemApp, 'id'>) => void;
  onRemoveCustomApp: (id: string) => void;
  openWindows: OpenWindow[];
  setOpenWindows: React.Dispatch<React.SetStateAction<OpenWindow[]>>;
  activeWindowId: string | null;
  setActiveWindowId: (id: string | null) => void;
  activeTab: string;
}

export const DeviceSimulator: React.FC<DeviceSimulatorProps> = ({
  settings,
  updateSettings,
  appsList,
  onAddCustomApp,
  onRemoveCustomApp,
  openWindows,
  setOpenWindows,
  activeWindowId,
  setActiveWindowId,
  activeTab
}) => {
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [showControlCenter, setShowControlCenter] = useState(false);
  const [showAppDrawer, setShowAppDrawer] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [phoneScreenIdx, setPhoneScreenIdx] = useState(0); // 0 = main, 1 = workspace
  
  // Custom right-click menu
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; visible: boolean } | null>(null);

  // Dragging states
  const [isDragging, setIsDragging] = useState(false);
  const [draggedWindow, setDraggedWindow] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  const desktopRef = useRef<HTMLDivElement>(null);
  const audioContextFeedback = useRef<AudioContext | null>(null);

  // Time ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setCurrentDate(now.toLocaleDateString('es-ES', { weekday: 'short', month: 'short', day: 'numeric' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // System click-feedback sound effect (Web Audio API)
  const playClickSound = () => {
    if (!settings.enableSound) return;
    try {
      if (!audioContextFeedback.current) {
        audioContextFeedback.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextFeedback.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.1);
      
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (e) {
      // Ignore audio contexts blocks
    }
  };

  const handleAppLaunch = (app: SystemApp) => {
    playClickSound();
    
    // Close mobile/tablet overlay app Drawers
    setShowAppDrawer(false);

    // If it is regular web-shortcut on mobile/tablet, open tab directly
    if (!app.isNative && app.url && settings.deviceType !== 'pc') {
      window.open(app.url, '_blank');
      return;
    }

    // Window management for PC and simulated browser for web-shortcuts on PC
    const existing = openWindows.find(w => w.id === app.id);
    if (existing) {
      // Bring to front
      setOpenWindows(prev => prev.map(w => w.id === app.id ? { ...w, isMinimized: false } : w));
      setActiveWindowId(app.id);
      return;
    }

    // Generate new window
    const baseZ = openWindows.length > 0 ? Math.max(...openWindows.map(w => w.zIndex)) + 1 : 10;
    
    // Position cascade offset
    const offset = (openWindows.length * 20) % 100;

    const newWindow: OpenWindow = {
      id: app.id,
      title: app.name,
      x: 10 + (offset / 5),
      y: 10 + (offset / 10),
      width: settings.deviceType === 'phone' ? 100 : app.nativeId === 'terminal' ? 440 : app.nativeId === 'notes' ? 480 : 420,
      height: settings.deviceType === 'phone' ? 100 : app.nativeId === 'terminal' ? 320 : app.nativeId === 'notes' ? 320 : 340,
      isMaximized: settings.deviceType === 'phone' ? true : false,
      isMinimized: false,
      zIndex: baseZ
    };

    setOpenWindows(prev => [...prev, newWindow]);
    setActiveWindowId(app.id);
  };

  const closeWindow = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    playClickSound();
    setOpenWindows(prev => prev.filter(w => w.id !== id));
    if (activeWindowId === id) {
      setActiveWindowId(null);
    }
  };

  const minimizeWindow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    playClickSound();
    setOpenWindows(prev => prev.map(w => w.id === id ? { ...w, isMinimized: true } : w));
    setActiveWindowId(null);
  };

  const toggleMaximize = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    playClickSound();
    setOpenWindows(prev => prev.map(w => w.id === id ? { ...w, isMaximized: !w.isMaximized } : w));
  };

  const selectWindow = (id: string) => {
    setActiveWindowId(id);
    const maxZ = openWindows.length > 0 ? Math.max(...openWindows.map(w => w.zIndex)) : 10;
    setOpenWindows(prev => prev.map(w => w.id === id ? { ...w, zIndex: maxZ + 1 } : w));
  };

  // Draggable Window Headers Handlers
  const handleMouseDown = (id: string, e: React.MouseEvent) => {
    if (settings.deviceType === 'phone') return; // Absolute full on mobile
    const win = openWindows.find(w => w.id === id);
    if (!win || win.isMaximized) return;

    selectWindow(id);
    setIsDragging(true);
    setDraggedWindow(id);
    setDragOffset({
      x: e.clientX - win.x,
      y: e.clientY - win.y
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !draggedWindow || !desktopRef.current) return;
    
    const win = openWindows.find(w => w.id === draggedWindow);
    if (!win) return;

    const desktopBounds = desktopRef.current.getBoundingClientRect();
    
    // Bounds limits calculation
    let newX = e.clientX - dragOffset.x;
    let newY = e.clientY - dragOffset.y;

    // Convert to grid boundaries percentage relative to desk container
    const widthPercentage = (win.width / desktopBounds.width) * 100;
    const heightPercentage = (win.height / desktopBounds.height) * 100;

    // Boundary cap
    newX = Math.max(-5, Math.min(newX, desktopBounds.width - 150));
    newY = Math.max(0, Math.min(newY, desktopBounds.height - 40));

    setOpenWindows(prev => prev.map(w => w.id === draggedWindow ? { ...w, x: newX, y: newY } : w));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDraggedWindow(null);
  };

  // Custom wallpaper selection classes/source
  const getWallpaperStyle = () => {
    const wall = settings.wallpaper;
    if (wall === 'cosmic') {
      return { backgroundImage: `url('/src/assets/images/wallpaper_cosmic_1779218433946.png')`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    if (wall === 'nature') {
      return { backgroundImage: `url('/src/assets/images/wallpaper_nature_1779218450241.png')`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    if (wall === 'gold') {
      return { backgroundImage: `url('/src/assets/images/wallpaper_gold_1779218466509.png')`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    if (wall.startsWith('bg-')) {
      return {};
    }
    return { backgroundImage: `url('${wall}')`, backgroundSize: 'cover', backgroundPosition: 'center' };
  };

  // Custom Theme Accent Class Colors lookup
  const getAccentColorClass = () => {
    switch (settings.accentColor) {
      case 'amber': return 'from-amber-500 to-orange-500 text-amber-500';
      case 'sky': return 'from-sky-400 to-blue-500 text-sky-400';
      case 'emerald': return 'from-emerald-400 to-teal-500 text-emerald-400';
      case 'rose': return 'from-rose-500 to-pink-500 text-rose-500';
      case 'purple': return 'from-purple-500 to-fuchsia-500 text-purple-500';
      case 'fuchsia': return 'from-fuchsia-500 to-pink-500 text-fuchsia-500';
      default: return 'from-violet-500 to-indigo-500 text-violet-500'; // Indigo/violet
    }
  };

  const getBorderRadiusClass = () => {
    switch (settings.iconRadius) {
      case 'none': return 'rounded-none';
      case 'md': return 'rounded-lg';
      case 'xl': return 'rounded-2xl'; // iPhone squircle likeness
      case 'full': return 'rounded-full';
      default: return 'rounded-xl';
    }
  };

  const getGridDensityClass = () => {
    switch (settings.layoutDensity) {
      case 'compact': return 'grid-cols-5 gap-2';
      case 'cozy': return 'grid-cols-4 gap-4';
      default: return 'grid-cols-4 sm:grid-cols-4 gap-5'; // comfortable
    }
  };

  // Filter apps in search
  const filteredApps = appsList.filter(app => 
    app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    app.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div 
      className="flex-1 flex flex-col items-center justify-center p-3 select-none transition-all relative w-full h-full min-h-[560px]"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* Device frame wrapper based on selector */}

      {/* =========================================================================
         1. COMPUTER SIMULATOR (P.C.) MODE
         ========================================================================= */}
      {settings.deviceType === 'pc' && (
        <div 
          ref={desktopRef}
          onContextMenu={(e) => {
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY, visible: true });
          }}
          onClick={() => {
            setContextMenu(null);
            setShowCalendar(false);
            setShowControlCenter(false);
          }}
          className={`w-full max-w-5xl h-[530px] rounded-3xl border-8 border-slate-800 bg-slate-900 overflow-hidden relative flex flex-col bezel-pc non-selectable transition-all`}
          style={getWallpaperStyle()}
        >
          {/* Gradient fallback class if customizable */}
          {settings.wallpaper.startsWith('bg-') && (
            <div className={`absolute inset-0 -z-10 ${settings.wallpaper}`} />
          )}

          {/* Top Panel bar */}
          <div className="h-7 glass-effect backdrop-blur-md text-[11px] px-3 flex items-center justify-between text-slate-100/90 z-40 border-b border-white/5 shadow shrink-0">
            {/* Logo Apple/Aura Menu */}
            <div className="flex items-center space-x-3.5 relative font-semibold">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowControlCenter(!showControlCenter);
                  setShowCalendar(false);
                }}
                className="flex items-center space-x-1 cursor-pointer hover:text-white transition-colors"
              >
                <div className={`w-3.5 h-3.5 rounded-full bg-gradient-to-r ${getAccentColorClass()} shadow-inner pulse-slow-glow`} />
                <span className="font-extrabold tracking-tight">AuraMenu</span>
              </button>

              <button 
                className="hover:text-white cursor-pointer"
                onClick={() => handleAppLaunch(appsList.find(a => a.nativeId === 'settings')!)}
              >
                Personalizar
              </button>
              
              <button 
                className="hover:text-white cursor-pointer"
                onClick={() => handleAppLaunch(appsList.find(a => a.nativeId === 'terminal')!)}
              >
                Terminal
              </button>
            </div>

            {/* Time & Calendar in Center */}
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setShowCalendar(!showCalendar);
                setShowControlCenter(false);
              }}
              className="font-bold flex items-center space-x-1 hover:bg-white/10 px-2 py-0.5 rounded cursor-pointer transition-all hover:text-white"
            >
              <Lucide.Clock size={11} className="text-purple-400" />
              <span>{currentDate} - {currentTime.substring(0, 5)}</span>
            </button>

            {/* System tray indicators */}
            <div className="flex items-center space-x-3 text-slate-300">
              <Lucide.Wifi size={12} className="text-emerald-400" />
              <Lucide.Music size={12} className="animate-spin-slow text-purple-400" />
              <div className="flex items-center space-x-1">
                <Lucide.Battery size={13} className="text-indigo-300" />
                <span className="text-[9px] font-mono select-none">84%</span>
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowControlCenter(!showControlCenter);
                  setShowCalendar(false);
                }}
                className="hover:text-white p-0.5 rounded cursor-pointer hover:bg-white/5"
              >
                <Lucide.SlidersHorizontal size={12} />
              </button>
            </div>
          </div>

          {/* Calender popup details */}
          {showCalendar && (
            <div className="absolute top-8 left-1/2 transform -translate-x-1/2 w-52 bg-white/15 border border-white/20 p-2.5 rounded-xl z-50 text-[10px] text-white shadow-2xl backdrop-blur-xl">
              <div className="border-b border-white/10 pb-1 mb-1.5 flex justify-between items-center font-bold text-white">
                <span className="text-pink-300">Mayo 2026</span>
                <span>Hoy</span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center font-bold text-white/50 mb-1">
                {['L','M','X','J','V','S','D'].map(d => <span key={d}>{d}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center font-mono">
                {Array.from({ length: 31 }, (_, i) => {
                  const day = i + 1;
                  const isToday = day === 19; // Current preset date 19
                  return (
                    <span 
                      key={day} 
                      className={`p-1 rounded cursor-pointer ${isToday ? 'bg-white/25 text-white font-extrabold ring-1 ring-white/25' : 'hover:bg-white/10 text-slate-200'}`}
                    >
                      {day}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Context Control center popup */}
          {showControlCenter && (
            <div className="absolute top-8 right-3 w-52 bg-white/15 border border-white/20 p-3 rounded-2xl z-50 text-[10px] text-white shadow-2xl backdrop-blur-xl flex flex-col space-y-2.5">
              <span className="font-bold text-white text-xs border-b border-white/10 pb-1">Centro de Control</span>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white/5 p-1.5 rounded-lg text-center cursor-pointer hover:bg-white/10 flex flex-col items-center border border-white/5">
                  <Lucide.Wifi size={14} className="text-emerald-400 mb-0.5" />
                  <span className="font-bold">Aura-Wifi</span>
                </div>
                <div className="bg-white/5 p-1.5 rounded-lg text-center cursor-pointer hover:bg-white/10 flex flex-col items-center border border-white/5">
                  <Lucide.Bluetooth size={14} className="text-sky-450 mb-0.5" />
                  <span className="font-bold">Conectado</span>
                </div>
              </div>

              {/* Volume simulation feedback slider */}
              <div className="space-y-1">
                <span className="text-[9px] font-semibold text-slate-350 block">Efectos Sonido UI</span>
                <div className="flex items-center space-x-1.5 bg-black/15 p-1.5 rounded-lg border border-white/10">
                  <button 
                    onClick={() => updateSettings({ enableSound: !settings.enableSound })}
                    className="text-white hover:text-purple-400 transition"
                  >
                    {settings.enableSound ? <Lucide.Volume2 size={13} /> : <Lucide.VolumeX size={13} />}
                  </button>
                  <span className="font-medium">{settings.enableSound ? 'Activados' : 'Silenciados'}</span>
                </div>
              </div>

              {/* Wallpaper Quick change presets inside Control Center */}
              <div className="space-y-1">
                <span className="text-[9px] font-semibold text-slate-350 block">Wallpaper Rápido</span>
                <div className="grid grid-cols-3 gap-1 animate-fade-in">
                  <button 
                    onClick={() => updateSettings({ wallpaper: 'cosmic' })} 
                    className="h-6 rounded bg-slate-900/60 border border-white/10 hover:border-purple-400 font-bold overflow-hidden text-[8px] text-slate-205"
                  >
                    Cosmos
                  </button>
                  <button 
                    onClick={() => updateSettings({ wallpaper: 'nature' })} 
                    className="h-6 rounded bg-emerald-950/60 border border-white/10 hover:border-emerald-400 font-bold overflow-hidden text-[8px] text-slate-205"
                  >
                    Natura
                  </button>
                  <button 
                    onClick={() => updateSettings({ wallpaper: 'gold' })} 
                    className="h-6 rounded bg-amber-950/60 border border-white/10 hover:border-amber-400 font-bold overflow-hidden text-[8px] text-slate-205"
                  >
                    Oro
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Desktop Right click Context Menu */}
          {contextMenu && contextMenu.visible && (
            <div 
              style={{ top: `${contextMenu.y - desktopRef.current!.getBoundingClientRect().top}px`, left: `${contextMenu.x - desktopRef.current!.getBoundingClientRect().left}px` }}
              className="absolute w-44 bg-white/15 border border-white/20 rounded-xl z-50 text-[10px] text-slate-200 shadow-2xl py-1 backdrop-blur-2xl select-none font-sans"
            >
              <button 
                onClick={() => {
                  handleAppLaunch(appsList.find(a => a.nativeId === 'settings')!);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 hover:text-white flex items-center space-x-2"
              >
                <Lucide.Paintbrush size={11} className="text-purple-400" />
                <span>Cambiar Fondo Pantalla</span>
              </button>
              <button 
                onClick={() => {
                  handleAppLaunch(appsList.find(a => a.nativeId === 'notes')!);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 hover:text-white flex items-center space-x-2"
              >
                <Lucide.PlusCircle size={11} className="text-amber-400" />
                <span>Nueva Nota Rápida</span>
              </button>
              <button 
                onClick={() => {
                  handleAppLaunch(appsList.find(a => a.nativeId === 'terminal')!);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 hover:text-white flex items-center space-x-2"
              >
                <Lucide.Terminal size={11} className="text-emerald-400" />
                <span>Abrir en Terminal</span>
              </button>
              <div className="border-t border-white/5 my-1" />
              <button 
                onClick={() => {
                  updateSettings({ layoutDensity: 'comfortable', iconSize: 'md', iconRadius: 'xl' });
                  setContextMenu(null);
                }}
                className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 hover:text-white flex items-center space-x-2"
              >
                <Lucide.CheckSquare size={11} className="text-sky-400" />
                <span>Restablecer Cuadrícula</span>
              </button>
            </div>
          )}

          {/* Desktop workspace area GRID & WINDOWS */}
          <div className="flex-1 p-4 relative overflow-hidden select-none">
            {/* Desktop Icons Grid spacer */}
            <div className={`grid grid-flow-row ${getGridDensityClass()} content-start justify-start w-72 h-full absolute top-4 left-4 z-10 p-2 gap-y-4`}>
              {appsList.map(app => (
                <div 
                  key={app.id}
                  onDoubleClick={() => handleAppLaunch(app)}
                  onClick={playClickSound} // Mobile-friendly one-tap launcher too
                  className="flex flex-col items-center justify-center p-1.5 rounded-xl text-center cursor-pointer transition-all duration-150 transform hover:scale-105 active:scale-95 group relative hover:bg-white/10"
                >
                  <div className={`w-11 h-11 ${app.color} ${getBorderRadiusClass()} flex items-center justify-center text-white shadow-md relative overflow-hidden group-hover:shadow-[0_0_15px_rgba(255,255,255,0.15)] transition-shadow shrink-0`}>
                    <DynamicIcon name={app.icon} className="text-white transform group-hover:rotate-6 transition-transform" size={20} />
                    <div className="absolute inset-x-0 bottom-0 top-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  {!settings.hideLabels && (
                    <span className="text-[10px] text-slate-100 font-medium font-sans tracking-tight mt-1 truncate max-w-full drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] max-w-[64px]">
                      {app.name}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Absolute Windows Manager Container */}
            {openWindows.map(win => {
              const app = appsList.find(a => a.id === win.id);
              if (!app || win.isMinimized) return null;

              return (
                <div
                  key={win.id}
                  onClick={() => selectWindow(win.id)}
                  style={{
                    position: 'absolute',
                    top: win.isMaximized ? 0 : `${win.y}px`,
                    left: win.isMaximized ? 0 : `${win.x}px`,
                    width: win.isMaximized ? '100%' : `${win.width}px`,
                    height: win.isMaximized ? '100%' : `${win.height}px`,
                    zIndex: win.zIndex,
                  }}
                  className={`flex flex-col border border-white/20 bg-white/10 hover:bg-white/15 shadow-2xl rounded-xl overflow-hidden backdrop-blur-xl transition-all duration-75 select-none ${
                    activeWindowId === win.id ? 'ring-2 ring-white/40 shadow-white/5' : 'opacity-95'
                  }`}
                >
                  {/* Title and Controls Header */}
                  <div 
                    onMouseDown={(e) => handleMouseDown(win.id, e)}
                    onDoubleClick={(e) => toggleMaximize(win.id, e)}
                    className="h-8 bg-black/20 border-b border-white/10 px-2.5 flex items-center justify-between cursor-grab active:cursor-grabbing select-none shrink-0"
                  >
                    {/* Triple window action buttons (Standard macOS Style) */}
                    <div className="flex items-center space-x-1.5 shrink-0 select-none">
                      <button 
                        onClick={(e) => closeWindow(win.id, e)}
                        className="w-3 h-3 rounded-full bg-red-500 text-transparent hover:text-red-900 flex items-center justify-center text-[7px] font-black group transition shadow cursor-pointer border border-red-600/30"
                      >
                        ×
                      </button>
                      <button 
                        onClick={(e) => minimizeWindow(win.id, e)}
                        className="w-3 h-3 rounded-full bg-amber-500 text-transparent hover:text-amber-900 flex items-center justify-center text-[7px] font-black group transition shadow cursor-pointer border border-amber-600/30"
                      >
                        -
                      </button>
                      <button 
                        onClick={(e) => toggleMaximize(win.id, e)}
                        className="w-3 h-3 rounded-full bg-emerald-500 text-transparent hover:text-emerald-900 flex items-center justify-center text-[7px] font-black group transition shadow cursor-pointer border border-emerald-600/30"
                      >
                        +
                      </button>
                    </div>

                    {/* Drag Handle Label */}
                    <span className="text-[10px] font-bold text-slate-300 font-sans truncate px-3 max-w-[65%] text-center">
                      {win.title}
                    </span>

                    {/* Window right-dock placeholder */}
                    <div className="w-12 shrink-0 flex justify-end">
                      <button 
                        onClick={(e) => toggleMaximize(win.id, e)}
                        className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                      >
                        <Lucide.Scaling size={10} />
                      </button>
                    </div>
                  </div>

                  {/* Window Inner Simulated Application Body Routing */}
                  <div className="flex-1 overflow-hidden relative">
                    {app.nativeId === 'terminal' && (
                      <TerminalApp 
                        settings={settings}
                        updateSettings={updateSettings}
                        onAddCustomApp={onAddCustomApp}
                        appsList={appsList}
                      />
                    )}
                    {app.nativeId === 'notes' && <NotesApp accentColor={settings.accentColor} />}
                    {app.nativeId === 'music' && <MusicPlayerApp />}
                    {app.nativeId === 'weather' && <WeatherApp />}
                    {app.nativeId === 'calculator' && <CalculatorApp />}
                    {app.nativeId === 'paint' && <PaintApp />}
                    {app.nativeId === 'caox' && <CaoxApp />}
                    
                    {/* Non-Native Custom Web iframe shortcut view */}
                    {!app.isNative && app.url && (
                      <div className="flex flex-col h-full bg-slate-900 font-sans text-xs">
                        <div className="bg-slate-950 p-1.5 flex items-center space-x-2 border-b border-slate-800">
                          <Lucide.Globe size={11} className="text-indigo-400 shrink-0" />
                          <input 
                            type="text" 
                            disabled 
                            value={app.url} 
                            className="bg-slate-900 rounded px-2 py-0.5 text-[9px] text-slate-400 border border-slate-800 flex-1 truncate select-text outline-none font-mono"
                          />
                          <button 
                            onClick={() => window.open(app.url, '_blank')}
                            className="p-1 rounded bg-indigo-900/30 text-indigo-400 hover:bg-indigo-900/50 transition flex items-center space-x-1"
                          >
                            <Lucide.ExternalLink size={10} /> <span className="text-[9px]">Abrir</span>
                          </button>
                        </div>
                        
                        {/* We use an elegant dynamic simulated page dashboard if X-Frame prevents loading, with a real fallback option */}
                        <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-950/25 text-center space-y-3">
                          <div className={`p-4 rounded-3xl ${app.color} text-white shadow-xl bg-opacity-70 flex items-center justify-center`}>
                            <DynamicIcon name={app.icon} size={40} className="text-white" />
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-200 text-sm">Visualizar {app.name}</h3>
                            <p className="text-[10px] text-slate-500 mt-1 max-w-[280px] mx-auto">Para evitar el bloqueo de marcos de seguridad web descentralizados (CORS/X-Frame-Options), puedes lanzar este recurso directamente en otra pestaña del navegador.</p>
                          </div>
                          
                          <button 
                            onClick={() => window.open(app.url, '_blank')}
                            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-bold tracking-tight text-white shadow-md active:scale-95 transition-all cursor-pointer"
                          >
                            Conectar a {app.url.replace('https://', '').replace('http://', '')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dock Bottom Bar macOS style */}
          <div className="h-14 flex items-center justify-center shrink-0 z-40 select-none pb-2">
            <div className={`h-12 bg-white/10 border border-white/20 px-3 rounded-2xl flex items-center space-x-1.5 backdrop-blur-2xl shadow-2xl transition-all hover:scale-101 max-w-md overflow-x-auto scrollbar-none`}>
              {/* Quick Pinned native apps */}
              {appsList.map(app => {
                const isOpen = openWindows.some(w => w.id === app.id);
                const isActive = activeWindowId === app.id;
                return (
                  <button
                    key={app.id}
                    onClick={() => handleAppLaunch(app)}
                    className="p-1 relative group cursor-pointer"
                    title={app.name}
                  >
                    <div className={`w-9 h-9 ${app.color} ${getBorderRadiusClass()} flex items-center justify-center text-white shadow transform transition duration-150 active:scale-90 relative ${isActive ? 'ring-2 ring-white/40 scale-102' : 'hover:scale-105'}`}>
                      <DynamicIcon name={app.icon} size={16} />
                      
                      {/* Name tooltip */}
                      <span className="absolute bottom-11 scale-0 group-hover:scale-100 bg-slate-950 border border-white/10 text-[9px] text-slate-200 font-bold font-sans px-2 py-0.5 rounded-md shadow-2xl transition-all duration-100 truncate pointer-events-none">
                        {app.name}
                      </span>
                    </div>
                    {/* Under indicator dot */}
                    {isOpen && (
                      <span className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 rounded-full bg-purple-400 flex shadow-inner" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}


      {/* =========================================================================
         2. TABLET SIMULATOR MODE
         ========================================================================= */}
      {settings.deviceType === 'tablet' && (
        <div 
          className={`w-full max-w-4xl h-[480px] rounded-[36px] border-[14px] border-slate-900 bg-slate-950 overflow-hidden relative flex flex-col bezel-tablet non-selectable transition-all`}
          style={getWallpaperStyle()}
        >
          {settings.wallpaper.startsWith('bg-') && (
            <div className={`absolute inset-0 -z-10 ${settings.wallpaper}`} />
          )}

          {/* Top Panel bar (No notch, compact battery wifi text) */}
          <div className="h-6 flex justify-between items-center px-4 font-bold text-[10px] text-slate-100 z-40 bg-black/5">
            <span className="font-mono text-slate-300 ml-1">{currentTime.substring(0, 5)}</span>
            <div className="w-16 h-3.5 bg-black rounded-full flex items-center justify-center border border-white/5 opacity-80 shadow-inner">
              <span className="text-[7px] uppercase tracking-widest text-[#a78bfa] font-black">tablethd</span>
            </div>
            <div className="flex items-center space-x-2 text-slate-300 mr-2">
              <Lucide.Wifi size={11} className="text-sky-400" />
              <Lucide.Battery size={12} className="text-indigo-400" />
            </div>
          </div>

          <div className="flex-1 flex p-3 gap-3 overflow-hidden select-none relative">
            {/* LEFT SHELF SIDEBAR - TABLET WIDGETS */}
            <div className="w-[190px] glass-effect border border-white/5 p-3.5 rounded-2xl backdrop-blur-xl flex flex-col space-y-4 shrink-0 overflow-y-auto scrollbar-none">
              
              {/* Battery Widget */}
              <div className="space-y-1 bg-black/20 p-2.5 rounded-xl border border-white/5">
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Baterías</span>
                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center space-x-1.5">
                    <Lucide.Smartphone size={12} className="text-[#a78bfa]" />
                    <span className="text-[9px] font-medium text-slate-300">AuraPhone</span>
                  </div>
                  <span className="text-[9px] font-mono font-bold text-slate-200">92%</span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center space-x-1.5">
                    <Lucide.Tablet size={12} className="text-emerald-400" />
                    <span className="text-[9px] font-medium text-slate-300">AuraPad</span>
                  </div>
                  <span className="text-[9px] font-mono font-bold text-emerald-400">84%</span>
                </div>
              </div>

              {/* Weather info compact widget card */}
              <div className="space-y-1.5 bg-sky-950/20 p-2.5 rounded-xl border border-sky-400/10">
                <div className="flex justify-between items-center">
                  <span className="text-[8px] font-bold text-sky-400 uppercase tracking-wider">Meteo</span>
                  <Lucide.CloudSun size={12} className="text-amber-400 animate-pulse" />
                </div>
                <h4 className="text-[11px] font-extrabold text-slate-100">Tokio, JP</h4>
                <div className="flex items-baseline space-x-1.5">
                  <span className="text-lg font-extrabold tracking-tighter">19°C</span>
                  <span className="text-[8px] text-slate-400">Nublado</span>
                </div>
              </div>

              {/* Sonic Audio fast controls */}
              <div className="bg-black/35 p-2 rounded-xl border border-white/5 space-y-1">
                <span className="text-[7px] font-mono text-purple-400 block font-bold leading-none">REPRODUCTOR</span>
                <span className="text-[9px] text-white font-bold block truncate leading-tight">Neon Horizon</span>
                <span className="text-[8px] text-slate-400 block truncate leading-none mb-1.5">Wayfarer Synth</span>
                
                {/* Audio controls */}
                <div className="flex items-center justify-center space-x-3.5 pt-0.5 border-t border-white/5">
                  <button className="text-slate-400 hover:text-white cursor-pointer" onClick={playClickSound}><Lucide.SkipBack size={11} /></button>
                  <button className="p-1 rounded-full bg-purple-650 text-white cursor-pointer hover:bg-purple-600" onClick={playClickSound}><Lucide.Play size={9} className="translate-x-0.2" /></button>
                  <button className="text-slate-400 hover:text-white cursor-pointer" onClick={playClickSound}><Lucide.SkipForward size={11} /></button>
                </div>
              </div>

              {/* Simulated OS parameters monitoring */}
              <div className="bg-emerald-950/15 p-2.5 rounded-xl border border-emerald-500/10 space-y-1 text-center">
                <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-wider block">Simulado</span>
                <span className="text-[9px] block text-slate-300 font-semibold mt-0.5">Aura OS 4.0.2</span>
                <span className="text-[8px] text-slate-500 block leading-tight font-mono">Uptime: 2h 14m</span>
              </div>
            </div>

            {/* MAIN PORT GRID */}
            <div className="flex-1 flex flex-col relative select-none">
              
              {/* Launcher widgets overlays if any active overlay state */}
              {openWindows.length > 0 ? (
                // Tablet App view (only renders standard focused overlay window fullscreen size)
                <div className="flex-1 rounded-2xl border border-white/20 bg-white/15 backdrop-blur-xl overflow-hidden relative flex flex-col shadow-2xl animate-fade-in">
                  <div className="h-7 bg-black/25 px-3 flex items-center justify-between border-b border-white/10 shrink-0 select-none">
                    <span className="text-[10px] font-bold text-slate-200">{openWindows[openWindows.length - 1].title}</span>
                    <button 
                      onClick={(e) => closeWindow(openWindows[openWindows.length - 1].id, e)}
                      className="p-1 rounded bg-red-950/30 text-red-400 text-xs font-bold font-sans flex items-center space-x-1 hover:bg-red-900/30 shrink-0 select-none cursor-pointer"
                    >
                      <Lucide.X size={11} /> <span className="text-[8px] tracking-tight uppercase">Cerrar App</span>
                    </button>
                  </div>
                  
                  {/* Container contents app */}
                  <div className="flex-1 overflow-hidden relative">
                    {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'terminal' && (
                      <TerminalApp 
                        settings={settings}
                        updateSettings={updateSettings}
                        onAddCustomApp={onAddCustomApp}
                        appsList={appsList}
                      />
                    )}
                    {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'notes' && <NotesApp accentColor={settings.accentColor} />}
                    {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'music' && <MusicPlayerApp />}
                    {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'weather' && <WeatherApp />}
                    {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'calculator' && <CalculatorApp />}
                    {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'paint' && <PaintApp />}
                  </div>
                </div>
              ) : (
                // Normal grid of icons
                <div className="flex-1 flex flex-col justify-between h-full">
                  
                  {/* Grid elements */}
                  <div className="flex-1 p-2">
                    <div className="grid grid-cols-4 gap-4 p-2">
                      {appsList.map(app => (
                        <div 
                          key={app.id}
                          onClick={() => handleAppLaunch(app)}
                          className="flex flex-col items-center justify-center p-2 rounded-xl text-center cursor-pointer transition-all hover:bg-white/10"
                        >
                          <div className={`w-12 h-12 ${app.color} ${getBorderRadiusClass()} flex items-center justify-center text-white shadow-xl hover:scale-105 active:scale-95 transition-all`}>
                            <DynamicIcon name={app.icon} size={22} className="text-white" />
                          </div>
                          {!settings.hideLabels && (
                            <span className="text-[10px] text-slate-200 mt-1.5 font-bold font-sans truncate max-w-[70px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
                              {app.name}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tablet App Drawer toggles */}
                  <div className="p-3 border-t border-white/5 flex items-center justify-between text-slate-400 pb-1 flex-row">
                    <span className="text-[8px] font-extrabold uppercase tracking-widest text-[#a78bfa]">AuraPad OS</span>
                    <button 
                      onClick={() => setShowAppDrawer(!showAppDrawer)}
                      className="text-xs px-2.5 py-1 bg-white/5 hover:bg-white/10 hover:text-white rounded-lg border border-white/5 transition flex items-center space-x-1 cursor-pointer font-bold select-none text-slate-300"
                    >
                      <Lucide.Menu size={12} className="text-[#a78bfa]" /> <span>Todas las Apps</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* iPad Bottom hotseat floating dock */}
          <div className="h-14 flex items-center justify-center shrink-0 z-40 select-none pb-2 bg-gradient-to-t from-black/25">
            <div className="h-11 bg-slate-950/40 border border-white/15 px-4 rounded-xl flex items-center gap-4 backdrop-blur-xl shadow-xl">
              {appsList.slice(0, 5).map(app => (
                <button
                  key={app.id}
                  onClick={() => handleAppLaunch(app)}
                  className={`w-8.5 h-8.5 ${app.color} ${getBorderRadiusClass()} flex items-center justify-center text-white shadow hover:scale-105 transition`}
                >
                  <DynamicIcon name={app.icon} size={15} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}


      {/* =========================================================================
         3. SMARTPHONE (PHONE) SIMULATOR MODE
         ========================================================================= */}
      {settings.deviceType === 'phone' && (
        <div 
          className={`w-[260px] h-[510px] rounded-[42px] border-[12px] border-slate-950 bg-slate-900 overflow-hidden relative flex flex-col bezel-phone select-none transition-all`}
          style={getWallpaperStyle()}
        >
          {settings.wallpaper.startsWith('bg-') && (
            <div className={`absolute inset-0 -z-10 ${settings.wallpaper}`} />
          )}

          {/* Top Panel bar (Includes Dynamic Island & indicators) */}
          <div className="h-7 px-4 pt-1 flex justify-between items-center text-[9px] font-sans text-slate-200 z-40 relative">
            <span className="font-extrabold text-slate-300 pointer-events-none mt-0.5">{currentTime.substring(0, 5)}</span>
            
            {/* Real functional Dynamic Island */}
            {settings.notchToggle && (
              <div className="absolute left-1/2 transform -translate-x-1/2 top-1.5 w-18 h-4.5 bg-black rounded-full flex items-center justify-center border border-white/15 shadow-inner transition-all hover:w-28 cursor-pointer select-none z-50">
                {openWindows.some(w => w.id === 'track-1' || w.id === 'music') ? (
                  <span className="flex space-x-0.5 items-center justify-center h-2 overflow-hidden px-1 animate-pulse">
                    <span className="w-0.5 bg-purple-500 h-2 animate-bounce flex shadow" />
                    <span className="w-0.5 bg-pink-500 h-1 animate-bounce" style={{ animationDelay: '0.2s' }} />
                    <span className="w-0.5 bg-blue-400 h-1.5 animate-bounce" style={{ animationDelay: '0.4s' }} />
                  </span>
                ) : (
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-900 animate-pulse border border-slate-800" />
                )}
              </div>
            )}

            <div className="flex items-center space-x-1 text-slate-300">
              <Lucide.Signal size={9} className="text-emerald-400" />
              <Lucide.Battery size={11} className="text-emerald-400" />
            </div>
          </div>

          <div className="flex-1 flex flex-col p-2.5 overflow-hidden select-none relative h-full">
            
            {/* Launcher widgets top area */}
            {openWindows.length === 0 && (
              <div className="grid grid-cols-2 gap-2 mb-3 mt-1.5 shrink-0 select-none">
                {/* Weather mini-widget */}
                <div 
                  onClick={() => handleAppLaunch(appsList.find(a => a.nativeId === 'weather')!)}
                  className="bg-sky-950/20 hover:bg-sky-900/30 p-2 rounded-xl border border-sky-500/10 backdrop-blur-md text-left flex flex-col justify-between h-14 cursor-pointer"
                >
                  <div className="flex justify-between items-start leading-none select-none">
                    <span className="text-[7px] font-sans font-bold text-sky-300 tracking-wider">PREDIC.</span>
                    <Lucide.Sun size={11} className="text-amber-400 animate-spin-slow" />
                  </div>
                  <div>
                    <h5 className="text-[9px] font-extrabold leading-none text-slate-100 pb-0.5 select-none">Tokio</h5>
                    <span className="text-[12px] font-bold font-mono text-white select-none">19°C</span>
                  </div>
                </div>

                {/* Clock battery widget */}
                <div 
                  onClick={() => handleAppLaunch(appsList.find(a => a.nativeId === 'settings')!)}
                  className="bg-black/20 p-2 rounded-xl border border-white/5 backdrop-blur text-left flex flex-col justify-between h-14 cursor-pointer"
                >
                  <span className="text-[7px] font-bold text-slate-400 uppercase tracking-widest leading-none select-none">Power</span>
                  <div className="flex items-center justify-between">
                    <Lucide.Zap size={11} className="text-emerald-400 animate-bounce" />
                    <span className="text-[11px] font-extrabold font-mono text-emerald-400">84%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Simulated active App body container overlays if screens open */}
            {openWindows.length > 0 ? (
              <div className="flex-1 rounded-2xl bg-white/15 border border-white/20 overflow-hidden flex flex-col h-full animate-fade-in backdrop-blur-xl select-none">
                <div className="h-6.5 bg-black/25 px-2 flex items-center justify-between border-b border-white/10 shrink-0 text-[10px] text-slate-300">
                  <span className="font-extrabold uppercase tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">{openWindows[openWindows.length - 1].title}</span>
                  <button 
                    onClick={(e) => closeWindow(openWindows[openWindows.length - 1].id, e)}
                    className="p-1 rounded bg-red-950/40 text-red-400 text-[8px] font-extrabold hover:bg-slate-900 shrink-0 cursor-pointer"
                  >
                    Salir
                  </button>
                </div>
                
                {/* Embedded Mini-App */}
                <div className="flex-1 overflow-hidden relative">
                  {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'terminal' && (
                    <TerminalApp 
                      settings={settings}
                      updateSettings={updateSettings}
                      onAddCustomApp={onAddCustomApp}
                      appsList={appsList}
                    />
                  )}
                  {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'notes' && <NotesApp accentColor={settings.accentColor} />}
                  {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'music' && <MusicPlayerApp />}
                  {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'weather' && <WeatherApp />}
                  {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'calculator' && <CalculatorApp />}
                  {appsList.find(a => a.id === openWindows[openWindows.length - 1].id)?.nativeId === 'paint' && <PaintApp />}
                </div>
              </div>
            ) : (
              // Icon grid scrollable area
              <div className="flex-grow flex flex-col select-none">
                
                {phoneScreenIdx === 0 ? (
                  /* Screen page 1 (Standard items) */
                  <div className="flex-grow">
                    <div className="grid grid-cols-4 gap-2.5 p-1 mt-1">
                      {appsList.slice(0, 8).map(app => (
                        <div 
                          key={app.id}
                          onClick={() => handleAppLaunch(app)}
                          className="flex flex-col items-center justify-center text-center cursor-pointer transform transition active:scale-90"
                        >
                          <div className={`w-9.5 h-9.5 ${app.color} ${getBorderRadiusClass()} flex items-center justify-center text-white shadow-xl`}>
                            <DynamicIcon name={app.icon} size={15} />
                          </div>
                          {!settings.hideLabels && (
                            <span className="text-[8px] font-sans text-slate-200 mt-1 truncate max-w-[48px] font-bold drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                              {app.name}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Screen page 2 (Extra custom links + drawer apps) */
                  <div className="flex-grow">
                    <div className="grid grid-cols-4 gap-2.5 p-1 mt-1">
                      {appsList.slice(8).map(app => (
                        <div 
                          key={app.id}
                          onClick={() => handleAppLaunch(app)}
                          className="flex flex-col items-center justify-center text-center cursor-pointer transform transition active:scale-90"
                        >
                          <div className={`w-9.5 h-9.5 ${app.color} ${getBorderRadiusClass()} flex items-center justify-center text-white shadow`}>
                            <DynamicIcon name={app.icon} size={15} />
                          </div>
                          {!settings.hideLabels && (
                            <span className="text-[8px] font-sans text-slate-200 mt-1 truncate max-w-[48px] font-bold drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                              {app.name}
                            </span>
                          )}
                        </div>
                      ))}
                      {appsList.slice(8).length === 0 && (
                        <div className="col-span-4 py-8 text-center bg-black/10 rounded-xl border border-white/5">
                          <span className="text-[8px] text-slate-500 block">Personaliza agregando accesos rápidos</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Sub App Drawers trigger and screen indicators toggles */}
                <div className="mt-auto py-2.5 border-t border-white/5 space-y-2 select-none">
                  {/* Indicators Pagination dot bar */}
                  <div className="flex items-center justify-center space-x-1.5 pb-1">
                    <button 
                      onClick={() => setPhoneScreenIdx(0)}
                      className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${phoneScreenIdx === 0 ? 'bg-purple-400 w-3' : 'bg-slate-600'}`}
                    />
                    <button 
                      onClick={() => setPhoneScreenIdx(1)}
                      className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${phoneScreenIdx === 1 ? 'bg-purple-400 w-3' : 'bg-slate-600'}`}
                    />
                  </div>
                  
                  <button 
                    onClick={() => setShowAppDrawer(true)}
                    className="w-full text-[8px] font-sans font-extrabold uppercase bg-indigo-650 tracking-wider text-center text-white py-1.5 hover:bg-indigo-600 active:scale-95 rounded-lg border border-indigo-700/30 cursor-pointer block select-none"
                  >
                    Ver Cajón de Aplicaciones
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Smartphone Bottom hot bar dock (4 persistent items) */}
          {openWindows.length === 0 && (
            <div className="h-13 flex items-center justify-center shrink-0 z-40 select-none pb-3.5 bg-gradient-to-t from-black/45">
              <div className="h-10 bg-slate-950/45 border border-white/10 px-2.5 rounded-2xl flex items-center gap-2.5 backdrop-blur-xl shadow-xl">
                {appsList.slice(0, 4).map(app => (
                  <button
                    key={app.id}
                    onClick={() => handleAppLaunch(app)}
                    className={`w-7 h-7 ${app.color} ${getBorderRadiusClass()} flex items-center justify-center text-white hover:scale-105 active:scale-90 transition`}
                  >
                    <DynamicIcon name={app.icon} size={13} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* FULL CAJON DE APLICACIONES (APP DRAWER OVERLAY - Tablet and Phone shared) */}
      {showAppDrawer && (
        <div className="absolute inset-0 z-50 bg-[#1e1b4b]/85 border border-white/20 p-4 flex flex-col justify-between animate-fade-in h-full select-none rounded-[36px] backdrop-blur-2xl overflow-hidden">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-350 flex items-center space-x-1">
                <Lucide.Layers size={13} className="text-purple-400" />
                <span>Selector de Aplicaciones</span>
              </span>
              <button 
                onClick={() => setShowAppDrawer(false)}
                className="p-1 px-2.5 text-[9px] font-bold bg-slate-900 border border-white/10 hover:border-white/20 transition rounded-lg text-slate-300 cursor-pointer"
              >
                Cerrar Drawer
              </button>
            </div>

            {/* Real Search app tool */}
            <div className="relative">
              <input 
                type="text" 
                placeholder="Buscar app por título..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-900 rounded-lg border border-white/10 opacity-90 focus:border-purple-400 focus:outline-none placeholder-slate-600 font-sans"
              />
              <Lucide.Search size={12} className="absolute left-2.5 top-2.5 text-slate-600 text-slate-500" />
            </div>

            {/* List scroll wrapper */}
            <div className="overflow-y-auto max-h-[300px] grid grid-cols-2 gap-2 pr-1.5 scrollbar-thin mt-2">
              {filteredApps.length === 0 ? (
                <div className="col-span-2 py-8 text-center">
                  <span className="text-xs text-slate-600 block">Elemento no encontrado en Aura Dashboard</span>
                </div>
              ) : (
                filteredApps.map(app => (
                  <div
                    key={app.id}
                    onClick={() => handleAppLaunch(app)}
                    className="p-1.5 bg-slate-900/60 border border-white/5 hover:border-white/10 hover:bg-slate-900 rounded-lg cursor-pointer flex items-center space-x-2.5 group transition"
                  >
                    <div className={`w-8.5 h-8.5 ${app.color} ${getBorderRadiusClass()} flex items-center justify-center text-white shadow shrink-0`}>
                      <DynamicIcon name={app.icon} size={15} />
                    </div>
                    <div className="truncate">
                      <span className="text-[10px] font-bold text-slate-200 block truncate leading-none group-hover:text-white transition-colors">{app.name}</span>
                      <span className="text-[8px] text-slate-550 block uppercase tracking-wider select-none pr-1 mt-0.5 font-mono">{app.category}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-2 border-t border-white/5 text-center mt-auto shrink-0 select-none">
            <span className="text-[8px] text-slate-650 tracking-wider block">PREMIUM SIMULATOR v4.0.2 • SYSTEM SERVICES ACTIVE</span>
          </div>
        </div>
      )}
    </div>
  );
};
