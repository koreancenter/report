import React, { useState } from 'react';
import { ChartConfig, SlideTheme } from '../types';
import { BarChart3, TrendingUp } from 'lucide-react';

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
  const isLight = currentTheme.id === 'swiss-light' || currentTheme.id === 'modern-business' || currentTheme.id === 'sacred-ivory';
  const customHex = currentTheme.accentHex || currentTheme.previewColors?.accent;
  const primaryAccent = customHex || (isLight ? '#0284c7' : '#8EC5FC');
  const secondaryAccent = customHex || (isLight ? '#38bdf8' : '#BAE6FD');
  const gridColor = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
  const textColor = isLight ? '#334155' : '#cbd5e1';

  return (
    <div className="w-full flex flex-col items-center select-none animate-in fade-in duration-300" style={{ fontFamily: 'var(--slide-body-font, sans-serif)' }}>
      {/* 1. 상단 차트 타입 토글러 & 요약 배지 */}
      <div className="w-full max-w-[1240px] flex items-center justify-between mb-4 px-2">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono font-bold tracking-widest uppercase opacity-75 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#8EC5FC]" />
            {unit ? `[단위: ${unit}]` : '데이터 시각화 지표'}
          </span>
          <span className="text-xs opacity-50 font-mono">| {dataPoints.length}개 표본 수치</span>
        </div>

        {/* 인터랙티브 차트 모드 전환기 (막대형 / 꺾은선형) */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-black/25 border border-white/10 backdrop-blur">
          <button
            type="button"
            onClick={() => setActiveType('bar')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeType === 'bar'
                ? 'bg-[#8EC5FC] text-[#08090C] shadow-md font-extrabold'
                : 'text-[#cbd5e1] hover:text-white hover:bg-white/10'
            }`}
            title="막대 차트 (Bar Chart) 보기"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>막대 차트</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveType('line')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeType === 'line'
                ? 'bg-[#8EC5FC] text-[#08090C] shadow-md font-extrabold'
                : 'text-[#cbd5e1] hover:text-white hover:bg-white/10'
            }`}
            title="꺾은선 차트 (Line Chart) 보기"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>꺾은선 차트</span>
          </button>
        </div>
      </div>

      {/* 2. 메인 벡터 SVG 차트 뷰포트 */}
      <div className="w-full max-w-[1240px] bg-black/15 border border-white/10 rounded-2xl p-4 md:p-6 shadow-2xl relative overflow-hidden backdrop-blur-xs">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible"
          style={{ maxHeight: '420px', fontFamily: 'var(--slide-body-font, sans-serif)' }}
        >
          <defs>
            {/* 막대 차트용 그라디언트 */}
            <linearGradient id="barGradientNormal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={secondaryAccent} stopOpacity="0.95" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="0.75" />
            </linearGradient>
            <linearGradient id="barGradientHighlight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="1" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.85" />
            </linearGradient>

            {/* 라인 차트용 영역 그라디언트 */}
            <linearGradient id="chartAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryAccent} stopOpacity="0.45" />
              <stop offset="70%" stopColor={primaryAccent} stopOpacity="0.08" />
              <stop offset="100%" stopColor={primaryAccent} stopOpacity="0" />
            </linearGradient>

            {/* 필터 그림자 효과 */}
            <filter id="chartGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor={primaryAccent} floodOpacity="0.4" />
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
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              <text
                x={padLeft - 16}
                y={tick.y + 5}
                textAnchor="end"
                fill={textColor}
                opacity="0.6"
                fontSize="14"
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
            stroke={isLight ? '#cbd5e1' : '#475569'}
            strokeWidth="2"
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
                    {/* 투명 히트박스 */}
                    <rect
                      x={slotCenterX - barSlotWidth / 2}
                      y={padTop}
                      width={barSlotWidth}
                      height={plotHeight}
                      fill="transparent"
                    />

                    {/* 막대 기둥 */}
                    <rect
                      x={barX}
                      y={barTopY}
                      width={barWidth}
                      height={barHeight}
                      rx="8"
                      ry="8"
                      fill={isMax ? 'url(#barGradientHighlight)' : 'url(#barGradientNormal)'}
                      stroke={isHovered ? '#ffffff' : isMax ? '#38bdf8' : 'none'}
                      strokeWidth={isHovered ? 3 : isMax ? 1.5 : 0}
                      filter={isHovered || isMax ? 'url(#chartGlow)' : undefined}
                      className="transition-all duration-300"
                    />

                    {/* 상단 수치 배지 텍스트 */}
                    <text
                      x={slotCenterX}
                      y={barTopY - 14}
                      textAnchor="middle"
                      fill={isMax ? '#38bdf8' : textColor}
                      fontSize={isHovered || isMax ? '20' : '17'}
                      fontWeight="bold"
                      className="transition-all duration-200"
                    >
                      {d.formattedValue || `${d.value}${d.unit || unit || ''}`}
                    </text>

                    {/* 최고점 마커 표시 */}
                    {isMax && (
                      <g transform={`translate(${slotCenterX - 24}, ${barTopY - 42})`}>
                        <rect width="48" height="20" rx="10" fill="#0284c7" />
                        <text x="24" y="14" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">
                          MAX
                        </text>
                      </g>
                    )}

                    {/* X축 카테고리 명칭 라벨 */}
                    <text
                      x={slotCenterX}
                      y={baselineY + 36}
                      textAnchor="middle"
                      fill={textColor}
                      fontSize="17"
                      fontWeight={isHovered ? 'bold' : '600'}
                      opacity={isHovered ? 1 : 0.85}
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
              {/* 하단 영역 그라디언트 채우기 */}
              <path d={areaPathD} fill="url(#chartAreaGradient)" />

              {/* 메인 꺾은선 곡선 */}
              <path
                d={linePathD}
                fill="none"
                stroke={primaryAccent}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#chartGlow)"
              />

              {/* 데이터 포인트 원형 노드 & 수치 태그 */}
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
                    {/* 수직 가이드 포인터 선 (호버 시 표시) */}
                    {isHovered && (
                      <line
                        x1={pt.x}
                        y1={padTop}
                        x2={pt.x}
                        y2={baselineY}
                        stroke={primaryAccent}
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />
                    )}

                    {/* 외부 원형 테두리 */}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 11 : isMax ? 9 : 7}
                      fill={isMax ? '#38bdf8' : primaryAccent}
                      stroke="#ffffff"
                      strokeWidth={isHovered ? 3.5 : 2.5}
                      filter="url(#chartGlow)"
                      className="transition-all duration-200"
                    />

                    {/* 수치 라벨 콜아웃 박스 */}
                    <g transform={`translate(${pt.x}, ${pt.y - 22})`}>
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        fill={isMax ? '#38bdf8' : textColor}
                        fontSize={isHovered || isMax ? '19' : '16'}
                        fontWeight="bold"
                        filter="drop-shadow(0px 2px 4px rgba(0,0,0,0.5))"
                      >
                        {d.formattedValue || `${d.value}${d.unit || unit || ''}`}
                      </text>
                    </g>

                    {/* X축 레이블 */}
                    <text
                      x={pt.x}
                      y={baselineY + 36}
                      textAnchor="middle"
                      fill={textColor}
                      fontSize="17"
                      fontWeight={isHovered ? 'bold' : '600'}
                      opacity={isHovered ? 1 : 0.85}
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

      {/* 3. 하단 주요 KPI 통계 요약 행 (최대/최소/평균/지표수) */}
      <div className="w-full max-w-[1240px] grid grid-cols-4 gap-3 mt-4">
        <div className="p-3.5 rounded-xl bg-black/20 border border-white/10 flex flex-col">
          <span className="text-[11px] font-bold opacity-60 uppercase tracking-wider">최대값 (MAX)</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-extrabold text-[#8EC5FC]">
              {maxVal.toLocaleString()}
            </span>
            <span className="text-xs opacity-75">{unit || ''}</span>
          </div>
          <span className="text-[11px] opacity-70 truncate mt-0.5">
            {dataPoints.find(d => d.value === maxVal)?.label}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-black/20 border border-white/10 flex flex-col">
          <span className="text-[11px] font-bold opacity-60 uppercase tracking-wider">최소값 (MIN)</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-extrabold text-sky-400">
              {minVal.toLocaleString()}
            </span>
            <span className="text-xs opacity-75">{unit || ''}</span>
          </div>
          <span className="text-[11px] opacity-70 truncate mt-0.5">
            {dataPoints.find(d => d.value === minVal)?.label}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-black/20 border border-white/10 flex flex-col">
          <span className="text-[11px] font-bold opacity-60 uppercase tracking-wider">산술 평균 (AVG)</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-extrabold text-emerald-400">
              {avgVal.toFixed(1).replace(/\.0$/, '')}
            </span>
            <span className="text-xs opacity-75">{unit || ''}</span>
          </div>
          <span className="text-[11px] opacity-70 truncate mt-0.5">전체 표본 평균</span>
        </div>

        <div className="p-3.5 rounded-xl bg-black/20 border border-white/10 flex flex-col">
          <span className="text-[11px] font-bold opacity-60 uppercase tracking-wider">데이터 표본 수</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-extrabold text-purple-400">
              {dataPoints.length}
            </span>
            <span className="text-xs opacity-75">개 항목</span>
          </div>
          <span className="text-[11px] opacity-70 truncate mt-0.5">자동 감지 시각화</span>
        </div>
      </div>
    </div>
  );
});
