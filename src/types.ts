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
  | 'bold-editorial'
  | 'solid-dodum'
  | 'graceful-myeongjo'
  | 'modern-grotesque'
  | 'pure-gothic'
  | 'headline-black'
  | 'warm-humanist'
  | 'modernist'
  | 'editorial-minimal'
  | 'classic-gothic';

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
  accentHex?: string;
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

export type TransitionType = 
  | 'fade' 
  | 'slide' 
  | 'zoom' 
  | 'rise' 
  | 'flip' 
  | 'blur' 
  | 'stack' 
  | 'none';

export interface InsertImageOptions {
  url: string;
  alt: string;
  mode?: 'append' | 'split' | 'new-slide' | 'replace' | 'smart-fit';
}

export interface ExporterConfig {
  themeId: ThemeId;
  fontSetId?: CuratedFontSetId;
  transition: TransitionType;
  transitionDuration?: number;
  animationSpeed?: AnimationSpeed;
  includeNavigation: boolean;
  slideIndicator: boolean;
  presenterNotes?: boolean;
  customAccentColor?: string;
}

