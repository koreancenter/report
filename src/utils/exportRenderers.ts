import {
  SlideTheme,
  SlideCanvasElement,
  SlideObjectTransform,
  ChartConfig,
} from '../types';
import {
  replaceIconTokensWithSvg,
  convertExplicitLineBreaksToHtml,
  convertInlineMarkdownToHtml,
} from './slideIcons';
import {
  buildConnectorGeometry,
  isConnectorElementKind,
  resolveCanvasElementColors,
} from './canvasObjectUtils';
import { getChartSeriesColors } from './chartUtils';
import { isLightHex } from './studioTheme';

export const formatHtmlText = (raw: string): string =>
  convertExplicitLineBreaksToHtml(convertInlineMarkdownToHtml(replaceIconTokensWithSvg(raw)));

export const escapeExportHtml = (raw: string): string =>
  raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\r?\n/g, '<br>');

export const buildObjectTransformCss = (transform?: SlideObjectTransform): string => {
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

export const renderExportedChartHtml = (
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
      const ratio = Math.max(0.08, Math.min(1, Math.max(0, p.value) / maxVal));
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

export const renderExportedCanvasObjectsHtml = (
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

  const itemsHtml = elements
    .map((el) => {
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

      const rotCss = el.rotation
        ? `transform: rotate(${el.rotation}deg); transform-origin: center center;`
        : '';
      return `
        <div style="position: absolute; left: ${el.x}px; top: ${el.y}px; width: ${el.width}px; height: ${el.height}px; ${rotCss} z-index: 30; pointer-events: none;">
          ${shapeBodyHtml}
          ${textHtml}
        </div>
      `;
    })
    .join('');

  return `<div class="canvas-objects-overlay" style="position: absolute; inset: 0; pointer-events: none; z-index: 30; overflow: visible;">${itemsHtml}</div>`;
};
