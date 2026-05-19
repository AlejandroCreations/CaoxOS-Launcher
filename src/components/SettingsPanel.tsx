import React, { useState } from 'react';
import * as Lucide from 'lucide-react';
import { LauncherSettings, SystemApp, IconRadiusType, LayoutDensityType, IconSizeType, DockPositionType } from '../types';

interface SettingsPanelProps {
  settings: LauncherSettings;
  updateSettings: (s: Partial<LauncherSettings>) => void;
  appsList: SystemApp[];
  onAddCustomApp: (app: Omit<SystemApp, 'id'>) => void;
  onRemoveCustomApp: (id: string) => void;
}

const PRESET_WALLS = [
  { id: 'cosmic', name: 'Astronomía', desc: 'Cosmos violeta', image: '/src/assets/images/wallpaper_cosmic_1779218433946.png' },
  { id: 'nature', name: 'Naturaleza', desc: 'Zelda anime', image: '/src/assets/images/wallpaper_nature_1779218450241.png' },
  { id: 'gold', name: 'Geometría', desc: 'Malla dorada', image: '/src/assets/images/wallpaper_gold_1779218466509.png' },
  { id: 'bg-gradient-to-tr from-slate-900 via-neutral-900 to-zinc-900', name: 'Obsidiana', desc: 'Gris mate' },
  { id: 'bg-gradient-to-br from-indigo-900 via-slate-900 to-purple-900', name: 'Sintetizador', desc: 'Bicolor mesh' },
];

const ACCENT_PALETTE = [
  { key: 'violet', label: 'Violeta', color: 'bg-violet-500' },
  { key: 'indigo', label: 'Indigo', color: 'bg-indigo-500' },
  { key: 'sky', label: 'Cielo', color: 'bg-sky-400' },
  { key: 'emerald', label: 'Esmeralda', color: 'bg-emerald-500' },
  { key: 'amber', label: 'Ámbar', color: 'bg-amber-500' },
  { key: 'rose', label: 'Rosa Carmín', color: 'bg-rose-500' },
  { key: 'fuchsia', label: 'Fucsia', color: 'bg-fuchsia-500' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  updateSettings,
  appsList,
  onAddCustomApp,
  onRemoveCustomApp
}) => {
  // Shortcut creator states
  const [appName, setAppName] = useState('');
  const [appUrl, setAppUrl] = useState('');
  const [appIcon, setAppIcon] = useState('Chrome');
  const [appGrad, setAppGrad] = useState('bg-gradient-to-r from-purple-600 to-indigo-700');
  const [showShortcutSuccess, setShowShortcutSuccess] = useState(false);

  const customCreatedApps = appsList.filter(app => !app.isNative);

  const handleCreateAppState = () => {
    if (!appName || !appUrl) return;

    let targetUrl = appUrl.trim();
    if (!targetUrl.startsWith('http')) {
      targetUrl = `https://${targetUrl}`;
    }

    onAddCustomApp({
      name: appName,
      icon: appIcon,
      color: appGrad,
      isNative: false,
      url: targetUrl,
      category: 'web'
    });

    setAppName('');
    setAppUrl('');
    setShowShortcutSuccess(true);
    setTimeout(() => setShowShortcutSuccess(false), 3000);
  };

  const deleteCustomShortcut = (id: string) => {
    onRemoveCustomApp(id);
  };

  return (
    <div className="flex-1 flex flex-col p-4 bg-slate-900/40 text-slate-100 placeholder-slate-400 font-sans space-y-5 rounded-b-lg scrollbar-thin select-none max-h-[500px] overflow-y-auto">
      
      {/* Device Mode Fast-Switch */}
      <div className="space-y-2 border-b border-white/5 pb-4">
        <div className="flex items-center space-x-2">
          <Lucide.LayoutGrid size={15} className="text-purple-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Dispositivo Simulado</h3>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: 'pc', label: 'Computador', sub: 'Escritorio', icon: <Lucide.Monitor size={15} /> },
            { key: 'tablet', label: 'AuraPad', sub: 'Tablet', icon: <Lucide.Tablet size={15} /> },
            { key: 'phone', label: 'AuraPhone', sub: 'Teléfono', icon: <Lucide.Smartphone size={15} /> }
          ].map(d => (
            <button
              key={d.key}
              onClick={() => updateSettings({ deviceType: d.key as any })}
              className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all cursor-pointer ${
                settings.deviceType === d.key 
                  ? 'bg-purple-600 border-purple-500 text-white shadow-lg' 
                  : 'bg-slate-950/40 border-white/5 text-slate-400 hover:text-slate-250 hover:bg-slate-900/60'
              }`}
            >
              {d.icon}
              <span className="text-[9px] font-bold mt-1 uppercase tracking-tight">{d.label}</span>
              <span className="text-[7.5px] opacity-75">{d.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Wallpaper Carousel Section */}
      <div className="space-y-2 border-b border-white/5 pb-4">
        <div className="flex items-center space-x-2">
          <Lucide.Image size={15} className="text-purple-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Fondo de Pantalla</h3>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
          {PRESET_WALLS.map((p, i) => (
            <div 
              key={i}
              onClick={() => updateSettings({ wallpaper: p.id })}
              className={`p-1.5 rounded-xl bg-slate-950/40 border cursor-pointer hover:bg-slate-900/80 transition flex flex-col items-center text-center group ${
                settings.wallpaper === p.id ? 'ring-2 ring-purple-500 border-transparent bg-slate-850/50' : 'border-white/5'
              }`}
            >
              {p.image ? (
                <div className="w-10 h-7 rounded border border-white/15 bg-center bg-cover overflow-hidden select-none shrink-0" style={{ backgroundImage: `url('${p.image}')` }} />
              ) : (
                <div className={`w-10 h-7 rounded border border-white/15 ${p.id} shrink-0 select-none`} />
              )}
              <span className="text-[9px] font-bold text-slate-200 truncate max-w-full block leading-none mt-1.5">{p.name}</span>
              <span className="text-[7.5px] text-slate-500 truncate mt-0.5">{p.desc}</span>
            </div>
          ))}
        </div>

        {/* Input custom wallpaper url */}
        <div className="space-y-1 pt-1.5">
          <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block font-mono">Pegar URL Imagen Personalizada</span>
          <div className="flex space-x-1.5">
            <input 
              type="text" 
              placeholder="https://images.unsplash.com/photo-..."
              onBlur={(e) => {
                if (e.target.value.trim()) {
                  updateSettings({ wallpaper: e.target.value.trim() });
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                  updateSettings({ wallpaper: e.currentTarget.value.trim() });
                }
              }}
              className="flex-1 text-xs px-3 py-1.5 bg-slate-950/50 border border-white/5 rounded-lg outline-none placeholder-slate-700 font-mono text-purple-300"
            />
          </div>
        </div>
      </div>

      {/* Grid Settings details (Opacity blur radius label) */}
      <div className="space-y-3.5 border-b border-white/5 pb-4">
        <div className="flex items-center space-x-2">
          <Lucide.Sliders size={15} className="text-purple-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Ajustes de Interfaz</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Accent Palette Selector */}
          <div className="space-y-1.5 col-span-2">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Paleta Resalte Sólida</span>
            <div className="flex flex-wrap gap-1.5 p-1.5 bg-black/25 rounded-xl border border-white/5">
              {ACCENT_PALETTE.map(ap => (
                <button
                  key={ap.key}
                  onClick={() => updateSettings({ accentColor: ap.key })}
                  title={ap.label}
                  className={`w-6 h-6 rounded-full border border-black/40 ${ap.color} transition-all transform hover:scale-105 cursor-pointer relative flex items-center justify-center ${
                    settings.accentColor === ap.key ? 'ring-2 ring-white scale-110 shadow-lg shadow-purple-650/40' : 'scale-90 opacity-70'
                  }`}
                >
                  {settings.accentColor === ap.key && <Lucide.Check size={11} className="text-white font-bold" />}
                </button>
              ))}
            </div>
          </div>

          {/* Border radius */}
          <div className="space-y-1">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Bordes Iconos</span>
            <select 
              value={settings.iconRadius}
              onChange={(e) => updateSettings({ iconRadius: e.target.value as IconRadiusType })}
              className="w-full text-[10px] bg-slate-950/60 rounded-lg p-2 outline-none border border-white/5 cursor-pointer font-sans"
            >
              <option value="none" className="bg-slate-900">Cuadrado Rígido</option>
              <option value="md" className="bg-slate-900">Redondeado Suave</option>
              <option value="xl" className="bg-slate-900">IOS Squircle (Estilo Apple)</option>
              <option value="full" className="bg-slate-900 font-sans">Círculo Perfecto</option>
            </select>
          </div>

          {/* Layout density */}
          <div className="space-y-1">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Densidad Rejilla PC</span>
            <select 
              value={settings.layoutDensity}
              onChange={(e) => updateSettings({ layoutDensity: e.target.value as LayoutDensityType })}
              className="w-full text-[10px] bg-slate-950/60 rounded-lg p-2 outline-none border border-white/5 cursor-pointer font-sans"
            >
              <option value="comfortable" className="bg-slate-900">Expandida (4x4)</option>
              <option value="cozy" className="bg-slate-900 text-slate-100">Cálida (4x5)</option>
              <option value="compact" className="bg-slate-900">Compacta (5x5)</option>
            </select>
          </div>

          {/* Icon Size */}
          <div className="space-y-1">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Tamaño Iconos</span>
            <select 
              value={settings.iconSize}
              onChange={(e) => updateSettings({ iconSize: e.target.value as IconSizeType })}
              className="w-full text-[10px] bg-slate-950/60 rounded-lg p-2 outline-none border border-white/5 cursor-pointer font-sans"
            >
              <option value="sm">Chico</option>
              <option value="md">Mediano</option>
              <option value="lg">Grande</option>
            </select>
          </div>

          {/* Hide/Show text labels checkbox */}
          <div className="space-y-1">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Nombres de App</span>
            <div className="flex bg-slate-950/60 p-1 rounded-lg border border-white/5 items-center justify-between">
              <span className="text-[10px] text-slate-400 pl-2">Ocultar Etiquetas</span>
              <button
                onClick={() => updateSettings({ hideLabels: !settings.hideLabels })}
                className={`w-9 h-5 rounded-full flex items-center px-0.5 transition cursor-pointer ${settings.hideLabels ? 'bg-purple-600 justify-end' : 'bg-slate-800 justify-start'}`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-inner" />
              </button>
            </div>
          </div>

          {/* Notch toggle indicator */}
          <div className="space-y-1">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Notch Dinámico</span>
            <div className="flex bg-slate-950/60 p-1 rounded-lg border border-white/5 items-center justify-between">
              <span className="text-[10px] text-slate-400 pl-2">Dynamic Notch</span>
              <button
                onClick={() => updateSettings({ notchToggle: !settings.notchToggle })}
                className={`w-9 h-5 rounded-full flex items-center px-0.5 transition cursor-pointer ${settings.notchToggle ? 'bg-purple-600 justify-end' : 'bg-slate-800 justify-start'}`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-inner" />
              </button>
            </div>
          </div>

          {/* Sound system play toggles */}
          <div className="space-y-1">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Efectos de Sonido</span>
            <div className="flex bg-slate-950/60 p-1 rounded-lg border border-white/5 items-center justify-between">
              <span className="text-[10px] text-slate-400 pl-2">Campanas UI</span>
              <button
                onClick={() => updateSettings({ enableSound: !settings.enableSound })}
                className={`w-9 h-5 rounded-full flex items-center px-0.5 transition cursor-pointer ${settings.enableSound ? 'bg-purple-600 justify-end' : 'bg-slate-800 justify-start'}`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-inner" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SHORTCUTS / ACCESS CREATOR PANEL */}
      <div className="space-y-3 pb-2 select-none">
        <div className="flex items-center space-x-2">
          <Lucide.Link2 size={15} className="text-purple-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Shortcut Creator (Acceso Rápido)</h3>
        </div>

        {/* Input area */}
        <div className="bg-slate-950/40 border border-white/5 p-3.5 rounded-2xl flex flex-col space-y-3 text-slate-400 text-xs">
          <div className="space-y-1">
            <label className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Nombre del Sitio/App</label>
            <input 
              type="text" 
              placeholder="e.g. YouTube, Wikipedia, GitHub"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="w-full text-xs px-3 py-1.5 bg-slate-900 border border-white/5 rounded-lg outline-none placeholder-slate-800 text-slate-200"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Dirección Web URL</label>
            <input 
              type="text" 
              placeholder="e.g. wikipedia.org"
              value={appUrl}
              onChange={(e) => setAppUrl(e.target.value)}
              className="w-full text-xs px-3 py-1.5 bg-slate-900 border border-white/5 rounded-lg outline-none placeholder-slate-800 font-mono text-indigo-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5 select-none leading-none">
            {/* Visual Icon Lookup Category */}
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Ícono</label>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-900 rounded-lg border border-white/5">
                {[
                  { tag: 'Chrome', icon: <Lucide.Chrome size={12} /> },
                  { tag: 'Gamepad2', icon: <Lucide.Gamepad2 size={12} /> },
                  { tag: 'ShoppingCart', icon: <Lucide.ShoppingCart size={12} /> },
                  { tag: 'Mail', icon: <Lucide.Mail size={12} /> },
                  { tag: 'Compass', icon: <Lucide.Compass size={12} /> },
                  { tag: 'PlayCircle', icon: <Lucide.PlayCircle size={12} /> },
                  { tag: 'CodeXml', icon: <Lucide.CodeXml size={12} /> },
                  { tag: 'HelpCircle', icon: <Lucide.HelpCircle size={12} /> }
                ].map(ic => (
                  <button
                    key={ic.tag}
                    onClick={() => setAppIcon(ic.tag)}
                    title={ic.tag}
                    className={`p-1.5 rounded transition flex items-center justify-center cursor-pointer ${appIcon === ic.tag ? 'bg-purple-600 text-white' : 'text-slate-500 hover:text-white'}`}
                  >
                    {ic.icon}
                  </button>
                ))}
              </div>
            </div>

            {/* Gradient Selector block */}
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Estilo Color</label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-900 rounded-lg border border-white/5">
                {[
                  { key: 'Midnight', gr: 'bg-gradient-to-r from-zinc-800 to-zinc-900' },
                  { key: 'Cosmic', gr: 'bg-gradient-to-r from-purple-600 to-indigo-700' },
                  { key: 'Warm', gr: 'bg-gradient-to-r from-amber-500 to-orange-600' },
                  { key: 'Arctic', gr: 'bg-gradient-to-r from-blue-400 to-sky-600' },
                  { key: 'Cyber', gr: 'bg-gradient-to-r from-pink-500 to-purple-600' },
                  { key: 'Jade', gr: 'bg-gradient-to-r from-emerald-400 to-teal-650' }
                ].map((g, i) => (
                  <button
                    key={i}
                    title={g.key}
                    onClick={() => setAppGrad(g.gr)}
                    className={`h-4.5 rounded cursor-pointer ${g.gr} border border-black/40 relative flex items-center justify-center ${appGrad === g.gr ? 'ring-2 ring-white' : 'opacity-70'}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleCreateAppState}
            disabled={!appName || !appUrl}
            className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 hover:shadow-lg disabled:opacity-40 transition-all text-white font-bold cursor-pointer grid place-items-center"
          >
            Lanzar y Anclar Acceso Rápido
          </button>
          
          {showShortcutSuccess && (
            <span className="text-[9px] text-emerald-400 text-center font-semibold block animate-pulse">¡Shortcut anclado con éxito al tablero!</span>
          )}
        </div>

        {/* Existing Custom Shortcuts drawer lists for clear management */}
        {customCreatedApps.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">Tus Accesos Personales ({customCreatedApps.length})</span>
            <div className="space-y-1 max-h-32 overflow-y-auto pr-1.5 scrollbar-thin">
              {customCreatedApps.map(item => (
                <div 
                  key={item.id} 
                  className="flex items-center justify-between p-2 bg-slate-950/20 rounded-lg border border-white/5 text-[10px]"
                >
                  <div className="flex items-center space-x-2 truncate">
                    <div className={`w-6.5 h-6.5 rounded-md flex items-center justify-center text-white ${item.color}`}>
                      <Lucide.Globe size={11} />
                    </div>
                    <div className="truncate">
                      <span className="font-bold text-slate-200 block truncate">{item.name}</span>
                      <span className="text-[8px] text-slate-500 font-mono block truncate">{item.url}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteCustomShortcut(item.id)}
                    className="p-1 rounded text-red-400 hover:bg-red-950/20 active:scale-90 transition"
                  >
                    <Lucide.Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
