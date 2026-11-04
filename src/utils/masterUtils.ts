import { SlideMasterConfig, MasterPageNumberFormat, MasterFontFamily } from '../types';

export function toRoman(num: number): string {
  if (num <= 0) return '0';
  const lookup: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];
  let result = '';
  let n = num;
  for (const [val, sym] of lookup) {
    while (n >= val) {
      result += sym;
      n -= val;
    }
  }
  return result || 'I';
}

export function formatMasterPageNumber(
  current: number, 
  total: number, 
  format: MasterPageNumberFormat
): string {
  const pad = (n: number) => (total >= 10 && n < 10 ? `0${n}` : `${n}`);
  switch (format) {
    case 'number-only':
      return pad(current);
    case 'page-prefix':
      return `PAGE ${pad(current)}`;
    case 'roman':
      return `${toRoman(current)} / ${toRoman(total)}`;
    case 'minimal-dash':
      return `— ${pad(current)} —`;
    case 'current-slash-total':
    default:
      return `${pad(current)} / ${pad(total)}`;
  }
}

export function getMasterFontFamilyCss(font: MasterFontFamily): string {
  switch (font) {
    case 'serif':
    case 'playfair':
      return '"Playfair Display", Georgia, "Nanum Myeongjo", serif';
    case 'nanum-myeongjo':
      return '"Nanum Myeongjo", Georgia, serif';
    case 'mono':
      return '"JetBrains Mono", Menlo, Monaco, Consolas, monospace';
    case 'inter':
      return '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    case 'jakarta':
      return '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    case 'sans':
      return '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
    case 'default':
    default:
      return 'inherit';
  }
}

export const MASTER_FONTS: { id: MasterFontFamily; label: string; preview: string; category: string }[] = [
  { id: 'default', label: '테마 기본 폰트', preview: 'Theme Default Typography', category: 'Default' },
  { id: 'serif', label: '클래식 세리프 (Playfair Display)', preview: 'Playfair Luxury Serif', category: 'Serif' },
  { id: 'nanum-myeongjo', label: '나눔 명조 (Nanum Myeongjo)', preview: '정갈한 한국어 명조 서체', category: 'Serif' },
  { id: 'sans', label: '모던 산세리프 (Plus Jakarta Sans)', preview: 'Modern Clean Geometric', category: 'Sans' },
  { id: 'inter', label: '인터 (Inter)', preview: 'High Precision UI Type', category: 'Sans' },
  { id: 'mono', label: '에디토리얼 모노스페이스 (Mono)', preview: '0123456789 TECHNICAL DRAFT', category: 'Monospace' },
];
