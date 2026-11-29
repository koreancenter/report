export type ThemeId = 
  | 'studio-spring'
  | 'studio-summer'
  | 'studio-autumn'
  | 'studio-winter'
  | 'studio-bw'
  | 'sejong-editorial'
  | 'sumi-azure'
  | 'sacred-ivory'
  | 'deep-mission'
  | 'dark-obsidian'
  | 'swiss-light'
  | 'modern-business'
  | 'cosmic-slate'
  | 'dawn-indigo'
  | 'calm-monochrome'
  | 'modern-contemporary'
  | 'sacred-burgundy'
  | 'forest-sage'
  | 'warm-terracotta'
  | 'midnight-sapphire'
  | 'desert-sand'
  | 'espresso-bronze'
  | 'nordic-frost'
  | (string & {});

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

export type TransitionType = 
  | 'none'
  | 'slide'
  | 'fade'
  | 'zoom'
  | 'rise'
  | 'flip'
  | 'blur'
  | 'stack'
  | 'slide-vertical';

export interface InsertImageOptions {
  url: string;
  alt: string;
  mode?: 'smart-fit' | 'append' | 'new-slide' | 'split' | 'replace';
}

export type AnimationSpeed = 'none' | 'slow' | 'normal' | 'fast';

export interface SlideTheme {
  id: ThemeId;
  name: string;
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
  accentHex?: string;
  isCustom?: boolean;
}

export type SlideType = 
  | 'cover' 
  | 'stats' 
  | 'list' 
  | 'text' 
  | 'content-focus'
  | 'gallery'
  | 'chart' 
  | 'two-column' 
  | 'terminal' 
  | 'quote' 
  | 'lookbook' 
  | 'split'
  | 'process'
  | 'timeline'
  | 'matrix';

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

export interface SlideBodyBlock {
  kind: 'heading' | 'text' | 'quote' | 'item' | 'image';
  text: string;
  image?: SlideImage;
}

export interface SlideTableData {
  headers: string[];
  rows: string[][];
}

export interface SlideData {
  id: number;
  type: SlideType;
  title: string;
  subtitle?: string;
  items: string[];
  content: string[];
  bodyBlocks?: SlideBodyBlock[];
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
  table?: SlideTableData;
  tableSortable?: boolean;
  speakerNotes?: string;
  icon?: string;
  images?: SlideImage[];
  activeItemIndex?: number;
}

export type SlideTransitionType = TransitionType;

export interface ExporterConfig {
  themeId: ThemeId;
  transition: TransitionType;
  transitionDuration?: number;
  customAccentColor?: string;
  fontSetId?: CuratedFontSetId;
  animationSpeed?: AnimationSpeed;
  transitionMode?: 'popLayout' | 'wait';
  includeNavigation: boolean;
  slideIndicator: boolean;
  presenterNotes?: boolean;
  preventSearchIndexing?: boolean;
  masterConfig?: SlideMasterConfig;
}

export type MasterLogoPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type MasterPageNumberPosition = 'bottom-right' | 'bottom-center' | 'bottom-left' | 'top-right' | 'top-left' | 'none';
export type MasterPageNumberFormat = 'current-slash-total' | 'number-only' | 'page-prefix' | 'roman' | 'minimal-dash';
export type MasterFontFamily = 'default' | 'serif' | 'sans' | 'mono' | 'nanum-myeongjo' | 'playfair' | 'inter' | 'jakarta';

export interface SlideMasterConfig {
  enabled: boolean;
  // Logo settings
  logoType: 'none' | 'text' | 'image';
  logoText: string;
  logoUrl?: string;
  logoPosition: MasterLogoPosition;
  logoHeight: number; // in pixels (e.g., 20 - 64)
  logoOpacity: number; // 0.1 to 1.0
  showLogoOnCover: boolean;
  
  // Page number settings
  pageNumberPosition: MasterPageNumberPosition;
  pageNumberFormat: MasterPageNumberFormat;
  showPageNumberOnCover: boolean;
  
  // Header / Footer text
  headerText: string;
  showHeaderLine: boolean;
  showHeaderOnCover: boolean;
  footerText: string;
  showFooterLine: boolean;
  showFooterOnCover: boolean;
  
  // Global Typography & Font
  globalFontFamily: MasterFontFamily;
  accentColorOverride?: string;
}

export const DEFAULT_MASTER_CONFIG: SlideMasterConfig = {
  enabled: true,
  logoType: 'text',
  logoText: 'SLIDE STUDIO',
  logoUrl: '',
  logoPosition: 'bottom-left',
  logoHeight: 24,
  logoOpacity: 0.5,
  showLogoOnCover: false,
  pageNumberPosition: 'bottom-right',
  pageNumberFormat: 'current-slash-total',
  showPageNumberOnCover: false,
  headerText: '',
  showHeaderLine: false,
  showHeaderOnCover: false,
  footerText: '',
  showFooterLine: false,
  showFooterOnCover: false,
  globalFontFamily: 'default',
};


