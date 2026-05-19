export type DeviceType = 'pc' | 'tablet' | 'phone';

export type IconRadiusType = 'none' | 'md' | 'xl' | 'full';
export type LayoutDensityType = 'compact' | 'cozy' | 'comfortable';
export type IconSizeType = 'sm' | 'md' | 'lg';
export type DockPositionType = 'bottom' | 'left' | 'right';

export interface SystemApp {
  id: string;
  name: string;
  icon: string; // Lucide icon identifier
  color: string; // Tailwind bg-gradient classes
  isNative: boolean; // Is it one of our interactive local simulator apps?
  nativeId?: 'terminal' | 'notes' | 'music' | 'weather' | 'calculator' | 'settings' | 'paint' | 'games' | 'caox';
  url?: string; // Target URL for short-cuts
  category: 'system' | 'productivity' | 'entertainment' | 'utilities' | 'web';
  hidden?: boolean;
}

export interface LauncherSettings {
  deviceType: DeviceType;
  wallpaper: string; // Pre-made asset path, custom image, or CSS gradient
  blurLevel: number; // 0 (none) to 20 (high)
  opacityLevel: number; // custom alpha opacity for desktop UI (e.g. 70%)
  accentColor: string; // Tailwind color prefix: 'indigo', 'rose', 'sky', 'emerald', 'amber', 'purple', 'fuchsia'
  iconRadius: IconRadiusType;
  layoutDensity: LayoutDensityType;
  hideLabels: boolean;
  iconSize: IconSizeType;
  dockPosition: DockPositionType;
  enableSound: boolean;
  notchToggle: boolean; // Phone specific notch style
  showDesktopWidgets: boolean; // PC/Tablet option
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  timestamp: string;
  category?: string;
  colorHex?: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // in seconds
  coverUrl: string;
  audioSeed: string; // used to feed simulated visualizer frequencies
}

export interface WeatherInfo {
  city: string;
  temperature: number; // in celsius
  condition: 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'stormy' | 'windy';
  humidity: number;
  windSpeed: number;
  hourly: { time: string; temp: number; icon: string }[];
  forecast: { day: string; temp: number; minTemp: number; maxTemp: number; condition: string }[];
}

export interface OpenWindow {
  id: string; // matches SystemApp id
  title: string;
  x: number; // percentage or px
  y: number;
  width: number;
  height: number;
  isMaximized: boolean;
  isMinimized: boolean;
  zIndex: number;
}
