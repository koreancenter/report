import React, { useState, useEffect } from 'react';
import { ChartConfig, SlideChartType, SlideTheme } from '../types';
import {
  BarChart3,
  BarChartHorizontal,
  TrendingUp,
  AreaChart,
  PieChart,
  Donut,
  Radar,
} from 'lucide-react';
import { isLightHex } from '../utils/studioTheme';
import { CHART_TYPE_OPTIONS, getChartSeriesColors } from '../utils/chartUtils';

interface SlideChartProps {
  chart: ChartConfig;
  currentTheme: SlideTheme;
  getFontSize?: (base: number) => string;
  compact?: boolean;
  onChangeType?: (nextType: SlideChartType) => void;
}

const CHART_ICON_MAP: Record<SlideChartType, React.ReactNode> = {
  bar: <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.45} />,
  'horizontal-bar': <BarChartHorizontal className="w-3.5 h-3.5" strokeWidth={1.45} />,
  line: <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.45} />,
  area: <AreaChart className="w-3.5 h-3.5" strokeWidth={1.45} />,
  pie: <PieChart className="w-3.5 h-3.5" strokeWidth={1.45} />,
  donut: <Donut className="w-3.5 h-3.5" strokeWidth={1.45} />,
  radar: <Radar className="w-3.5 h-3.5" strokeWidth={1.45} />,
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSector(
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

function buildSmoothSpline(pts: Array<{ x: number; y: number }>): string {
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

export const SlideChart = React.memo(function SlideChart({
  chart,
  currentTheme,
  compact = false,
  onChangeType,
}: SlideChartProps) {
  const [activeType, setActiveType] = useState<SlideChartType>(chart.type || 'bar');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    setActiveType(chart.type || 'bar');
  }, [chart.type]);

  const { dataPoints, unit } = chart;
  if (!dataPoints || dataPoints.length === 0) return null;

  const handleSelectChartType = (nextType: SlideChartType) => {
    setActiveType(nextType);
    onChangeType?.(nextType);
  };

  // 기본 통계 산출
  const values = dataPoints.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const totalVal = values.reduce((acc, v) => acc + v, 0);
  const avgVal = totalVal / values.length;

  // Cartesian Y 도메인
  const yDomainMax =
    maxVal === 0 ? 100 : maxVal > 0 && minVal >= 0 ? maxVal * 1.15 : maxVal * 1.2;
  const yDomainMin = minVal < 0 ? minVal * 1.15 : 0;
  const yRange = yDomainMax - yDomainMin || 1;

  // SVG 캔버스 규격
  const svgWidth = 1200;
  const svgHeight = 480;
  const padLeft = 80;
  const padRight = 60;
  const padTop = 60;
  const padBottom = 90;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const getY = (val: number) => {
    const ratio = (val - yDomainMin) / yRange;
    return padTop + plotHeight - ratio * plotHeight;
  };

  const getX = (idx: number) => {
    if (dataPoints.length === 1) return padLeft + plotWidth / 2;
    return padLeft + (idx / (dataPoints.length - 1)) * plotWidth;
  };

  const barSlotWidth = plotWidth / dataPoints.length;
  const barWidth = Math.min(100, Math.max(28, barSlotWidth * 0.58));

  const gridTicks = [0, 0.33, 0.66, 1.0].map((ratio) => {
    const val = yDomainMin + ratio * yRange;
    const y = padTop + plotHeight - ratio * plotHeight;
    return { val, y };
  });

  const linePoints = dataPoints.map((d, idx) => ({
    x: getX(idx),
    y: getY(d.value),
  }));

  const linePathD = buildSmoothSpline(linePoints);
  const baselineY = getY(0);
  const areaPathD = `${linePathD} L ${linePoints[linePoints.length - 1].x} ${baselineY} L ${linePoints[0].x} ${baselineY} Z`;

  // 테마별 컬러 추출
  const isLight = currentTheme.previewColors?.bg
    ? isLightHex(currentTheme.previewColors.bg)
    : currentTheme.id === 'sejong-editorial' ||
      currentTheme.id === 'swiss-light' ||
      currentTheme.id === 'modern-business' ||
      currentTheme.id === 'sacred-ivory';
  const customHex = currentTheme.accentHex || currentTheme.previewColors?.accent;
  const primaryAccent = customHex || (isLight ? '#B81D24' : '#DFD6C7');
  const secondaryAccent = customHex || (isLight ? '#434343' : '#F2EFE9');
  const gridColor = isLight ? 'rgba(17,17,17,0.08)' : 'rgba(242,239,233,0.08)';
  const trackColor = isLight ? 'rgba(17,17,17,0.045)' : 'rgba(242,239,233,0.05)';
  const textColor = currentTheme.previewColors?.text || (isLight ? '#1C1B18' : '#E7E2D9');
  const separatorStroke = currentTheme.previewColors?.bg || (isLight ? '#FFFFFF' : '#121215');
  const seriesColors = getChartSeriesColors(primaryAccent, isLight, dataPoints.length);

  // Horizontal Bar 계산
  const hPadLeft = 220;
  const hPadRight = 135;
  const hPadTop = 26;
  const hPadBottom = 58;
  const hPlotWidth = svgWidth - hPadLeft - hPadRight;
  const hPlotHeight = svgHeight - hPadTop - hPadBottom;
  const hRowSlot = hPlotHeight / dataPoints.length;
  const hBarHeight = Math.min(42, Math.max(16, hRowSlot * 0.56));
  const hDomainMax = maxVal <= 0 ? 100 : maxVal * 1.12;
  const hDomainMin = minVal < 0 ? minVal * 1.12 : 0;
  const hDomainRange = hDomainMax - hDomainMin || 1;
  const hZeroX = hPadLeft + ((0 - hDomainMin) / hDomainRange) * hPlotWidth;

  // Pie / Donut 계산
  const piePositiveValues = dataPoints.map((d) => Math.max(0, d.value));
  const piePositiveSum = piePositiveValues.reduce((acc, v) => acc + v, 0);
  const pieCenterX = 350;
  const pieCenterY = 240;
  const pieOuterR = 186;
  const donutInnerR = 108;

  let accDeg = 0;
  const pieSlices = dataPoints.map((d, idx) => {
    const share = piePositiveSum > 0 ? piePositiveValues[idx] / piePositiveSum : 1 / dataPoints.length;
    const sweepDeg = share * 360;
    const startDeg = accDeg;
    const endDeg = accDeg + sweepDeg;
    accDeg = endDeg;
    const midDeg = (startDeg + endDeg) / 2;
    return {
      d,
      idx,
      share,
      startDeg,
      endDeg,
      midDeg,
      color: seriesColors[idx],
    };
  });

  // Radar 계산
  const radarCx = 360;
  const radarCy = 240;
  const radarR = 166;
  const radarAxisCount = dataPoints.length;
  const radarMin = minVal < 0 ? minVal * 1.1 : 0;
  const radarMax = maxVal > radarMin ? maxVal * 1.1 : radarMin + 100;
  const radarRange = radarMax - radarMin || 1;
  const radarPoints = dataPoints.map((d, idx) => {
    const angleRad = -Math.PI / 2 + (2 * Math.PI * idx) / radarAxisCount;
    const ratio = Math.max(0.06, Math.min(1, (d.value - radarMin) / radarRange));
    const r = ratio * radarR;
    return {
      d,
      idx,
      ratio,
      angleRad,
      x: radarCx + r * Math.cos(angleRad),
      y: radarCy + r * Math.sin(angleRad),
      axisX: radarCx + radarR * Math.cos(angleRad),
      axisY: radarCy + radarR * Math.sin(angleRad),
      labelX: radarCx + (radarR + 26) * Math.cos(angleRad),
      labelY: radarCy + (radarR + 26) * Math.sin(angleRad),
    };
  });
  const radarPolygonPoints = radarPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const isCartesian = activeType === 'bar' || activeType === 'line' || activeType === 'area';

  return (
    <div
      className="w-full flex flex-col items-center select-none animate-in fade-in duration-300"
      style={{ fontFamily: 'var(--slide-body-font, sans-serif)' }}
    >
      {/* 1. 상단 차트 타입 토글러 & 요약 메타 */}
      {!compact && (
        <div className="w-full max-w-[1320px] flex items-center justify-between gap-4 mb-5 pb-3.5 border-b border-current/12">
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-[13px] tracking-[0.18em] uppercase opacity-65 whitespace-nowrap">
              {unit ? `단위 · ${unit}` : '데이터 시각화'}
            </span>
            <span className="text-[13px] opacity-40 tabular-nums whitespace-nowrap">
              {dataPoints.length}개 항목
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap justify-end">
            {CHART_TYPE_OPTIONS.map((opt) => {
              const isActive = activeType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectChartType(opt.id);
                  }}
                  className={`flex items-center gap-1.5 pb-1 text-xs tracking-[0.04em] transition-all cursor-pointer border-b whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-current opacity-100 font-medium'
                      : 'border-transparent opacity-45 hover:opacity-85'
                  }`}
                  title={`${opt.label} 보기`}
                >
                  {CHART_ICON_MAP[opt.id]}
                  <span>{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. 메인 벡터 SVG 차트 뷰포트 */}
      <div className={`w-full max-w-[1320px] relative overflow-hidden ${compact ? 'py-1' : 'py-3'}`}>
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible"
          style={{
            maxHeight: compact ? '100%' : '420px',
            fontFamily: 'var(--slide-body-font, sans-serif)',
          }}
        >
          <defs>
            <linearGradient id="barGradientNormal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={secondaryAccent} stopOpacity="0.88" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="0.58" />
            </linearGradient>
            <linearGradient id="barGradientHighlight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryAccent} stopOpacity="1" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="0.78" />
            </linearGradient>

            <linearGradient id="hbarGradientNormal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={primaryAccent} stopOpacity="0.58" />
              <stop offset="100%" stopColor={secondaryAccent} stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="hbarGradientHighlight" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={primaryAccent} stopOpacity="0.8" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="1" />
            </linearGradient>

            <linearGradient id="chartLineWashGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryAccent} stopOpacity="0.18" />
              <stop offset="80%" stopColor={primaryAccent} stopOpacity="0.03" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="0" />
            </linearGradient>

            <linearGradient id="chartAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryAccent} stopOpacity="0.48" />
              <stop offset="60%" stopColor={primaryAccent} stopOpacity="0.16" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="0.02" />
            </linearGradient>

            <filter id="chartGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor={primaryAccent} floodOpacity="0.22" />
            </filter>
          </defs>

          {/* ── Cartesian Grid (세로 막대 / 꺾은선 / 영역) ── */}
          {isCartesian && (
            <>
              {gridTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    y1={tick.y}
                    x2={svgWidth - padRight}
                    y2={tick.y}
                    stroke={gridColor}
                    strokeDasharray="3 5"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 18}
                    y={tick.y + 5}
                    textAnchor="end"
                    fill={textColor}
                    opacity="0.5"
                    fontSize="13"
                    fontFamily="monospace"
                  >
                    {Math.abs(tick.val) >= 1000
                      ? `${(tick.val / 1000).toFixed(1)}k`
                      : tick.val.toFixed(tick.val % 1 !== 0 ? 1 : 0)}
                  </text>
                </g>
              ))}

              <line
                x1={padLeft}
                y1={baselineY}
                x2={svgWidth - padRight}
                y2={baselineY}
                stroke={isLight ? 'rgba(0,0,0,0.18)' : 'rgba(242,239,233,0.18)'}
                strokeWidth="1.2"
              />
            </>
          )}

          {/* ──────────────── 1) 세로 막대 차트 (BAR) ──────────────── */}
          {activeType === 'bar' && (
            <g>
              {dataPoints.map((d, idx) => {
                const slotCenterX = padLeft + idx * barSlotWidth + barSlotWidth / 2;
                const barX = slotCenterX - barWidth / 2;
                const barTopY = getY(d.value);
                const barHeight = Math.max(4, baselineY - barTopY);
                const isMax = d.value === maxVal;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={idx}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer transition-all duration-200"
                  >
                    <rect
                      x={slotCenterX - barSlotWidth / 2}
                      y={padTop}
                      width={barSlotWidth}
                      height={plotHeight}
                      fill="transparent"
                    />
                    <rect
                      x={barX}
                      y={barTopY}
                      width={barWidth}
                      height={barHeight}
                      rx="2"
                      ry="2"
                      fill={isMax ? 'url(#barGradientHighlight)' : 'url(#barGradientNormal)'}
                      stroke={isHovered ? (isLight ? '#111111' : '#F2EFE9') : 'none'}
                      strokeWidth={isHovered ? 1.5 : 0}
                      filter={isHovered || isMax ? 'url(#chartGlow)' : undefined}
                      className="transition-all duration-300"
                    />
                    <text
                      x={slotCenterX}
                      y={barTopY - 14}
                      textAnchor="middle"
                      fill={isMax ? primaryAccent : textColor}
                      fontSize={isHovered || isMax ? '20' : '17'}
                      fontWeight="500"
                    >
                      {d.formattedValue || `${d.value}${d.unit || unit || ''}`}
                    </text>
                    {isMax && (
                      <text
                        x={slotCenterX}
                        y={barTopY - 38}
                        textAnchor="middle"
                        fill={primaryAccent}
                        fontSize="11"
                        fontWeight="600"
                        letterSpacing="0.14em"
                      >
                        최고치
                      </text>
                    )}
                    <text
                      x={slotCenterX}
                      y={baselineY + 36}
                      textAnchor="middle"
                      fill={textColor}
                      fontSize="17"
                      fontWeight={isHovered ? '600' : '400'}
                      opacity={isHovered ? 1 : 0.78}
                    >
                      {d.label.length > 12 ? `${d.label.slice(0, 11)}..` : d.label}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* ──────────────── 2) 가로 막대 차트 (HORIZONTAL BAR) ──────────────── */}
          {activeType === 'horizontal-bar' && (
            <g>
              {[0, 0.33, 0.66, 1].map((ratio, idx) => {
                const tickVal = hDomainMin + ratio * hDomainRange;
                const x = hPadLeft + ratio * hPlotWidth;
                return (
                  <g key={idx}>
                    <line
                      x1={x}
                      y1={hPadTop}
                      x2={x}
                      y2={hPadTop + hPlotHeight}
                      stroke={gridColor}
                      strokeDasharray="3 5"
                      strokeWidth="1"
                    />
                    <text
                      x={x}
                      y={hPadTop + hPlotHeight + 28}
                      textAnchor="middle"
                      fill={textColor}
                      opacity="0.5"
                      fontSize="13"
                      fontFamily="monospace"
                    >
                      {Math.abs(tickVal) >= 1000
                        ? `${(tickVal / 1000).toFixed(1)}k`
                        : tickVal.toFixed(tickVal % 1 !== 0 ? 1 : 0)}
                    </text>
                  </g>
                );
              })}

              <line
                x1={hZeroX}
                y1={hPadTop}
                x2={hZeroX}
                y2={hPadTop + hPlotHeight}
                stroke={isLight ? 'rgba(0,0,0,0.2)' : 'rgba(242,239,233,0.2)'}
                strokeWidth="1.2"
              />

              {dataPoints.map((d, idx) => {
                const centerY = hPadTop + idx * hRowSlot + hRowSlot / 2;
                const barY = centerY - hBarHeight / 2;
                const valX = hPadLeft + ((d.value - hDomainMin) / hDomainRange) * hPlotWidth;
                const barLeft = Math.min(hZeroX, valX);
                const barW = Math.max(6, Math.abs(valX - hZeroX));
                const isMax = d.value === maxVal;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={idx}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={hPadLeft}
                      y={barY}
                      width={hPlotWidth}
                      height={hBarHeight}
                      rx="3"
                      fill={trackColor}
                    />
                    <rect
                      x={barLeft}
                      y={barY}
                      width={barW}
                      height={hBarHeight}
                      rx="3"
                      fill={isMax ? 'url(#hbarGradientHighlight)' : 'url(#hbarGradientNormal)'}
                      stroke={isHovered ? (isLight ? '#111111' : '#F2EFE9') : 'none'}
                      strokeWidth={isHovered ? 1.5 : 0}
                      filter={isHovered || isMax ? 'url(#chartGlow)' : undefined}
                      className="transition-all duration-300"
                    />
                    <text
                      x={hPadLeft - 18}
                      y={centerY + 6}
                      textAnchor="end"
                      fill={textColor}
                      fontSize="17"
                      fontWeight={isHovered || isMax ? '600' : '400'}
                      opacity={isHovered || isMax ? 1 : 0.82}
                    >
                      {d.label.length > 14 ? `${d.label.slice(0, 13)}..` : d.label}
                    </text>
                    <text
                      x={barLeft + barW + 14}
                      y={centerY + 6}
                      textAnchor="start"
                      fill={isMax ? primaryAccent : textColor}
                      fontSize={isHovered || isMax ? '19' : '16'}
                      fontWeight="500"
                      fontFamily="monospace"
                    >
                      {d.formattedValue || `${d.value}${d.unit || unit || ''}`}
                      {isMax ? ' · 최고' : ''}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* ──────────────── 3) 꺾은선 & 4) 영역 차트 (LINE / AREA) ──────────────── */}
          {(activeType === 'line' || activeType === 'area') && (
            <g>
              {activeType === 'area' &&
                linePoints.map((pt, idx) => (
                  <line
                    key={`vguide-${idx}`}
                    x1={pt.x}
                    y1={padTop}
                    x2={pt.x}
                    y2={baselineY}
                    stroke={gridColor}
                    strokeWidth="1"
                  />
                ))}

              <path
                d={areaPathD}
                fill={
                  activeType === 'area' ? 'url(#chartAreaGradient)' : 'url(#chartLineWashGradient)'
                }
              />

              <path
                d={linePathD}
                fill="none"
                stroke={primaryAccent}
                strokeWidth={activeType === 'area' ? '3' : '3.5'}
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#chartGlow)"
              />

              {linePoints.map((pt, idx) => {
                const d = dataPoints[idx];
                const isMax = d.value === maxVal;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={idx}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={pt.x - Math.max(24, plotWidth / (dataPoints.length * 2))}
                      y={padTop}
                      width={Math.max(48, plotWidth / dataPoints.length)}
                      height={plotHeight}
                      fill="transparent"
                    />
                    {isHovered && (
                      <line
                        x1={pt.x}
                        y1={padTop}
                        x2={pt.x}
                        y2={baselineY}
                        stroke={primaryAccent}
                        strokeWidth="1.2"
                        strokeDasharray="4 4"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 9 : isMax ? 7.5 : 5.5}
                      fill={activeType === 'area' && !isHovered && !isMax ? separatorStroke : primaryAccent}
                      stroke={activeType === 'area' && !isHovered && !isMax ? primaryAccent : separatorStroke}
                      strokeWidth={isHovered ? 2.5 : 2.2}
                      filter="url(#chartGlow)"
                      className="transition-all duration-200"
                    />
                    <g transform={`translate(${pt.x}, ${pt.y - 22})`}>
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        fill={isMax ? primaryAccent : textColor}
                        fontSize={isHovered || isMax ? '19' : '16'}
                        fontWeight="500"
                      >
                        {d.formattedValue || `${d.value}${d.unit || unit || ''}`}
                      </text>
                    </g>
                    <text
                      x={pt.x}
                      y={baselineY + 36}
                      textAnchor="middle"
                      fill={textColor}
                      fontSize="17"
                      fontWeight={isHovered ? '600' : '400'}
                      opacity={isHovered ? 1 : 0.78}
                    >
                      {d.label.length > 12 ? `${d.label.slice(0, 11)}..` : d.label}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* ──────────────── 5) 파이 & 6) 도넛 차트 (PIE / DONUT) ──────────────── */}
          {(activeType === 'pie' || activeType === 'donut') && (
            <g>
              {pieSlices.map((slice) => {
                const isHovered = hoveredIdx === slice.idx;
                const hasHover = hoveredIdx !== null;
                const innerR = activeType === 'donut' ? donutInnerR : 0;
                const pathD = describeArcSector(
                  pieCenterX,
                  pieCenterY,
                  pieOuterR,
                  innerR,
                  slice.startDeg,
                  slice.endDeg
                );
                const explodeDist = isHovered ? 10 : 0;
                const midRad = ((slice.midDeg - 90) * Math.PI) / 180;
                const tx = explodeDist * Math.cos(midRad);
                const ty = explodeDist * Math.sin(midRad);
                const labelR =
                  activeType === 'donut' ? (pieOuterR + donutInnerR) / 2 : pieOuterR * 0.62;
                const labelPos = polarToCartesian(pieCenterX, pieCenterY, labelR, slice.midDeg);
                const sliceTextColor = isLightHex(slice.color) ? '#111111' : '#FFFFFF';
                const pctText = `${(slice.share * 100).toFixed(1).replace(/\.0$/, '')}%`;

                return (
                  <g
                    key={slice.idx}
                    transform={`translate(${tx}, ${ty})`}
                    onMouseEnter={() => setHoveredIdx(slice.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    style={{ opacity: hasHover && !isHovered ? 0.42 : 1 }}
                    className="cursor-pointer transition-all duration-200"
                  >
                    <path
                      d={pathD}
                      fill={slice.color}
                      stroke={separatorStroke}
                      strokeWidth="2.5"
                      filter={isHovered ? 'url(#chartGlow)' : undefined}
                    />
                    {slice.share >= 0.075 && (
                      <text
                        x={labelPos.x}
                        y={labelPos.y + 5}
                        textAnchor="middle"
                        fill={sliceTextColor}
                        fontSize="15"
                        fontWeight="600"
                        fontFamily="monospace"
                        pointerEvents="none"
                      >
                        {pctText}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* 도넛 중앙 핵심 지표 리드아웃 */}
              {activeType === 'donut' && (
                <g pointerEvents="none">
                  {hoveredIdx !== null && pieSlices[hoveredIdx] ? (
                    <>
                      <text
                        x={pieCenterX}
                        y={pieCenterY - 26}
                        textAnchor="middle"
                        fill={textColor}
                        opacity="0.58"
                        fontSize="13"
                        letterSpacing="0.08em"
                      >
                        {pieSlices[hoveredIdx].d.label.length > 12
                          ? `${pieSlices[hoveredIdx].d.label.slice(0, 11)}..`
                          : pieSlices[hoveredIdx].d.label}
                      </text>
                      <text
                        x={pieCenterX}
                        y={pieCenterY + 10}
                        textAnchor="middle"
                        fill={pieSlices[hoveredIdx].color}
                        fontSize="32"
                        fontWeight="600"
                        fontFamily="monospace"
                      >
                        {pieSlices[hoveredIdx].d.formattedValue ||
                          `${pieSlices[hoveredIdx].d.value}${pieSlices[hoveredIdx].d.unit || unit || ''}`}
                      </text>
                      <text
                        x={pieCenterX}
                        y={pieCenterY + 38}
                        textAnchor="middle"
                        fill={textColor}
                        opacity="0.7"
                        fontSize="15"
                        fontFamily="monospace"
                      >
                        {(pieSlices[hoveredIdx].share * 100).toFixed(1)}%
                      </text>
                    </>
                  ) : (
                    <>
                      <text
                        x={pieCenterX}
                        y={pieCenterY - 24}
                        textAnchor="middle"
                        fill={textColor}
                        opacity="0.55"
                        fontSize="12"
                        letterSpacing="0.16em"
                      >
                        전체 합계
                      </text>
                      <text
                        x={pieCenterX}
                        y={pieCenterY + 12}
                        textAnchor="middle"
                        fill={textColor}
                        fontSize="32"
                        fontWeight="600"
                        fontFamily="monospace"
                      >
                        {totalVal.toLocaleString()}
                        {unit || ''}
                      </text>
                      <text
                        x={pieCenterX}
                        y={pieCenterY + 38}
                        textAnchor="middle"
                        fill={textColor}
                        opacity="0.5"
                        fontSize="13"
                      >
                        {dataPoints.length}개 항목 비중
                      </text>
                    </>
                  )}
                </g>
              )}

              {/* 우측 에디토리얼 범례 */}
              <g>
                {pieSlices.map((slice) => {
                  const rowCount = pieSlices.length;
                  const rowH = Math.min(54, Math.max(36, 380 / rowCount));
                  const startY = 240 - (rowCount * rowH) / 2;
                  const rowY = startY + slice.idx * rowH;
                  const centerRowY = rowY + rowH / 2;
                  const isHovered = hoveredIdx === slice.idx;
                  const hasHover = hoveredIdx !== null;
                  const pct = `${(slice.share * 100).toFixed(1)}%`;

                  return (
                    <g
                      key={`legend-${slice.idx}`}
                      onMouseEnter={() => setHoveredIdx(slice.idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      style={{ opacity: hasHover && !isHovered ? 0.45 : 1 }}
                      className="cursor-pointer transition-opacity duration-200"
                    >
                      <rect
                        x="630"
                        y={rowY}
                        width="520"
                        height={rowH}
                        fill="transparent"
                      />
                      <line
                        x1="636"
                        y1={rowY + rowH}
                        x2="1144"
                        y2={rowY + rowH}
                        stroke={gridColor}
                        strokeWidth="1"
                      />
                      <rect
                        x="640"
                        y={centerRowY - 6}
                        width="12"
                        height="12"
                        rx="2"
                        fill={slice.color}
                      />
                      <text
                        x="668"
                        y={centerRowY + 6}
                        fill={textColor}
                        fontSize="17"
                        fontWeight={isHovered ? '600' : '400'}
                      >
                        {slice.d.label.length > 16 ? `${slice.d.label.slice(0, 15)}..` : slice.d.label}
                      </text>
                      <text
                        x="1055"
                        y={centerRowY + 6}
                        textAnchor="end"
                        fill={textColor}
                        fontSize="17"
                        fontWeight="500"
                        fontFamily="monospace"
                      >
                        {slice.d.formattedValue || `${slice.d.value}${slice.d.unit || unit || ''}`}
                      </text>
                      <text
                        x="1140"
                        y={centerRowY + 6}
                        textAnchor="end"
                        fill={slice.color}
                        fontSize="15"
                        fontWeight="600"
                        fontFamily="monospace"
                      >
                        {pct}
                      </text>
                    </g>
                  );
                })}
              </g>
            </g>
          )}

          {/* ──────────────── 7) 방사형 차트 (RADAR) ──────────────── */}
          {activeType === 'radar' && (
            <g>
              {/* 동심 다각형 / 원형 눈금 (25%, 50%, 75%, 100%) */}
              {[0.25, 0.5, 0.75, 1].map((level, lIdx) => {
                if (radarAxisCount < 3) {
                  return (
                    <circle
                      key={`ring-${lIdx}`}
                      cx={radarCx}
                      cy={radarCy}
                      r={radarR * level}
                      fill="none"
                      stroke={gridColor}
                      strokeDasharray={level === 1 ? undefined : '3 4'}
                      strokeWidth="1"
                    />
                  );
                }
                const ringPts = dataPoints
                  .map((_, i) => {
                    const ang = -Math.PI / 2 + (2 * Math.PI * i) / radarAxisCount;
                    return `${radarCx + radarR * level * Math.cos(ang)},${
                      radarCy + radarR * level * Math.sin(ang)
                    }`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={`ring-${lIdx}`}
                    points={ringPts}
                    fill="none"
                    stroke={gridColor}
                    strokeDasharray={level === 1 ? undefined : '3 4'}
                    strokeWidth="1"
                  />
                );
              })}

              {/* 방사 축선 */}
              {radarPoints.map((pt) => (
                <line
                  key={`spoke-${pt.idx}`}
                  x1={radarCx}
                  y1={radarCy}
                  x2={pt.axisX}
                  y2={pt.axisY}
                  stroke={hoveredIdx === pt.idx ? primaryAccent : gridColor}
                  strokeWidth={hoveredIdx === pt.idx ? '1.6' : '1'}
                />
              ))}

              {/* 데이터 다각형 / 선 */}
              {radarAxisCount >= 3 ? (
                <polygon
                  points={radarPolygonPoints}
                  fill={primaryAccent}
                  fillOpacity="0.24"
                  stroke={primaryAccent}
                  strokeWidth="3"
                  strokeLinejoin="round"
                  filter="url(#chartGlow)"
                />
              ) : (
                <line
                  x1={radarPoints[0].x}
                  y1={radarPoints[0].y}
                  x2={radarPoints[radarPoints.length - 1].x}
                  y2={radarPoints[radarPoints.length - 1].y}
                  stroke={primaryAccent}
                  strokeWidth="4"
                  strokeLinecap="round"
                  filter="url(#chartGlow)"
                />
              )}

              {/* 꼭짓점 포인트 및 외곽 축 라벨 */}
              {radarPoints.map((pt) => {
                const isHovered = hoveredIdx === pt.idx;
                const isMax = pt.d.value === maxVal;
                const cosA = Math.cos(pt.angleRad);
                const sinA = Math.sin(pt.angleRad);
                const anchor = cosA > 0.25 ? 'start' : cosA < -0.25 ? 'end' : 'middle';
                const dy = sinA > 0.4 ? 10 : sinA < -0.4 ? -4 : 5;

                return (
                  <g
                    key={`vertex-${pt.idx}`}
                    onMouseEnter={() => setHoveredIdx(pt.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 8.5 : isMax ? 7 : 5}
                      fill={primaryAccent}
                      stroke={separatorStroke}
                      strokeWidth="2"
                    />
                    <text
                      x={pt.labelX}
                      y={pt.labelY + dy}
                      textAnchor={anchor}
                      fill={isHovered || isMax ? primaryAccent : textColor}
                      fontSize="15"
                      fontWeight={isHovered || isMax ? '600' : '400'}
                    >
                      {pt.d.label.length > 10 ? `${pt.d.label.slice(0, 9)}..` : pt.d.label}
                    </text>
                  </g>
                );
              })}

              {/* 우측 지표별 수치 breakdown */}
              <g>
                {radarPoints.map((pt) => {
                  const rowCount = radarPoints.length;
                  const rowH = Math.min(54, Math.max(36, 380 / rowCount));
                  const startY = 240 - (rowCount * rowH) / 2;
                  const rowY = startY + pt.idx * rowH;
                  const centerRowY = rowY + rowH / 2;
                  const isHovered = hoveredIdx === pt.idx;
                  const hasHover = hoveredIdx !== null;
                  const isMax = pt.d.value === maxVal;

                  return (
                    <g
                      key={`r-legend-${pt.idx}`}
                      onMouseEnter={() => setHoveredIdx(pt.idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      style={{ opacity: hasHover && !isHovered ? 0.45 : 1 }}
                      className="cursor-pointer transition-opacity duration-200"
                    >
                      <rect x="640" y={rowY} width="510" height={rowH} fill="transparent" />
                      <text
                        x="648"
                        y={centerRowY - 3}
                        fill={textColor}
                        fontSize="16"
                        fontWeight={isHovered || isMax ? '600' : '400'}
                      >
                        {pt.d.label.length > 16 ? `${pt.d.label.slice(0, 15)}..` : pt.d.label}
                      </text>
                      <text
                        x="1140"
                        y={centerRowY - 3}
                        textAnchor="end"
                        fill={isMax ? primaryAccent : textColor}
                        fontSize="16"
                        fontWeight="600"
                        fontFamily="monospace"
                      >
                        {pt.d.formattedValue || `${pt.d.value}${pt.d.unit || unit || ''}`}
                      </text>
                      <rect
                        x="648"
                        y={centerRowY + 9}
                        width="492"
                        height="5"
                        rx="2.5"
                        fill={trackColor}
                      />
                      <rect
                        x="648"
                        y={centerRowY + 9}
                        width={Math.max(12, 492 * pt.ratio)}
                        height="5"
                        rx="2.5"
                        fill={isMax || isHovered ? primaryAccent : secondaryAccent}
                        opacity={isMax || isHovered ? 1 : 0.72}
                      />
                    </g>
                  );
                })}
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* 3. 하단 주요 지표 요약 행 */}
      {!compact && (
        <div className="w-full max-w-[1320px] grid grid-cols-4 gap-10 mt-5 pt-5 border-t border-current/12">
          <div className="flex flex-col">
            <span className="text-[12px] opacity-50 tracking-[0.16em] uppercase">최대값</span>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className={`text-2xl font-medium tabular-nums ${currentTheme.accent}`}>
                {maxVal.toLocaleString()}
              </span>
              <span className="text-xs opacity-60">{unit || ''}</span>
            </div>
            <span className="text-[12px] opacity-55 truncate mt-1.5">
              {dataPoints.find((d) => d.value === maxVal)?.label}
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-[12px] opacity-50 tracking-[0.16em] uppercase">최소값</span>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-2xl font-medium tabular-nums opacity-90">
                {minVal.toLocaleString()}
              </span>
              <span className="text-xs opacity-60">{unit || ''}</span>
            </div>
            <span className="text-[12px] opacity-55 truncate mt-1.5">
              {dataPoints.find((d) => d.value === minVal)?.label}
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-[12px] opacity-50 tracking-[0.16em] uppercase">산술 평균</span>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-2xl font-medium tabular-nums opacity-90">
                {avgVal.toFixed(1).replace(/\.0$/, '')}
              </span>
              <span className="text-xs opacity-60">{unit || ''}</span>
            </div>
            <span className="text-[12px] opacity-55 truncate mt-1.5">전체 표본 평균</span>
          </div>

          <div className="flex flex-col">
            <span className="text-[12px] opacity-50 tracking-[0.16em] uppercase">
              {activeType === 'pie' || activeType === 'donut' ? '전체 합계' : '표본 수'}
            </span>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-2xl font-medium tabular-nums opacity-90">
                {activeType === 'pie' || activeType === 'donut'
                  ? totalVal.toLocaleString()
                  : dataPoints.length}
              </span>
              <span className="text-xs opacity-60">
                {activeType === 'pie' || activeType === 'donut' ? unit || '' : '개 항목'}
              </span>
            </div>
            <span className="text-[12px] opacity-55 truncate mt-1.5">
              {activeType === 'pie' || activeType === 'donut'
                ? `${dataPoints.length}개 항목 합산`
                : '데이터 시각화'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
});
