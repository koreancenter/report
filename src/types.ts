export type ThemeId = 
  | 'sacred-ivory' 
  | 'dawn-indigo' 
  | 'calm-monochrome' 
  | 'modern-contemporary' 
  | 'sacred-burgundy'
  | 'deep-mission'
  | 'dark-obsidian'
  | 'swiss-light'
  | 'modern-business'
  | 'cosmic-slate';

export type CuratedFontSetId = 
  | 'classic-serif' 
  | 'delicate-batang' 
  | 'precision-sans' 
  | 'bold-editorial';

export type AnimationSpeed = 'none' | 'slow' | 'normal' | 'fast';

export interface SlideTheme {
  id: ThemeId;
  name: string;
  subtitle?: string;
  description?: string;
  bg: string;
  text: string;
  accent: string;
  muted: string;
  fontFamily: string;
  fontClass: string;
  cardBg: string;
  accentBg: string;
  accentBorder: string;
  categoryBadge?: string;
  previewColors?: {
    bg: string;
    card: string;
    text: string;
    accent: string;
  };
}

export type SlideType = 
  | 'cover' 
  | 'stats' 
  | 'list' 
  | 'text' 
  | 'chart' 
  | 'two-column' 
  | 'terminal' 
  | 'toc' 
  | 'quote' 
  | 'lookbook' 
  | 'split' 
  | 'agenda';

export interface ChartDataPoint {
  label: string;
  value: number;
  formattedValue?: string;
  unit?: string;
  category?: string;
}

export interface ChartConfig {
  type: 'bar' | 'line';
  title?: string;
  unit?: string;
  dataPoints: ChartDataPoint[];
}

export interface SlideImage {
  url: string;
  alt?: string;
  caption?: string;
}

export interface SlideData {
  id: number;
  type: SlideType;
  title: string;
  subtitle?: string;
  items: string[];
  content: string[];
  rawText: string;
  highlightWords?: string[];
  align?: 'left' | 'center' | 'right';
  fontSize?: 'normal' | 'large' | 'xl' | 'xxl';
  category?: string;
  background?: string;
  backgroundPattern?: string;
  layoutPreset?: string;
  fontFamily?: string;
  chart?: ChartConfig;
  chartType?: 'bar' | 'line';
  speakerNotes?: string;
  icon?: string;
  images?: SlideImage[];
}

export interface ExporterConfig {
  themeId: ThemeId;
  fontSetId?: CuratedFontSetId;
  transition: 'none' | 'fade' | 'slide' | 'zoom';
  animationSpeed?: AnimationSpeed;
  includeNavigation: boolean;
  slideIndicator: boolean;
  presenterNotes?: boolean;
}

