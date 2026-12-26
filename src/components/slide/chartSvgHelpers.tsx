import React from 'react';
import { SlideChartType } from '../../types';
import {
  BarChart3,
  BarChartHorizontal,
  TrendingUp,
  AreaChart,
  PieChart,
  Donut,
  Radar,
} from 'lucide-react';

export const CHART_ICON_MAP: Record<SlideChartType, React.ReactNode> = {
  bar: <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.45} />,
  'horizontal-bar': <BarChartHorizontal className="w-3.5 h-3.5" strokeWidth={1.45} />,
  line: <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.45} />,
  area: <AreaChart className="w-3.5 h-3.5" strokeWidth={1.45} />,
  pie: <PieChart className="w-3.5 h-3.5" strokeWidth={1.45} />,
  donut: <Donut className="w-3.5 h-3.5" strokeWidth={1.45} />,
  radar: <Radar className="w-3.5 h-3.5" strokeWidth={1.45} />,
};

export function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export function describeArcSector(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startDeg: number,
  endDeg: number
): string {
  const sweep = endDeg - startDeg;
  if (sweep >= 359.99) {
    // Full circle composed of two 180-degree arcs so SVG renders reliably
    const topOuter = polarToCartesian(cx, cy, outerR, 0);
    const bottomOuter = polarToCartesian(cx, cy, outerR, 180);
    if (innerR <= 0) {
      return [
        `M ${topOuter.x} ${topOuter.y}`,
        `A ${outerR} ${outerR} 0 1 1 ${bottomOuter.x} ${bottomOuter.y}`,
        `A ${outerR} ${outerR} 0 1 1 ${topOuter.x} ${topOuter.y}`,
        'Z',
      ].join(' ');
    }
    const topInner = polarToCartesian(cx, cy, innerR, 0);
    const bottomInner = polarToCartesian(cx, cy, innerR, 180);
    return [
      `M ${topOuter.x} ${topOuter.y}`,
      `A ${outerR} ${outerR} 0 1 1 ${bottomOuter.x} ${bottomOuter.y}`,
      `A ${outerR} ${outerR} 0 1 1 ${topOuter.x} ${topOuter.y}`,
      `M ${topInner.x} ${topInner.y}`,
      `A ${innerR} ${innerR} 0 1 0 ${bottomInner.x} ${bottomInner.y}`,
      `A ${innerR} ${innerR} 0 1 0 ${topInner.x} ${topInner.y}`,
      'Z',
    ].join(' ');
  }

  const outerStart = polarToCartesian(cx, cy, outerR, startDeg);
  const outerEnd = polarToCartesian(cx, cy, outerR, endDeg);
  const largeArc = sweep > 180 ? 1 : 0;

  if (innerR <= 0) {
    return [
      `M ${cx} ${cy}`,
      `L ${outerStart.x} ${outerStart.y}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
      'Z',
    ].join(' ');
  }

  const innerStart = polarToCartesian(cx, cy, innerR, startDeg);
  const innerEnd = polarToCartesian(cx, cy, innerR, endDeg);
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

export function buildSmoothSpline(pts: Array<{ x: number; y: number }>): string {
  return pts.reduce((acc, pt, idx, arr) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[idx - 1];
    const cpx1 = prev.x + (pt.x - prev.x) * 0.45;
    const cpy1 = prev.y;
    const cpx2 = prev.x + (pt.x - prev.x) * 0.55;
    const cpy2 = pt.y;
    return `${acc} C ${cpx1} ${cpy1}, ${cpx2} ${cpy2}, ${pt.x} ${pt.y}`;
  }, '');
}
