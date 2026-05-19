import React, { useState, useEffect, useRef } from 'react';
import * as Lucide from 'lucide-react';
import { LauncherSettings, NoteItem, MusicTrack, WeatherInfo, SystemApp } from '../types';

// Helper to look up Lucide icons dynamically safely
export const DynamicIcon = ({ name, className, size = 18 }: { name: string; className?: string; size?: number }) => {
  const IconComponent = (Lucide as any)[name];
  if (!IconComponent) {
    return <Lucide.AppWindow className={className} size={size} />;
  }
  return <IconComponent className={className} size={size} />;
};

/* =========================================================================
   1. TERMINAL APP
   ========================================================================= */
interface TerminalProps {
  settings: LauncherSettings;
  updateSettings: (s: Partial<LauncherSettings>) => void;
  onAddCustomApp: (app: Omit<SystemApp, 'id'>) => void;
  appsList: SystemApp[];
}

export const TerminalApp: React.FC<TerminalProps> = ({ settings, updateSettings, onAddCustomApp, appsList }) => {
  const [history, setHistory] = useState<string[]>([
    'Welcome to Aura OS Terminal [Version 4.0.2]',
    'Type "help" to see available commands.',
    ''
  ]);
  const [inputValue, setInputValue] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [history]);

  const execCommand = (cmdStr: string) => {
    const trimmed = cmdStr.trim();
    if (!trimmed) return;

    const parts = trimmed.split(' ');
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    let output: string[] = [`aura-user@auraos:~$ ${trimmed}`];

    switch (command) {
      case 'help':
        output.push(
          'Available commands:',
          '  help               Show this manual',
          '  ls                 List all launcher icons/apps',
          '  clear              Clear screen console',
          '  neofetch           Display simulated OS system parameters',
          '  cat welcome.txt    Display system manifesto',
          '  theme <color>      Set accent theme (violet, indigo, sky, emerald, amber, fuchsia, fuchsia_dark, rose)',
          '  wallpaper <mode>   Set preset wallpaper (cosmic, nature, gold, obsidian)',
          '  calc <expression>  Quick math calculation (e.g. 50*2+5)',
          '  sound <on/off>     Toggle launcher system interface feedback sound',
          '  addapp <name> <url> Add a custom visual app web-shortcut to desktop'
        );
        break;

      case 'ls':
        output.push('Launcher Dashboard Icons:');
        appsList.forEach(app => {
          output.push(`  - [${app.category.toUpperCase()}] ${app.name} (${app.isNative ? 'Native Tool' : 'Web Resource'})`);
        });
        break;

      case 'clear':
        setHistory([]);
        return;

      case 'neofetch':
        output.push(
          '   ,---.                Aura OS: 4.0.2-LTS',
          '  /  _  \\               Kernel: WebHost Client v2026',
          ' /  / \\  \\              Uptime: 2 hours, 14 mins',
          '|   |  |  |             Shell: aura-bash-js 1.4',
          '|   |--|  |             Resolution: Viewport Responsive',
          '|   |  |  |             Window Manager: AuraWM glassmorphism',
          ' \\  \\_/  /              Device Model: ' + settings.deviceType.toUpperCase() + ' Simulator',
          '  \\_____/               Accent Color: ' + settings.accentColor.toUpperCase(),
          '                        Icon Radius: ' + settings.iconRadius.toUpperCase(),
          '                        Layout Density: ' + settings.layoutDensity.toUpperCase()
        );
        break;

      case 'cat':
        if (args[0] === 'welcome.txt') {
          output.push(
            '=====================================================',
            '                    AURA OS LAUNCHER',
            '=====================================================',
            'Designed with love to empower desktop/tablet/phone builders',
            'with fluid operating experiences, beautiful glassy themes,',
            'custom layout matrices, and offline storage. v4.0.2',
            'A true visual sandbox.'
          );
        } else {
          output.push(`cat: ${args[0] || 'no file'}: No such file or directory. Try: cat welcome.txt`);
        }
        break;

      case 'theme':
        if (!args[0]) {
          output.push('Usage: theme <indigo | amber | sky | emerald | rose | violet | purple>');
        } else {
          const c = args[0].toLowerCase();
          const validColors = ['indigo', 'amber', 'sky', 'emerald', 'rose', 'violet', 'purple', 'fuchsia'];
          if (validColors.includes(c)) {
            updateSettings({ accentColor: c });
            output.push(`System accent color changed successfully to key: ${c}`);
          } else {
            output.push(`Unknown accent key. Choose from: ${validColors.join(', ')}`);
          }
        }
        break;

      case 'wallpaper':
        if (!args[0]) {
          output.push('Usage: wallpaper <cosmic | nature | gold | obsidian | charcoal>');
        } else {
          const w = args[0].toLowerCase();
          const wallpaperPresets: Record<string, string> = {
            cosmic: 'cosmic',
            nature: 'nature',
            gold: 'gold',
            charcoal: 'bg-gradient-to-br from-slate-900 via-slate-800 to-zinc-900',
            obsidian: 'bg-gradient-to-tr from-stone-950 via-zinc-900 to-neutral-950'
          };
          if (wallpaperPresets[w]) {
            updateSettings({ wallpaper: wallpaperPresets[w] });
            output.push(`Wallpaper updated successfully to preset: ${w}`);
          } else {
            output.push(`Unknown preset. Options: cosmic, nature, gold, obsidian, charcoal`);
          }
        }
        break;

      case 'calc':
        if (!args[0]) {
          output.push('Usage: calc <math expression> (e.g. "calc (3+5)*10")');
        } else {
          try {
            const expression = args.join('');
            // Safe mathematical evaluation (no eval of arbitrary strings)
            const cleanExpr = expression.replace(/[^0-9+\-*/().]/g, '');
            const result = Function(`"use strict"; return (${cleanExpr})`)();
            output.push(`Result: ${result}`);
          } catch (e) {
            output.push('Math Error: Invalid calculation syntax.');
          }
        }
        break;

      case 'sound':
        if (args[0] === 'on' || args[0] === 'off') {
          updateSettings({ enableSound: args[0] === 'on' });
          output.push(`Sound triggers modified to: ${args[0].toUpperCase()}`);
        } else {
          output.push('Usage: sound <on | off>');
        }
        break;

      case 'addapp':
        if (args.length < 2) {
          output.push('Usage: addapp <Name> <URL> (e.g. addapp Wikipedia https://wikipedia.org)');
        } else {
          const name = args[0];
          const url = args[1].startsWith('http') ? args[1] : `https://${args[1]}`;
          onAddCustomApp({
            name,
            icon: 'Globe',
            color: 'bg-gradient-to-r from-indigo-500 to-blue-600',
            isNative: false,
            url,
            category: 'web'
          });
          output.push(`Short-cut "${name}" launched successfully! App added to client desktop app list.`);
        }
        break;

      default:
        output.push(`bash: command status unrecognized: "${command}". Type "help" to see guidelines.`);
    }

    setHistory(prev => [...prev, ...output, '']);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      execCommand(inputValue);
      setInputValue('');
    }
  };

  return (
    <div id="app_terminal" className="flex flex-col h-full bg-black/95 font-mono text-emerald-400 text-sm overflow-hidden rounded-b-lg select-text scanline relative">
      <div 
        ref={containerRef}
        className="flex-1 p-4 overflow-y-auto space-y-1.5 scrollbar-thin max-h-full"
      >
        {history.map((line, index) => (
          <div key={index} className="whitespace-pre-wrap leading-relaxed">
            {line}
          </div>
        ))}
      </div>
      <div className="flex items-center p-3 border-t border-emerald-950/45 bg-zinc-950/60 shrink-0">
        <span className="text-emerald-500 font-bold mr-2">aura-user@auraos:~$</span>
        <input 
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type console command..."
          className="flex-1 bg-transparent border-none outline-none text-emerald-300 placeholder-emerald-800 caret-emerald-400"
          autoFocus
        />
      </div>
    </div>
  );
};


/* =========================================================================
   2. NOTES PAD APP
   ========================================================================= */
interface NotesProps {
  accentColor: string;
}

const PRESET_NOTES: NoteItem[] = [
  {
    id: 'note-1',
    title: '🚀 Launcher Features to Test',
    content: '1. Change devices with the top toggle bar (Computers, Tablets, Phones!)\n2. Open Settings to select beautiful cosmic, nature or geometric dark gold wallpapers.\n3. Type interactive commands in Terminal (e.g. "neofetch" or "neofetch")!\n4. Run the paint app to design visual doodles!\n5. Add a custom link shortcut like "youtube.com" to the home screens!',
    timestamp: 'Hoy, 10:30 AM',
    category: 'Sugerencias',
    colorHex: 'amber'
  },
  {
    id: 'note-2',
    title: '💡 Idea de Personalización',
    content: 'Crear un tema con fondo translúcido y bordes "squircle" tipo iOS para la simulación del tablet. Le da un aspecto premium muy agradable con el gradiente violeta.',
    timestamp: 'Ayer, 4:15 PM',
    category: 'Ideas',
    colorHex: 'purple'
  }
];

export const NotesApp: React.FC<NotesProps> = ({ accentColor }) => {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [activeNote, setActiveNote] = useState<NoteItem | null>(null);
  const [search, setSearch] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // Load from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem('aura_notes');
    if (saved) {
      setNotes(JSON.parse(saved));
    } else {
      setNotes(PRESET_NOTES);
      localStorage.setItem('aura_notes', JSON.stringify(PRESET_NOTES));
    }
  }, []);

  const saveNotes = (updated: NoteItem[]) => {
    setNotes(updated);
    localStorage.setItem('aura_notes', JSON.stringify(updated));
  };

  const handleCreate = () => {
    const newNote: NoteItem = {
      id: `note-${Date.now()}`,
      title: 'Nueva Nota',
      content: 'Escribe tu contenido aquí...',
      timestamp: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) + ', ' + new Date().toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }),
      category: 'Notas',
      colorHex: 'indigo'
    };
    const updated = [newNote, ...notes];
    saveNotes(updated);
    setActiveNote(newNote);
    setIsEditing(true);
  };

  const handleUpdate = (updatedNote: NoteItem) => {
    const updated = notes.map(n => n.id === updatedNote.id ? updatedNote : n);
    saveNotes(updated);
    setActiveNote(updatedNote);
  };

  const handleDelete = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = notes.filter(n => n.id !== id);
    saveNotes(updated);
    if (activeNote?.id === id) {
      setActiveNote(null);
      setIsEditing(false);
    }
  };

  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(search.toLowerCase()) || 
    n.content.toLowerCase().includes(search.toLowerCase())
  );

  const getAccentClass = (col?: string) => {
    switch (col) {
      case 'amber': return 'border-amber-500 bg-amber-500/10';
      case 'purple': return 'border-purple-500 bg-purple-500/10';
      case 'rose': return 'border-rose-500 bg-rose-500/10';
      case 'emerald': return 'border-emerald-500 bg-emerald-500/10';
      default: return 'border-indigo-500 bg-indigo-500/10';
    }
  };

  return (
    <div className="flex h-full bg-slate-900/90 text-slate-100 select-text rounded-b-lg overflow-hidden">
      {/* Sidebar List */}
      <div className={`w-1/3 border-r border-slate-800 flex flex-col h-full bg-slate-950/40 shrink-0 ${isEditing && activeNote ? 'hidden sm:flex' : 'flex'}`}>
        <div className="p-3 border-b border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Bloc de Notas</span>
            <button 
              onClick={handleCreate}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700/80 active:scale-95 transition-all text-slate-200"
            >
              <Lucide.Plus size={15} />
            </button>
          </div>
          <div className="relative">
            <input 
              type="text" 
              placeholder="Buscar nota..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs pl-8 pr-2.5 py-1.5 bg-slate-800/80 rounded-md border border-slate-700/50 focus:border-slate-500 outline-none placeholder-slate-500"
            />
            <Lucide.Search size={12} className="absolute left-2.5 top-2.5 text-slate-500Heading text-slate-400" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 scrollbar-thin">
          {filteredNotes.length === 0 ? (
            <p className="text-center text-xs text-slate-600 mt-8 py-4">No hay notas guardadas</p>
          ) : (
            filteredNotes.map(n => (
              <div
                key={n.id}
                onClick={() => {
                  setActiveNote(n);
                  setIsEditing(true);
                }}
                className={`p-2.5 rounded-lg border-l-3 cursor-pointer transition-all ${getAccentClass(n.colorHex)} ${activeNote?.id === n.id ? 'bg-slate-800/80 ring-1 ring-white/10' : 'hover:bg-slate-800/40 bg-slate-900/40'}`}
              >
                <div className="flex justify-between items-start">
                  <h4 className="text-xs font-semibold text-slate-200 truncate pr-2 max-w-[85%]">{n.title}</h4>
                  <button 
                    onClick={(e) => handleDelete(n.id, e)}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-slate-700 text-slate-500 hover:text-slate-300"
                  >
                    <Lucide.Trash2 size={11} />
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-1">{n.content}</p>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-[9px] text-slate-500">{n.timestamp}</span>
                  <span className="text-[8px] uppercase tracking-wider text-slate-400 font-bold bg-slate-800 px-1 py-0.5 rounded">{n.category}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Editor Main */}
      <div className={`flex-1 flex flex-col h-full bg-slate-900/40 ${!isEditing || !activeNote ? 'hidden sm:flex items-center justify-center' : 'flex'}`}>
        {activeNote ? (
          <div className="flex-1 flex flex-col p-4 space-y-3 h-full">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
              <button 
                onClick={() => setIsEditing(false)}
                className="p-1 rounded bg-slate-850 text-slate-400 hover:text-slate-200 hover:bg-slate-800 sm:hidden flex items-center pr-2"
              >
                <Lucide.ChevronLeft size={16} /> <span className="text-xs">Notas</span>
              </button>
              
              <div className="flex items-center space-x-1.5 ml-auto">
                {/* Category color select */}
                {['indigo', 'amber', 'purple', 'rose', 'emerald'].map(col => (
                  <button
                    key={col}
                    onClick={() => handleUpdate({ ...activeNote, colorHex: col })}
                    className={`w-3.5 h-3.5 rounded-full border border-black/40 ${
                      col === 'indigo' ? 'bg-indigo-500' :
                      col === 'amber' ? 'bg-amber-500' :
                      col === 'purple' ? 'bg-purple-500' :
                      col === 'rose' ? 'bg-rose-500' : 'bg-emerald-500'
                    } ${activeNote.colorHex === col ? 'ring-2 ring-white scale-110' : 'scale-90 hover:scale-100'}`}
                  />
                ))}
                
                <button 
                  onClick={() => handleDelete(activeNote.id)}
                  className="p-1.5 rounded bg-red-950/20 text-red-400 hover:bg-red-900/30 transition-colors ml-2"
                >
                  <Lucide.Trash2 size={13} />
                </button>
              </div>
            </div>

            <input 
              type="text" 
              value={activeNote.title}
              onChange={(e) => handleUpdate({ ...activeNote, title: e.target.value })}
              className="text-sm font-bold bg-transparent border-none outline-none text-slate-100 placeholder-slate-600 w-full"
              placeholder="Título de la nota"
            />

            <div className="flex items-center space-x-2">
              <span className="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded flex items-center">
                Tag: <input 
                  type="text" 
                  value={activeNote.category}
                  onChange={(e) => handleUpdate({ ...activeNote, category: e.target.value })}
                  className="bg-transparent border-none outline-none font-semibold text-slate-200 ml-1 w-16" 
                />
              </span>
              <span className="text-[9px] text-slate-500 font-mono">Modificado: {activeNote.timestamp}</span>
            </div>

            <textarea 
              value={activeNote.content}
              onChange={(e) => handleUpdate({ ...activeNote, content: e.target.value })}
              className="flex-1 w-full text-xs text-slate-300 bg-transparent border-none outline-none resize-none placeholder-slate-700 leading-relaxed font-sans mt-2"
              placeholder="Empieza a redactar tus ideas..."
            />
          </div>
        ) : (
          <div className="text-center space-y-2 p-6 max-w-sm">
            <Lucide.FileText size={32} className="mx-auto text-slate-700" />
            <h3 className="text-sm font-semibold text-slate-400">Aura Notes</h3>
            <p className="text-xs text-slate-500">Crea o selecciona una nota del panel izquierdo para empezar a escribir.</p>
            <button 
              onClick={handleCreate}
              className="px-3.5 py-1.5 text-xs rounded-lg bg-indigo-600 hover:bg-indigo-500 active:scale-95 transition-all font-semibold shadow-lg shadow-indigo-600/20"
            >
              Crear tu primera nota
            </button>
          </div>
        )}
      </div>
    </div>
  );
};


/* =========================================================================
   3. MUSIC PLAYER (Sonic Player WITH Simulated Realtime HTML Canvas Equaliser)
   ========================================================================= */
export const MUSIC_PLAYLIST: MusicTrack[] = [
  {
    id: 'track-1',
    title: 'Neon Horizon',
    artist: 'Wayfarer Synth',
    album: 'Retro Future Wave',
    duration: 180,
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=60',
    audioSeed: 'neon_horizon'
  },
  {
    id: 'track-2',
    title: 'Digital Rain',
    artist: 'Aura Protocol',
    album: 'Megacity Raindrops',
    duration: 215,
    coverUrl: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=150&auto=format&fit=crop&q=60',
    audioSeed: 'digital_rain'
  },
  {
    id: 'track-3',
    title: 'Outrun Solar Drive',
    artist: 'Cruising Grid',
    album: 'Redshift Sunset',
    duration: 145,
    coverUrl: 'https://images.unsplash.com/photo-1547394765-185e1e68f34e?w=150&auto=format&fit=crop&q=60',
    audioSeed: 'outrun'
  },
  {
    id: 'track-4',
    title: 'Ethereal Space',
    artist: 'Nebula Lounge',
    album: 'Vessel of Light',
    duration: 240,
    coverUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=60',
    audioSeed: 'ethereal'
  }
];

export const MusicPlayerApp: React.FC = () => {
  const [playlist] = useState<MusicTrack[]>(MUSIC_PLAYLIST);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);

  const visualizerRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);
  const timerRef = useRef<any>(null);

  const currentTrack = playlist[currentIdx];

  // Simulated Track Progress interval
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentTime(t => {
          if (t >= currentTrack.duration) {
            // Next track
            handleNext();
            return 0;
          }
          return t + 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, currentIdx]);

  // Audio Equalizer Canvas animation
  useEffect(() => {
    const canvas = visualizerRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrame: number;
    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barCount = 28;
      const spacing = 4;
      const barWidth = (canvas.width - (barCount - 1) * spacing) / barCount;

      phase += 0.05;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < barCount; i++) {
        // Calculate a nice futuristic simulated equalizer bar height
        let multiplier = isPlaying ? Math.sin(phase + i * 0.3) * 0.4 + 0.6 : 0.05 + Math.sin(i * 0.5) * 0.04;
        
        // Add random spikes if playing to look organic
        if (isPlaying && Math.random() > 0.82) {
          multiplier += Math.random() * 0.3;
        }

        const maxBarHeight = canvas.height * 0.85;
        const currentHeight = Math.max(3, multiplier * maxBarHeight);

        // Generate neon gradient
        const grad = ctx.createLinearGradient(0, canvas.height, 0, canvas.height - currentHeight);
        grad.addColorStop(0, 'rgba(124, 58, 237, 0.95)'); // Violet 600
        grad.addColorStop(0.5, 'rgba(236, 72, 153, 0.85)'); // Pink 500
        grad.addColorStop(1, 'rgba(96, 165, 250, 0.95)'); // Blue 400

        ctx.fillStyle = grad;
        // Rounded bars
        ctx.beginPath();
        const x = i * (barWidth + spacing);
        const y = canvas.height - currentHeight;
        ctx.roundRect(x, y, barWidth, currentHeight, [3, 3, 0, 0]);
        ctx.fill();
      }

      animFrame = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animFrame);
    };
  }, [isPlaying, currentIdx]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    setCurrentTime(0);
    setCurrentIdx((currentIdx + 1) % playlist.length);
  };

  const handlePrev = () => {
    setCurrentTime(0);
    setCurrentIdx((currentIdx - 1 + playlist.length) % playlist.length);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentTime(parseInt(e.target.value));
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/95 text-slate-100 rounded-b-lg overflow-hidden relative font-sans">
      <div className="flex-1 overflow-y-auto p-4 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden md:max-h-[75%] select-none scrollbar-thin">
        {/* Track Cover Meta */}
        <div className="flex flex-col items-center text-center space-y-3 shrink-0 mx-auto md:w-1/2">
          <div className="relative group">
            <img 
              src={currentTrack.coverUrl} 
              alt={currentTrack.title} 
              referrerPolicy="no-referrer"
              className={`w-32 h-32 md:w-36 md:h-36 object-cover rounded-2xl shadow-xl border-3 border-purple-500/20 transition-transform ${isPlaying ? 'animate-pulse scale-102' : 'scale-98'}`}
            />
            {isPlaying && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-2xl">
                <span className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center">
                  <span className="flex space-x-1 items-end h-3">
                    <span className="w-0.5 bg-white h-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <span className="w-0.5 bg-white h-2/3 animate-bounce" style={{ animationDelay: '0.3s' }} />
                    <span className="w-0.5 bg-white h-5/6 animate-bounce" style={{ animationDelay: '0.5s' }} />
                  </span>
                </span>
              </div>
            )}
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 tracking-tight">{currentTrack.title}</h3>
            <p className="text-xs text-slate-400 mt-0.5">{currentTrack.artist}</p>
            <p className="text-[10px] text-slate-600 italic mt-0.5">{currentTrack.album}</p>
          </div>
        </div>

        {/* Playlists sidebar */}
        <div className="w-full md:w-1/2 flex flex-col h-full bg-slate-900/40 rounded-xl border border-slate-800 p-2 space-y-1">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 px-2.5 py-1">Playlist</span>
          <div className="overflow-y-auto max-h-48 md:max-h-36 space-y-1 scrollbar-thin">
            {playlist.map((t, idx) => (
              <div
                key={t.id}
                onClick={() => {
                  setCurrentIdx(idx);
                  setCurrentTime(0);
                  setIsPlaying(true);
                }}
                className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all ${currentIdx === idx ? 'bg-purple-900/30 text-purple-300' : 'hover:bg-slate-800/40 text-slate-300'}`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <span className="text-xs text-slate-500 w-3 text-center">{idx + 1}</span>
                  <div className="truncate text-xs">
                    <span className="font-medium block truncate max-w-[130px]">{t.title}</span>
                    <span className="text-[10px] text-slate-400 truncate max-w-[130px] block">{t.artist}</span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-500">{formatTime(t.duration)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Simulated Audio Equalizer Visualizer */}
      <div className="h-16 bg-slate-950/20 px-4 shrink-0">
        <canvas 
          ref={visualizerRef} 
          width={350} 
          height={64} 
          className="w-full h-full mix-blend-screen opacity-85"
        />
      </div>

      {/* Playback Controls & Progress Bar */}
      <div className="p-4 bg-slate-950 border-t border-slate-900 flex flex-col space-y-3 shrink-0">
        <div className="space-y-1.5 select-none">
          <div className="flex justify-between text-[10px] font-mono text-slate-400">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(currentTrack.duration)}</span>
          </div>
          <input 
            type="range" 
            min="0"
            max={currentTrack.duration}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
          />
        </div>

        <div className="flex items-center justify-between select-none">
          <div className="flex items-center space-x-2.5 w-1/4">
            <button 
              onClick={() => setIsMuted(!isMuted)}
              className="text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
            >
              {isMuted ? <Lucide.VolumeX size={15} /> : <Lucide.Volume2 size={15} />}
            </button>
            <input 
              type="range" 
              min="0"
              max="100"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseInt(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-12 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500 hidden sm:block"
            />
          </div>

          <div className="flex items-center space-x-4">
            <button 
              onClick={handlePrev}
              className="p-1.5 rounded-full hover:bg-slate-900 text-slate-300 hover:text-white transition-all active:scale-90 cursor-pointer"
            >
              <Lucide.SkipBack size={18} />
            </button>
            <button 
              onClick={togglePlay}
              className="p-2.5 rounded-full bg-purple-600 hover:bg-purple-500 text-white transition-all transform active:scale-90 shadow-lg shadow-purple-600/30 cursor-pointer"
            >
              {isPlaying ? <Lucide.Pause size={18} /> : <Lucide.Play size={18} className="translate-x-0.5" />}
            </button>
            <button 
              onClick={handleNext}
              className="p-1.5 rounded-full hover:bg-slate-900 text-slate-300 hover:text-white transition-all active:scale-90 cursor-pointer"
            >
              <Lucide.SkipForward size={18} />
            </button>
          </div>

          {/* Source badge indicator */}
          <div className="w-1/4 text-right">
            <span className="hidden sm:inline-block text-[8px] bg-slate-900 text-purple-400 border border-purple-900/55 px-1.5 py-0.5 rounded uppercase tracking-wider font-bold">
              AUDIO-STRETCHED
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};


/* =========================================================================
   4. WEATHER APP (Meteor App WITH Animated particle conditions)
   ========================================================================= */
const CITIES_WEATHER: Record<string, WeatherInfo> = {
  tokyo: {
    city: 'Tokio',
    temperature: 19,
    condition: 'cloudy',
    humidity: 65,
    windSpeed: 12,
    hourly: [
      { time: '13:00', temp: 19, icon: 'Cloud' },
      { time: '15:00', temp: 21, icon: 'CloudSun' },
      { time: '17:00', temp: 18, icon: 'CloudSun' },
      { time: '19:00', temp: 15, icon: 'Cloud' },
      { time: '21:00', temp: 13, icon: 'Cloud' }
    ],
    forecast: [
      { day: 'Mar', temp: 20, minTemp: 13, maxTemp: 22, condition: 'cloudy' },
      { day: 'Mié', temp: 18, minTemp: 11, maxTemp: 19, condition: 'rainy' },
      { day: 'Jue', temp: 22, minTemp: 14, maxTemp: 24, condition: 'sunny' },
      { day: 'Vie', temp: 25, minTemp: 16, maxTemp: 26, condition: 'sunny' },
      { day: 'Sáb', temp: 17, minTemp: 12, maxTemp: 19, condition: 'stormy' }
    ]
  },
  newyork: {
    city: 'Nueva York',
    temperature: 15,
    condition: 'sunny',
    humidity: 40,
    windSpeed: 18,
    hourly: [
      { time: '13:00', temp: 15, icon: 'Sun' },
      { time: '15:00', temp: 16, icon: 'Sun' },
      { time: '17:00', temp: 14, icon: 'Sun' },
      { time: '19:00', temp: 11, icon: 'Cloud' },
      { time: '21:00', temp: 9, icon: 'Cloud' }
    ],
    forecast: [
      { day: 'Mar', temp: 16, minTemp: 8, maxTemp: 17, condition: 'sunny' },
      { day: 'Mié', temp: 14, minTemp: 7, maxTemp: 15, condition: 'cloudy' },
      { day: 'Jue', temp: 12, minTemp: 5, maxTemp: 13, condition: 'rainy' },
      { day: 'Vie', temp: 15, minTemp: 9, maxTemp: 16, condition: 'sunny' },
      { day: 'Sáb', temp: 18, minTemp: 11, maxTemp: 19, condition: 'sunny' }
    ]
  },
  london: {
    city: 'Londres',
    temperature: 11,
    condition: 'rainy',
    humidity: 90,
    windSpeed: 24,
    hourly: [
      { time: '13:00', temp: 11, icon: 'CloudRain' },
      { time: '15:00', temp: 12, icon: 'CloudRain' },
      { time: '17:00', temp: 11, icon: 'Cloud' },
      { time: '19:00', temp: 9, icon: 'Cloud' },
      { time: '21:00', temp: 8, icon: 'Cloud' }
    ],
    forecast: [
      { day: 'Mar', temp: 12, minTemp: 8, maxTemp: 13, condition: 'rainy' },
      { day: 'Mié', temp: 11, minTemp: 6, maxTemp: 12, condition: 'cloudy' },
      { day: 'Jue', temp: 10, minTemp: 5, maxTemp: 11, condition: 'rainy' },
      { day: 'Vie', temp: 13, minTemp: 8, maxTemp: 14, condition: 'sunny' },
      { day: 'Sáb', temp: 14, minTemp: 9, maxTemp: 15, condition: 'cloudy' }
    ]
  },
  madrid: {
    city: 'Madrid',
    temperature: 24,
    condition: 'sunny',
    humidity: 32,
    windSpeed: 10,
    hourly: [
      { time: '13:00', temp: 24, icon: 'Sun' },
      { time: '15:00', temp: 26, icon: 'Sun' },
      { time: '17:00', temp: 25, icon: 'Sun' },
      { time: '19:00', temp: 22, icon: 'CloudSun' },
      { time: '21:00', temp: 18, icon: 'Cloud' }
    ],
    forecast: [
      { day: 'Mar', temp: 26, minTemp: 15, maxTemp: 28, condition: 'sunny' },
      { day: 'Mié', temp: 25, minTemp: 14, maxTemp: 27, condition: 'sunny' },
      { day: 'Jue', temp: 22, minTemp: 12, maxTemp: 24, condition: 'cloudy' },
      { day: 'Vie', temp: 24, minTemp: 13, maxTemp: 25, condition: 'sunny' },
      { day: 'Sáb', temp: 27, minTemp: 16, maxTemp: 29, condition: 'sunny' }
    ]
  }
};

export const WeatherApp: React.FC = () => {
  const [cityKey, setCityKey] = useState('tokyo');
  const [isCelsius, setIsCelsius] = useState(true);

  const weather = CITIES_WEATHER[cityKey] || CITIES_WEATHER.tokyo;

  const getTemp = (c: number) => {
    if (isCelsius) return `${c}°C`;
    return `${Math.round(c * 1.8 + 32)}°F`;
  };

  const getWeatherIcon = (condition: string, size = 28) => {
    switch (condition) {
      case 'sunny': return <Lucide.Sun className="text-amber-400 animate-spin-slow" size={size} />;
      case 'cloudy': return <Lucide.Cloud className="text-slate-350 animate-pulse" size={size} />;
      case 'rainy': return <Lucide.CloudRain className="text-blue-400" size={size} />;
      case 'snowy': return <Lucide.CloudSnow className="text-sky-200" size={size} />;
      case 'stormy': return <Lucide.CloudLightning className="text-violet-400" size={size} />;
      default: return <Lucide.CloudSun className="text-amber-300" size={size} />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-sky-900/90 to-indigo-950/95 text-slate-100 rounded-b-lg overflow-y-auto overflow-x-hidden p-4 space-y-4 scrollbar-thin select-none">
      {/* Search selection tab */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center space-x-1">
          <Lucide.MapPin size={13} className="text-sky-400" />
          <select 
            value={cityKey} 
            onChange={(e) => setCityKey(e.target.value)}
            className="bg-transparent text-xs text-slate-200 font-bold outline-none cursor-pointer border-none"
          >
            <option value="tokyo" className="text-slate-900 bg-slate-100 font-sans">Tokio, JP</option>
            <option value="newyork" className="text-slate-900 bg-slate-100 font-sans">Nueva York, US</option>
            <option value="london" className="text-slate-900 bg-slate-100 font-sans">Londres, UK</option>
            <option value="madrid" className="text-slate-900 bg-slate-100 font-sans">Madrid, ES</option>
          </select>
        </div>
        <div className="flex bg-white/10 p-0.5 rounded-lg border border-white/5 text-[9px] font-bold overflow-hidden">
          <button 
            onClick={() => setIsCelsius(true)}
            className={`px-1.5 py-0.5 rounded transition-all cursor-pointer ${isCelsius ? 'bg-sky-500 text-white shadow' : 'text-slate-400'}`}
          >
            °C
          </button>
          <button 
            onClick={() => setIsCelsius(false)}
            className={`px-1.5 py-0.5 rounded transition-all cursor-pointer ${!isCelsius ? 'bg-sky-500 text-white shadow' : 'text-slate-400'}`}
          >
            °F
          </button>
        </div>
      </div>

      {/* Main Temp Banner */}
      <div className="flex items-center justify-between py-2 text-center md:text-left">
        <div>
          <h2 className="text-2xl font-black tracking-tight">{weather.city}</h2>
          <p className="text-[10px] text-sky-200 capitalize tracking-wider font-semibold">Predicción Climática en Tiempo Real</p>
          <div className="flex items-baseline space-x-2 mt-1 justify-center md:justify-start">
            <span className="text-4xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-white">{getTemp(weather.temperature)}</span>
            <span className="text-xs text-sky-200 capitalize font-medium">{weather.condition === 'sunny' ? 'Despejado' : weather.condition === 'cloudy' ? 'Nublado' : weather.condition === 'rainy' ? 'Lluvia' : weather.condition}</span>
          </div>
        </div>
        <div className="p-4 bg-white/5 rounded-2xl border border-white/10 shrink-0">
          {getWeatherIcon(weather.condition, 45)}
        </div>
      </div>

      {/* Wind Humidity metrics */}
      <div className="grid grid-cols-2 gap-2 bg-black/20 rounded-xl border border-white/5 p-3 text-center">
        <div>
          <span className="text-[10px] font-semibold text-sky-300 block">Humedad</span>
          <span className="text-xs font-bold font-mono mt-0.5 inline-block">{weather.humidity}%</span>
        </div>
        <div>
          <span className="text-[10px] font-semibold text-sky-300 block">Velocidad Viento</span>
          <span className="text-xs font-bold font-mono mt-0.5 inline-block">{weather.windSpeed} km/h</span>
        </div>
      </div>

      {/* Hourly Forecast */}
      <div className="space-y-1.5">
        <span className="text-[9px] font-bold tracking-wider uppercase text-sky-300">Próximas Horas</span>
        <div className="flex items-center justify-between gap-1.5 overflow-x-auto pb-1">
          {weather.hourly.map((h, i) => (
            <div key={i} className="flex-1 bg-white/5 border border-white/5 p-2 rounded-lg text-center space-y-1 min-w-[50px]">
              <span className="text-[9px] text-sky-200 font-mono">{h.time}</span>
              <div className="flex justify-center my-1.5">{getWeatherIcon(h.icon.toLowerCase() === 'sun' ? 'sunny' : h.icon.toLowerCase() === 'cloudrain' ? 'rainy' : 'cloudy', 15)}</div>
              <span className="text-[10px] font-mono font-bold">{getTemp(h.temp)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 5 Day Outlook */}
      <div className="space-y-1.5">
        <span className="text-[9px] font-bold tracking-wider uppercase text-sky-300 font-sans">Pronóstico de 5 Días</span>
        <div className="space-y-1.5 bg-black/10 rounded-xl p-2.5 border border-white/5">
          {weather.forecast.map((val, i) => (
            <div key={i} className="flex items-center justify-between text-xs py-1 px-1 border-b border-white/5 last:border-b-0 space-x-2">
              <span className="font-semibold text-slate-300 w-10">{val.day}</span>
              <div className="w-6 text-center">{getWeatherIcon(val.condition, 14)}</div>
              <span className="text-[10px] capitalize text-slate-400 flex-1 truncate text-left max-w-[80px] hidden sm:block">{val.condition === 'sunny' ? 'despejado' : val.condition === 'cloudy' ? 'nublado' : 'lluvia'}</span>
              <div className="flex items-center space-x-2 font-mono text-[10px]">
                <span className="text-slate-400">{getTemp(val.minTemp)}</span>
                <div className="w-8 h-1 bg-sky-950 rounded-full overflow-hidden relative">
                  <div className="absolute right-0 top-0 bottom-0 bg-sky-400 w-2/3" />
                </div>
                <span className="text-amber-200 font-bold">{getTemp(val.maxTemp)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};


/* =========================================================================
   5. CALCULATOR (Completely WORKING mathematical calculator)
   ========================================================================= */
export const CalculatorApp: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [isDone, setIsDone] = useState(false);

  const handleNum = (num: string) => {
    if (isDone) {
      setDisplay(num);
      setEquation(num);
      setIsDone(false);
    } else {
      if (display === '0') {
        setDisplay(num);
        setEquation(num);
      } else {
        setDisplay(display + num);
        setEquation(equation + num);
      }
    }
  };

  const handleOp = (op: string) => {
    setIsDone(false);
    // Replace symbol for visual display
    let dispOp = op;
    if (op === '*') dispOp = '×';
    if (op === '/') dispOp = '÷';

    setDisplay(display + ' ' + dispOp + ' ');
    setEquation(equation + op);
  };

  const handleClear = () => {
    setDisplay('0');
    setEquation('');
    setIsDone(false);
  };

  const handleDelete = () => {
    if (display.length <= 1) {
      setDisplay('0');
      setEquation('');
    } else {
      // Check if deleting a structured space op
      if (display.endsWith(' ')) {
        setDisplay(display.slice(0, -3));
        setEquation(equation.slice(0, -1));
      } else {
        setDisplay(display.slice(0, -1));
        setEquation(equation.slice(0, -1));
      }
    }
  };

  const handleEqual = () => {
    try {
      if (!equation) return;
      // Evaluate result safely in sandbox
      const expr = equation.replace(/[^0-9+\-*/().]/g, '');
      const result = Function(`"use strict"; return (${expr})`)();
      
      const roundedResult = Math.round(result * 1000000) / 1000000;
      const historyLine = `${display} = ${roundedResult}`;
      
      setHistory(prev => [historyLine, ...prev].slice(0, 5));
      setDisplay(String(roundedResult));
      setEquation(String(roundedResult));
      setIsDone(true);
    } catch {
      setDisplay('Error');
      setEquation('');
      setIsDone(true);
    }
  };

  return (
    <div className="flex h-full bg-slate-900 text-white rounded-b-lg overflow-hidden font-sans select-none">
      <div className="flex-1 flex flex-col p-3 space-y-3 justify-between h-full bg-slate-900/50">
        {/* Memory Display Screen */}
        <div className="bg-slate-950/80 rounded-xl p-3 border border-slate-800 text-right space-y-1">
          <div className="text-[10px] font-mono text-slate-500 min-h-4 truncate">{equation ? display : 'Historial de ecuación'}</div>
          <div className="text-xl font-bold font-mono tracking-tight truncate text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-white">{display}</div>
        </div>

        {/* Action button Grid */}
        <div className="grid grid-cols-4 gap-2 flex-1">
          <button onClick={handleClear} className="bg-red-950/40 text-red-400 border border-red-900/25 py-2.5 rounded-xl font-semibold hover:bg-red-950/60 active:scale-95 text-xs transition-all cursor-pointer">C</button>
          <button onClick={handleDelete} className="bg-slate-850 text-slate-300 py-2.5 rounded-xl border border-slate-800 font-semibold hover:bg-slate-800 active:scale-95 text-xs transition-all cursor-pointer">⌫</button>
          <button onClick={() => handleOp('(')} className="bg-slate-850 text-amber-500 py-2.5 rounded-xl border border-slate-800 font-semibold hover:bg-slate-800 active:scale-95 text-xs transition-all cursor-pointer">(</button>
          <button onClick={() => handleOp(')')} className="bg-slate-850 text-amber-500 py-2.5 rounded-xl border border-slate-800 font-semibold hover:bg-slate-800 active:scale-95 text-xs transition-all cursor-pointer">)</button>

          <button onClick={() => handleNum('7')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">7</button>
          <button onClick={() => handleNum('8')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">8</button>
          <button onClick={() => handleNum('9')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">9</button>
          <button onClick={() => handleOp('/')} className="bg-amber-500/10 text-amber-500 border border-amber-500/20 py-2.5 rounded-xl font-bold hover:bg-amber-500/20 active:scale-95 text-xs transition-all cursor-pointer">÷</button>

          <button onClick={() => handleNum('4')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">4</button>
          <button onClick={() => handleNum('5')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">5</button>
          <button onClick={() => handleNum('6')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">6</button>
          <button onClick={() => handleOp('*')} className="bg-amber-500/10 text-amber-500 border border-amber-500/20 py-2.5 rounded-xl font-bold hover:bg-amber-500/20 active:scale-95 text-xs transition-all cursor-pointer">×</button>

          <button onClick={() => handleNum('1')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">1</button>
          <button onClick={() => handleNum('2')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">2</button>
          <button onClick={() => handleNum('3')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">3</button>
          <button onClick={() => handleOp('-')} className="bg-amber-500/10 text-amber-500 border border-amber-500/20 py-2.5 rounded-xl font-bold hover:bg-amber-500/20 active:scale-95 text-xs transition-all cursor-pointer">-</button>

          <button onClick={() => handleNum('0')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer col-span-2">0</button>
          <button onClick={() => handleNum('.')} className="bg-slate-800 text-slate-100 py-2.5 rounded-xl border border-slate-750 hover:bg-slate-755 hover:border-slate-650 font-bold active:scale-95 text-xs transition-all cursor-pointer">.</button>
          <button onClick={() => handleOp('+')} className="bg-amber-500/10 text-amber-500 border border-amber-500/20 py-2.5 rounded-xl font-bold hover:bg-amber-500/20 active:scale-95 text-xs transition-all cursor-pointer">+</button>
        </div>

        <button 
          onClick={handleEqual}
          className="w-full py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 active:scale-98 transition-all rounded-xl font-bold shadow-lg shadow-amber-600/10 text-xs shrink-0 cursor-pointer"
        >
          = Calcular Expresión
        </button>
      </div>

      {/* Ribbon History Panel */}
      <div className="w-1/3 border-l border-slate-800 bg-slate-950/30 p-2.5 space-y-2 hidden md:block select-none scrollbar-thin">
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">Historial</span>
        <div className="space-y-1.5 overflow-y-auto max-h-48 text-[10px] font-mono text-slate-400">
          {history.length === 0 ? (
            <span className="text-[9px] text-slate-600 block py-4 text-center">Sin cálculos previos</span>
          ) : (
            history.map((h, i) => (
              <div key={i} className="bg-slate-900/70 p-1.5 rounded border border-slate-850 break-all text-right">
                {h}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};


/* =========================================================================
   6. ART PAINT CANVAS (Aura Paint DRAWING tool with canvas rendering)
   ========================================================================= */
export const PaintApp: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState('#a78bfa'); // Violet accent
  const [lineWidth, setLineWidth] = useState(4);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fill canvas initial white
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Save initial state
    saveState();
  }, []);

  const saveState = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();
    
    // Slice forward history if we drew after an undo
    const nextHistory = history.slice(0, historyIndex + 1);
    setHistory([...nextHistory, dataUrl]);
    setHistoryIndex(nextHistory.length);
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = history[historyIndex - 1];
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      setHistoryIndex(historyIndex - 1);
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      saveState();
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveState();
  };

  const downloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'AuraPaint-Doodle.png';
    link.href = canvas.toDataURL();
    link.click();
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-t border-slate-800 rounded-b-lg overflow-hidden font-sans select-none">
      {/* Tool panel */}
      <div className="bg-slate-950 p-2 border-b border-slate-850 flex items-center justify-between gap-1.5 overflow-x-auto select-none grow-0">
        <div className="flex items-center space-x-2 shrink-0">
          <Lucide.Paintbrush size={13} className="text-purple-400" />
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">AuraPaint</span>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {/* Colors */}
          {['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#a78bfa', '#ec4899', '#000000'].map(col => (
            <button
              key={col}
              onClick={() => setColor(col)}
              style={{ backgroundColor: col }}
              className={`w-4 h-4 rounded-full border border-white/20 transition-all ${color === col ? 'ring-2 ring-purple-400 scale-110' : 'scale-90 hover:scale-100'}`}
            />
          ))}
          <input 
            type="color" 
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-5 h-5 rounded cursor-pointer build-none"
          />
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <span className="text-[10px] text-slate-500 font-mono font-bold">Tamaño:</span>
          <input 
            type="range" 
            min="1" 
            max="20" 
            value={lineWidth} 
            onChange={(e) => setLineWidth(parseInt(e.target.value))}
            className="w-16 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
          />
          <span className="text-[10px] text-slate-300 font-mono font-bold w-4">{lineWidth}</span>
        </div>

        <div className="flex items-center space-x-1.5 shrink-0 ml-auto">
          <button 
            onClick={handleUndo} 
            disabled={historyIndex <= 0}
            className="p-1 px-2 text-[10px] rounded bg-slate-850 text-slate-300 hover:bg-slate-800 disabled:opacity-40 transition-all cursor-pointer"
            title="Deshacer"
          >
            <Lucide.Undo2 size={12} />
          </button>
          <button 
            onClick={clearCanvas} 
            className="p-1 px-2 text-[10px] rounded bg-red-950/45 text-red-300 border border-red-900/25 hover:bg-red-950/60 transition-all cursor-pointer"
          >
            Borrar Todo
          </button>
          <button 
            onClick={downloadImage} 
            className="p-1 px-2 text-[10px] rounded bg-purple-650 text-white hover:bg-purple-600 transition-all cursor-pointer flex items-center space-x-1"
          >
            <Lucide.Download size={12} /> <span>Guardar</span>
          </button>
        </div>
      </div>

      {/* Main Canvas Space */}
      <div className="flex-1 bg-slate-800 flex items-center justify-center p-2 h-full overflow-hidden">
        <canvas
          ref={canvasRef}
          width={450}
          height={260}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="bg-white rounded-lg border border-slate-900 shadow-2xl cursor-crosshair non-selectable max-w-full max-h-full"
        />
      </div>
    </div>
  );
};


/* =========================================================================
   7. CAOX AI CHATBOT (Interactive conversational artificial intelligence sandbox companion)
   ========================================================================= */
interface Message {
  sender: 'ai' | 'user';
  text: string;
  time: string;
}

export const CaoxApp: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'ai',
      text: '¡Hola! Soy Caox, el asistente inteligente integrado de Aura OS. 🪐✨ ¿En qué te puedo ayudar hoy en tu espacio de trabajo?',
      time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = () => {
    const text = inputVal.trim();
    if (!text) return;

    const userMessage: Message = {
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputVal('');
    setIsTyping(true);

    // Simulate AI response delay
    setTimeout(() => {
      let reply = 'Interesante pregunta. Como Caox AI, te sugiero explorar todos los efectos de Temas y Estilos en el margen izquierdo. ¡Su diseño de vidrio esmerilado es espectacular!';
      const normalized = text.toLowerCase();
      
      if (normalized.includes('clima') || normalized.includes('tiempo') || normalized.includes('lluvia')) {
        reply = 'El clima de hoy en nuestra simulación parece excelente. ¡Abre la app de "Previsión Clima" en tu dock para consultar temperaturas reales y animaciones celestes!';
      } else if (normalized.includes('escritorio') || normalized.includes('lanzar') || normalized.includes('ventana')) {
        reply = '¡Estás en el Escritorio interactivo! Aquí puedes arrastrar las ventanas desde el encabezado, maximizarlas con el botón verde, o cerrarlas con la cruz. También puedes hacer clic derecho sobre el papel tapiz para abrir menús contextuales rápidos.';
      } else if (normalized.includes('caox') || normalized.includes('quién eres') || normalized.includes('quien eres')) {
        reply = '¡Soy Caox! Tu modelo lingüístico local y co-piloto del simulador Aura OS. Fui creado para darte soporte interactivo en este entorno de diseño.';
      } else if (normalized.includes('terminal') || normalized.includes('consola') || normalized.includes('comando')) {
        reply = 'En la "Consola Terminal" puedes ejecutar comandos muy chulos. Intenta escribir "neofetch" o "help" para ver un listado completo.';
      } else if (normalized.includes('hola') || normalized.includes('saludos')) {
        reply = '¡Hola! Qué gusto saludarte. Espero que estés disfrutando de la fluidez táctil y el look de vidrio esmerilado.';
      }

      const aiMessage: Message = {
        sender: 'ai',
        text: reply,
        time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMessage]);
      setIsTyping(false);
    }, 1000);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-t border-slate-800 rounded-b-lg font-sans text-slate-100 select-none overflow-hidden">
      {/* Search/status bar */}
      <div className="bg-slate-950 p-2 border-b border-white/5 flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 rounded bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center text-white">
            <Lucide.MessageSquareText size={12} />
          </div>
          <span className="text-[10px] text-slate-200 font-bold uppercase tracking-wider">Caox AI Copilot</span>
        </div>
        <div className="flex items-center space-x-1.5 text-[9px] text-[#db2777] bg-[#db2777]/10 px-2 py-0.5 rounded-full border border-[#db2777]/20 font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-ping" />
          <span>Online</span>
        </div>
      </div>

      {/* Messages drawer */}
      <div 
        ref={scrollRef}
        className="flex-1 p-3 overflow-y-auto space-y-3.5 bg-slate-900/40 scrollbar-thin text-left"
      >
        {messages.map((m, idx) => (
          <div 
            key={idx} 
            className={`flex flex-col max-w-[85%] ${m.sender === 'user' ? 'ml-auto items-end text-right' : 'mr-auto items-start text-left'}`}
          >
            <div className={`p-2.5 rounded-2xl text-[11px] leading-relaxed shadow-md ${
              m.sender === 'user' 
                ? 'bg-gradient-to-tr from-[#4f46e5] to-indigo-600 text-white rounded-tr-sm' 
                : 'bg-white/10 border border-white/10 text-slate-100 rounded-tl-sm backdrop-blur-md'
            }`}>
              {m.text}
            </div>
            <span className="text-[7.5px] text-slate-500 font-mono mt-0.5 px-1">{m.time}</span>
          </div>
        ))}
        {isTyping && (
          <div className="mr-auto items-start text-left flex flex-col">
            <div className="bg-white/5 border border-white/5 text-slate-400 p-2 px-3 rounded-2xl rounded-tl-sm text-[10px] flex items-center space-x-1.5 backdrop-blur-sm animate-pulse">
              <span className="font-semibold text-pink-400">Caox está escribiendo</span>
              <div className="flex space-x-0.5">
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Prompt Sender bar bottom */}
      <div className="p-2 border-t border-white/5 bg-slate-950/70 shrink-0 flex items-center space-x-1.5 select-none">
        <input 
          type="text" 
          placeholder="Pregúntale a Caox sobre clima, escritorio o trucos..."
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          className="flex-1 bg-slate-900 border border-white/5 rounded-xl px-3 py-1.5 text-[11px] placeholder-slate-600 outline-none focus:border-indigo-500 text-white font-sans"
        />
        <button 
          onClick={handleSend}
          className="p-1.5 px-3 rounded-xl bg-gradient-to-r from-indigo-500 to-pink-500 text-white font-bold flex items-center justify-center cursor-pointer hover:shadow-lg hover:shadow-indigo-500/25 active:scale-95 transition-all text-[11px]"
        >
          <Lucide.Send size={11} />
        </button>
      </div>
    </div>
  );
};
