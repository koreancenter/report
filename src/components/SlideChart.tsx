import React, { useState } from 'react';
import { ChartConfig, SlideTheme } from '../types';
import { BarChart3, TrendingUp } from 'lucide-react';
import { isLightHex } from '../utils/studioTheme';

interface SlideChartProps {
  chart: ChartConfig;
  currentTheme: SlideTheme;
  getFontSize?: (base: number) => string;
}

export const SlideChart = React.memo(function SlideChart({
  chart,
  currentTheme,
  getFontSize = (s) => `${s}px`
}: SlideChartProps) {
  const [activeType, setActiveType] = useState<'bar' | 'line'>(chart.type || 'bar');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { dataPoints, unit } = chart;
  if (!dataPoints || dataPoints.length === 0) return null;

  // 통계 기본 산출 (최대값, 최소값, 평균, 총합)
  const values = dataPoints.map(d => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const totalVal = values.reduce((acc, v) => acc + v, 0);
  const avgVal = totalVal / values.length;

  // Y축 상한선 (여유 공간 15% 추가)
  const yDomainMax = maxVal === 0 ? 100 : (maxVal > 0 && minVal >= 0 ? maxVal * 1.15 : maxVal * 1.2);
  const yDomainMin = minVal < 0 ? minVal * 1.15 : 0;
  const yRange = yDomainMax - yDomainMin || 1;

  // SVG 캔버스 규격 (1920x1080 화면 내 넉넉한 1200x520 뷰박스)
  const svgWidth = 1200;
  const svgHeight = 480;
  const padLeft = 80;
  const padRight = 60;
  const padTop = 60;
  const padBottom = 90;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  // Y 좌표 계산 헬퍼
  const getY = (val: number) => {
    const ratio = (val - yDomainMin) / yRange;
    return padTop + plotHeight - ratio * plotHeight;
  };

  // X 좌표 계산 헬퍼
  const getX = (idx: number) => {
    if (dataPoints.length === 1) return padLeft + plotWidth / 2;
    return padLeft + (idx / (dataPoints.length - 1)) * plotWidth;
  };

  // 막대 차트용 X 좌표 및 막대 너비
  const barSlotWidth = plotWidth / dataPoints.length;
  const barWidth = Math.min(100, Math.max(28, barSlotWidth * 0.58));

  // Y축 눈금선 (4단계: 0%, 33%, 66%, 100%)
  const gridTicks = [0, 0.33, 0.66, 1.0].map(ratio => {
    const val = yDomainMin + ratio * yRange;
    const y = padTop + plotHeight - ratio * plotHeight;
    return { val, y };
  });

  // 라인 차트용 패스 및 영역 곡선 계산 (Smooth Spline)
  const linePoints = dataPoints.map((d, idx) => ({
    x: getX(idx),
    y: getY(d.value)
  }));

  const linePathD = linePoints.reduce((acc, pt, idx, arr) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[idx - 1];
    const cpx1 = prev.x + (pt.x - prev.x) * 0.45;
    const cpy1 = prev.y;
    const cpx2 = prev.x + (pt.x - prev.x) * 0.55;
    const cpy2 = pt.y;
    return `${acc} C ${cpx1} ${cpy1}, ${cpx2} ${cpy2}, ${pt.x} ${pt.y}`;
  }, '');

  const baselineY = getY(0);
  const areaPathD = `${linePathD} L ${linePoints[linePoints.length - 1].x} ${baselineY} L ${linePoints[0].x} ${baselineY} Z`;

  // 테마별 브랜드 액센트 컬러 추출 (동적 팔레트 실시간 반영)
  const isLight = currentTheme.previewColors?.bg
    ? isLightHex(currentTheme.previewColors.bg)
    : (currentTheme.id === 'sejong-editorial' || currentTheme.id === 'swiss-light' || currentTheme.id === 'modern-business' || currentTheme.id === 'sacred-ivory');
  const customHex = currentTheme.accentHex || currentTheme.previewColors?.accent;
  const primaryAccent = customHex || (isLight ? '#B81D24' : '#DFD6C7');
  const secondaryAccent = customHex || (isLight ? '#434343' : '#F2EFE9');
  const gridColor = isLight ? 'rgba(17,17,17,0.08)' : 'rgba(242,239,233,0.08)';
  const textColor = isLight ? '#1C1B18' : '#E7E2D9';

  return (
    <div className="w-full flex flex-col items-center select-none animate-in fade-in duration-300" style={{ fontFamily: 'var(--slide-body-font, sans-serif)' }}>
      {/* 1. 상단 차트 타입 토글러 & 요약 메타 */}
      <div className="w-full max-w-[1320px] flex items-center justify-between mb-6 pb-4 border-b border-current/12">
        <div className="flex items-center gap-4">
          <span className="text-[13px] tracking-[0.18em] uppercase opacity-65">
            {unit ? `단위 · ${unit}` : '데이터 시각화'}
          </span>
          <span className="text-[13px] opacity-40 tabular-nums">{dataPoints.length}개 항목</span>
        </div>

        {/* 인터랙티브 차트 모드 전환기 (막대형 / 꺾은선형) */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setActiveType('bar')}
            className={`flex items-center gap-1.5 pb-1 text-xs tracking-[0.06em] transition-all cursor-pointer border-b ${
              activeType === 'bar'
                ? 'border-current opacity-100 font-medium'
                : 'border-transparent opacity-45 hover:opacity-80'
            }`}
            title="막대 차트 (Bar Chart) 보기"
          >
            <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.4} />
            <span>막대 차트</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveType('line')}
            className={`flex items-center gap-1.5 pb-1 text-xs tracking-[0.06em] transition-all cursor-pointer border-b ${
              activeType === 'line'
                ? 'border-current opacity-100 font-medium'
                : 'border-transparent opacity-45 hover:opacity-80'
            }`}
            title="꺾은선 차트 (Line Chart) 보기"
          >
            <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.4} />
            <span>꺾은선 차트</span>
          </button>
        </div>
      </div>

      {/* 2. 메인 벡터 SVG 차트 뷰포트 (오픈 에디토리얼 스테이지) */}
      <div className="w-full max-w-[1320px] py-4 relative overflow-hidden">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible"
          style={{ maxHeight: '420px', fontFamily: 'var(--slide-body-font, sans-serif)' }}
        >
          <defs>
            {/* 막대 차트용 그라디언트 */}
            <linearGradient id="barGradientNormal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={secondaryAccent} stopOpacity="0.88" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="0.58" />
            </linearGradient>
            <linearGradient id="barGradientHighlight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryAccent} stopOpacity="1" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="0.78" />
            </linearGradient>

            {/* 라인 차트용 영역 그라디언트 */}
            <linearGradient id="chartAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryAccent} stopOpacity="0.3" />
              <stop offset="70%" stopColor={primaryAccent} stopOpacity="0.05" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="0" />
            </linearGradient>

            {/* 필터 그림자 효과 */}
            <filter id="chartGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor={primaryAccent} floodOpacity="0.22" />
            </filter>
          </defs>

          {/* 수평 그리드 가이드라인 & Y축 라벨 */}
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
                {Math.abs(tick.val) >= 1000 ? `${(tick.val / 1000).toFixed(1)}k` : tick.val.toFixed(tick.val % 1 !== 0 ? 1 : 0)}
              </text>
            </g>
          ))}

          {/* 기준선 (Baseline Y=0) */}
          <line
            x1={padLeft}
            y1={baselineY}
            x2={svgWidth - padRight}
            y2={baselineY}
            stroke={isLight ? 'rgba(0,0,0,0.18)' : 'rgba(242,239,233,0.18)'}
            strokeWidth="1.2"
          />

          {/* ──────────────── 1) 막대 차트 (BAR CHART) ──────────────── */}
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
                      className="transition-all duration-200"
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

          {/* ──────────────── 2) 꺾은선 차트 (LINE CHART) ──────────────── */}
          {activeType === 'line' && (
            <g>
              <path d={areaPathD} fill="url(#chartAreaGradient)" />

              <path
                d={linePathD}
                fill="none"
                stroke={primaryAccent}
                strokeWidth="3.5"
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
                      fill={primaryAccent}
                      stroke={isLight ? '#FFFFFF' : '#121215'}
                      strokeWidth={isHovered ? 2.5 : 2}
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
        </svg>
      </div>

      {/* 3. 하단 주요 지표 요약 행 (박스 제거 · 헤어라인 에디토리얼 레저) */}
      <div className="w-full max-w-[1320px] grid grid-cols-4 gap-10 mt-6 pt-6 border-t border-current/12">
        <div className="flex flex-col">
          <span className="text-[12px] opacity-50 tracking-[0.16em] uppercase">최대값</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className={`text-2xl font-medium tabular-nums ${currentTheme.accent}`}>
              {maxVal.toLocaleString()}
            </span>
            <span className="text-xs opacity-60">{unit || ''}</span>
          </div>
          <span className="text-[12px] opacity-55 truncate mt-1.5">
            {dataPoints.find(d => d.value === maxVal)?.label}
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
            {dataPoints.find(d => d.value === minVal)?.label}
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
          <span className="text-[12px] opacity-50 tracking-[0.16em] uppercase">표본 수</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-2xl font-medium tabular-nums opacity-90">
              {dataPoints.length}
            </span>
            <span className="text-xs opacity-60">개 항목</span>
          </div>
          <span className="text-[12px] opacity-55 truncate mt-1.5">데이터 시각화</span>
        </div>
      </div>
    </div>
  );
});
