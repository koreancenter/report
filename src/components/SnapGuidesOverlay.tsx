import React from 'react';
import {
  SLIDE_CANVAS_HEIGHT,
  SLIDE_CANVAS_WIDTH,
  SLIDE_CENTER_X,
  SLIDE_CENTER_Y,
  SnapGuideLine,
  SnapGuidesState,
} from '../utils/snapGuideUtils';

interface SnapGuidesOverlayProps {
  guides: SnapGuidesState | null;
}

const GUIDE_CENTER_COLOR = '#0EA5E9';
const GUIDE_OBJECT_COLOR = '#F43F5E';

function renderSingleGuideSvg(guide: SnapGuideLine, key: string) {
  const color = guide.kind === 'center' ? GUIDE_CENTER_COLOR : GUIDE_OBJECT_COLOR;
  const isVertical = guide.axis === 'x';
  const clampedStart = Math.max(0, Math.min(isVertical ? SLIDE_CANVAS_HEIGHT : SLIDE_CANVAS_WIDTH, guide.spanStart));
  const clampedEnd = Math.max(0, Math.min(isVertical ? SLIDE_CANVAS_HEIGHT : SLIDE_CANVAS_WIDTH, guide.spanEnd));

  const x1 = isVertical ? guide.position : clampedStart;
  const y1 = isVertical ? clampedStart : guide.position;
  const x2 = isVertical ? guide.position : clampedEnd;
  const y2 = isVertical ? clampedEnd : guide.position;

  const fullX1 = isVertical ? guide.position : 0;
  const fullY1 = isVertical ? 0 : guide.position;
  const fullX2 = isVertical ? guide.position : SLIDE_CANVAS_WIDTH;
  const fullY2 = isVertical ? SLIDE_CANVAS_HEIGHT : guide.position;

  return (
    <g key={key}>
      {/* Soft target object edge highlight when aligning to another object */}
      {guide.targetRect && (
        <rect
          x={guide.targetRect.x}
          y={guide.targetRect.y}
          width={Math.max(2, guide.targetRect.width)}
          height={Math.max(2, guide.targetRect.height)}
          rx={3}
          fill="none"
          stroke={color}
          strokeOpacity={0.32}
          strokeWidth={2}
          strokeDasharray="6 5"
        />
      )}

      {/* Subtle full-slide guide extension for spatial orientation */}
      {guide.kind === 'object' && (
        <line
          x1={fullX1}
          y1={fullY1}
          x2={fullX2}
          y2={fullY2}
          stroke={color}
          strokeOpacity={0.18}
          strokeWidth={1.5}
          strokeDasharray="6 8"
        />
      )}

      {/* High-contrast white halo underneath primary guide line so it pops on dark & light slides */}
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="rgba(255, 255, 255, 0.85)"
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeDasharray={guide.kind === 'center' ? undefined : '10 6'}
      />

      {/* Primary vibrant magnetic guide line */}
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeDasharray={guide.kind === 'center' ? undefined : '10 6'}
      />

      {/* Alignment edge/endpoint snap ticks */}
      {guide.markers.map((marker, idx) => {
        const cx = isVertical ? guide.position : marker.pos;
        const cy = isVertical ? marker.pos : guide.position;
        if (marker.role === 'target') {
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={4.5}
              fill="#FFFFFF"
              stroke={color}
              strokeWidth={2.2}
            />
          );
        }
        return (
          <g key={idx}>
            <line
              x1={cx - 5.5}
              y1={cy - 5.5}
              x2={cx + 5.5}
              y2={cy + 5.5}
              stroke="#FFFFFF"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <line
              x1={cx - 5.5}
              y1={cy + 5.5}
              x2={cx + 5.5}
              y2={cy - 5.5}
              stroke="#FFFFFF"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <line
              x1={cx - 5.5}
              y1={cy - 5.5}
              x2={cx + 5.5}
              y2={cy + 5.5}
              stroke={color}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <line
              x1={cx - 5.5}
              y1={cy + 5.5}
              x2={cx + 5.5}
              y2={cy - 5.5}
              stroke={color}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
}

export const SnapGuidesOverlay: React.FC<SnapGuidesOverlayProps> = ({ guides }) => {
  if (!guides || (!guides.vertical && !guides.horizontal)) return null;

  const bothCentered =
    guides.vertical?.kind === 'center' &&
    guides.horizontal?.kind === 'center' &&
    Math.abs(guides.vertical.position - SLIDE_CENTER_X) < 1 &&
    Math.abs(guides.horizontal.position - SLIDE_CENTER_Y) < 1;

  const renderBadge = (guide: SnapGuideLine) => {
    const color = guide.kind === 'center' ? GUIDE_CENTER_COLOR : GUIDE_OBJECT_COLOR;
    const isVertical = guide.axis === 'x';
    const topPos = isVertical
      ? guide.kind === 'center'
        ? 26
        : Math.max(24, Math.min(SLIDE_CANVAS_HEIGHT - 44, guide.spanStart - 8))
      : Math.max(24, Math.min(SLIDE_CANVAS_HEIGHT - 44, guide.position));
    const leftPos = isVertical
      ? Math.max(48, Math.min(SLIDE_CANVAS_WIDTH - 48, guide.position))
      : guide.kind === 'center'
      ? 26
      : Math.max(48, Math.min(SLIDE_CANVAS_WIDTH - 96, guide.spanStart - 8));

    return (
      <div
        key={`badge-${guide.axis}`}
        style={{
          top: `${topPos}px`,
          left: `${leftPos}px`,
          transform: isVertical ? 'translate(-50%, 0)' : 'translate(0, -50%)',
          backgroundColor: color,
        }}
        className="absolute px-2.5 py-0.5 rounded-[2px] text-white font-mono text-[16px] font-semibold leading-snug tracking-[0.02em] shadow-[0_4px_12px_rgba(0,0,0,0.28)] whitespace-nowrap"
      >
        {guide.label}
      </div>
    );
  };

  return (
    <div
      aria-hidden="true"
      data-snap-guides-overlay="true"
      className="absolute inset-0 pointer-events-none z-50 overflow-visible"
    >
      <svg
        viewBox={`0 0 ${SLIDE_CANVAS_WIDTH} ${SLIDE_CANVAS_HEIGHT}`}
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      >
        {guides.vertical && renderSingleGuideSvg(guides.vertical, 'v-guide')}
        {guides.horizontal && renderSingleGuideSvg(guides.horizontal, 'h-guide')}

        {/* Crisp center crosshair lock indicator when snapped to dead center (960, 540) */}
        {bothCentered && (
          <g>
            <circle
              cx={SLIDE_CENTER_X}
              cy={SLIDE_CENTER_Y}
              r={14}
              fill="rgba(14, 165, 233, 0.16)"
              stroke="#FFFFFF"
              strokeWidth={3.5}
            />
            <circle
              cx={SLIDE_CENTER_X}
              cy={SLIDE_CENTER_Y}
              r={14}
              fill="none"
              stroke={GUIDE_CENTER_COLOR}
              strokeWidth={2.2}
            />
            <circle
              cx={SLIDE_CENTER_X}
              cy={SLIDE_CENTER_Y}
              r={4}
              fill={GUIDE_CENTER_COLOR}
            />
          </g>
        )}
      </svg>

      {guides.vertical && renderBadge(guides.vertical)}
      {guides.horizontal && renderBadge(guides.horizontal)}
    </div>
  );
};
