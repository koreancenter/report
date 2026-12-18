import {
  SlideCanvasElement,
  SlideCanvasElementFillStyle,
  SlideCanvasElementKind,
} from '../types';

export function isConnectorElementKind(kind: SlideCanvasElementKind): boolean {
  return (
    kind === 'line' ||
    kind === 'arrow' ||
    kind === 'double-arrow' ||
    kind === 'elbow-arrow' ||
    kind === 'dashed-arrow'
  );
}

export function getElementKindLabel(kind: SlideCanvasElementKind): string {
  switch (kind) {
    case 'rect':
      return '사각형';
    case 'rounded-rect':
      return '둥근 사각형';
    case 'circle':
      return '원형';
    case 'diamond':
      return '마름모';
    case 'triangle':
      return '삼각형';
    case 'textbox':
      return '텍스트 상자';
    case 'callout':
      return '강조 카드';
    case 'badge':
      return '라벨 박스';
    case 'divider':
      return '구분선';
    case 'line':
      return '직선';
    case 'arrow':
      return '화살표';
    case 'double-arrow':
      return '양방향 선';
    case 'elbow-arrow':
      return '꺾인 연결선';
    case 'dashed-arrow':
      return '점선 화살표';
    default:
      return '도형';
  }
}

export interface ShapeSwatchOption {
  id: string;
  label: string;
  value: string;
}

export const SHAPE_COLOR_SWATCHES: ShapeSwatchOption[] = [
  { id: 'accent', label: '테마 강조색', value: 'accent' },
  { id: 'ink', label: '기본 잉크', value: 'ink' },
  { id: '#2563eb', label: '코발트 블루', value: '#2563eb' },
  { id: '#059669', label: '에메랄드', value: '#059669' },
  { id: '#d97706', label: '앰버 골드', value: '#d97706' },
  { id: '#dc2626', label: '크림슨', value: '#dc2626' },
];

export type ShapePresetCategory = 'shapes' | 'connectors' | 'annotations';

export interface ShapePresetMeta {
  kind: SlideCanvasElementKind;
  label: string;
  category: ShapePresetCategory;
  defaultWidth: number;
  defaultHeight: number;
  defaultFillStyle?: SlideCanvasElementFillStyle;
  defaultText?: string;
  defaultFontSize?: number;
  defaultStrokeWidth?: number;
  dashed?: boolean;
  arrowStart?: boolean;
  arrowEnd?: boolean;
}

export const SHAPE_PRESET_CATALOG: ShapePresetMeta[] = [
  {
    kind: 'rect',
    label: '사각형',
    category: 'shapes',
    defaultWidth: 340,
    defaultHeight: 200,
    defaultFillStyle: 'tinted',
    defaultText: '',
    defaultFontSize: 28,
  },
  {
    kind: 'rounded-rect',
    label: '둥근 사각형',
    category: 'shapes',
    defaultWidth: 340,
    defaultHeight: 200,
    defaultFillStyle: 'tinted',
    defaultText: '',
    defaultFontSize: 28,
  },
  {
    kind: 'circle',
    label: '원형',
    category: 'shapes',
    defaultWidth: 220,
    defaultHeight: 220,
    defaultFillStyle: 'tinted',
    defaultText: '',
    defaultFontSize: 26,
  },
  {
    kind: 'diamond',
    label: '마름모',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 200,
    defaultFillStyle: 'tinted',
    defaultText: '',
    defaultFontSize: 24,
  },
  {
    kind: 'triangle',
    label: '삼각형',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 210,
    defaultFillStyle: 'tinted',
    defaultText: '',
    defaultFontSize: 24,
  },
  {
    kind: 'textbox',
    label: '텍스트 상자',
    category: 'annotations',
    defaultWidth: 440,
    defaultHeight: 110,
    defaultFillStyle: 'outline',
    defaultText: '텍스트를 입력하세요',
    defaultFontSize: 28,
  },
  {
    kind: 'callout',
    label: '강조 카드',
    category: 'annotations',
    defaultWidth: 480,
    defaultHeight: 150,
    defaultFillStyle: 'tinted',
    defaultText: '핵심 인사이트 또는 요약 메모를 입력하세요',
    defaultFontSize: 24,
  },
  {
    kind: 'badge',
    label: '라벨 박스',
    category: 'annotations',
    defaultWidth: 200,
    defaultHeight: 52,
    defaultFillStyle: 'filled',
    defaultText: 'KEY POINT',
    defaultFontSize: 20,
  },
  {
    kind: 'divider',
    label: '구분선',
    category: 'annotations',
    defaultWidth: 460,
    defaultHeight: 24,
    defaultFillStyle: 'outline',
    defaultStrokeWidth: 2,
  },
  {
    kind: 'line',
    label: '직선',
    category: 'connectors',
    defaultWidth: 360,
    defaultHeight: 0,
    defaultStrokeWidth: 3,
    arrowStart: false,
    arrowEnd: false,
  },
  {
    kind: 'arrow',
    label: '화살표',
    category: 'connectors',
    defaultWidth: 360,
    defaultHeight: 0,
    defaultStrokeWidth: 3,
    arrowStart: false,
    arrowEnd: true,
  },
  {
    kind: 'double-arrow',
    label: '양방향 선',
    category: 'connectors',
    defaultWidth: 360,
    defaultHeight: 0,
    defaultStrokeWidth: 3,
    arrowStart: true,
    arrowEnd: true,
  },
  {
    kind: 'elbow-arrow',
    label: '꺾인 연결선',
    category: 'connectors',
    defaultWidth: 340,
    defaultHeight: 140,
    defaultStrokeWidth: 3,
    arrowStart: false,
    arrowEnd: true,
  },
  {
    kind: 'dashed-arrow',
    label: '점선 화살표',
    category: 'connectors',
    defaultWidth: 360,
    defaultHeight: 0,
    defaultStrokeWidth: 3,
    dashed: true,
    arrowStart: false,
    arrowEnd: true,
  },
];

let staggerCounter = 0;

export function createCanvasElementFromPreset(
  kind: SlideCanvasElementKind,
  options?: {
    color?: string;
    fillStyle?: SlideCanvasElementFillStyle;
  }
): SlideCanvasElement {
  const preset =
    SHAPE_PRESET_CATALOG.find((p) => p.kind === kind) || SHAPE_PRESET_CATALOG[0];
  const color = options?.color || 'accent';
  const fillStyle = options?.fillStyle || preset.defaultFillStyle || 'tinted';

  const step = staggerCounter % 5;
  staggerCounter += 1;
  const offset = (step - 2) * 28;
  const id = `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  if (isConnectorElementKind(kind)) {
    const startX = Math.round(960 - preset.defaultWidth / 2 + offset);
    const startY = Math.round(540 - preset.defaultHeight / 2 + offset);
    const endX = Math.round(startX + preset.defaultWidth);
    const endY = Math.round(startY + preset.defaultHeight);
    return {
      id,
      kind,
      x: startX,
      y: startY,
      x2: endX,
      y2: endY,
      width: Math.abs(endX - startX),
      height: Math.abs(endY - startY),
      color,
      fillStyle: 'outline',
      strokeWidth: preset.defaultStrokeWidth ?? 3,
      dashed: Boolean(preset.dashed),
      arrowStart: Boolean(preset.arrowStart),
      arrowEnd: Boolean(preset.arrowEnd),
    };
  }

  return {
    id,
    kind,
    x: Math.round(960 - preset.defaultWidth / 2 + offset),
    y: Math.round(540 - preset.defaultHeight / 2 + offset),
    width: preset.defaultWidth,
    height: preset.defaultHeight,
    rotation: 0,
    color,
    fillStyle,
    strokeWidth: preset.defaultStrokeWidth ?? 2,
    text: preset.defaultText ?? '',
    fontSize: preset.defaultFontSize ?? 26,
    align: kind === 'callout' || kind === 'textbox' ? 'left' : 'center',
  };
}

function parseHexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function getRelativeLuminance(hex: string): number {
  const rgb = parseHexToRgb(hex);
  if (!rgb) return 0.5;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

function withAlpha(hex: string, alpha: number): string {
  const rgb = parseHexToRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export interface ResolvedElementVisualColors {
  stroke: string;
  fill: string;
  text: string;
}

export function resolveCanvasElementColors(
  colorToken: string | undefined,
  fillStyle: SlideCanvasElementFillStyle | undefined,
  themePalette?: { accentHex?: string; textHex?: string; bgHex?: string }
): ResolvedElementVisualColors {
  const accentHex = themePalette?.accentHex || '#B81D24';
  const textHex = themePalette?.textHex || '#111111';
  const token = colorToken || 'accent';
  const resolvedHex =
    token === 'accent'
      ? accentHex
      : token === 'ink'
      ? textHex
      : token.startsWith('#')
      ? token
      : accentHex;

  const mode = fillStyle || 'tinted';
  if (mode === 'filled') {
    const lum = getRelativeLuminance(resolvedHex);
    return {
      stroke: resolvedHex,
      fill: resolvedHex,
      text: lum > 0.48 ? '#111111' : '#FFFFFF',
    };
  }
  if (mode === 'outline') {
    return {
      stroke: resolvedHex,
      fill: 'transparent',
      text: textHex,
    };
  }
  return {
    stroke: withAlpha(resolvedHex, 0.72),
    fill: withAlpha(resolvedHex, 0.14),
    text: textHex,
  };
}

function computeArrowHeadPolygon(
  tipX: number,
  tipY: number,
  fromX: number,
  fromY: number,
  headLength: number,
  headWidth: number
): string {
  const dx = tipX - fromX;
  const dy = tipY - fromY;
  const len = Math.hypot(dx, dy);
  if (len < 0.001) return '';
  const ux = dx / len;
  const uy = dy / len;
  const baseX = tipX - ux * headLength;
  const baseY = tipY - uy * headLength;
  const px = -uy * (headWidth / 2);
  const py = ux * (headWidth / 2);
  return `${tipX.toFixed(1)},${tipY.toFixed(1)} ${(baseX + px).toFixed(1)},${(baseY + py).toFixed(1)} ${(baseX - px).toFixed(1)},${(baseY - py).toFixed(1)}`;
}

export interface ConnectorSvgGeometry {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  pathD: string;
  startHeadPoints: string;
  endHeadPoints: string;
}

export function buildConnectorGeometry(el: SlideCanvasElement): ConnectorSvgGeometry {
  const x1 = el.x;
  const y1 = el.y;
  const x2 = el.x2 ?? el.x + el.width;
  const y2 = el.y2 ?? el.y + el.height;
  const strokeW = Math.max(1.5, el.strokeWidth ?? 3);
  const headLength = 12 + strokeW * 1.6;
  const headWidth = 9 + strokeW * 1.3;

  const isElbow = el.kind === 'elbow-arrow';
  let pathD = '';
  let startFromX = x2;
  let startFromY = y2;
  let endFromX = x1;
  let endFromY = y1;

  if (isElbow) {
    const midX = (x1 + x2) / 2;
    pathD = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
    if (Math.abs(x2 - midX) > 2) {
      endFromX = midX;
      endFromY = y2;
    } else if (Math.abs(y2 - y1) > 2) {
      endFromX = midX;
      endFromY = y1;
    }
    if (Math.abs(midX - x1) > 2) {
      startFromX = midX;
      startFromY = y1;
    } else if (Math.abs(y2 - y1) > 2) {
      startFromX = midX;
      startFromY = y2;
    }
  } else {
    pathD = `M ${x1} ${y1} L ${x2} ${y2}`;
  }

  const startHeadPoints = el.arrowStart
    ? computeArrowHeadPolygon(x1, y1, startFromX, startFromY, headLength, headWidth)
    : '';
  const endHeadPoints = el.arrowEnd
    ? computeArrowHeadPolygon(x2, y2, endFromX, endFromY, headLength, headWidth)
    : '';

  return {
    x1,
    y1,
    x2,
    y2,
    pathD,
    startHeadPoints,
    endHeadPoints,
  };
}
