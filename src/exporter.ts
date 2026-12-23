import { SlideData, ThemeId, SlideTheme, ExporterConfig, SlideCanvasElement, SlideObjectTransform, ChartConfig } from './types';
import { getSlideCategory, parseDiagramEntries } from './utils/slideUtils';
import { replaceIconTokensWithSvg, getSlideIconSvgString, convertExplicitLineBreaksToHtml, convertInlineMarkdownToHtml } from './utils/slideIcons';
import { formatMasterPageNumber, getMasterFontFamilyCss } from './utils/masterUtils';
import { getCuratedFontSet } from './utils/typography';
import { buildConnectorGeometry, isConnectorElementKind, resolveCanvasElementColors } from './utils/canvasObjectUtils';
import { extractChartData, getChartSeriesColors, parseSlideChartType } from './utils/chartUtils';
import { isLightHex } from './utils/studioTheme';
import { renderExportedSlideBackgroundHtml } from './utils/slideBackgrounds';

const formatHtmlText = (raw: string): string =>
  convertExplicitLineBreaksToHtml(convertInlineMarkdownToHtml(replaceIconTokensWithSvg(raw)));

const escapeExportHtml = (raw: string): string =>
  raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\r?\n/g, '<br>');

const buildObjectTransformCss = (transform?: SlideObjectTransform): string => {
  if (!transform) return '';
  const parts: string[] = [];
  if (transform.dx || transform.dy) {
    parts.push(`transform: translate3d(${transform.dx || 0}px, ${transform.dy || 0}px, 0);`);
  }
  if (transform.width) {
    parts.push(`width: ${transform.width}px; max-width: none;`);
  }
  if (transform.height) {
    parts.push(`height: ${transform.height}px; max-height: none; aspect-ratio: auto;`);
  }
  if (parts.length > 0) {
    parts.push('position: relative; z-index: 22;');
  }
  return parts.join(' ');
};

const exportPolarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

const describeExportArcSector = (
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startDeg: number,
  endDeg: number
): string => {
  const sweep = endDeg - startDeg;
  if (sweep >= 359.99) {
    const topOuter = exportPolarToCartesian(cx, cy, outerR, 0);
    const bottomOuter = exportPolarToCartesian(cx, cy, outerR, 180);
    if (innerR <= 0) {
      return `M ${topOuter.x} ${topOuter.y} A ${outerR} ${outerR} 0 1 1 ${bottomOuter.x} ${bottomOuter.y} A ${outerR} ${outerR} 0 1 1 ${topOuter.x} ${topOuter.y} Z`;
    }
    const topInner = exportPolarToCartesian(cx, cy, innerR, 0);
    const bottomInner = exportPolarToCartesian(cx, cy, innerR, 180);
    return `M ${topOuter.x} ${topOuter.y} A ${outerR} ${outerR} 0 1 1 ${bottomOuter.x} ${bottomOuter.y} A ${outerR} ${outerR} 0 1 1 ${topOuter.x} ${topOuter.y} M ${topInner.x} ${topInner.y} A ${innerR} ${innerR} 0 1 0 ${bottomInner.x} ${bottomInner.y} A ${innerR} ${innerR} 0 1 0 ${topInner.x} ${topInner.y} Z`;
  }
  const outerStart = exportPolarToCartesian(cx, cy, outerR, startDeg);
  const outerEnd = exportPolarToCartesian(cx, cy, outerR, endDeg);
  const largeArc = sweep > 180 ? 1 : 0;
  if (innerR <= 0) {
    return `M ${cx} ${cy} L ${outerStart.x} ${outerStart.y} A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y} Z`;
  }
  const innerStart = exportPolarToCartesian(cx, cy, innerR, startDeg);
  const innerEnd = exportPolarToCartesian(cx, cy, innerR, endDeg);
  return `M ${outerStart.x} ${outerStart.y} A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y} Z`;
};

const renderExportedChartHtml = (
  chart: ChartConfig,
  theme: SlideTheme,
  transformCss: string
): string => {
  const pts = chart.dataPoints || [];
  if (pts.length === 0) return '';

  const bgHex = theme.previewColors?.bg || '#FFFFFF';
  const isLight = isLightHex(bgHex);
  const primaryAccent = theme.accentHex || theme.previewColors?.accent || (isLight ? '#1D4ED8' : '#8EC5FC');
  const textHex = theme.previewColors?.text || (isLight ? '#0A0A0A' : '#F8FAFC');
  const gridColor = isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.14)';
  const subtleSurface = isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.04)';
  const seriesColors = getChartSeriesColors(primaryAccent, isLight, pts.length);

  const values = pts.map((p) => Math.max(0, p.value));
  const maxVal = Math.max(...values, 1);
  const totalVal = values.reduce((acc, v) => acc + v, 0) || 1;
  const chartType = chart.type || 'bar';

  if (chartType === 'pie' || chartType === 'donut') {
    const cx = 190;
    const cy = 190;
    const outerR = 148;
    const innerR = chartType === 'donut' ? 88 : 0;
    let angleAcc = 0;

    const slicesSvg = pts
      .map((pt, i) => {
        const val = Math.max(0, pt.value);
        const sweep = totalVal > 0 ? (val / totalVal) * 360 : 360 / pts.length;
        const startDeg = angleAcc;
        const endDeg = i === pts.length - 1 ? 360 : angleAcc + sweep;
        angleAcc = endDeg;
        const pathD = describeExportArcSector(cx, cy, outerR, innerR, startDeg, endDeg);
        return `<path d="${pathD}" fill="${seriesColors[i]}" stroke="${bgHex}" stroke-width="2.5" />`;
      })
      .join('');

    const centerOverlay =
      chartType === 'donut'
        ? `<text x="${cx}" y="${cy - 8}" text-anchor="middle" fill="${textHex}" font-size="13" opacity="0.55" font-family="monospace" letter-spacing="0.08em">합계</text>
           <text x="${cx}" y="${cy + 20}" text-anchor="middle" fill="${textHex}" font-size="30" font-weight="700" font-family="monospace">${Math.round(totalVal * 10) / 10}${chart.unit ? escapeExportHtml(chart.unit) : ''}</text>`
        : '';

    const legendHtml = pts
      .map((pt, i) => {
        const val = Math.max(0, pt.value);
        const sharePct = Math.round((val / totalVal) * 1000) / 10;
        const displayVal = pt.formattedValue || `${pt.value}${pt.unit || ''}`;
        return `
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px solid ${gridColor};">
            <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
              <span style="width: 11px; height: 11px; border-radius: 2px; background: ${seriesColors[i]}; flex-shrink: 0;"></span>
              <span style="font-size: 18px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${formatHtmlText(pt.label)}</span>
            </div>
            <div style="display: flex; align-items: baseline; gap: 12px; font-family: monospace; font-variant-numeric: tabular-nums; flex-shrink: 0;">
              <span style="font-size: 18px; font-weight: 600;">${escapeExportHtml(String(displayVal))}</span>
              <span style="font-size: 14px; opacity: 0.6;">${sharePct}%</span>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div style="width: 100%; background: ${subtleSurface}; border: 1px solid ${gridColor}; border-radius: 8px; padding: 28px 36px; margin-top: 20px; display: grid; grid-template-columns: 380px 1fr; gap: 40px; align-items: center; ${transformCss}">
        <svg viewBox="0 0 380 380" style="width: 340px; height: 340px; margin: 0 auto; overflow: visible;">
          ${slicesSvg}
          ${centerOverlay}
        </svg>
        <div style="display: flex; flex-direction: column;">
          ${legendHtml}
        </div>
      </div>
    `;
  }

  if (chartType === 'radar') {
    const n = pts.length;
    const cx = 230;
    const cy = 200;
    const maxR = 142;
    const ringLevels = [0.25, 0.5, 0.75, 1];

    const ringPolygons = ringLevels
      .map((lvl) => {
        const ringPts = pts
          .map((_, idx) => {
            const pt = exportPolarToCartesian(cx, cy, maxR * lvl, (idx / n) * 360);
            return `${pt.x},${pt.y}`;
          })
          .join(' ');
        return `<polygon points="${ringPts}" fill="none" stroke="${gridColor}" stroke-width="1.2" />`;
      })
      .join('');

    const spokes = pts
      .map((_, idx) => {
        const outer = exportPolarToCartesian(cx, cy, maxR, (idx / n) * 360);
        return `<line x1="${cx}" y1="${cy}" x2="${outer.x}" y2="${outer.y}" stroke="${gridColor}" stroke-width="1" />`;
      })
      .join('');

    const dataVertices = pts.map((p, idx) => {
      const ratio = Math.max(0.08, Math.min(1, (Math.max(0, p.value) / maxVal)));
      return exportPolarToCartesian(cx, cy, maxR * ratio, (idx / n) * 360);
    });
    const polygonPoints = dataVertices.map((v) => `${v.x},${v.y}`).join(' ');

    const labelNodes = pts
      .map((p, idx) => {
        const angleDeg = (idx / n) * 360;
        const anchorPt = exportPolarToCartesian(cx, cy, maxR + 24, angleDeg);
        const cos = Math.cos(((angleDeg - 90) * Math.PI) / 180);
        const textAnchor = cos > 0.2 ? 'start' : cos < -0.2 ? 'end' : 'middle';
        return `<text x="${anchorPt.x}" y="${anchorPt.y + 4}" text-anchor="${textAnchor}" fill="${textHex}" font-size="14" font-weight="600" opacity="0.88">${escapeExportHtml(p.label)}</text>`;
      })
      .join('');

    const dotsSvg = dataVertices
      .map((v) => `<circle cx="${v.x}" cy="${v.y}" r="5.5" fill="${primaryAccent}" stroke="${bgHex}" stroke-width="2" />`)
      .join('');

    const sideBreakdown = pts
      .map((pt, i) => {
        const pct = Math.max(4, Math.min(100, (Math.max(0, pt.value) / maxVal) * 100));
        const displayVal = pt.formattedValue || `${pt.value}${pt.unit || ''}`;
        return `
          <div style="display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex; justify-content: space-between; font-size: 16px;">
              <span style="font-weight: 500;">${formatHtmlText(pt.label)}</span>
              <span style="font-family: monospace; font-variant-numeric: tabular-nums; font-weight: 600; color: ${primaryAccent};">${escapeExportHtml(String(displayVal))}</span>
            </div>
            <div style="width: 100%; height: 6px; background: ${gridColor}; border-radius: 3px; overflow: hidden;">
              <div style="width: ${pct}%; height: 100%; background: ${seriesColors[i]};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div style="width: 100%; background: ${subtleSurface}; border: 1px solid ${gridColor}; border-radius: 8px; padding: 24px 36px; margin-top: 20px; display: grid; grid-template-columns: 460px 1fr; gap: 40px; align-items: center; ${transformCss}">
        <svg viewBox="0 0 460 400" style="width: 440px; height: 360px; margin: 0 auto; overflow: visible;">
          ${ringPolygons}
          ${spokes}
          <polygon points="${polygonPoints}" fill="${primaryAccent}" fill-opacity="0.22" stroke="${primaryAccent}" stroke-width="2.6" stroke-linejoin="round" />
          ${dotsSvg}
          ${labelNodes}
        </svg>
        <div style="display: flex; flex-direction: column; gap: 14px;">
          ${sideBreakdown}
        </div>
      </div>
    `;
  }

  if (chartType === 'horizontal-bar') {
    const rowsHtml = pts
      .map((pt, i) => {
        const pct = Math.min(100, Math.max(6, (Math.max(0, pt.value) / maxVal) * 100));
        const displayVal = pt.formattedValue || `${pt.value}${pt.unit || ''}`;
        return `
          <div style="display: grid; grid-template-columns: 200px 1fr 110px; gap: 20px; align-items: center;">
            <div style="font-size: 18px; font-weight: 500; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${formatHtmlText(pt.label)}</div>
            <div style="height: 22px; background: ${gridColor}; border-radius: 3px; overflow: hidden;">
              <div style="width: ${pct}%; height: 100%; background: ${seriesColors[i]}; border-radius: 3px;"></div>
            </div>
            <div style="font-family: monospace; font-variant-numeric: tabular-nums; font-size: 18px; font-weight: 600; color: ${primaryAccent};">${escapeExportHtml(String(displayVal))}</div>
          </div>
        `;
      })
      .join('');

    return `
      <div style="width: 100%; background: ${subtleSurface}; border: 1px solid ${gridColor}; border-radius: 8px; padding: 32px 36px; margin-top: 20px; display: flex; flex-direction: column; gap: 18px; ${transformCss}">
        ${rowsHtml}
      </div>
    `;
  }

  if (chartType === 'line' || chartType === 'area') {
    const svgW = 1040;
    const svgH = 380;
    const padX = 76;
    const padTop = 52;
    const padBottom = 56;
    const plotW = svgW - padX * 2;
    const plotH = svgH - padTop - padBottom;
    const stepX = pts.length > 1 ? plotW / (pts.length - 1) : 0;

    const coords = pts.map((pt, idx) => {
      const x = pts.length === 1 ? padX + plotW / 2 : padX + idx * stepX;
      const ratio = Math.max(0, pt.value) / maxVal;
      const y = padTop + plotH - ratio * plotH;
      return { x, y, pt };
    });

    const linePath = coords.reduce((acc, c, idx, arr) => {
      if (idx === 0) return `M ${c.x} ${c.y}`;
      const prev = arr[idx - 1];
      const cx1 = prev.x + (c.x - prev.x) * 0.45;
      const cx2 = prev.x + (c.x - prev.x) * 0.55;
      return `${acc} C ${cx1} ${prev.y}, ${cx2} ${c.y}, ${c.x} ${c.y}`;
    }, '');

    const areaPath =
      chartType === 'area' && coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x} ${padTop + plotH} L ${coords[0].x} ${padTop + plotH} Z`
        : '';

    const gradId = `exportAreaGrad_${Math.random().toString(36).slice(2, 8)}`;

    const hGrid = [0, 0.25, 0.5, 0.75, 1]
      .map((ratio) => {
        const y = padTop + plotH - ratio * plotH;
        return `<line x1="${padX}" y1="${y}" x2="${svgW - padX}" y2="${y}" stroke="${gridColor}" stroke-width="1" />`;
      })
      .join('');

    const pointsSvg = coords
      .map((c) => {
        const displayVal = c.pt.formattedValue || `${c.pt.value}${c.pt.unit || ''}`;
        return `
          <circle cx="${c.x}" cy="${c.y}" r="6" fill="${primaryAccent}" stroke="${bgHex}" stroke-width="2.5" />
          <text x="${c.x}" y="${c.y - 16}" text-anchor="middle" fill="${primaryAccent}" font-size="16" font-weight="700" font-family="monospace">${escapeExportHtml(String(displayVal))}</text>
          <text x="${c.x}" y="${svgH - 16}" text-anchor="middle" fill="${textHex}" font-size="15" font-weight="600" opacity="0.85">${escapeExportHtml(c.pt.label)}</text>
        `;
      })
      .join('');

    return `
      <div style="width: 100%; background: ${subtleSurface}; border: 1px solid ${gridColor}; border-radius: 8px; padding: 24px 28px; margin-top: 20px; ${transformCss}">
        <svg viewBox="0 0 ${svgW} ${svgH}" style="width: 100%; height: 360px; overflow: visible;">
          ${chartType === 'area' ? `<defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${primaryAccent}" stop-opacity="0.32" /><stop offset="100%" stop-color="${primaryAccent}" stop-opacity="0.02" /></linearGradient></defs>` : ''}
          ${hGrid}
          ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})" />` : ''}
          <path d="${linePath}" fill="none" stroke="${primaryAccent}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
          ${pointsSvg}
        </svg>
      </div>
    `;
  }

  // Default: Vertical Bar Chart
  const barsHtml = pts
    .map((p, i) => {
      const pct = Math.min(100, Math.max(8, (Math.max(0, p.value) / maxVal) * 100));
      const displayVal = p.formattedValue || `${p.value}${p.unit || ''}`;
      return `
        <div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 320px; gap: 10px; min-width: 0;">
          <div style="font-family: monospace; font-variant-numeric: tabular-nums; font-weight: 700; font-size: 18px; color: ${primaryAccent};">${escapeExportHtml(String(displayVal))}</div>
          <div style="width: 56%; max-width: 84px; height: ${pct}%; background: ${seriesColors[i]}; border-radius: 4px 4px 0 0;"></div>
          <div style="font-size: 16px; opacity: 0.86; margin-top: 6px; font-weight: 600; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;">${formatHtmlText(p.label)}</div>
        </div>
      `;
    })
    .join('');

  return `
    <div style="width: 100%; background: ${subtleSurface}; border: 1px solid ${gridColor}; border-radius: 8px; padding: 28px; margin-top: 20px; ${transformCss}">
      <div style="display: flex; align-items: flex-end; justify-content: space-around; width: 100%; height: 360px; border-bottom: 1.5px solid ${gridColor}; padding-bottom: 8px; gap: 16px;">
        ${barsHtml}
      </div>
    </div>
  `;
};

const renderExportedCanvasObjectsHtml = (
  elements: SlideCanvasElement[] | undefined,
  theme: SlideTheme,
  headingFont: string,
  bodyFont: string
): string => {
  if (!elements || elements.length === 0) return '';
  const themePalette = {
    accentHex: theme.accentHex || theme.previewColors?.accent || '#B81D24',
    textHex: theme.previewColors?.text || '#111111',
    bgHex: theme.previewColors?.bg || '#FFFFFF',
  };

  const itemsHtml = elements.map((el) => {
    const colors = resolveCanvasElementColors(el.color, el.fillStyle, themePalette);

    if (isConnectorElementKind(el.kind)) {
      const geom = buildConnectorGeometry(el);
      const strokeW = Math.max(1.5, el.strokeWidth ?? 3);
      const dashAttr = el.dashed
        ? `stroke-dasharray="${strokeW * 3} ${strokeW * 2.2}"`
        : '';
      return `
        <svg viewBox="0 0 1920 1080" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible;">
          <path d="${geom.pathD}" fill="none" stroke="${colors.stroke}" stroke-width="${strokeW}" ${dashAttr} stroke-linecap="round" stroke-linejoin="round" />
          ${geom.startHeadPoints ? `<polygon points="${geom.startHeadPoints}" fill="${colors.stroke}" />` : ''}
          ${geom.endHeadPoints ? `<polygon points="${geom.endHeadPoints}" fill="${colors.stroke}" />` : ''}
        </svg>
      `;
    }

    const strokeW = Math.max(1.5, el.strokeWidth ?? 2);
    const radius =
      el.kind === 'circle'
        ? '9999px'
        : el.kind === 'rounded-rect'
        ? '18px'
        : el.kind === 'badge' || el.kind === 'callout'
        ? '4px'
        : '3px';
    const showBoxChrome =
      el.kind === 'rect' ||
      el.kind === 'rounded-rect' ||
      el.kind === 'circle' ||
      el.kind === 'badge';

    let shapeBodyHtml = '';
    if (showBoxChrome) {
      shapeBodyHtml = `<div style="width: 100%; height: 100%; border-radius: ${radius}; background-color: ${colors.fill}; ${el.fillStyle === 'filled' ? 'border: none;' : `border: ${strokeW}px solid ${colors.stroke};`}"></div>`;
    } else if (el.kind === 'callout') {
      const accentLeft =
        el.color === 'accent'
          ? themePalette.accentHex
          : el.color === 'ink'
          ? themePalette.textHex
          : el.color || themePalette.accentHex;
      const calloutFill =
        colors.fill === 'transparent' ? 'rgba(128,128,128,0.06)' : colors.fill;
      shapeBodyHtml = `<div style="width: 100%; height: 100%; border-radius: 3px; background-color: ${calloutFill}; border: 1px solid ${colors.stroke}; border-left: 6px solid ${accentLeft};"></div>`;
    } else if (el.kind === 'divider') {
      shapeBodyHtml = `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;"><div style="width: 100%; height: ${strokeW}px; background-color: ${colors.stroke}; border-radius: 1px;"></div></div>`;
    } else if (el.kind === 'diamond' || el.kind === 'triangle') {
      const pts = el.kind === 'diamond' ? '50,2 98,50 50,98 2,50' : '50,3 97,97 3,97';
      shapeBodyHtml = `
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style="width: 100%; height: 100%; overflow: visible;">
          <polygon points="${pts}" fill="${colors.fill}" stroke="${el.fillStyle === 'filled' ? 'none' : colors.stroke}" stroke-width="${strokeW * 1.4}" vector-effect="non-scaling-stroke" stroke-linejoin="round" />
        </svg>
      `;
    }

    let textHtml = '';
    if (el.kind !== 'divider' && el.text) {
      const justify =
        el.align === 'left'
          ? 'flex-start'
          : el.align === 'right'
          ? 'flex-end'
          : 'center';
      const textAlign = el.align || 'center';
      const pad = el.kind === 'callout' ? '12px 20px 12px 24px' : '12px 20px';
      const fontFam =
        el.kind === 'badge' ? 'ui-monospace, monospace' : headingFont || bodyFont || 'sans-serif';
      const weight = el.kind === 'badge' ? 600 : 500;
      const tracking = el.kind === 'badge' ? '0.12em' : '-0.01em';
      textHtml = `
        <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: ${justify}; text-align: ${textAlign}; padding: ${pad}; color: ${colors.text}; font-family: ${fontFam}; font-size: ${el.fontSize || 26}px; font-weight: ${weight}; letter-spacing: ${tracking}; line-height: 1.4;">
          <span style="white-space: pre-wrap; word-break: keep-all; width: 100%;">${escapeExportHtml(el.text)}</span>
        </div>
      `;
    }

    const rotCss = el.rotation ? `transform: rotate(${el.rotation}deg); transform-origin: center center;` : '';
    return `
      <div style="position: absolute; left: ${el.x}px; top: ${el.y}px; width: ${el.width}px; height: ${el.height}px; ${rotCss} z-index: 30; pointer-events: none;">
        ${shapeBodyHtml}
        ${textHtml}
      </div>
    `;
  }).join('');

  return `<div class="canvas-objects-overlay" style="position: absolute; inset: 0; pointer-events: none; z-index: 30; overflow: visible;">${itemsHtml}</div>`;
};

// 럭셔리 미니멀리즘 테마 정의 맵
export const SLIDE_THEMES: Record<ThemeId, SlideTheme> = {
  'studio-bw': {
    id: 'studio-bw',
    name: 'Black & White (모노크롬 에디션)',
    bg: 'bg-[#FFFFFF]',
    text: 'text-[#0A0A0A]',
    accent: 'text-[#0A0A0A]',
    muted: 'text-[#666666]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#F3F3F3]',
    accentBg: 'bg-[#0A0A0A]/6',
    accentBorder: 'border-[#0A0A0A]/18',
    categoryBadge: 'BLACK & WHITE',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F3F3F3',
      text: '#0A0A0A',
      accent: '#0A0A0A'
    }
  },
  'studio-spring': {
    id: 'studio-spring',
    name: 'Spring (봄 · 알라바스터 포레스트)',
    bg: 'bg-[#F2F7F0]',
    text: 'text-[#14221A]',
    accent: 'text-[#3B6B4C]',
    muted: 'text-[#526B5B]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#E3ECE0]',
    accentBg: 'bg-[#3B6B4C]/10',
    accentBorder: 'border-[#3B6B4C]/22',
    categoryBadge: 'SPRING',
    previewColors: {
      bg: '#F2F7F0',
      card: '#E3ECE0',
      text: '#14221A',
      accent: '#3B6B4C'
    }
  },
  'studio-summer': {
    id: 'studio-summer',
    name: 'Summer (여름 · 라임스톤 코발트)',
    bg: 'bg-[#EDF4FB]',
    text: 'text-[#0E1B2A]',
    accent: 'text-[#1C5F8C]',
    muted: 'text-[#4E667D]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#DCE8F5]',
    accentBg: 'bg-[#1C5F8C]/10',
    accentBorder: 'border-[#1C5F8C]/22',
    categoryBadge: 'SUMMER',
    previewColors: {
      bg: '#EDF4FB',
      card: '#DCE8F5',
      text: '#0E1B2A',
      accent: '#1C5F8C'
    }
  },
  'studio-autumn': {
    id: 'studio-autumn',
    name: 'Autumn (가을 · 한지 테라코타)',
    bg: 'bg-[#F7EFE4]',
    text: 'text-[#221914]',
    accent: 'text-[#9E472A]',
    muted: 'text-[#6E5A4F]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#E9DBC8]',
    accentBg: 'bg-[#9E472A]/10',
    accentBorder: 'border-[#9E472A]/24',
    categoryBadge: 'AUTUMN',
    previewColors: {
      bg: '#F7EFE4',
      card: '#E9DBC8',
      text: '#221914',
      accent: '#9E472A'
    }
  },
  'studio-winter': {
    id: 'studio-winter',
    name: 'Winter (겨울 · 프로스트 피오르드)',
    bg: 'bg-[#EDF2F8]',
    text: 'text-[#111C28]',
    accent: 'text-[#1D5D8E]',
    muted: 'text-[#54697F]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#DCE5EF]',
    accentBg: 'bg-[#1D5D8E]/10',
    accentBorder: 'border-[#1D5D8E]/22',
    categoryBadge: 'WINTER',
    previewColors: {
      bg: '#EDF2F8',
      card: '#DCE5EF',
      text: '#111C28',
      accent: '#1D5D8E'
    }
  },
  'sejong-editorial': {
    id: 'sejong-editorial',
    name: '세종 에디토리얼 화이트 (Sejong Editorial)',
    bg: 'bg-[#FFFFFF]',
    text: 'text-[#111111]',
    accent: 'text-[#B81D24]',
    muted: 'text-[#666662]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#F5F4EF]',
    accentBg: 'bg-[#B81D24]/10',
    accentBorder: 'border-[#B81D24]/25',
    categoryBadge: 'EDITORIAL',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F5F4EF',
      text: '#111111',
      accent: '#B81D24'
    }
  },
  'sumi-azure': {
    id: 'sumi-azure',
    name: '수미 블랙 & 럭셔리 블루 (Sumi Azure)',
    bg: 'bg-[#08090C]',
    text: 'text-[#F1F5F9]',
    accent: 'text-[#8EC5FC]',
    muted: 'text-[#8A99AD]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#10141D]',
    accentBg: 'bg-[#8EC5FC]/12',
    accentBorder: 'border-[#8EC5FC]/30',
    categoryBadge: 'SUMI AZURE',
    previewColors: {
      bg: '#08090C',
      card: '#10141D',
      text: '#F1F5F9',
      accent: '#8EC5FC'
    }
  },
  'sacred-ivory': {
    id: 'sacred-ivory',
    name: '아틀리에 아이보리 (Sacred Ivory)',
    bg: 'bg-[#faf7f0]',
    text: 'text-[#2a2723]',
    accent: 'text-[#b45309]',
    muted: 'text-[#78716c]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#b45309]/10',
    accentBorder: 'border-[#b45309]/30',
    categoryBadge: 'EDITORIAL',
    previewColors: {
      bg: '#FAF7F0',
      card: '#FFFFFF',
      text: '#2A2723',
      accent: '#B45309'
    }
  },
  'dawn-indigo': {
    id: 'dawn-indigo',
    name: '새벽 인디고 (Dawn Indigo)',
    bg: 'bg-[#0f172a]',
    text: 'text-[#f8fafc]',
    accent: 'text-[#38bdf8]',
    muted: 'text-[#94a3b8]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#1e293b]',
    accentBg: 'bg-[#38bdf8]/15',
    accentBorder: 'border-[#38bdf8]/40',
    categoryBadge: 'DAWN',
    previewColors: {
      bg: '#0F172A',
      card: '#1E293B',
      text: '#F8FAFC',
      accent: '#38BDF8'
    }
  },
  'calm-monochrome': {
    id: 'calm-monochrome',
    name: '세종 모노크롬 (Sejong Monochrome)',
    bg: 'bg-[#0C0C0E]',
    text: 'text-[#F2EFE9]',
    accent: 'text-[#DFD6C7]',
    muted: 'text-[#9E9A92]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#151518]',
    accentBg: 'bg-[#F2EFE9]/8',
    accentBorder: 'border-transparent',
    categoryBadge: 'MONOCHROME',
    previewColors: {
      bg: '#0C0C0E',
      card: '#151518',
      text: '#F2EFE9',
      accent: '#DFD6C7'
    }
  },
  'modern-contemporary': {
    id: 'modern-contemporary',
    name: '모던 컨템포러리 (Modern Contemporary)',
    bg: 'bg-[#fafaf9]',
    text: 'text-[#1c1917]',
    accent: 'text-[#0284c7]',
    muted: 'text-[#78716c]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#0284c7]/10',
    accentBorder: 'border-[#0284c7]/30',
    categoryBadge: 'CONTEMPORARY',
    previewColors: {
      bg: '#FAFAF9',
      card: '#FFFFFF',
      text: '#1C1917',
      accent: '#0284C7'
    }
  },
  'sacred-burgundy': {
    id: 'sacred-burgundy',
    name: '성스러운 버건디 (Sacred Burgundy)',
    bg: 'bg-[#2d0b17]',
    text: 'text-[#fef2f2]',
    accent: 'text-[#fbbf24]',
    muted: 'text-[#fca5a5]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#401221]',
    accentBg: 'bg-[#fbbf24]/15',
    accentBorder: 'border-[#fbbf24]/40',
    categoryBadge: 'SACRED',
    previewColors: {
      bg: '#2D0B17',
      card: '#401221',
      text: '#FEF2F2',
      accent: '#FBBF24'
    }
  },
  'forest-sage': {
    id: 'forest-sage',
    name: '포레스트 세이지 (Forest Sage)',
    bg: 'bg-[#0d1a14]',
    text: 'text-[#f0fdf4]',
    accent: 'text-[#34d399]',
    muted: 'text-[#86efac]/70',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#15271f]',
    accentBg: 'bg-[#34d399]/15',
    accentBorder: 'border-[#34d399]/40',
    categoryBadge: 'BOTANICAL',
    previewColors: {
      bg: '#0D1A14',
      card: '#15271F',
      text: '#F0FDF4',
      accent: '#34D399'
    }
  },
  'warm-terracotta': {
    id: 'warm-terracotta',
    name: '웜 테라코타 (Warm Terracotta)',
    bg: 'bg-[#fbf6f0]',
    text: 'text-[#2b1f1a]',
    accent: 'text-[#c2410c]',
    muted: 'text-[#8c6d62]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#c2410c]/10',
    accentBorder: 'border-[#c2410c]/30',
    categoryBadge: 'EARTHEN',
    previewColors: {
      bg: '#FBF6F0',
      card: '#FFFFFF',
      text: '#2B1F1A',
      accent: '#C2410C'
    }
  },
  'midnight-sapphire': {
    id: 'midnight-sapphire',
    name: '미드나잇 사파이어 (Midnight Sapphire)',
    bg: 'bg-[#070e24]',
    text: 'text-[#f1f5f9]',
    accent: 'text-[#60a5fa]',
    muted: 'text-[#94a3b8]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#101b42]',
    accentBg: 'bg-[#60a5fa]/15',
    accentBorder: 'border-[#60a5fa]/40',
    categoryBadge: 'SAPPHIRE',
    previewColors: {
      bg: '#070E24',
      card: '#101B42',
      text: '#F1F5F9',
      accent: '#60A5FA'
    }
  },
  'desert-sand': {
    id: 'desert-sand',
    name: '데저트 샌드 (Desert Sand)',
    bg: 'bg-[#f5efe6]',
    text: 'text-[#2e261f]',
    accent: 'text-[#a16207]',
    muted: 'text-[#7d6f61]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ede3d3]',
    accentBg: 'bg-[#a16207]/15',
    accentBorder: 'border-[#a16207]/35',
    categoryBadge: 'DESERT',
    previewColors: {
      bg: '#F5EFE6',
      card: '#EDE3D3',
      text: '#2E261F',
      accent: '#A16207'
    }
  },
  'espresso-bronze': {
    id: 'espresso-bronze',
    name: '에스프레소 브론즈 (Espresso Bronze)',
    bg: 'bg-[#14100e]',
    text: 'text-[#f7f2ee]',
    accent: 'text-[#f59e0b]',
    muted: 'text-[#a89c94]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#251d1a]',
    accentBg: 'bg-[#f59e0b]/15',
    accentBorder: 'border-[#f59e0b]/40',
    categoryBadge: 'BRONZE',
    previewColors: {
      bg: '#14100E',
      card: '#251D1A',
      text: '#F7F2EE',
      accent: '#F59E0B'
    }
  },
  'nordic-frost': {
    id: 'nordic-frost',
    name: '노르딕 프로스트 (Nordic Frost)',
    bg: 'bg-[#f8fafc]',
    text: 'text-[#0f172a]',
    accent: 'text-[#0284c7]',
    muted: 'text-[#64748b]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#0284c7]/10',
    accentBorder: 'border-[#0284c7]/30',
    categoryBadge: 'NORDIC',
    previewColors: {
      bg: '#F8FAFC',
      card: '#FFFFFF',
      text: '#0F172A',
      accent: '#0284C7'
    }
  },
  'dark-obsidian': {
    id: 'dark-obsidian',
    name: '다크 옵시디언 (Dark Obsidian)',
    bg: 'bg-[#090b0d]',
    text: 'text-[#f8fafc]',
    accent: 'text-[#f5c75d]',
    muted: 'text-[#64748b]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#14181f]',
    accentBg: 'bg-[#f5c75d]/15',
    accentBorder: 'border-[#f5c75d]/40',
    categoryBadge: 'MINIMAL',
    previewColors: {
      bg: '#090B0D',
      card: '#14181F',
      text: '#F8FAFC',
      accent: '#F5C75D'
    }
  },
  'swiss-light': {
    id: 'swiss-light',
    name: '스위스 미니멀 (Swiss Light)',
    bg: 'bg-[#ffffff]',
    text: 'text-[#111111]',
    accent: 'text-[#e11d48]',
    muted: 'text-[#666666]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#f4f4f5]',
    accentBg: 'bg-[#e11d48]/10',
    accentBorder: 'border-[#e11d48]/40',
    categoryBadge: 'PRECISION',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F4F4F5',
      text: '#111111',
      accent: '#E11D48'
    }
  },
  'modern-business': {
    id: 'modern-business',
    name: '모던 비즈니스 (Modern Business)',
    bg: 'bg-[#ffffff]',
    text: 'text-[#111827]',
    accent: 'text-[#1e3a8a]',
    muted: 'text-[#64748b]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#f8fafc]',
    accentBg: 'bg-[#dbeafe]/50',
    accentBorder: 'border-[#bfdbfe]',
    categoryBadge: 'ENTERPRISE',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F8FAFC',
      text: '#111827',
      accent: '#1E3A8A'
    }
  },
  'cosmic-slate': {
    id: 'cosmic-slate',
    name: '우주적 슬레이트 (Cosmic Slate)',
    bg: 'bg-[#15191e]',
    text: 'text-[#f1f5f9]',
    accent: 'text-[#38bdf8]',
    muted: 'text-[#707e94]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#202730]',
    accentBg: 'bg-[#38bdf8]/15',
    accentBorder: 'border-[#38bdf8]/50',
    categoryBadge: 'COSMIC',
    previewColors: {
      bg: '#15191E',
      card: '#202730',
      text: '#F1F5F9',
      accent: '#38BDF8'
    }
  },
  'deep-mission': {
    id: 'deep-mission',
    name: '아카이브 버건디 (Deep Mission)',
    bg: 'bg-[#1b0d14]',
    text: 'text-[#F4EFEB]',
    accent: 'text-[#D4AF37]',
    muted: 'text-[#a2959d]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#28151f]',
    accentBg: 'bg-[#D4AF37]/10',
    accentBorder: 'border-[#D4AF37]/50',
    categoryBadge: 'CURATED',
    previewColors: {
      bg: '#1B0D14',
      card: '#28151F',
      text: '#F4EFEB',
      accent: '#D4AF37'
    }
  }
};

export { getSlideCategory } from './utils/slideUtils';

/**
 * 전 세계 어디서든 링크만 있으면 16:9 슬라이드 쇼로 프레젠테이션이 가능한
 * 배포 최적화용 단일 인덱스 HTML 코드를 실시간 생성합니다.
 */
export function generateSingleHtmlCode(
  slides: SlideData[],
  config: ExporterConfig,
  customTitle: string = "16:9 프레젠테이션",
  fontSetId?: string,
  themeOverride?: SlideTheme
): string {
  const currentTheme = themeOverride || SLIDE_THEMES[config.themeId] || SLIDE_THEMES['sejong-editorial'];
  const activeFontId = fontSetId || config.fontSetId;
  const activeFontSet = activeFontId ? getCuratedFontSet(activeFontId) : null;
  const masterFontCss =
    config.masterConfig?.globalFontFamily && config.masterConfig.globalFontFamily !== 'default'
      ? getMasterFontFamilyCss(config.masterConfig.globalFontFamily)
      : '';
  const resolvedHeadingFont = masterFontCss || activeFontSet?.headingFont || 'sans-serif';
  const resolvedBodyFont = masterFontCss || activeFontSet?.bodyFont || 'sans-serif';
  const slideStyles = getEmbeddedStyles();
  const slidesHtml = slides.map((slide, idx) => {
    const isActive = idx === 0 ? 'active' : '';
    let layoutClass = 'layout-text';
    let contentHtml = '';
    const objectLayouts = slide.objectLayouts || {};
    const getTransformCss = (key: string) => buildObjectTransformCss(objectLayouts[key]);
    const hasCustomHeight = (key: string) => Boolean(objectLayouts[key]?.height);

    const title = formatHtmlText(slide.title);
    const subtitle = slide.subtitle ? formatHtmlText(slide.subtitle) : '';
    const isRawImageToken = (raw: string) => /^!\[[^\]]*\]\s*\([^)]+\)$/.test(raw.trim());
    const nonImgRawContent = slide.content.filter((c) => !isRawImageToken(c));
    const nonImgRawItems = slide.items.filter((it) => !isRawImageToken(it));
    const content = slide.content.map(c => formatHtmlText(c));
    const nonImgContent = nonImgRawContent.map(c => formatHtmlText(c));
    const items = nonImgRawItems.map(it => formatHtmlText(it));

    const badgeText = getSlideCategory(slide);
    const hasBadge = badgeText && badgeText !== '없음' && badgeText !== 'none';
    const hasIcon = Boolean(slide.icon);
    const iconSvg = hasIcon ? getSlideIconSvgString(slide.icon!, { size: 28, strokeWidth: 1.6 }) : '';
    const iconBadgeHtml = hasIcon ? `<div class="hero-icon-badge" style="display: inline-flex; align-items: center; justify-content: center; color: var(--accent-color, #B81D24); margin-bottom: 16px;">${iconSvg}</div>` : '';
    const badgeHtml = hasBadge ? `<div class="bible-badge">${badgeText}</div>` : '';
    const headerBadgesHtml = (hasIcon || hasBadge) ? `<div class="slide-header-badges" style="display: flex; align-items: center; gap: 14px; margin-bottom: 24px;">${iconBadgeHtml}${badgeHtml}</div>` : '';

    const renderHtmlTable = (table?: SlideData['table'], compact: boolean = false): string => {
      if (!table || table.headers.length === 0) return '';
      const isDense = compact || table.headers.length >= 5 || table.rows.length >= 6;
      const pad = isDense ? '12px 16px' : '16px 20px';
      const headSize = isDense ? '16px' : '18px';
      const cellSize = isDense ? '19px' : '22px';
      const tableTransformCss = getTransformCss('table');
      return `
        <div class="editorial-table-wrap" style="width: 100%; overflow-x: auto; margin: 12px 0; ${tableTransformCss}">
          <table class="editorial-table" style="width: 100%; border-collapse: collapse; text-align: left; font-variant-numeric: tabular-nums;">
            <thead>
              <tr style="border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent);">
                ${table.headers.map((h, hIdx) => `<th style="padding: ${pad}; ${hIdx === 0 ? 'padding-left: 0;' : ''} ${hIdx === table.headers.length - 1 ? 'padding-right: 0;' : ''} font-size: ${headSize}; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.8; color: var(--accent-color, currentColor); white-space: nowrap;">${formatHtmlText(h)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${table.rows.map(row => `
                <tr style="border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent);">
                  ${row.map((cell, cIdx) => `<td style="padding: ${pad}; ${cIdx === 0 ? 'padding-left: 0; font-weight: 500; opacity: 0.95;' : 'opacity: 0.84;'} ${cIdx === row.length - 1 ? 'padding-right: 0;' : ''} font-size: ${cellSize}; line-height: 1.6; font-variant-numeric: tabular-nums;">${formatHtmlText(cell)}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    };

    // 슬라이드별 타입에 따른 커스텀 바닐라-HTML 조립
    if (slide.type === 'process') {
      layoutClass = `layout-process`.trim();
      const steps = parseDiagramEntries(slide.items, slide.content, 5);
      const extraNotes = slide.items.length > 0
        ? content.filter(c => !c.match(/^!\[(.*?)\]\s*\((.*?)\)$/) && !c.startsWith('<!--'))
        : [];
      const stepsHtml = steps.length === 0
        ? `<div style="border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 48px 0; text-align: center; opacity: 0.6; font-size: 20px;">목록 항목(- 단계명 : 설명)을 입력하면 단계별 흐름이 표시됩니다.</div>`
        : `<div style="width: 100%; display: flex; align-items: stretch; gap: 12px;">
            ${steps.map((step, sIdx) => `
              <div style="flex: 1; min-width: 0; border-top: 1px solid color-mix(in srgb, currentColor 20%, transparent); padding-top: 24px; display: flex; flex-direction: column; justify-content: flex-start;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;">
                  <span style="font-family: monospace; font-size: 13px; letter-spacing: 0.2em; font-weight: 600; color: var(--accent-color, currentColor); opacity: 0.85;">STEP ${String(sIdx + 1).padStart(2, '0')}</span>
                  <span style="width: 6px; height: 6px; border-radius: 9999px; background: var(--accent-color, currentColor); opacity: 0.75;"></span>
                </div>
                <h3 style="font-size: ${steps.length >= 5 ? '23px' : '26px'}; font-weight: 600; line-height: 1.32; letter-spacing: -0.015em; margin-bottom: 12px;">${formatHtmlText(step.label)}</h3>
                ${step.body ? `<p style="font-size: ${steps.length >= 5 ? '17px' : '19px'}; opacity: 0.8; line-height: 1.74;">${formatHtmlText(step.body)}</p>` : ''}
              </div>
              ${sIdx < steps.length - 1 ? `
                <div style="flex-shrink: 0; display: flex; align-items: flex-start; padding: 22px 4px 0; opacity: 0.45; color: var(--accent-color, currentColor);">
                  <svg width="24" height="16" viewBox="0 0 24 16" fill="none"><path d="M2 8h18m-5-5 5 5-5 5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </div>
              ` : ''}
            `).join('')}
          </div>`;

      contentHtml = `
        <div class="process-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
          <div>
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: 56px; line-height: 1.18; margin-bottom: 12px;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.68; margin-bottom: 0; line-height: 1.72;">${subtitle}</p>` : ''}
          </div>
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 16px 0;">
            ${stepsHtml}
            ${renderHtmlTable(slide.table, true)}
          </div>
          ${extraNotes.length > 0 ? `<div style="padding-top: 18px; border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent); opacity: 0.68; font-size: 18px; display: flex; flex-wrap: wrap; gap: 12px 32px;">${extraNotes.map(n => `<span>${n}</span>`).join('')}</div>` : ''}
        </div>
      `;
    } else if (slide.type === 'timeline') {
      layoutClass = `layout-timeline`.trim();
      const entries = parseDiagramEntries(slide.items, slide.content);
      const isHorizontal = entries.length > 0 && entries.length <= 4;
      const timelineBodyHtml = entries.length === 0
        ? `<div style="border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 48px 0; text-align: center; opacity: 0.6; font-size: 20px;">- 2024 : 발리 센터 개소 형식으로 항목을 입력하면 타임라인이 생성됩니다.</div>`
        : isHorizontal
        ? `<div style="width: 100%; position: relative; padding-top: 8px;">
            <div style="position: absolute; left: 0; right: 0; top: 50px; height: 1px; background: color-mix(in srgb, currentColor 20%, transparent);"></div>
            <div style="display: grid; grid-template-columns: repeat(${entries.length}, minmax(0, 1fr)); gap: 40px;">
              ${entries.map((entry, eIdx) => {
                const period = entry.body ? formatHtmlText(entry.label) : String(eIdx + 1).padStart(2, '0');
                const detail = entry.body ? formatHtmlText(entry.body) : formatHtmlText(entry.label);
                return `
                  <div style="min-width: 0; display: flex; flex-direction: column;">
                    <div style="height: 36px; display: flex; align-items: flex-end; padding-bottom: 8px;">
                      <span style="font-family: monospace; font-size: 16px; font-weight: 600; letter-spacing: 0.06em; color: var(--accent-color, currentColor); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${period}</span>
                    </div>
                    <div style="position: relative; z-index: 2; height: 14px; display: flex; align-items: center; margin-bottom: 20px;">
                      <span style="width: 12px; height: 12px; border-radius: 9999px; background: var(--accent-color, currentColor); display: inline-block;"></span>
                    </div>
                    <div style="width: 1px; height: 20px; background: color-mix(in srgb, currentColor 18%, transparent); margin-bottom: 16px;"></div>
                    <div style="font-size: 21px; line-height: 1.72; opacity: 0.88;">${detail}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>`
        : `<div style="width: 100%; max-width: 1024px; position: relative; padding-left: 36px; border-left: 1px solid color-mix(in srgb, currentColor 20%, transparent); display: flex; flex-direction: column; gap: 24px;">
            ${entries.slice(0, 7).map((entry, eIdx) => {
              const period = entry.body ? formatHtmlText(entry.label) : String(eIdx + 1).padStart(2, '0');
              const detail = entry.body ? formatHtmlText(entry.body) : formatHtmlText(entry.label);
              return `
                <div style="position: relative; display: grid; grid-template-columns: 3fr 9fr; gap: 32px; align-items: baseline;">
                  <span style="position: absolute; left: -41.5px; top: 9px; width: 10px; height: 10px; border-radius: 9999px; background: var(--accent-color, currentColor);"></span>
                  <div style="font-family: monospace; font-size: 17px; font-weight: 600; letter-spacing: 0.05em; color: var(--accent-color, currentColor);">${period}</div>
                  <div style="font-size: 21px; line-height: 1.68; opacity: 0.88;">${detail}</div>
                </div>
              `;
            }).join('')}
          </div>`;

      contentHtml = `
        <div class="timeline-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
          <div>
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: 56px; line-height: 1.18; margin-bottom: 12px;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.68; margin-bottom: 0; line-height: 1.72;">${subtitle}</p>` : ''}
          </div>
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 16px 0;">
            ${timelineBodyHtml}
            ${renderHtmlTable(slide.table, true)}
          </div>
        </div>
      `;
    } else if (slide.type === 'matrix') {
      layoutClass = `layout-matrix`.trim();
      const quadrants = parseDiagramEntries(slide.items, slide.content, 4);
      const cellsHtml = [0, 1, 2, 3].map((qIdx) => {
        const q = quadrants[qIdx];
        const hairlineStyle =
          qIdx === 0
            ? 'border-right: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 0 48px 32px 0;'
            : qIdx === 1
            ? 'border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 0 0 32px 48px;'
            : qIdx === 2
            ? 'border-right: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 32px 48px 0 0;'
            : 'padding: 32px 0 0 48px;';
        return `
          <div style="display: flex; flex-direction: column; justify-content: flex-start; min-width: 0; ${hairlineStyle}">
            <div style="font-family: monospace; font-size: 12px; letter-spacing: 0.22em; color: var(--accent-color, currentColor); opacity: 0.7; margin-bottom: 12px;">${String(qIdx + 1).padStart(2, '0')} · QUADRANT</div>
            ${q
              ? `<h3 style="font-size: 28px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.3; margin-bottom: 12px;">${formatHtmlText(q.label)}</h3>
                 ${q.body ? `<p style="font-size: 20px; opacity: 0.8; line-height: 1.74;">${formatHtmlText(q.body)}</p>` : ''}`
              : `<span style="opacity: 0.25; font-size: 20px;">—</span>`}
          </div>
        `;
      }).join('');

      contentHtml = `
        <div class="matrix-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
          <div style="margin-bottom: 16px;">
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: 54px; line-height: 1.18; margin-bottom: 8px;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.68; margin-bottom: 0; line-height: 1.7;">${subtitle}</p>` : ''}
          </div>
          <div style="flex: 1; width: 100%; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; padding-top: 8px;">
            ${cellsHtml}
          </div>
        </div>
      `;
    } else if (slide.type === 'cover') {
      layoutClass = `layout-cover`.trim();
      const coverIconSvg = hasIcon ? getSlideIconSvgString(slide.icon!, { size: 36, strokeWidth: 1.4 }) : '';
      const coverIconBadge = hasIcon ? `<div class="hero-icon-badge cover-icon" style="display: inline-flex; align-items: center; justify-content: center; color: var(--accent-color, #DFD6C7); margin-bottom: 24px;">${coverIconSvg}</div>` : '';
      const coverImages = slide.images || [];
      const nonImgCoverContent = content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const coverBodyHtml = nonImgCoverContent.map(c => {
        if (c.startsWith('### ')) {
          return `<h3 style="font-size: 24px; font-weight: 600; color: var(--accent-color, #DFD6C7); margin: 16px 0 8px;">${c.replace(/^###\s+/, '')}</h3>`;
        }
        return `<p style="font-size: 21px; line-height: 1.78; opacity: 0.82; margin-bottom: 10px;">${c}</p>`;
      }).join('');

      if (coverImages.length > 0) {
        const renderCoverImgFigure = (img: { url: string; alt?: string }, defaultHeightPx: number, captionSize: string, extraFigureStyle = '') => {
          const key = `image:${img.url}`;
          const tCss = getTransformCss(key);
          const customH = hasCustomHeight(key);
          return `<figure style="${extraFigureStyle} ${customH ? 'display: flex; flex-direction: column;' : ''} ${tCss}"><div style="width: 100%; ${customH ? 'flex: 1; min-height: 0; height: 100%;' : `height: ${defaultHeightPx}px;`} border-radius: 2px; overflow: hidden;"><img src="${img.url}" alt="${img.alt || 'Cover visual'}" style="width: 100%; height: 100%; object-fit: cover;" /></div>${img.alt ? `<figcaption style="margin-top: 8px; font-size: ${captionSize}; opacity: 0.6; text-align: center; flex-shrink: 0;">${img.alt}</figcaption>` : ''}</figure>`;
        };
        const rightCoverMediaHtml = coverImages.length === 1
          ? renderCoverImgFigure(coverImages[0], 540, '13px', 'width: 100%; max-height: 580px;')
          : coverImages.length === 2
          ? `<div style="display: flex; flex-direction: column; gap: 20px;">${coverImages.map(img => renderCoverImgFigure(img, 270, '12px')).join('')}</div>`
          : `<div style="display: flex; flex-direction: column; gap: 16px;">
              ${renderCoverImgFigure(coverImages[0], 320, '12px')}
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                ${coverImages.slice(1, 3).map(img => renderCoverImgFigure(img, 200, '11px')).join('')}
              </div>
            </div>`;

        contentHtml = `
          <div class="cover-container" style="display: grid; grid-template-columns: 7fr 5fr; gap: 56px; align-items: center; text-align: left; width: 100%; height: 100%;">
            <div style="min-width: 0;">
              ${coverIconBadge}
              ${badgeHtml}
              ${!hasBadge && !hasIcon ? `<div class="church-accent-line"></div>` : ''}
              <h1 class="cover-title" style="font-size: 68px; margin-bottom: 22px;">${title}</h1>
              ${subtitle ? `<h2 class="cover-subtitle" style="font-size: 26px; margin-bottom: 26px;">${subtitle}</h2>` : ''}
              ${coverBodyHtml}
              ${items.length > 0 ? `
                <div style="margin-top: 22px; padding-top: 20px; border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent); display: flex; flex-direction: column; gap: 10px; opacity: 0.8; font-size: 19px;">
                  ${items.map((it, iIdx) => `<div style="display: flex; align-items: baseline; gap: 14px;"><span style="font-family: monospace; font-size: 12px; opacity: 0.5;">0${iIdx + 1}</span><span>${it}</span></div>`).join('')}
                </div>
              ` : ''}
            </div>
            <div style="min-width: 0;">${rightCoverMediaHtml}</div>
          </div>
        `;
      } else {
        contentHtml = `
          <div class="cover-container">
            ${coverIconBadge}
            ${badgeHtml}
            ${!hasBadge && !hasIcon ? `<div class="church-accent-line"></div>` : ''}
            <h1 class="cover-title">${title}</h1>
            ${subtitle ? `<h2 class="cover-subtitle">${subtitle}</h2>` : ''}
            ${coverBodyHtml}
            ${items.length > 0 ? `
              <div style="margin-top: 56px; padding-top: 28px; border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent); display: flex; flex-wrap: wrap; gap: 16px 48px; justify-content: center; opacity: 0.78; font-size: 18px;">
                ${items.map((it, iIdx) => `<div style="display: flex; align-items: baseline; gap: 10px;"><span style="font-family: monospace; font-size: 12px; opacity: 0.5;">0${iIdx + 1}</span><span>${it}</span></div>`).join('')}
              </div>
            ` : ''}
          </div>
        `;
      }
    } else if (slide.type === 'stats') {
      layoutClass = `layout-stats`.trim();
      const combinedItems = [...items, ...content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/))];
      const displayItems = combinedItems.length > 0 ? combinedItems : (subtitle ? [subtitle] : ['100%: 완료']);
      const parsedStats = displayItems.map((item, sIdx) => {
        const colonIdx = item.indexOf(':');
        if (colonIdx !== -1) {
          return {
            num: item.slice(0, colonIdx).trim().replace(/^[-*]\s*/, ''),
            label: item.slice(colonIdx + 1).trim()
          };
        }
        const bracketMatch = item.match(/^\[(.*?)\]\s*(.*)/);
        if (bracketMatch) {
          return {
            num: bracketMatch[1].trim(),
            label: bracketMatch[2].trim().replace(/^[:\-\s]+/, '')
          };
        }
        const numMatch = item.match(/(\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|개처|개교|가정|배|ms|fps|KB|MB)\b)/i);
        if (numMatch) {
          const num = numMatch[1];
          return {
            num,
            label: item.replace(num, '').trim().replace(/^[:\-\s]+/, '')
          };
        }
        return {
          num: String(sIdx + 1).padStart(2, '0'),
          label: item.replace(/^[-*]\s*/, '')
        };
      });

      const heroStat = parsedStats[0];
      const restStats = parsedStats.slice(1);
      const ledgerHtml = restStats.length <= 3
        ? `<div style="display: flex; flex-direction: column;">
            ${restStats.map((st, rIdx) => `
              <div style="display: grid; grid-template-columns: 5fr 7fr; gap: 32px; align-items: baseline; padding: 28px 0; ${rIdx === 0 ? 'padding-top: 0;' : 'border-top: 1px solid rgba(255,255,255,0.12);'}">
                <div class="stat-number" style="font-size: 52px; margin-bottom: 0;">${st.num}</div>
                <div class="stat-label" style="font-size: 22px; opacity: 0.85;">${st.label}</div>
              </div>
            `).join('')}
          </div>`
        : `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 36px 48px;">
            ${restStats.map(st => `
              <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 22px;">
                <div class="stat-number" style="font-size: 46px; margin-bottom: 12px;">${st.num}</div>
                <div class="stat-label" style="font-size: 19px; opacity: 0.82;">${st.label}</div>
              </div>
            `).join('')}
          </div>`;

      contentHtml = `
        <div class="stats-container" style="display: grid; grid-template-columns: 5fr 7fr; gap: 64px; height: 100%; align-items: stretch; text-align: left;">
          <div style="display: flex; flex-direction: column; justify-content: space-between; padding-right: 16px;">
            <div>
              ${headerBadgesHtml}
              <h2 class="section-title" style="font-size: 56px; line-height: 1.16; margin-bottom: 14px;">${title}</h2>
              ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; margin-bottom: 0;">${subtitle}</p>` : ''}
            </div>
            ${heroStat ? `
              <div style="border-top: 1px solid rgba(255,255,255,0.18); padding-top: 30px; margin-top: 24px;">
                <div style="font-family: monospace; font-size: 12px; letter-spacing: 0.22em; text-transform: uppercase; opacity: 0.45; margin-bottom: 14px;">Primary Figure · 01</div>
                <div class="stat-number" style="font-size: 98px; line-height: 0.95; letter-spacing: -0.03em; margin-bottom: 16px;">${heroStat.num}</div>
                <div class="stat-label" style="font-size: 23px; opacity: 0.85; line-height: 1.6;">${heroStat.label}</div>
              </div>
            ` : ''}
          </div>
          <div style="display: flex; flex-direction: column; justify-content: center;">
            ${restStats.length > 0 ? ledgerHtml : ''}
          </div>
        </div>
      `;
    } else if (slide.type === 'chart' || Boolean(parseSlideChartType(slide.layoutPreset)) || slide.layoutPreset === 'chart') {
      layoutClass = `layout-chart`.trim();
      const resolvedChart = slide.chart || extractChartData(slide);
      const chartSvgHtml = resolvedChart
        ? renderExportedChartHtml(resolvedChart, currentTheme, getTransformCss('chart'))
        : '';
      contentHtml = `
        <div class="stats-container">
          ${headerBadgesHtml}
          <h2 class="section-title">${title}</h2>
          ${subtitle ? `<p class="section-subtitle">${subtitle}</p>` : ''}
          ${chartSvgHtml}
        </div>
      `;
    } else if (slide.type === 'list') {
      layoutClass = `layout-list`.trim();
      const listEntries = items.length > 0 ? items : nonImgContent;
      const footerLines = items.length > 0 ? nonImgContent : [];
      const itemsHtml = listEntries.map((item, i) => `
        <div class="list-item-row" style="animation-delay: ${i * 0.08}s; display: flex; align-items: baseline; gap: 28px; padding: 22px 0; ${i === 0 ? 'padding-top: 0;' : 'border-top: 1px solid rgba(255,255,255,0.12);'}">
          <div class="list-bullet" style="font-family: monospace; font-size: 14px; letter-spacing: 0.18em; opacity: 0.55; padding-top: 0; flex-shrink: 0;">${String(i + 1).padStart(2, '0')}</div>
          <div class="list-text" style="font-size: 26px; line-height: 1.72;">${item}</div>
        </div>
      `).join('');

      contentHtml = `
        <div class="list-container" style="display: grid; grid-template-columns: 4fr 8fr; gap: 64px; height: 100%; align-items: stretch; text-align: left;">
          <div style="display: flex; flex-direction: column; justify-content: space-between; padding-right: 16px;">
            <div>
              ${headerBadgesHtml}
              <h2 class="section-title" style="font-size: 56px; line-height: 1.16; margin-bottom: 20px;">${title}</h2>
              <div style="width: 48px; height: 1px; background: currentColor; opacity: 0.2; margin: 24px 0;"></div>
              ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; margin-bottom: 0; opacity: 0.68;">${subtitle}</p>` : ''}
            </div>
            ${footerLines.length > 0 ? `
              <div class="list-footer-desc" style="margin-top: 24px; border-top: 1px solid rgba(255,255,255,0.12); padding-top: 20px; font-size: 18px; opacity: 0.68;">
                ${footerLines.map(c => c.startsWith('### ') ? `<h3 style="font-size: 20px; font-weight: 600; color: var(--accent-color, #DFD6C7); margin-bottom: 6px;">${c.replace(/^###\s+/, '')}</h3>` : `<p>${c}</p>`).join('')}
              </div>
            ` : ''}
          </div>
          <div class="list-box" style="display: flex; flex-direction: column; justify-content: center; margin: 0; gap: 0;">
            ${itemsHtml}
            ${renderHtmlTable(slide.table, true)}
          </div>
        </div>
      `;
    } else if (slide.type === 'content-focus' || slide.layoutPreset === 'content-focus') {
      layoutClass = `layout-content-focus`.trim();
      const readingImages = slide.images || [];
      const hasReadingImg = readingImages.length > 0;
      const bodyParasHtml = nonImgContent.map((para, pIdx) => {
        if (para.startsWith('### ')) {
          return `<h3 style="font-size: 28px; font-weight: 600; color: var(--accent-color, #DFD6C7); margin-top: 8px;">${para.replace(/^###\s+/, '')}</h3>`;
        }
        if (para.startsWith('&gt; ') || para.startsWith('> ')) {
          return `<blockquote style="padding: 16px 0; border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 14%, transparent); font-size: 24px; font-style: italic; line-height: 1.8; opacity: 0.92;">${para.replace(/^(?:&gt;|>)\s*/, '')}</blockquote>`;
        }
        return `<p style="max-width: 70ch; font-size: ${pIdx === 0 ? '26px' : '23px'}; font-weight: ${pIdx === 0 ? '500' : '400'}; line-height: 1.9; opacity: ${pIdx === 0 ? '0.95' : '0.82'};">${para}</p>`;
      }).join('');

      contentHtml = `
        <div class="content-focus-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: center; max-width: 1120px; margin: 0 auto; text-align: left;">
          <div style="margin-bottom: 36px;">
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: 56px; line-height: 1.18; margin-bottom: 14px;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: 25px; opacity: 0.68; margin-bottom: 24px;">${subtitle}</p>` : ''}
            <div style="width: 56px; height: 1px; background: var(--accent-color, currentColor); opacity: 0.3;"></div>
          </div>
          <div style="flex: 1; display: grid; grid-template-columns: ${hasReadingImg ? '7fr 5fr' : '1fr'}; gap: 56px; align-items: center;">
            <div style="display: flex; flex-direction: column; gap: 20px;">
              ${bodyParasHtml}
              ${items.length > 0 ? `<div style="padding-top: 14px; border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent); display: flex; flex-direction: column; gap: 12px;">${items.map(it => `<div style="font-size: 22px; line-height: 1.8; opacity: 0.85; display: flex; gap: 14px;"><span style="opacity: 0.55;">—</span><span>${it}</span></div>`).join('')}</div>` : ''}
              ${renderHtmlTable(slide.table, true)}
            </div>
            ${hasReadingImg ? `<div style="max-height: 460px; border-radius: 2px; overflow: hidden;"><img src="${readingImages[0].url}" alt="${readingImages[0].alt || 'Visual'}" style="width: 100%; height: 100%; max-height: 460px; object-fit: cover;" /></div>` : ''}
          </div>
        </div>
      `;
    } else if (slide.type === 'quote') {
      layoutClass = `layout-quote`.trim();
      let quoteText = '';
      let author = '';
      const normalLines: string[] = [];

      nonImgContent.forEach(line => {
        if (line.startsWith('> ') || line.startsWith('&gt; ')) {
          quoteText = (quoteText ? quoteText + '<br>' : '') + line.replace(/^(?:&gt;|>)\s*/, '');
        } else if (line.startsWith('— ') || line.startsWith('-- ') || line.startsWith('- ')) {
          if (!author) {
            author = line.replace(/^[—\-\s]+/, '');
          } else {
            normalLines.push(line);
          }
        } else {
          normalLines.push(line);
        }
      });
      if (!quoteText && nonImgContent.length > 0) quoteText = nonImgContent.join('<br>');
      if (!author && items.length > 0) author = items[0];

      contentHtml = `
        <div class="quote-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: center; max-width: 1024px; margin: 0 auto; text-align: left;">
          <div style="font-size: 14px; letter-spacing: 0.26em; text-transform: uppercase; opacity: 0.5; margin-bottom: 36px;">
            ${slide.category || 'EDITORIAL STATEMENT'}
          </div>
          <div>
            <div style="width: 56px; height: 1px; background: currentColor; opacity: 0.2; margin-bottom: 40px;"></div>
            <p style="font-size: 48px; font-style: italic; line-height: 1.42; font-family: ui-serif, Georgia, 'AppleMyungjo', 'Batang', 'Playfair Display', serif;">
              “${(quoteText || title).trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim()}”
            </p>
            ${author ? `
              <div style="margin-top: 40px; display: flex; align-items: baseline; gap: 14px;">
                <span style="font-size: 24px; font-weight: 500; color: var(--accent-color, #DFD6C7);">${author}</span>
                ${subtitle ? `<span style="font-size: 18px; opacity: 0.52;">— ${subtitle}</span>` : ''}
              </div>
            ` : ''}
          </div>
          ${normalLines.length > 0 ? `
            <div style="margin-top: 40px; padding-top: 28px; border-top: 1px solid rgba(255,255,255,0.12); opacity: 0.72; font-size: 21px; line-height: 1.8;">
              ${normalLines.map(l => l.startsWith('### ') ? `<h3 style="font-size: 24px; font-weight: 600; color: var(--accent-color, #DFD6C7); margin-bottom: 8px;">${l.replace(/^###\s+/, '')}</h3>` : `<p style="margin-bottom: 8px;">${l}</p>`).join('')}
            </div>
          ` : ''}
        </div>
      `;
    } else if (slide.type === 'lookbook') {
      layoutClass = `layout-lookbook`.trim();
      const cards: { title: string; desc: string; indexStr: string }[] = [];
      let currentCard: { title: string; desc: string; indexStr: string } | null = null;
      let h3CardIdx = 1;

      nonImgContent.forEach(line => {
        if (line.startsWith('### ')) {
          if (currentCard) cards.push(currentCard);
          currentCard = { title: line.replace(/^###\s+/, ''), desc: '', indexStr: String(h3CardIdx++).padStart(2, '0') };
        } else if (currentCard) {
          currentCard.desc = (currentCard.desc ? currentCard.desc + ' ' : '') + line;
        }
      });
      if (currentCard) cards.push(currentCard);

      if (cards.length === 0) {
        items.forEach((it, i) => {
          const colonIdx = it.indexOf(':');
          if (colonIdx !== -1) {
            cards.push({
              title: it.slice(0, colonIdx).trim(),
              desc: it.slice(colonIdx + 1).trim(),
              indexStr: String(i + 1).padStart(2, '0')
            });
          } else {
            cards.push({
              title: it,
              desc: '',
              indexStr: String(i + 1).padStart(2, '0')
            });
          }
        });
      }

      const leadCard = cards[0];
      const restCards = cards.slice(1);
      const rightSpreadHtml = cards.length === 3 && leadCard
        ? `<div style="display: flex; flex-direction: column; gap: 36px; justify-content: center;">
            <div style="border-top: 1px solid rgba(255,255,255,0.18); padding-top: 28px; display: grid; grid-template-columns: 2fr 10fr; gap: 24px; align-items: start;">
              <div style="font-family: monospace; font-size: 40px; line-height: 1; opacity: 0.7; color: var(--accent-color, #DFD6C7);">${leadCard.indexStr}</div>
              <div>
                <h3 style="font-size: 32px; font-weight: 600; margin-bottom: 12px; line-height: 1.28;">${leadCard.title}</h3>
                <p style="font-size: 21px; opacity: 0.8; line-height: 1.8;">${leadCard.desc}</p>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 48px;">
              ${restCards.map((c, rIdx) => `
                <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 26px; ${rIdx === 1 ? 'margin-top: 28px;' : ''}">
                  <div style="font-family: monospace; font-size: 13px; letter-spacing: 0.2em; color: var(--accent-color, #DFD6C7); opacity: 0.6; margin-bottom: 14px;">${c.indexStr}</div>
                  <h3 style="font-size: 26px; font-weight: 600; margin-bottom: 12px; line-height: 1.32;">${c.title}</h3>
                  <p style="font-size: 19px; opacity: 0.78; line-height: 1.8;">${c.desc}</p>
                </div>
              `).join('')}
            </div>
          </div>`
        : `<div style="display: grid; grid-template-columns: ${cards.length === 1 ? '1fr' : '1fr 1fr'}; gap: 36px 48px; align-content: center;">
            ${cards.map((c, cIdx) => `
              <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 24px; ${cIdx % 2 === 1 ? 'margin-top: 18px;' : ''}">
                <div style="font-family: monospace; font-size: 13px; letter-spacing: 0.2em; color: var(--accent-color, #DFD6C7); opacity: 0.6; margin-bottom: 12px;">${c.indexStr}</div>
                <h3 style="font-size: 26px; font-weight: 600; margin-bottom: 10px; line-height: 1.32;">${c.title}</h3>
                <p style="font-size: 19px; opacity: 0.78; line-height: 1.8;">${c.desc}</p>
              </div>
            `).join('')}
          </div>`;

      contentHtml = `
        <div class="lookbook-container" style="width: 100%; height: 100%; display: grid; grid-template-columns: 4fr 8fr; gap: 64px; text-align: left; align-items: stretch;">
          <div style="display: flex; flex-direction: column; justify-content: space-between; padding-right: 16px;">
            <div>
              ${headerBadgesHtml}
              <h2 class="section-title" style="font-size: 56px; line-height: 1.16; margin-bottom: 18px;">${title}</h2>
              ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.65; margin-bottom: 0; line-height: 1.75;">${subtitle}</p>` : ''}
            </div>
            <div style="padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.12); display: flex; justify-content: space-between; font-family: monospace; font-size: 12px; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.45;">
              <span>Editorial Index</span>
              <span>${String(cards.length).padStart(2, '0')} Entries</span>
            </div>
          </div>
          ${rightSpreadHtml}
        </div>
      `;
    } else if (slide.type === 'visual-split' || slide.layoutPreset === 'visual-split') {
      layoutClass = `layout-split-image`.trim();
      const singleImg = slide.images?.[0];
      const isReverse = slide.align === 'right';
      const singleImgKey = singleImg ? `image:${singleImg.url}` : '';
      const singleImgTransformCss = singleImgKey ? getTransformCss(singleImgKey) : '';
      const singleImgCustomH = singleImgKey ? hasCustomHeight(singleImgKey) : false;

      contentHtml = `
        <div class="split-image-container" style="width: 100%; height: 100%; display: flex; ${isReverse ? 'flex-direction: row-reverse;' : ''} gap: 64px; text-align: left; align-items: center;">
          <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 20px;">
            ${headerBadgesHtml}
            <h2 style="font-size: 56px; font-weight: 700; line-height: 1.15; margin-bottom: 8px; letter-spacing: -0.02em;">${title}</h2>
            ${subtitle ? `<p style="font-size: 24px; opacity: 0.68; margin-bottom: 8px; line-height: 1.72;">${subtitle}</p>` : ''}
            <div style="width: 48px; height: 1px; background: currentColor; opacity: 0.2; margin: 4px 0 8px;"></div>
            ${nonImgContent.map(p => p.startsWith('### ') ? `<h3 style="font-size: 28px; font-weight: 600; color: var(--accent-color, #DFD6C7);">${p.replace(/^###\s+/, '')}</h3>` : `<p style="font-size: 23px; line-height: 1.84; opacity: 0.9;">${p}</p>`).join('')}
            ${items.map(it => `<div style="font-size: 22px; line-height: 1.8; opacity: 0.86; display: flex; gap: 14px;"><span style="opacity: 0.5;">—</span><span>${it}</span></div>`).join('')}
            ${renderHtmlTable(slide.table, true)}
          </div>
          ${singleImg ? `
            <figure style="width: 46%; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; ${singleImgTransformCss}">
              <div style="width: 100%; ${singleImgCustomH ? 'flex: 1; min-height: 0; height: 100%; max-height: none;' : 'max-height: 560px;'} border-radius: 2px; overflow: hidden; box-shadow: 0 22px 54px rgba(0,0,0,0.4);">
                <img src="${singleImg.url}" alt="${singleImg.alt || 'Slide visual'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
              </div>
              ${singleImg.alt ? `<figcaption style="margin-top: 14px; font-size: 13px; letter-spacing: 0.06em; opacity: 0.55; text-align: center; flex-shrink: 0;">${singleImg.alt}</figcaption>` : ''}
            </figure>
          ` : `
            <div style="width: 46%; flex-shrink: 0; height: 440px; border: 1px solid color-mix(in srgb, currentColor 16%, transparent); border-radius: 3px; display: flex; align-items: center; justify-content: center; opacity: 0.45; font-size: 16px;">시각 자료 영역</div>
          `}
        </div>
      `;
    } else if (slide.type === 'split') {
      layoutClass = `layout-split`.trim();
      const isReverse = slide.align === 'right';
      const splitImg = slide.images?.[0];
      contentHtml = `
        <div class="split-container" style="width: 100%; height: 100%; display: flex; ${isReverse ? 'flex-direction: row-reverse;' : ''} gap: 72px; text-align: left; align-items: stretch;">
          <div style="width: 40%; flex-shrink: 0; display: flex; flex-direction: column; justify-content: center; ${isReverse ? 'padding-left: 16px;' : 'padding-right: 16px;'}">
            <div>
              ${headerBadgesHtml}
              <h2 style="font-size: 62px; font-weight: 700; line-height: 1.15; margin-bottom: 24px; letter-spacing: -0.02em;">${title}</h2>
              <div style="width: 48px; height: 1px; background: currentColor; opacity: 0.2; margin-bottom: 24px;"></div>
              ${subtitle ? `<p style="font-size: 24px; opacity: 0.7; line-height: 1.75;">${subtitle}</p>` : ''}
              ${splitImg ? `<div style="margin-top: 24px; border-radius: 2px; overflow: hidden; max-height: 240px;"><img src="${splitImg.url}" alt="${splitImg.alt || 'Visual'}" style="width: 100%; height: 100%; max-height: 240px; object-fit: cover;" /></div>` : ''}
            </div>
          </div>
          <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 26px;">
            ${nonImgContent.map(p => p.startsWith('### ') ? `<h3 style="font-size: 29px; font-weight: 600; color: var(--accent-color, #DFD6C7);">${p.replace(/^###\s+/, '')}</h3>` : `<p style="font-size: 24px; line-height: 1.84; opacity: 0.9;">${p}</p>`).join('')}
            ${items.map((it, i) => `
              <div style="display: flex; gap: 20px; font-size: 23px; opacity: 0.88; align-items: baseline; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 18px;">
                <span style="font-family: monospace; font-size: 13px; opacity: 0.55; color: var(--accent-color, #DFD6C7);">0${i + 1}</span>
                <span>${it}</span>
              </div>
            `).join('')}
            ${renderHtmlTable(slide.table, true)}
          </div>
        </div>
      `;
    } else if (slide.type === 'terminal') {
      layoutClass = `layout-terminal`.trim();
      const allTermLines = [...nonImgContent, ...items];
      const terminalLinesHtml = allTermLines.map((line, lIdx) => `
        <div class="terminal-line" style="display: flex; align-items: baseline; gap: 20px; margin-bottom: 14px; font-family: monospace; font-size: 22px; line-height: 1.75;">
          <span style="color: var(--accent-color, #DFD6C7); opacity: 0.45; font-size: 13px;">${String(lIdx + 1).padStart(2, '0')}</span>
          <span>${line}</span>
        </div>
      `).join('');

      contentHtml = `
        <div class="terminal-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: center; max-width: 1120px; text-align: left;">
          <div style="display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 18px; margin-bottom: 28px;">
            <div style="font-size: 40px; font-weight: 600; letter-spacing: -0.015em;">${title}</div>
            <div style="font-size: 12px; font-family: monospace; opacity: 0.45; letter-spacing: 0.2em; text-transform: uppercase;">Architecture Spec</div>
          </div>
          ${subtitle ? `<div style="font-size: 22px; opacity: 0.78; margin-bottom: 28px; color: var(--accent-color, #DFD6C7);">${subtitle}</div>` : ''}
          <div class="terminal-box" style="padding: 32px 0; border-top: 1px solid rgba(255,255,255,0.12); border-bottom: 1px solid rgba(255,255,255,0.12); overflow: hidden;">
            ${terminalLinesHtml}
          </div>
        </div>
      `;
    } else if (slide.type === 'two-column') {
      layoutClass = `layout-two-column`.trim();
      const h3Idx: number[] = [];
      content.forEach((line, idx) => {
        if (line.startsWith('### ')) h3Idx.push(idx);
      });
      let col1Title = 'OVERVIEW';
      let col2Title = 'DETAILS';
      let col1Entries: string[] = [];
      let col2Entries: string[] = [];

      if (h3Idx.length >= 2) {
        col1Title = content[h3Idx[0]].replace(/^###\s+/, '');
        col2Title = content[h3Idx[1]].replace(/^###\s+/, '');
        col1Entries = content.slice(h3Idx[0] + 1, h3Idx[1]).map(l => l.replace(/^[-*]\s*/, ''));
        col2Entries = content.slice(h3Idx[1] + 1).map(l => l.replace(/^[-*]\s*/, ''));
      } else {
        const combined = [...items, ...content.map(l => l.replace(/^[-*]\s*/, ''))];
        const half = Math.ceil(combined.length / 2) || 1;
        col1Entries = combined.slice(0, half);
        col2Entries = combined.slice(half);
      }

      contentHtml = `
        <div class="two-column-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
          <div>
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: 58px; line-height: 1.18;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: 25px; margin-bottom: 36px;">${subtitle}</p>` : ''}
          </div>
          <div style="display: grid; grid-template-columns: 5fr 7fr; gap: 64px; margin: auto 0; align-items: start;">
            <div style="border-top: 1px solid rgba(255,255,255,0.15); padding-top: 26px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 22px;">
                <h3 style="font-size: 27px; font-weight: 600; color: var(--accent-color, #DFD6C7);">${col1Title}</h3>
                <span style="font-family: monospace; font-size: 12px; opacity: 0.4;">01</span>
              </div>
              ${col1Entries.map(it => `<div style="font-size: 22px; line-height: 1.8; opacity: 0.85; margin-bottom: 16px; display: flex; gap: 14px;"><span style="opacity: 0.45;">—</span><span>${it}</span></div>`).join('')}
            </div>
            <div style="border-top: 1px solid rgba(255,255,255,0.24); padding-top: 26px; margin-top: 24px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 22px;">
                <h3 style="font-size: 29px; font-weight: 600; color: var(--accent-color, #DFD6C7);">${col2Title}</h3>
                <span style="font-family: monospace; font-size: 12px; opacity: 0.4;">02</span>
              </div>
              ${col2Entries.map(it => `<div style="font-size: 23px; line-height: 1.82; opacity: 0.92; margin-bottom: 16px; display: flex; gap: 14px;"><span style="opacity: 0.55;">—</span><span>${it}</span></div>`).join('')}
            </div>
          </div>
          ${renderHtmlTable(slide.table, true)}
        </div>
      `;
    } else if (slide.images && slide.images.length >= 2) {
      layoutClass = `layout-gallery`.trim();
      const galleryHtml = slide.images.length === 2
        ? `<div style="display: grid; grid-template-columns: 7fr 5fr; gap: 44px; flex: 1; align-items: center; margin-top: 16px;">
            ${slide.images.map((img, i) => {
              const key = `image:${img.url}`;
              const tCss = getTransformCss(key);
              const customH = hasCustomHeight(key);
              return `
                <figure style="${i === 1 ? 'padding-top: 36px;' : ''} ${customH ? 'display: flex; flex-direction: column;' : ''} ${tCss}">
                  <div style="border-radius: 2px; overflow: hidden; ${customH ? 'flex: 1; min-height: 0; height: 100%;' : `height: ${i === 0 ? '480px' : '400px'};`}">
                    <img src="${img.url}" alt="${img.alt || 'Slide image'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
                  </div>
                  ${img.alt ? `<figcaption style="margin-top: 12px; font-size: 13px; letter-spacing: 0.06em; opacity: 0.55; text-align: center; flex-shrink: 0;">${img.alt}</figcaption>` : ''}
                </figure>
              `;
            }).join('')}
          </div>`
        : `<div style="display: grid; grid-template-columns: repeat(${slide.images.length === 3 ? 3 : 4}, 1fr); gap: 28px; flex: 1; align-items: stretch; margin-top: 16px;">
            ${slide.images.map((img, i) => `
              <figure style="display: flex; flex-direction: column; ${i % 2 === 1 ? 'padding-top: 24px;' : ''} ${getTransformCss(`image:${img.url}`)}">
                <div style="flex: 1; min-height: 0; border-radius: 2px; overflow: hidden;">
                  <img src="${img.url}" alt="${img.alt || 'Slide image'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
                </div>
                ${img.alt ? `<figcaption style="margin-top: 10px; font-size: 13px; letter-spacing: 0.06em; opacity: 0.55; text-align: center; flex-shrink: 0;">${img.alt}</figcaption>` : ''}
              </figure>
            `).join('')}
          </div>`;

      contentHtml = `
        <div class="gallery-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; text-align: left;">
          ${headerBadgesHtml}
          <h2 class="section-title" style="font-size: 54px; margin-bottom: 8px;">${title}</h2>
          ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.65; margin-bottom: 24px;">${subtitle}</p>` : ''}
          ${galleryHtml}
        </div>
      `;
    } else if (slide.images && slide.images.length === 1 && (items.length > 0 || content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/)).length > 0 || Boolean(slide.table))) {
      layoutClass = `layout-split-image`.trim();
      const singleImg = slide.images[0];
      const singleImgKey = `image:${singleImg.url}`;
      const singleImgTransformCss = getTransformCss(singleImgKey);
      const singleImgCustomH = hasCustomHeight(singleImgKey);
      const nonImgContent = content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));
      contentHtml = `
        <div class="split-image-container" style="width: 100%; height: 100%; display: flex; gap: 68px; text-align: left; align-items: center;">
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 22px;">
            ${headerBadgesHtml}
            <h2 style="font-size: 56px; font-weight: 700; line-height: 1.15; margin-bottom: 8px; letter-spacing: -0.02em;">${title}</h2>
            ${subtitle ? `<p style="font-size: 24px; opacity: 0.68; margin-bottom: 8px; line-height: 1.72;">${subtitle}</p>` : ''}
            <div style="width: 48px; height: 1px; background: currentColor; opacity: 0.2; margin: 4px 0 8px;"></div>
            ${nonImgContent.map(p => `<p style="font-size: 23px; line-height: 1.84; opacity: 0.9;">${p}</p>`).join('')}
            ${items.map(it => `<div style="font-size: 22px; line-height: 1.8; opacity: 0.86; display: flex; gap: 14px;"><span style="opacity: 0.5;">—</span><span>${it}</span></div>`).join('')}
            ${renderHtmlTable(slide.table, true)}
          </div>
          <figure style="width: 46%; display: flex; flex-direction: column; align-items: center; ${singleImgTransformCss}">
            <div style="width: 100%; ${singleImgCustomH ? 'flex: 1; min-height: 0; height: 100%; max-height: none;' : 'max-height: 560px;'} border-radius: 2px; overflow: hidden; box-shadow: 0 22px 54px rgba(0,0,0,0.4);">
              <img src="${singleImg.url}" alt="${singleImg.alt || 'Slide visual'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
            </div>
            ${singleImg.alt ? `<figcaption style="margin-top: 14px; font-size: 13px; letter-spacing: 0.06em; opacity: 0.55; text-align: center; flex-shrink: 0;">${singleImg.alt}</figcaption>` : ''}
          </figure>
        </div>
      `;
    } else { // general text slide
      layoutClass = `layout-text`.trim();
      const paragraphsHtml = content.map(p => {
        if (p.startsWith('### ')) {
          return `<h3 class="text-h3" style="font-size: 32px; font-weight: 700; margin-top: 16px; margin-bottom: 8px; color: var(--accent-color, #8EC5FC);">${p.replace(/^###\s+/, '')}</h3>`;
        }
        const imgMatch = p.match(/^!\[(.*?)\]\((.*?)\)$/);
        if (imgMatch) {
          const imgUrl = imgMatch[2].trim();
          const imgTransformCss = getTransformCss(`image:${imgUrl}`);
          return `<div class="text-img-box" style="margin: 20px auto; width: 100%; max-width: 720px; aspect-ratio: 16 / 9; max-height: 400px; border-radius: 4px; overflow: hidden; display: flex; align-items: center; justify-content: center; ${imgTransformCss}"><img src="${imgUrl}" alt="${imgMatch[1] || 'Slide Visual'}" style="width: 100%; height: 100%; object-fit: cover;" /></div>`;
        }
        return `<p class="text-p">${p}</p>`;
      }).join('');

      contentHtml = `
        <div class="text-container">
          ${headerBadgesHtml}
          <h2 class="section-title">${title}</h2>
          ${subtitle ? `<p class="section-subtitle">${subtitle}</p>` : ''}
          <div class="text-paragraphs">
            ${paragraphsHtml}
            ${renderHtmlTable(slide.table)}
            ${items.map(p => `<p class="text-p-bullet">• ${p}</p>`).join('')}
          </div>
        </div>
      `;
    }

    // 슬라이드 마스터 레이아웃 요소 생성 (로고, 페이지 번호, 머리글/바닥글)
    const master = config.masterConfig;
    let masterOverlayHtml = '';
    if (master && master.enabled) {
      const isCover = slide.type === 'cover';
      const canShowLogo = (!isCover || master.showLogoOnCover) && master.logoType !== 'none';
      const canShowPageNumber = (!isCover || master.showPageNumberOnCover) && master.pageNumberPosition !== 'none';
      const canShowHeader = (!isCover || master.showHeaderOnCover) && (Boolean(master.headerText) || master.showHeaderLine);
      const canShowFooter = (!isCover || master.showFooterOnCover) && (Boolean(master.footerText) || master.showFooterLine);

      let logoPositionStyle = 'bottom: 30px; left: 80px;';
      if (master.logoPosition === 'top-left') logoPositionStyle = 'top: 36px; left: 80px;';
      else if (master.logoPosition === 'top-right') logoPositionStyle = 'top: 36px; right: 80px;';
      else if (master.logoPosition === 'bottom-right') logoPositionStyle = 'bottom: 30px; right: 80px;';

      let logoContent = '';
      if (canShowLogo) {
        if (master.logoType === 'image' && master.logoUrl) {
          logoContent = `<div class="master-logo-el" style="position: absolute; ${logoPositionStyle} opacity: ${master.logoOpacity}; z-index: 25; pointer-events: none;"><img src="${master.logoUrl}" alt="Logo" style="height: ${master.logoHeight}px; max-height: 80px; width: auto; object-fit: contain;" /></div>`;
        } else if (master.logoType === 'text' && master.logoText) {
          const fontSize = Math.max(12, Math.round(master.logoHeight * 0.65));
          logoContent = `<div class="master-logo-el" style="position: absolute; ${logoPositionStyle} opacity: ${master.logoOpacity}; z-index: 25; pointer-events: none; font-family: monospace; font-weight: bold; letter-spacing: 0.25em; text-transform: uppercase; font-size: ${fontSize}px;">${master.logoText}</div>`;
        }
      }

      let pageNumberStyle = 'bottom: 30px; right: 80px; text-align: right;';
      if (master.pageNumberPosition === 'top-left') pageNumberStyle = 'top: 36px; left: 80px; text-align: left;';
      else if (master.pageNumberPosition === 'top-right') pageNumberStyle = 'top: 36px; right: 80px; text-align: right;';
      else if (master.pageNumberPosition === 'bottom-left') pageNumberStyle = 'bottom: 30px; left: 80px; text-align: left;';
      else if (master.pageNumberPosition === 'bottom-center') pageNumberStyle = 'bottom: 30px; left: 50%; transform: translateX(-50%); text-align: center;';

      let pageNumberContent = '';
      if (canShowPageNumber) {
        const pageText = formatMasterPageNumber(idx + 1, slides.length, master.pageNumberFormat);
        pageNumberContent = `<div class="master-pagenum-el" style="position: absolute; ${pageNumberStyle} font-family: monospace; font-size: 15px; letter-spacing: 0.15em; opacity: 0.45; z-index: 25; pointer-events: none;">${pageText}</div>`;
      }

      let headerContent = '';
      if (canShowHeader) {
        headerContent = `
          <div class="master-header-el" style="position: absolute; top: 36px; left: 80px; right: 80px; display: flex; justify-content: space-between; align-items: center; z-index: 25; pointer-events: none;">
            <div style="font-size: 13px; font-family: monospace; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.4; max-width: 70%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${master.headerText || ''}</div>
            ${master.showHeaderLine ? '<div style="position: absolute; bottom: 0; left: 0; right: 0; height: 1px; background: currentColor; opacity: 0.15;"></div>' : ''}
          </div>
        `;
      }

      let footerContent = '';
      if (canShowFooter) {
        footerContent = `
          <div class="master-footer-el" style="position: absolute; bottom: 28px; left: 80px; right: 80px; z-index: 25; pointer-events: none;">
            ${master.showFooterLine ? '<div style="width: 100%; height: 1px; background: currentColor; opacity: 0.15; margin-bottom: 8px;"></div>' : ''}
            ${master.footerText ? `<div style="font-size: 12px; font-family: monospace; letter-spacing: 0.1em; opacity: 0.35; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${master.footerText}</div>` : ''}
          </div>
        `;
      }

      masterOverlayHtml = `${headerContent}${logoContent}${pageNumberContent}${footerContent}`;
    }

    const canvasObjectsHtml = renderExportedCanvasObjectsHtml(
      slide.canvasObjects,
      currentTheme,
      resolvedHeadingFont,
      resolvedBodyFont
    );

    const slideBackgroundHtml = renderExportedSlideBackgroundHtml({
      background: slide.background,
      backgroundPattern: slide.backgroundPattern,
      backgroundOpacity: slide.backgroundOpacity,
      backgroundLegibilityGuard: slide.backgroundLegibilityGuard,
      bgHex: currentTheme.previewColors?.bg || '#FFFFFF',
      accentHex: currentTheme.previewColors?.accent || currentTheme.accentHex || '#B81D24',
      textHex: currentTheme.previewColors?.text || '#111111',
    });

    const slideInnerHtml = slideBackgroundHtml
      ? `<div class="slide-interior" style="overflow:hidden;">
          ${slideBackgroundHtml}
          <div style="position:relative;z-index:2;width:100%;height:100%;display:flex;flex-direction:column;justify-content:inherit;align-items:inherit;text-align:inherit;">
            ${contentHtml}
          </div>
        </div>`
      : `<div class="slide-interior">
          ${contentHtml}
        </div>`;

    return `
      <!-- Slide ${idx + 1} -->
      <div class="slide ${isActive} ${layoutClass} align-${slide.align || 'left'} size-${slide.fontSize || 'normal'}" data-slide-index="${idx}">
        ${masterOverlayHtml}
        ${slideInnerHtml}
        ${canvasObjectsHtml}
        <!-- 숨겨진 메모 홀더 및 다음페이지 스펙 -->
        <div class="raw-next-title" style="display: none;">
          ${slides[idx + 1] ? `${idx + 2}페이지: ${slides[idx + 1].title.replace(/[ \t]*(?:<br\s*\/?>|\\\\|\\n|\r?\n)[ \t]*/gi, ' ')}${slides[idx + 1].subtitle ? ` (${slides[idx + 1].subtitle.replace(/[ \t]*(?:<br\s*\/?>|\\\\|\\n|\r?\n)[ \t]*/gi, ' ')})` : ''}` : "마지막 슬라이드입니다."}
        </div>
      </div>
    `;
  }).join('\n');

  // 큐레이션 서체 및 마스터 폰트 오버라이드
  const typographyOverride = activeFontSet
    ? `
    :root {
      --slide-font-family: ${activeFontSet.fontFamily};
      --slide-heading-font: ${activeFontSet.headingFont};
      --slide-body-font: ${activeFontSet.bodyFont};
    }
    .slide, .slide-interior {
      font-family: ${activeFontSet.fontFamily} !important;
    }
    .cover-title, .section-title, .slide h1, .slide h2, .slide h3 {
      font-family: ${activeFontSet.headingFont} !important;
    }
    .slide p, .slide li, .text-p-bullet {
      font-family: ${activeFontSet.bodyFont} !important;
    }
    `
    : '';

  const masterFontOverride = config.masterConfig?.globalFontFamily && config.masterConfig.globalFontFamily !== 'default'
    ? `.slide, .slide-interior, .slide h1, .slide h2, .slide h3, .slide p, .slide div { font-family: ${getMasterFontFamilyCss(config.masterConfig.globalFontFamily)} !important; }`
    : typographyOverride;

  const resolvedAccentHex =
    config.customAccentColor ||
    currentTheme.accentHex ||
    currentTheme.previewColors?.accent ||
    '#B81D24';

  const customThemeCssOverride = (() => {
    const p = currentTheme.previewColors;
    const themeRule = currentTheme.isCustom && p
      ? `
    body.theme-${config.themeId} {
      background-color: ${p.bg};
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", ui-sans-serif, system-ui, sans-serif;
      color: ${p.text};
      --slide-bg: ${p.bg};
      --slide-text: ${p.text};
      --slide-card-bg: ${p.card};
      --accent-color: ${resolvedAccentHex};
    }
    body.theme-${config.themeId} .presentation-stage { background: ${p.bg}; }
    body.theme-${config.themeId} .slide-interior {
      background-color: ${p.bg};
      border-radius: 2px;
      border: 1px solid color-mix(in srgb, ${p.text} 14%, transparent);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.22);
    }
    body.theme-${config.themeId} .cover-title { color: ${p.text}; }
    body.theme-${config.themeId} .church-accent-line { background: ${resolvedAccentHex}; }
    body.theme-${config.themeId} .verse-num,
    body.theme-${config.themeId} .bible-badge,
    body.theme-${config.themeId} .stat-number,
    body.theme-${config.themeId} .list-bullet { color: ${resolvedAccentHex}; }
    `
      : '';

    const accentRule = `
    :root {
      --accent-color: ${resolvedAccentHex};
    }
    ${config.customAccentColor ? `
    body.theme-${config.themeId} .church-accent-line { background: ${config.customAccentColor}; }
    body.theme-${config.themeId} .verse-num,
    body.theme-${config.themeId} .bible-badge,
    body.theme-${config.themeId} .stat-number,
    body.theme-${config.themeId} .list-bullet { color: ${config.customAccentColor}; }
    ` : ''}
    `;

    return `${themeRule}\n${accentRule}`;
  })();

  const safeHtmlTitle = (customTitle || 'Presentation').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeThemeName = (currentTheme.name || config.themeId).replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const robotsMetaTag = config.preventSearchIndexing
    ? `\n  <meta name="robots" content="noindex, nofollow, noarchive, nosnippet">\n  <meta name="googlebot" content="noindex, nofollow">`
    : '';

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">${robotsMetaTag}
  <title>${safeHtmlTitle}</title>
  <!-- 오프라인 제로 지연 시스템 우선 타이포그래피 -->
  <style>
    ${slideStyles}
    ${customThemeCssOverride}
    ${masterFontOverride}
  </style>
</head>
<body class="theme-${config.themeId}">

  <!-- 마스터 스테이지 (16:9 비율 고정 가상 뷰포트) -->
  <div class="presentation-stage" id="presentation-stage">
    <div class="slides-viewport" id="slides-viewport">
      ${slidesHtml}
    </div>
  </div>


  <!-- 하단 플로팅 컨트롤 레일 -->
  <div class="control-panel" id="control-panel">
    <div class="control-left">
      <span class="slide-indicator" id="slide-indicator">1 / ${slides.length}</span>
      <span class="theme-badge">${safeThemeName}</span>
    </div>
    <div class="control-center">
      <button class="nav-btn" id="prev-btn" title="이전 (◀ / PageUp)">이전</button>
      <button class="nav-btn active-run" id="play-btn" title="자동 슬라이드쇼 시작 (Space)">시작</button>
      <button class="nav-btn" id="next-btn" title="다음 (▶ / PageDown / Space)">다음</button>
    </div>
    <div class="control-right">
      <select class="theme-select" id="theme-select-box">
        ${currentTheme.isCustom ? `<option value="${config.themeId}" selected>${safeThemeName}</option>` : ''}
        <option value="studio-bw" ${config.themeId === 'studio-bw' ? 'selected' : ''}>Black & White</option>
        <option value="studio-spring" ${config.themeId === 'studio-spring' ? 'selected' : ''}>Spring (봄)</option>
        <option value="studio-summer" ${config.themeId === 'studio-summer' ? 'selected' : ''}>Summer (여름)</option>
        <option value="studio-autumn" ${config.themeId === 'studio-autumn' ? 'selected' : ''}>Autumn (가을)</option>
        <option value="studio-winter" ${config.themeId === 'studio-winter' ? 'selected' : ''}>Winter (겨울)</option>
        <option value="sejong-editorial" ${config.themeId === 'sejong-editorial' ? 'selected' : ''}>세종 에디토리얼 화이트</option>
        <option value="calm-monochrome" ${config.themeId === 'calm-monochrome' ? 'selected' : ''}>세종 모노크롬 다크</option>
        <option value="sumi-azure" ${config.themeId === 'sumi-azure' ? 'selected' : ''}>수미 블랙 & 럭셔리 블루</option>
        <option value="deep-mission" ${config.themeId === 'deep-mission' ? 'selected' : ''}>경건한 사역 테마</option>
        <option value="sacred-ivory" ${config.themeId === 'sacred-ivory' ? 'selected' : ''}>클래식 크림 테마</option>
        <option value="cosmic-slate" ${config.themeId === 'cosmic-slate' ? 'selected' : ''}>우주적 슬레이트</option>
        <option value="swiss-light" ${config.themeId === 'swiss-light' ? 'selected' : ''}>스위스 미니멀</option>
        <option value="dark-obsidian" ${config.themeId === 'dark-obsidian' ? 'selected' : ''}>다크 옵시디언 테마</option>
        <option value="modern-business" ${config.themeId === 'modern-business' ? 'selected' : ''}>모던 비즈니스</option>
      </select>
      <button class="nav-btn" id="notes-btn" title="발표자 메모 토글 (N)" style="border-color: rgba(142,197,252,0.35); color: #8EC5FC;">N 발표자 메모</button>
      <button class="nav-btn" id="fullscreen-btn" title="전체화면 (F)">F 전체화면</button>
    </div>
  </div>

  <!-- 단축키 안내 오버레이 -->
  <div class="help-overlay" id="help-overlay">
    <div class="help-box">
      <h3>단축키 안내</h3>
      <ul>
        <li><strong>다음 슬라이드:</strong> 오른쪽 방향키 (▶) / Spacebar / PageDown / 마우스 휠 아래 / 클릭</li>
        <li><strong>이전 슬라이드:</strong> 왼쪽 방향키 (◀) / PageUp / 마우스 휠 위</li>
        <li><strong>전체화면 토글:</strong> F 키 (대소문자 무관)</li>
        <li><strong>처음으로 / 끝으로:</strong> Home / End 키</li>
        <li><strong>도움말 끄기:</strong> Esc 또는 화면 클릭</li>
      </ul>
      <button class="help-close-btn" id="help-close-btn">확인</button>
    </div>
  </div>

  <button class="help-trigger-btn" id="help-trigger-btn" title="단축키 도움말">?</button>

  <script>
    // 상태 관리
    let currentSlide = 0;
    const totalSlides = ${slides.length};
    let isPlaying = false;
    let playInterval = null;

    // DOM 참조
    const stage = document.getElementById('presentation-stage');
    const viewport = document.getElementById('slides-viewport');
    const slides = document.querySelectorAll('.slide');
    const indicator = document.getElementById('slide-indicator');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const playBtn = document.getElementById('play-btn');
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    const themeSelectBox = document.getElementById('theme-select-box');
    const helpOverlay = document.getElementById('help-overlay');
    const helpCloseBtn = document.getElementById('help-close-btn');
    const helpTriggerBtn = document.getElementById('help-trigger-btn');

    // 발표자용 패널 DOM 참조
    const notesBtn = document.getElementById('notes-btn');
    const presenterSidebar = document.getElementById('presenter-sidebar');
    const notesPageIdx = document.getElementById('notes-page-idx');
    const notesContentBox = document.getElementById('notes-content-box');
    const nextSlideTitle = document.getElementById('next-slide-title');
    const timerEl = document.getElementById('lecture-timer');

    // 16:9 렌더링 유지 기술 (Scale-to-Fit)
    function resizeSlides() {
      const stageWidth = stage.clientWidth;
      const stageHeight = stage.clientHeight;
      
      const designWidth = 1920;
      const designHeight = 1080;
      
      const scaleX = stageWidth / designWidth;
      const scaleY = stageHeight / designHeight;
      const scale = Math.min(scaleX, scaleY);
      
      viewport.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
    }

    // 슬라이드 변경 메커니즘
    function goToSlide(index) {
      if (index < 0) index = 0;
      if (index >= totalSlides) index = totalSlides - 1;

      slides[currentSlide].classList.remove('active');
      currentSlide = index;
      slides[currentSlide].classList.add('active');

      // 지표 갱신
      indicator.textContent = (currentSlide + 1) + " / " + totalSlides;

      // 이전/다음 버튼 비활성화 제어
      prevBtn.disabled = currentSlide === 0;
      nextBtn.disabled = currentSlide === totalSlides - 1;
    }

    function nextSlide() {
      if (currentSlide < totalSlides - 1) {
        goToSlide(currentSlide + 1);
      } else if (isPlaying) {
        togglePlay(); // 끝에 다다르면 자동 중지
      }
    }


    // 타이머 가동 기믹 (스피치 흐름 관리)
    let startTime = Date.now();
    function updateTimer() {
      if (!timerEl) return;
      const elapsedMs = Date.now() - startTime;
      const totalSecs = Math.floor(elapsedMs / 1000);
      const hours = Math.floor(totalSecs / 3600);
      const minutes = Math.floor((totalSecs % 3600) / 60);
      const seconds = totalSecs % 60;
      
      const hStr = hours < 10 ? '0' + hours : hours;
      const mStr = minutes < 10 ? '0' + minutes : minutes;
      const sStr = seconds < 10 ? '0' + seconds : seconds;
      
      timerEl.textContent = hStr + ':' + mStr + ':' + sStr;
    }
    
    setInterval(updateTimer, 1000);
    
    if (timerEl) {
      timerEl.addEventListener('click', function() {
        if (confirm('강연 진행 타이머를 처음 장단으로 리셋하시겠습니까?')) {
          startTime = Date.now();
          updateTimer();
        }
      });
    }

    function prevSlide() {
      if (currentSlide > 0) {
        goToSlide(currentSlide - 1);
      }
    }

    // 마우스 클릭 시 다음 슬라이드로 이동 (컨트롤 바 및 발표자 사이드바 영역 외 클릭 시)
    document.addEventListener('click', function(e) {
      if (!document.getElementById('control-panel').contains(e.target) && 
          !presenterSidebar.contains(e.target) && 
          !helpOverlay.contains(e.target) && 
          e.target !== helpTriggerBtn) {
        nextSlide();
      }
    });

    // 자동재생 토글
    function togglePlay() {
      if (isPlaying) {
        clearInterval(playInterval);
        playBtn.textContent = "시작";
        playBtn.classList.remove('active-stop');
        playBtn.classList.add('active-run');
        isPlaying = false;
      } else {
        playInterval = setInterval(nextSlide, 4000); // 4초 주기
        playBtn.textContent = "정지";
        playBtn.classList.remove('active-run');
        playBtn.classList.add('active-stop');
        isPlaying = true;
      }
    }

    // 전체화면 처리
    function toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
          console.log("전체화면 활성화 오류:", err);
        });
      } else {
        document.exitFullscreen();
      }
    }

    // 이벤트 리스너 바인딩
    window.addEventListener('resize', resizeSlides);
    
    prevBtn.addEventListener('click', prevSlide);
    nextBtn.addEventListener('click', nextSlide);
    playBtn.addEventListener('click', togglePlay);
    fullscreenBtn.addEventListener('click', toggleFullscreen);

    // 마우스 휠로 위/아래 슬라이드 이동
    let lastWheelTime = 0;
    window.addEventListener('wheel', function(e) {
      if (e.target && e.target.closest && (e.target.closest('.help-overlay') || e.target.closest('.presenter-sidebar') || e.target.closest('input, textarea, select'))) {
        return;
      }
      if (Math.abs(e.deltaY) < 15) return;
      const now = Date.now();
      if (now - lastWheelTime < 350) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      lastWheelTime = now;
      if (e.deltaY > 0) {
        nextSlide();
      } else if (e.deltaY < 0) {
        prevSlide();
      }
    }, { passive: false });

    themeSelectBox.addEventListener('change', function(e) {
      document.body.className = "theme-" + e.target.value;
    });

    helpTriggerBtn.addEventListener('click', function() {
      helpOverlay.classList.add('active');
    });

    helpCloseBtn.addEventListener('click', function() {
      helpOverlay.classList.remove('active');
    });

    helpOverlay.addEventListener('click', function(e) {
      if (e.target === helpOverlay) {
        helpOverlay.classList.remove('active');
      }
    });

    // 키보드 네비게이션
    document.addEventListener('keydown', function(e) {
      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
          nextSlide();
          e.preventDefault();
          break;
        case 'ArrowLeft':
        case 'PageUp':
          prevSlide();
          e.preventDefault();
          break;
        case ' ': // Spacebar
          if (isPlaying) {
            togglePlay();
          } else {
            nextSlide();
          }
          e.preventDefault();
          break;
        case 'f':
        case 'F':
          toggleFullscreen();
          break;
        case 'Home':
          goToSlide(0);
          e.preventDefault();
          break;
        case 'End':
          goToSlide(totalSlides - 1);
          e.preventDefault();
          break;
        case 'Escape':
          helpOverlay.classList.remove('active');
          break;
      }
    });

    // 내부 슬라이드 하이퍼링크 (#slide-N) 자동 인터셉트 및 점프
    document.addEventListener('click', function(e) {
      const link = e.target.closest('a[href^="#slide-"], a[href^="#"]');
      if (link) {
        const href = link.getAttribute('href');
        const numMatch = href.match(/^#(?:slide-)?(\d+)$/i);
        if (numMatch) {
          e.preventDefault();
          const target = parseInt(numMatch[1], 10) - 1;
          if (target >= 0 && target < totalSlides) {
            goToSlide(target);
          }
        }
      }
    });

    // 시작 시 최적화 로드
    resizeSlides();
    goToSlide(0);
    updatePresenterNotes();
  </script>
</body>
</html>
`;
}

// 빌트인 임베디드 완성형 글로벌 CSS 템플릿
function getEmbeddedStyles(): string {
  return `
    /* 제로 베이스 여백 */
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #0f1115;
      font-size: 16px;
      transition: background-color 0.5s ease;
    }

    /* 테마별 색상셋 설정 */
    /* Studio 5-Theme Editorial Editions */
    body.theme-studio-bw {
      background-color: #F4F4F4;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", ui-sans-serif, system-ui, sans-serif;
      color: #0A0A0A;
    }
    body.theme-studio-bw .presentation-stage { background: #F4F4F4; }
    body.theme-studio-bw .slide-interior {
      background-color: #FFFFFF;
      border-radius: 2px;
      border: 1px solid rgba(10, 10, 10, 0.1);
      box-shadow: 0 22px 48px rgba(10, 10, 10, 0.1);
    }
    body.theme-studio-bw .church-accent-line { background: #0A0A0A; }
    body.theme-studio-bw .cover-title { color: #0A0A0A; }
    body.theme-studio-bw .verse-num,
    body.theme-studio-bw .bible-badge,
    body.theme-studio-bw .stat-number,
    body.theme-studio-bw .list-bullet { color: #0A0A0A; }

    body.theme-studio-spring {
      background-color: #E8EFE6;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", ui-sans-serif, system-ui, sans-serif;
      color: #14221A;
    }
    body.theme-studio-spring .presentation-stage { background: #E8EFE6; }
    body.theme-studio-spring .slide-interior {
      background-color: #F2F7F0;
      border-radius: 2px;
      border: 1px solid rgba(20, 34, 26, 0.1);
      box-shadow: 0 22px 48px rgba(20, 34, 26, 0.1);
    }
    body.theme-studio-spring .church-accent-line { background: #3B6B4C; }
    body.theme-studio-spring .cover-title { color: #14221A; }
    body.theme-studio-spring .verse-num,
    body.theme-studio-spring .bible-badge,
    body.theme-studio-spring .stat-number,
    body.theme-studio-spring .list-bullet { color: #3B6B4C; }

    body.theme-studio-summer {
      background-color: #E2ECF7;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", ui-sans-serif, system-ui, sans-serif;
      color: #0E1B2A;
    }
    body.theme-studio-summer .presentation-stage { background: #E2ECF7; }
    body.theme-studio-summer .slide-interior {
      background-color: #EDF4FB;
      border-radius: 2px;
      border: 1px solid rgba(14, 27, 42, 0.1);
      box-shadow: 0 22px 48px rgba(14, 27, 42, 0.1);
    }
    body.theme-studio-summer .church-accent-line { background: #1C5F8C; }
    body.theme-studio-summer .cover-title { color: #0E1B2A; }
    body.theme-studio-summer .verse-num,
    body.theme-studio-summer .bible-badge,
    body.theme-studio-summer .stat-number,
    body.theme-studio-summer .list-bullet { color: #1C5F8C; }

    body.theme-studio-autumn {
      background-color: #EFE4D6;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", ui-sans-serif, system-ui, sans-serif;
      color: #221914;
    }
    body.theme-studio-autumn .presentation-stage { background: #EFE4D6; }
    body.theme-studio-autumn .slide-interior {
      background-color: #F7EFE4;
      border-radius: 2px;
      border: 1px solid rgba(34, 25, 20, 0.11);
      box-shadow: 0 22px 48px rgba(34, 25, 20, 0.12);
    }
    body.theme-studio-autumn .church-accent-line { background: #9E472A; }
    body.theme-studio-autumn .cover-title { color: #221914; }
    body.theme-studio-autumn .verse-num,
    body.theme-studio-autumn .bible-badge,
    body.theme-studio-autumn .stat-number,
    body.theme-studio-autumn .list-bullet { color: #9E472A; }

    body.theme-studio-winter {
      background-color: #E3EAF2;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", ui-sans-serif, system-ui, sans-serif;
      color: #111C28;
    }
    body.theme-studio-winter .presentation-stage { background: #E3EAF2; }
    body.theme-studio-winter .slide-interior {
      background-color: #EDF2F8;
      border-radius: 2px;
      border: 1px solid rgba(17, 28, 40, 0.1);
      box-shadow: 0 22px 48px rgba(17, 28, 40, 0.1);
    }
    body.theme-studio-winter .church-accent-line { background: #1D5D8E; }
    body.theme-studio-winter .cover-title { color: #111C28; }
    body.theme-studio-winter .verse-num,
    body.theme-studio-winter .bible-badge,
    body.theme-studio-winter .stat-number,
    body.theme-studio-winter .list-bullet { color: #1D5D8E; }

    /* 0-A. 세종 에디토리얼 화이트 (Sejong Flagship) */
    body.theme-sejong-editorial {
      background-color: #F4F3EE;
      font-family: "Pretendard", "Cormorant Garamond", "Noto Serif KR", ui-sans-serif, system-ui, sans-serif;
      color: #111111;
    }
    body.theme-sejong-editorial .presentation-stage {
      background: #F4F3EE;
    }
    body.theme-sejong-editorial .slide-interior {
      background-color: #FFFFFF;
      border-radius: 2px;
      border: 1px solid rgba(17, 17, 17, 0.14);
      box-shadow: 0 24px 60px rgba(17, 17, 17, 0.1);
    }
    body.theme-sejong-editorial .church-accent-line {
      background: #B81D24;
    }
    body.theme-sejong-editorial .cover-title {
      color: #111111;
    }
    body.theme-sejong-editorial .verse-num,
    body.theme-sejong-editorial .bible-badge,
    body.theme-sejong-editorial .stat-number,
    body.theme-sejong-editorial .list-bullet {
      color: #B81D24;
    }

    /* 0-B. 세종 모노크롬 다크 */
    body.theme-calm-monochrome {
      background-color: #0A0A0B;
      font-family: "Pretendard", "Cormorant Garamond", "Noto Serif KR", ui-sans-serif, system-ui, sans-serif;
      color: #F2EFE9;
    }
    body.theme-calm-monochrome .presentation-stage {
      background: #0A0A0B;
    }
    body.theme-calm-monochrome .slide-interior {
      background-color: #0C0C0E;
      border-radius: 2px;
      border: 1px solid rgba(242, 239, 233, 0.14);
      box-shadow: 0 40px 100px rgba(0, 0, 0, 0.72);
    }
    body.theme-calm-monochrome .church-accent-line {
      background: #DFD6C7;
    }
    body.theme-calm-monochrome .cover-title {
      color: #F2EFE9;
    }
    body.theme-calm-monochrome .verse-num,
    body.theme-calm-monochrome .bible-badge,
    body.theme-calm-monochrome .stat-number,
    body.theme-calm-monochrome .list-bullet {
      color: #DFD6C7;
    }

    /* 0. 수미 블랙 & 럭셔리 블루 (Dark Tech) */
    body.theme-sumi-azure {
      background-color: #08090C;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", Roboto, 'Pretendard', 'Plus Jakarta Sans', sans-serif;
      color: #F1F5F9;
    }
    body.theme-sumi-azure .presentation-stage {
      background: #08090C;
    }
    body.theme-sumi-azure .slide-interior {
      background-color: #10141D;
      border: 1px solid rgba(142, 197, 252, 0.22);
      box-shadow: 0 40px 100px rgba(0, 0, 0, 0.75);
    }
    body.theme-sumi-azure .church-accent-line {
      background: linear-gradient(90deg, transparent, #8EC5FC, transparent);
    }
    body.theme-sumi-azure .cover-title {
      color: #F1F5F9;
    }
    body.theme-sumi-azure .verse-num {
      color: #8EC5FC;
    }
    body.theme-sumi-azure .bible-badge {
      color: #8EC5FC;
    }
    body.theme-sumi-azure .stat-number {
      color: #8EC5FC;
    }
    body.theme-sumi-azure .list-bullet {
      color: #8EC5FC;
    }

    /* 1. 경건한 사역 테마 */
    body.theme-deep-mission {
      background-color: #170911;
      font-family: ui-serif, Georgia, "AppleMyungjo", "Batang", 'Nanum Myeongjo', serif;
      color: #F4EFEB;
    }
    body.theme-deep-mission .presentation-stage {
      background-gradient: linear-gradient(135deg, #170911 0%, #200f19 100%);
    }
    body.theme-deep-mission .slide-interior {
      background-color: #1f0d17;
      border: 1px solid rgba(212, 175, 55, 0.15);
      box-shadow: 0 40px 100px rgba(0,0,0,0.6);
    }
    body.theme-deep-mission .church-accent-line {
      background: linear-gradient(90deg, transparent, #D4AF37, transparent);
    }
    body.theme-deep-mission .cover-title {
      color: #D4AF37;
    }
    body.theme-deep-mission .verse-num {
      color: #D4AF37;
    }
    body.theme-deep-mission .bible-badge {
      color: #D4AF37;
    }
    body.theme-deep-mission .stat-number {
      color: #D4AF37;
    }
    body.theme-deep-mission .list-bullet {
      color: #D4AF37;
    }

    /* 2. 클래식 아이보리 테마 */
    body.theme-sacred-ivory {
      background-color: #ece7db;
      font-family: ui-serif, Georgia, "AppleMyungjo", "Batang", 'Nanum Myeongjo', serif;
      color: #2e3532;
    }
    body.theme-sacred-ivory .presentation-stage {
      background: #ece7db;
    }
    body.theme-sacred-ivory .slide-interior {
      background-color: #FAF7F0;
      border: 1px solid rgba(14, 92, 50, 0.1);
      box-shadow: 0 30px 80px rgba(46, 53, 50, 0.12);
    }
    body.theme-sacred-ivory .church-accent-line {
      background: linear-gradient(90deg, transparent, #0e5c32, transparent);
    }
    body.theme-sacred-ivory .cover-title {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .verse-num {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .bible-badge {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .stat-number {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .list-bullet {
      color: #0e5c32;
    }

    /* 3. 우주적 슬레이트 */
    body.theme-cosmic-slate {
      background-color: #090c0f;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", 'Nanum Gothic', sans-serif;
      color: #f1f5f9;
    }
    body.theme-cosmic-slate .presentation-stage {
      background: #090c0f;
    }
    body.theme-cosmic-slate .slide-interior {
      background-color: #13171d;
      border: 1px solid rgba(56, 189, 248, 0.12);
      box-shadow: 0 40px 100px rgba(0,0,0,0.7);
    }
    body.theme-cosmic-slate .church-accent-line {
      background: linear-gradient(90deg, transparent, #38bdf8, transparent);
    }
    body.theme-cosmic-slate .cover-title {
      color: #ffffff;
      text-shadow: 0 4px 20px rgba(56, 189, 248, 0.2);
    }
    body.theme-cosmic-slate .verse-num {
      color: #38bdf8;
    }
    body.theme-cosmic-slate .bible-badge {
      color: #38bdf8;
    }
    body.theme-cosmic-slate .stat-number {
      color: #38bdf8;
    }
    body.theme-cosmic-slate .list-bullet {
      color: #38bdf8;
    }

    /* 4. 스위스 미니멀 */
    body.theme-swiss-light {
      background-color: #f4f4f5;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", 'Nanum Gothic', sans-serif;
      color: #111111;
    }
    body.theme-swiss-light .presentation-stage {
      background: #f4f4f5;
    }
    body.theme-swiss-light .slide-interior {
      background-color: #ffffff;
      border: 1px solid rgba(0, 0, 0, 0.08);
      box-shadow: 0 20px 60px rgba(0,0,0,0.06);
    }
    body.theme-swiss-light .church-accent-line {
      background: #e11d48;
    }
    body.theme-swiss-light .cover-title {
      color: #111111;
      font-weight: 800;
    }
    body.theme-swiss-light .verse-num {
      color: #e11d48;
    }
    body.theme-swiss-light .bible-badge {
      color: #e11d48;
    }
    body.theme-swiss-light .stat-number {
      color: #e11d48;
    }
    body.theme-swiss-light .list-bullet {
      color: #e11d48;
    }

    /* 5. 다크 옵시디언 */
    body.theme-dark-obsidian {
      background-color: #07090c;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", 'Nanum Gothic', sans-serif;
      color: #f8fafc;
    }
    body.theme-dark-obsidian .presentation-stage {
      background: #07090c;
    }
    body.theme-dark-obsidian .slide-interior {
      background-color: #14181f;
      border: 1px solid rgba(245, 199, 93, 0.25);
      box-shadow: 0 25px 70px rgba(0,0,0,0.5);
    }
    body.theme-dark-obsidian .church-accent-line {
      background: #f5c75d;
    }
    body.theme-dark-obsidian .cover-title {
      color: #f8fafc;
      font-weight: 800;
    }
    body.theme-dark-obsidian .verse-num {
      color: #f5c75d;
    }
    body.theme-dark-obsidian .bible-badge {
      color: #f5c75d;
    }
    body.theme-dark-obsidian .stat-number {
      color: #f5c75d;
    }
    body.theme-dark-obsidian .list-bullet {
      color: #f5c75d;
    }

    /* 6. 모던 비즈니스 */
    body.theme-modern-business {
      background-color: #ffffff;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", 'Nanum Gothic', sans-serif;
      color: #111827;
    }
    body.theme-modern-business .presentation-stage {
      background: #ffffff;
    }
    body.theme-modern-business .slide-interior {
      background-color: #f8fafc;
      border: 1px solid #bfdbfe;
      box-shadow: 0 10px 30px rgba(0,0,0,0.05);
    }
    body.theme-modern-business .church-accent-line {
      background: linear-gradient(90deg, transparent, #1e3a8a, transparent);
    }
    body.theme-modern-business .cover-title {
      color: #111827;
      font-weight: 800;
    }
    body.theme-modern-business .verse-num {
      color: #1e3a8a;
    }
    body.theme-modern-business .bible-badge {
      color: #1e3a8a;
    }
    body.theme-modern-business .stat-number {
      color: #1e3a8a;
    }
    body.theme-modern-business .list-bullet {
      color: #1e3a8a;
    }


    /* 기저 마스터 레이아웃 (16:9 슬라이드 홀더) */
    .presentation-stage {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 64px; /* 하단 툴바 안전 공간 */
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    /* 표준 PPT 1920x1080 뷰포트 배치 */
    .slides-viewport {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 1920px;
      height: 1080px;
      transform-origin: center center;
    }

    .slide {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.4s cubic-bezier(0.25, 1, 0.5, 1);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .slide.active {
      opacity: 1;
      pointer-events: auto;
    }

    /* 슬라이드 화려한 카드 마운팅 */
    .slide-interior {
      position: relative;
      width: 92%;
      height: 90%;
      border-radius: 20px;
      padding: 80px 100px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      overflow: hidden;
      word-break: keep-all;
      overflow-wrap: break-word;
      transition: background-color 0.4s, border-color 0.4s, box-shadow 0.4s;
    }

    .slide,
    .slide h1, .slide h2, .slide h3, .slide h4,
    .slide p, .slide li, .slide blockquote, .slide td, .slide th,
    .cover-title, .cover-subtitle,
    .section-title, .section-subtitle,
    .bible-title, .bible-subtitle,
    .verse-text, .bible-paragraph,
    .stat-label, .stat-label-full,
    .list-text, .list-footer-desc,
    .text-p, .text-p-bullet {
      word-break: keep-all;
      overflow-wrap: break-word;
    }

    .slide h1, .slide h2, .slide h3,
    .cover-title, .cover-subtitle,
    .section-title, .section-subtitle,
    .bible-title, .bible-subtitle,
    .slide blockquote {
      white-space: pre-line;
    }

    /* 1. 커버(표지) 레이아웃 스타일 */
    .layout-cover .cover-container {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
    }
    .church-accent-line {
      width: 250px;
      height: 4px;
      margin-bottom: 40px;
      border-radius: 2px;
    }
    .cover-title {
      font-size: 5.5rem;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 24px;
      letter-spacing: -0.02em;
    }
    .cover-subtitle {
      font-size: 2.5rem;
      font-weight: 400;
      opacity: 0.85;
      line-height: 1.5;
    }
    .cover-footer {
      margin-top: 60px;
      font-size: 1.2rem;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      opacity: 0.45;
    }

    /* 2. 성경(말씀) 레이아웃 스타일 */
    .layout-bible .bible-container {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }
    .bible-badge {
      align-self: flex-start;
      padding: 0;
      font-size: 14px;
      font-weight: 500;
      margin-bottom: 24px;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      opacity: 0.7;
      border: none !important;
      background: transparent !important;
    }
    .bible-title {
      font-size: 3.5rem;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .bible-subtitle {
      font-size: 2rem;
      opacity: 0.7;
      margin-bottom: 40px;
    }
    .bible-box {
      flex: 1;
      overflow-y: auto;
      padding-right: 15px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .bible-verse-row {
      display: flex;
      align-items: flex-start;
      gap: 24px;
      margin-bottom: 8px;
    }
    .verse-num {
      font-size: 1.8rem;
      font-weight: 700;
      min-width: 40px;
      text-align: right;
      padding-top: 4px;
    }
    .verse-text {
      font-size: 2.1rem;
      line-height: 1.65;
      opacity: 0.95;
    }
    .bible-paragraph {
      font-size: 2.1rem;
      line-height: 1.65;
      opacity: 0.95;
    }

    /* 3. 통계(수치) 레이아웃 스타일 */
    .layout-stats .stats-container {
      width: 100%;
    }
    .section-title {
      font-size: 4rem;
      font-weight: 600;
      margin-bottom: 10px;
      letter-spacing: -0.02em;
    }
    .section-subtitle {
      font-size: 2rem;
      opacity: 0.62;
      margin-bottom: 50px;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 32px;
      margin-top: 20px;
    }
    .stat-card {
      padding: 28px 0 0;
      border: none !important;
      border-top: 1px solid rgba(255,255,255,0.12) !important;
      background: transparent !important;
      box-shadow: none !important;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .stat-number {
      font-size: 4.5rem;
      font-weight: 600;
      margin-bottom: 12px;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }
    .stat-label {
      font-size: 1.6rem;
      font-weight: 400;
      line-height: 1.6;
      opacity: 0.85;
    }
    .stat-card.plain {
      border-top: 1px solid rgba(255,255,255,0.12) !important;
      background: transparent !important;
    }
    .stat-label-full {
      font-size: 2rem;
      line-height: 1.6;
      opacity: 0.9;
    }

    /* 4. 불릿 리스트 레이아웃 스타일 */
    .layout-list .list-container {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
    }
    .list-box {
      display: flex;
      flex-direction: column;
      gap: 30px;
      margin: 20px 0;
    }
    .list-item-row {
      display: flex;
      align-items: flex-start;
      gap: 24px;
      opacity: 0;
      animation: slideInItem 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .list-bullet {
      font-size: 1.5rem;
      padding-top: 8px;
    }
    .list-text {
      font-size: 2.3rem;
      line-height: 1.5;
      font-weight: 500;
    }
    .list-footer-desc {
      margin-top: auto;
      border-top: 1px solid rgba(255,255,255,0.08);
      padding-top: 30px;
      font-size: 1.6rem;
      opacity: 0.6;
      line-height: 1.6;
    }

    /* 5. 텍스트 레이아웃 */
    .text-container {
      width: 100%;
      display: flex;
      flex-direction: column;
    }
    .text-paragraphs {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .text-p {
      font-size: 2.2rem;
      line-height: 1.65;
    }
    .text-p-bullet {
      font-size: 2.2rem;
      line-height: 1.6;
      padding-left: 20px;
      opacity: 0.85;
    }

    /* 하단 통제 패널 */
    .control-panel {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 64px;
      background-color: #0A0C10;
      border-top: 1px solid rgba(142,197,252,0.12);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 30px;
      z-index: 100;
    }
    .control-left, .control-right {
      display: flex;
      align-items: center;
      gap: 15px;
    }
    .slide-indicator {
      font-size: 1.15rem;
      font-weight: 600;
      color: #94a3b8;
    }
    .theme-badge {
      background-color: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.1);
      padding: 4px 12px;
      border-radius: 4px;
      font-size: 0.85rem;
      color: #e2e8f0;
      font-family: inherit;
    }
    .control-center {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .nav-btn {
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.05);
      color: #f8fafc;
      padding: 8px 18px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.95rem;
      font-weight: 600;
      transition: all 0.2s;
      outline: none;
    }
    .nav-btn:hover:not(:disabled) {
      background-color: #334155;
    }
    .nav-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .active-run {
      background-color: #059669;
    }
    .active-run:hover {
      background-color: #047857;
    }
    .active-stop {
      background-color: #dc2626;
    }
    .active-stop:hover {
      background-color: #b91c1c;
    }
    .theme-select {
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.08);
      color: #f1f5f9;
      padding: 8px 14px;
      border-radius: 6px;
      outline: none;
      cursor: pointer;
      font-size: 0.9rem;
    }

    /* 단축키 도움말 오버레이 */
    .help-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0,0,0,0.85);
      backdrop-filter: blur(8px);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.3s;
    }
    .help-overlay.active {
      opacity: 1;
      pointer-events: auto;
    }
    .help-box {
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 16px;
      padding: 40px;
      max-width: 600px;
      width: 90%;
      box-shadow: 0 30px 60px rgba(0,0,0,0.5);
    }
    .help-box h3 {
      font-size: 1.8rem;
      color: #ffffff;
      margin-bottom: 24px;
      font-weight: 700;
    }
    .help-box ul {
      list-style-type: none;
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 30px;
    }
    .help-box li {
      font-size: 1.15rem;
      color: #94a3b8;
    }
    .help-box strong {
      color: #38bdf8;
      display: inline-block;
      min-width: 160px;
    }
    .help-close-btn {
      background-color: #38bdf8;
      color: #0f172a;
      border: none;
      padding: 12px 30px;
      border-radius: 8px;
      font-size: 1.1rem;
      font-weight: 700;
      cursor: pointer;
      display: block;
      margin-left: auto;
      transition: background-color 0.2s;
    }
    .help-close-btn:hover {
      background-color: #0ea5e9;
    }

    .help-trigger-btn {
      position: fixed;
      bottom: 80px;
      right: 30px;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.1);
      color: #f1f5f9;
      font-size: 1.4rem;
      font-weight: 700;
      cursor: pointer;
      z-index: 99;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background-color 0.2s;
    }
    .help-trigger-btn:hover {
      background-color: #334155;
    }

    /* 리스트 아이템 서서히 드러나기 애니메이션 */
    @keyframes slideInItem {
      from {
        opacity: 0;
        transform: translateX(-30px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    /* 발표자 모드 사이드바 및 레이아웃 이동 격자 */
    body.presenter-mode-active .presentation-stage {
      right: 380px !important;
    }
    
    .presenter-sidebar {
      position: absolute;
      top: 0;
      right: 0;
      width: 380px;
      bottom: 64px;
      background-color: #11141a;
      border-left: 1px solid rgba(255,255,255,0.08);
      display: flex;
      flex-direction: column;
      transform: translateX(100%);
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 95;
      padding: 24px;
      gap: 20px;
    }
    
    body.presenter-mode-active .presenter-sidebar {
      transform: translateX(0);
    }
    
    .sidebar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      padding-bottom: 14px;
      flex-shrink: 0;
    }
    
    .sidebar-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #8EC5FC;
      letter-spacing: -0.01em;
    }
    
    .lecture-timer {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Courier New', monospace;
      font-size: 1.05rem;
      font-weight: bold;
      background-color: rgba(5,150,105,0.15);
      border: 1px solid rgba(5,150,105,0.4);
      padding: 3px 10px;
      border-radius: 6px;
      color: #34d399;
      cursor: pointer;
      transition: all 0.2s;
    }
    .lecture-timer:hover {
      background-color: rgba(220,38,38,0.15);
      border-color: rgba(220,38,38,0.4);
      color: #f87171;
    }
    
    .sidebar-body {
      display: flex;
      flex-direction: column;
      gap: 18px;
      flex: 1;
      min-height: 0;
    }
    
    .sidebar-body .sidebar-section {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
      min-height: 0;
    }
    
    .sidebar-body .sidebar-section.next-preview-sec {
      flex: 0 0 auto;
      border-top: 1px solid rgba(255,255,255,0.08);
      padding-top: 16px;
    }
    
    .section-label {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      font-weight: 700;
    }
    
    .notes-content-box {
      flex: 1;
      background-color: #161a22;
      border: 1px solid rgba(255,255,255,0.04);
      border-radius: 12px;
      padding: 18px;
      overflow-y: auto;
      font-size: 1.1rem;
      line-height: 1.7;
      color: #cbd5e1;
    }
    
    .presenter-note-item {
      margin-bottom: 14px;
      word-break: keep-all;
      overflow-wrap: break-word;
      background-color: rgba(255,255,255,0.01);
      padding: 8px 12px;
      border-radius: 8px;
      border-left: 3px solid #8EC5FC;
    }
    
    .presenter-note-item.empty {
      color: #475569;
      font-style: italic;
      border-left: 3px dashed #475569;
      background: transparent;
      padding: 0;
      font-size: 0.9rem;
    }
    
    .next-slide-title {
      background-color: #161a22;
      border: 1px dashed rgba(255,255,255,0.1);
      border-radius: 8px;
      padding: 14px;
      font-size: 0.92rem;
      color: #94a3b8;
      line-height: 1.5;
    }

    /* 개별 슬라이드 정렬 및 글자 스케일 */
    .slide.align-left .slide-interior {
      align-items: flex-start !important;
      text-align: left !important;
    }
    .slide.align-left .bible-badge {
      align-self: flex-start !important;
    }
    .slide.align-left .list-item-row {
      justify-content: flex-start !important;
      text-align: left !important;
    }
    
    .slide.align-center .slide-interior {
      align-items: center !important;
      text-align: center !important;
    }
    .slide.align-center .bible-badge {
      align-self: center !important;
    }
    .slide.align-center .list-item-row {
      justify-content: center !important;
      text-align: center !important;
    }
    .slide.align-center .bible-container,
    .slide.align-center .stats-container,
    .slide.align-center .list-container,
    .slide.align-center .text-container {
      align-items: center !important;
      text-align: center !important;
    }

    .slide.align-right .slide-interior {
      align-items: flex-end !important;
      text-align: right !important;
    }
    .slide.align-right .bible-badge {
      align-self: flex-end !important;
    }
    .slide.align-right .list-item-row {
      justify-content: flex-end !important;
      text-align: right !important;
    }
    .slide.align-right .bible-container,
    .slide.align-right .stats-container,
    .slide.align-right .list-container,
    .slide.align-right .text-container {
      align-items: flex-end !important;
      text-align: right !important;
    }

    /* 포지션 스케일 */
    .slide.size-normal {
      /* 디폴트 배율 */
    }
    .slide.size-large {
      font-size: 1.18em !important;
    }
    .slide.size-large .cover-title { font-size: 6.5rem !important; }
    .slide.size-large .cover-subtitle { font-size: 3rem !important; }
    .slide.size-large .bible-title, 
    .slide.size-large .section-title { font-size: 4.1rem !important; }
    .slide.size-large .bible-subtitle, 
    .slide.size-large .section-subtitle { font-size: 2.3rem !important; }
    .slide.size-large .verse-text, 
    .slide.size-large .bible-paragraph, 
    .slide.size-large .list-text, 
    .slide.size-large .text-p, 
    .slide.size-large .text-p-bullet { font-size: 2.45rem !important; }
    .slide.size-large .stat-number { font-size: 5rem !important; }
    .slide.size-large .stat-label { font-size: 1.85rem !important; }

    .slide.size-xl {
      font-size: 1.38em !important;
    }
    .slide.size-xl .cover-title { font-size: 7.6rem !important; }
    .slide.size-xl .cover-subtitle { font-size: 3.45rem !important; }
    .slide.size-xl .bible-title, 
    .slide.size-xl .section-title { font-size: 4.8rem !important; }
    .slide.size-xl .bible-subtitle, 
    .slide.size-xl .section-subtitle { font-size: 2.7rem !important; }
    .slide.size-xl .verse-text, 
    .slide.size-xl .bible-paragraph, 
    .slide.size-xl .list-text, 
    .slide.size-xl .text-p, 
    .slide.size-xl .text-p-bullet { font-size: 2.85rem !important; }
    .slide.size-xl .stat-number { font-size: 5.8rem !important; }
    .slide.size-xl .stat-label { font-size: 2.15rem !important; }

    .slide.size-xxl {
      font-size: 1.6em !important;
    }
    .slide.size-xxl .cover-title { font-size: 8.8rem !important; }
    .slide.size-xxl .cover-subtitle { font-size: 4rem !important; }
    .slide.size-xxl .bible-title, 
    .slide.size-xxl .section-title { font-size: 5.6rem !important; }
    .slide.size-xxl .bible-subtitle, 
    .slide.size-xxl .section-subtitle { font-size: 3.15rem !important; }
    .slide.size-xxl .verse-text, 
    .slide.size-xxl .bible-paragraph, 
    .slide.size-xxl .list-text, 
    .slide.size-xxl .text-p, 
    .slide.size-xxl .text-p-bullet { font-size: 3.3rem !important; }
    .slide.size-xxl .stat-number { font-size: 6.7rem !important; }
    .slide.size-xxl .stat-label { font-size: 2.5rem !important; }

    /* UI 레이블 볼드체 정리 (사용자 지정 strong/b 인라인 강조는 보존) */
    th:not(h1 *):not(h2 *),
    h3, h4, h5, h6,
    .stat-number,
    .sidebar-title,
    .section-label,
    .lecture-timer {
      font-weight: 400 !important;
    }
    h1, h2, h1 *, h2 * {
      font-weight: 700 !important;
    }
    strong, b {
      font-weight: 800 !important;
    }
    h1 strong, h2 strong, h1 b, h2 b {
      font-weight: 900 !important;
    }

    /* 네이티브 벡터 PDF 인쇄 최적화 */
    @media print {
      @page {
        size: landscape;
        margin: 0;
      }
      body, html {
        background: transparent !important;
        overflow: visible !important;
        height: auto !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .control-panel,
      .presenter-sidebar,
      .help-overlay,
      .keyboard-hint,
      #help-modal {
        display: none !important;
      }
      .presentation-stage {
        display: block !important;
        width: 100% !important;
        height: auto !important;
        position: static !important;
        transform: none !important;
      }
      .slides-viewport {
        display: block !important;
        width: 100% !important;
        height: auto !important;
        position: static !important;
        transform: none !important;
      }
      .slide {
        display: block !important;
        position: relative !important;
        opacity: 1 !important;
        visibility: visible !important;
        width: 100vw !important;
        height: 100vh !important;
        page-break-after: always;
        break-after: page;
        box-sizing: border-box !important;
      }
    }
  `;
}
