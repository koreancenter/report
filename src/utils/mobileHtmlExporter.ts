import { ExporterConfig, SlideData, SlideTheme } from '../types';
import { SLIDE_THEMES } from '../data/slideThemes';
import { resolveCanonicalLayoutId } from '../data/slideLayouts';
import { parseDiagramEntries } from './slideUtils';
import { extractChartData } from './chartUtils';
import { getCuratedFontSet } from './typography';
import { getMasterFontFamilyCss } from './masterUtils';
import { renderExportedSlideBackgroundHtml } from './slideBackgrounds';
import { isLightHex } from './studioTheme';
import {
  MobileReaderMode,
  PublicOgMetadata,
  isSafeMediaUrl,
  stripMarkdownToPlainText,
  truncateTextSmart,
} from './mobileReportEngine';

function esc(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const isRawImageToken = (raw: string) => /^!\[[^\]]*\]\s*\([^)]+\)$/.test(raw.trim());

function parsePair(entry: string): { label: string; body: string } {
  const clean = stripMarkdownToPlainText(entry);
  const colonIdx = clean.indexOf(':');
  const dashIdx = clean.indexOf('—');
  if (colonIdx > 0 && (dashIdx === -1 || colonIdx < dashIdx)) {
    return { label: clean.slice(0, colonIdx).trim(), body: clean.slice(colonIdx + 1).trim() };
  }
  if (dashIdx > 0) {
    return { label: clean.slice(0, dashIdx).trim(), body: clean.slice(dashIdx + 1).trim() };
  }
  return { label: clean, body: '' };
}

function getImages(slide: SlideData): Array<{ url: string; alt: string }> {
  const out: Array<{ url: string; alt: string }> = [];
  if (slide.images && slide.images.length > 0) {
    for (const img of slide.images) {
      if (img.url && isSafeMediaUrl(img.url)) {
        out.push({ url: img.url, alt: img.alt || slide.title });
      }
    }
  }
  if (out.length === 0) {
    for (const line of [...slide.content, ...slide.items]) {
      const m = line.match(/!\[([^\]]*)\]\s*\(([^)]+)\)/);
      if (m?.[2] && isSafeMediaUrl(m[2])) {
        out.push({ url: m[2].trim(), alt: m[1] || slide.title });
      }
    }
  }
  return out;
}

function buildExpandableText(text: string, limit: number): string {
  const clean = stripMarkdownToPlainText(text);
  if (clean.length <= limit) {
    return `<p class="mc-p">${esc(clean)}</p>`;
  }
  const short = truncateTextSmart(clean, limit);
  return `<div class="mc-expandable"><p class="mc-p">${esc(short)}</p><details class="mc-details"><summary class="mc-more-btn">전체 보기</summary><p class="mc-p mc-full">${esc(clean)}</p></details></div>`;
}

function renderMobileCardInnerHtml(slide: SlideData, accentHex: string): string {
  const canonical = resolveCanonicalLayoutId(slide.layoutPreset || slide.type || 'text');
  const title = stripMarkdownToPlainText(slide.title) || '현장 소식';
  const subtitle = stripMarkdownToPlainText(slide.subtitle || '');
  const rawParas = slide.content
    .filter((l) => !isRawImageToken(l) && !l.trim().startsWith('<!--'))
    .map((l) => l.trim())
    .filter(Boolean);
  const cleanParas = rawParas
    .filter((l) => !l.startsWith('### ') && !l.startsWith('> '))
    .map((l) => stripMarkdownToPlainText(l))
    .filter(Boolean);
  const quoteLines = rawParas
    .filter((l) => l.startsWith('> '))
    .map((l) => stripMarkdownToPlainText(l))
    .filter(Boolean);
  const cleanItems = slide.items
    .filter((it) => !isRawImageToken(it))
    .map((it) => stripMarkdownToPlainText(it))
    .filter(Boolean);
  const images = getImages(slide);

  if (canonical === 'cover') {
    const lead = images[0];
    return `
      <div class="mc-stack mc-cover">
        <div class="mc-accent-rule"></div>
        <h1 class="mc-hero-title">${esc(title)}</h1>
        ${subtitle ? `<p class="mc-subtitle">${esc(subtitle)}</p>` : ''}
        ${cleanParas.length > 0 ? buildExpandableText(cleanParas.join(' '), 140) : ''}
        ${lead ? `<figure class="mc-figure"><img src="${esc(lead.url)}" alt="${esc(lead.alt)}" loading="lazy" />${lead.alt && lead.alt !== title ? `<figcaption>${esc(lead.alt)}</figcaption>` : ''}</figure>` : ''}
        ${cleanItems.length > 0 ? `<div class="mc-list">${cleanItems.map((it, i) => `<div class="mc-row"><span class="mc-num">${String(i + 1).padStart(2, '0')}</span><span class="mc-row-text">${esc(it)}</span></div>`).join('')}</div>` : ''}
      </div>`;
  }

  if (canonical === 'scripture' || canonical === 'quote') {
    const verse = quoteLines.join(' ') || cleanParas[0] || subtitle || title;
    const citationLine = rawParas.find((l) => /^[—\-–]\s*/.test(l));
    const citation = citationLine ? citationLine.replace(/^[—\-–]\s*/, '').trim() : subtitle;
    return `
      <div class="mc-stack mc-scripture">
        <h2 class="mc-kicker-title">${esc(title)}</h2>
        <div class="mc-quote-band">
          <blockquote class="mc-quote">“${esc(verse)}”</blockquote>
          ${citation ? `<div class="mc-citation">— ${esc(citation)}</div>` : ''}
        </div>
        ${cleanItems.length > 0 ? `<div class="mc-list">${cleanItems.map((it, i) => {
          const pair = parsePair(it);
          return `<div class="mc-row"><span class="mc-num">${String(i + 1).padStart(2, '0')}</span><div class="mc-row-text"><strong>${esc(pair.label)}</strong>${pair.body ? `<span class="mc-muted"> · ${esc(pair.body)}</span>` : ''}</div></div>`;
        }).join('')}</div>` : ''}
      </div>`;
  }

  if (canonical === 'prayer') {
    const entries = parseDiagramEntries(slide.items.filter((it) => !isRawImageToken(it)), rawParas);
    return `
      <div class="mc-stack">
        <h2 class="mc-title">${esc(title)}</h2>
        ${subtitle ? `<p class="mc-subtitle">${esc(subtitle)}</p>` : ''}
        <div class="mc-list mc-bordered">
          ${entries.map((entry, idx) => `
            <div class="mc-prayer-row">
              <span class="mc-num">${String(idx + 1).padStart(2, '0')}</span>
              <div class="mc-prayer-body">
                <div class="mc-item-title">${esc(stripMarkdownToPlainText(entry.label))}</div>
                ${entry.body ? `<p class="mc-item-desc">${esc(stripMarkdownToPlainText(entry.body))}</p>` : ''}
              </div>
            </div>`).join('')}
        </div>
      </div>`;
  }

  if (canonical === 'stats' || canonical === 'stewardship') {
    const src = cleanItems.length > 0 ? cleanItems : cleanParas.slice(0, 6);
    const parsed = src.map((item, idx) => {
      const pair = parsePair(item);
      const pctMatch = item.match(/(\d+(?:\.\d+)?)\s*%/);
      const pct = pctMatch ? Math.max(0, Math.min(100, parseFloat(pctMatch[1]))) : null;
      if (pair.body) return { metric: pair.label, desc: pair.body, pct };
      const numMatch = item.match(/(\d+(?:[.,]\d+)?(?:\s*(?:%|명|개국|개처|가정|배|억|만|천|원|USD|KRW))?)/i);
      if (numMatch) {
        return {
          metric: numMatch[1].trim(),
          desc: item.replace(numMatch[1], '').replace(/^[:\s·\-—]+/, '').trim(),
          pct,
        };
      }
      return { metric: String(idx + 1).padStart(2, '0'), desc: item, pct };
    });
    const hero = parsed[0];
    const rest = parsed.slice(1);
    return `
      <div class="mc-stack">
        <h2 class="mc-title">${esc(title)}</h2>
        ${subtitle ? `<p class="mc-subtitle">${esc(subtitle)}</p>` : ''}
        ${hero ? `<div class="mc-hero-stat"><div class="mc-stat-big">${esc(hero.metric)}</div>${hero.desc ? `<div class="mc-stat-desc">${esc(hero.desc)}</div>` : ''}${hero.pct !== null && canonical === 'stewardship' ? `<div class="mc-bar"><div style="width:${hero.pct}%;background:${accentHex}"></div></div>` : ''}</div>` : ''}
        ${rest.length > 0 ? `<div class="${canonical === 'stewardship' ? 'mc-list' : 'mc-stat-grid'}">
          ${rest.map((st) => `
            <div class="mc-stat-item">
              <div class="mc-stat-num">${esc(st.metric)}</div>
              ${st.desc ? `<div class="mc-stat-label">${esc(st.desc)}</div>` : ''}
              ${canonical === 'stewardship' && st.pct !== null ? `<div class="mc-bar"><div style="width:${st.pct}%;background:currentColor;opacity:.55"></div></div>` : ''}
            </div>`).join('')}
        </div>` : ''}
      </div>`;
  }

  if (canonical === 'chart') {
    const chart = slide.chart || extractChartData(slide);
    const pts = chart?.dataPoints || [];
    const maxVal = Math.max(...pts.map((p) => Math.max(0, p.value)), 1);
    return `
      <div class="mc-stack">
        <h2 class="mc-title">${esc(title)}</h2>
        ${subtitle ? `<p class="mc-subtitle">${esc(subtitle)}</p>` : ''}
        <div class="mc-chart-list">
          ${pts.map((pt, idx) => {
            const pct = Math.max(6, Math.min(100, (Math.max(0, pt.value) / maxVal) * 100));
            const valLabel = pt.formattedValue || `${pt.value}${pt.unit || chart?.unit || ''}`;
            return `
              <div class="mc-chart-row">
                <div class="mc-chart-meta"><span>${esc(pt.label)}</span><span class="mc-num">${esc(valLabel)}</span></div>
                <div class="mc-bar"><div style="width:${pct}%;background:${idx === 0 ? accentHex : 'currentColor'};opacity:${idx === 0 ? 1 : Math.max(0.28, 0.72 - idx * 0.1)}"></div></div>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  if (canonical === 'timeline' || canonical === 'process' || canonical === 'matrix') {
    const entries = parseDiagramEntries(slide.items.filter((it) => !isRawImageToken(it)), rawParas);
    return `
      <div class="mc-stack">
        <h2 class="mc-title">${esc(title)}</h2>
        ${subtitle ? `<p class="mc-subtitle">${esc(subtitle)}</p>` : ''}
        <div class="mc-list mc-bordered">
          ${entries.map((entry, idx) => `
            <div class="mc-prayer-row">
              <span class="mc-num">${canonical === 'timeline' && entry.body ? esc(truncateTextSmart(stripMarkdownToPlainText(entry.label), 10)) : String(idx + 1).padStart(2, '0')}</span>
              <div class="mc-prayer-body">
                <div class="mc-item-title">${esc(canonical === 'timeline' && entry.body ? stripMarkdownToPlainText(entry.body) : stripMarkdownToPlainText(entry.label))}</div>
                ${canonical !== 'timeline' && entry.body ? `<p class="mc-item-desc">${esc(stripMarkdownToPlainText(entry.body))}</p>` : ''}
              </div>
            </div>`).join('')}
        </div>
      </div>`;
  }

  const galleryHtml =
    images.length > 0
      ? `<div class="mc-media-stack">${images.slice(0, 3).map((img) => `<figure class="mc-figure"><img src="${esc(img.url)}" alt="${esc(img.alt)}" loading="lazy" />${img.alt && img.alt !== title ? `<figcaption>${esc(img.alt)}</figcaption>` : ''}</figure>`).join('')}</div>`
      : '';

  const tableHtml =
    slide.table && slide.table.headers.length > 0
      ? `<div class="mc-table-wrap"><table class="mc-table"><thead><tr>${slide.table.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${slide.table.rows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : '';

  return `
    <div class="mc-stack">
      <h2 class="mc-title">${esc(title)}</h2>
      ${subtitle ? `<p class="mc-subtitle">${esc(subtitle)}</p>` : ''}
      ${galleryHtml}
      ${quoteLines.map((q) => `<blockquote class="mc-quote-sm">“${esc(q)}”</blockquote>`).join('')}
      ${cleanParas.length > 0 ? buildExpandableText(cleanParas.join(' '), 220) : ''}
      ${cleanItems.length > 0 ? `<div class="mc-list">${cleanItems.map((it, i) => {
        const pair = parsePair(it);
        return `<div class="mc-row"><span class="mc-num">${String(i + 1).padStart(2, '0')}</span><div class="mc-row-text">${pair.body ? `<strong>${esc(pair.label)}</strong><span class="mc-muted"> · ${esc(pair.body)}</span>` : esc(pair.label)}</div></div>`;
      }).join('')}</div>` : ''}
      ${tableHtml}
    </div>`;
}

export function generateMobileReportHtml(params: {
  slides: SlideData[];
  selectedIndices: number[];
  config: ExporterConfig;
  publicOg: PublicOgMetadata;
  initialMode?: MobileReaderMode;
  themeOverride?: SlideTheme;
  fontSetId?: string;
}): string {
  const {
    slides,
    selectedIndices,
    config,
    publicOg,
    initialMode = 'swipe',
    themeOverride,
    fontSetId,
  } = params;

  const pickedSlides = (selectedIndices.length > 0 ? selectedIndices : slides.map((_, i) => i))
    .map((i) => slides[i])
    .filter((s): s is SlideData => Boolean(s));

  const currentTheme = themeOverride || SLIDE_THEMES[config.themeId] || SLIDE_THEMES['sejong-editorial'];
  const bgHex = currentTheme.previewColors?.bg || '#FBF9F5';
  const textHex = currentTheme.previewColors?.text || '#1C1917';
  const isLight = isLightHex(bgHex);
  const accentHex = config.customAccentColor || currentTheme.accentHex || currentTheme.previewColors?.accent || '#B81D24';
  const mutedHex = isLight ? 'rgba(28, 25, 23, 0.62)' : 'rgba(248, 246, 242, 0.66)';
  const hairline = isLight ? 'rgba(28, 25, 23, 0.14)' : 'rgba(248, 246, 242, 0.16)';
  const barBg = isLight ? 'rgba(255, 255, 255, 0.88)' : 'rgba(18, 18, 20, 0.88)';

  const activeFontSet = fontSetId || config.fontSetId ? getCuratedFontSet((fontSetId || config.fontSetId) as any) : null;
  const masterFontCss =
    config.masterConfig?.globalFontFamily && config.masterConfig.globalFontFamily !== 'default'
      ? getMasterFontFamilyCss(config.masterConfig.globalFontFamily)
      : '';
  const headingFont = masterFontCss || activeFontSet?.headingFont || '"Noto Serif KR", "Pretendard", sans-serif';
  const bodyFont = masterFontCss || activeFontSet?.bodyFont || '"Pretendard", "Noto Sans KR", sans-serif';

  const cardsHtml = pickedSlides
    .map((slide, idx) => {
      const bgHtml = renderExportedSlideBackgroundHtml({
        background: slide.background,
        backgroundPattern: slide.backgroundPattern,
        backgroundOpacity: slide.backgroundOpacity,
        backgroundLegibilityGuard: slide.backgroundLegibilityGuard,
        backgroundImage: slide.backgroundImage,
        backgroundImageFit: slide.backgroundImageFit,
        backgroundImageOpacity: slide.backgroundImageOpacity,
        backgroundImagePosition: slide.backgroundImagePosition,
        backgroundImageBrightness: slide.backgroundImageBrightness,
        backgroundImageContrast: slide.backgroundImageContrast,
        backgroundImageBlur: slide.backgroundImageBlur,
        backgroundImageGrayscale: slide.backgroundImageGrayscale,
        backgroundImageScale: slide.backgroundImageScale,
        bgHex,
        accentHex,
        textHex,
      });
      return `
        <article class="mc-card" data-card-index="${idx}">
          ${bgHtml}
          <div class="mc-card-inner">
            <div class="mc-card-meta">
              <span>${esc(publicOg.siteName || 'Report M')}</span>
              <span class="mc-num">${String(idx + 1).padStart(2, '0')} / ${String(pickedSlides.length).padStart(2, '0')}</span>
            </div>
            ${renderMobileCardInnerHtml(slide, accentHex)}
          </div>
        </article>`;
    })
    .join('\n');

  const safeTitle = esc(publicOg.title || '현장 소식 카드');
  const safeDesc = esc(publicOg.description || '모바일에서 1분 안에 읽는 간략 소식 카드입니다.');
  const noindexMeta = config.preventSearchIndexing
    ? '<meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />'
    : '';

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  ${noindexMeta}
  <title>${safeTitle}</title>
  <meta name="description" content="${safeDesc}" />
  <meta property="og:type" content="article" />
  <meta property="og:locale" content="ko_KR" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      --bg: ${bgHex};
      --ink: ${textHex};
      --accent: ${accentHex};
      --muted: ${mutedHex};
      --line: ${hairline};
      --bar: ${barBg};
      --font-head: ${headingFont};
      --font-body: ${bodyFont};
    }
    html, body {
      margin: 0;
      padding: 0;
      height: 100%;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--font-body);
      -webkit-font-smoothing: antialiased;
      word-break: keep-all;
      overflow-wrap: break-word;
    }
    .reader-shell {
      min-height: 100dvh;
      height: 100dvh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    /* Aggregate sticky header + bottom bar stays comfortably under 15% of mobile viewport */
    .reader-top {
      flex-shrink: 0;
      height: 44px;
      padding: env(safe-area-inset-top) 16px 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border-bottom: 1px solid var(--line);
      background: var(--bar);
      backdrop-filter: blur(8px);
      z-index: 20;
    }
    .reader-brand {
      font-size: 13px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }
    .mode-switch {
      display: inline-flex;
      gap: 2px;
      padding: 2px;
      border: 1px solid var(--line);
      border-radius: 4px;
      flex-shrink: 0;
    }
    .mode-btn {
      min-width: 44px;
      height: 28px;
      padding: 0 8px;
      border: 0;
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      font-weight: 600;
      border-radius: 2px;
      cursor: pointer;
    }
    .mode-btn.active {
      background: var(--accent);
      color: #fff;
    }
    .progress-track {
      height: 2px;
      background: var(--line);
      width: 100%;
      flex-shrink: 0;
    }
    .progress-fill {
      height: 100%;
      width: ${pickedSlides.length > 0 ? Math.round((1 / pickedSlides.length) * 100) : 100}%;
      background: var(--accent);
      transition: width 180ms ease;
    }
    .deck-viewport {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }
    .deck-viewport[data-mode="swipe"] {
      display: flex;
      flex-direction: row;
      overflow-x: auto;
      overflow-y: hidden;
      scroll-snap-type: x mandatory;
      scroll-behavior: smooth;
    }
    .deck-viewport[data-mode="scroll"] {
      display: block;
      overflow-x: hidden;
      overflow-y: auto;
      max-width: 680px;
      width: 100%;
      margin: 0 auto;
    }
    .mc-card {
      position: relative;
      flex: 0 0 100%;
      width: 100%;
      min-height: 100%;
      overflow-y: auto;
      scroll-snap-align: start;
      scroll-snap-stop: always;
    }
    .deck-viewport[data-mode="scroll"] .mc-card {
      min-height: auto;
      border-bottom: 1px solid var(--line);
    }
    .mc-card-inner {
      position: relative;
      z-index: 2;
      max-width: 640px;
      margin: 0 auto;
      min-height: 100%;
      padding: 20px 22px 28px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .mc-card-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: var(--muted);
      padding-bottom: 10px;
      border-bottom: 1px solid var(--line);
    }
    .mc-stack {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 18px;
      justify-content: flex-start;
    }
    .mc-cover { justify-content: center; padding: 12px 0; }
    .mc-accent-rule { width: 40px; height: 2px; background: var(--accent); }
    .mc-hero-title { font-family: var(--font-head); font-size: clamp(28px, 7.6vw, 40px); line-height: 1.22; letter-spacing: -0.025em; margin: 0; }
    .mc-title { font-family: var(--font-head); font-size: clamp(22px, 5.8vw, 30px); line-height: 1.28; letter-spacing: -0.02em; margin: 0; }
    .mc-kicker-title { font-family: var(--font-head); font-size: 18px; font-weight: 600; color: var(--accent); margin: 0; }
    .mc-subtitle { font-size: 15px; line-height: 1.58; color: var(--muted); margin: 0; }
    .mc-p { font-size: 15.5px; line-height: 1.72; margin: 0; opacity: 0.92; }
    .mc-quote-band { padding: 24px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .mc-quote { font-family: var(--font-head); font-size: clamp(20px, 5.4vw, 26px); font-style: italic; line-height: 1.62; margin: 0; }
    .mc-quote-sm { font-family: var(--font-head); font-size: 17px; font-style: italic; color: var(--accent); line-height: 1.6; padding: 14px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); margin: 0; }
    .mc-citation { margin-top: 14px; font-size: 13px; color: var(--muted); }
    .mc-list { display: flex; flex-direction: column; gap: 12px; }
    .mc-bordered .mc-prayer-row { padding: 14px 0; border-top: 1px solid var(--line); }
    .mc-bordered .mc-prayer-row:first-child { border-top: 0; padding-top: 0; }
    .mc-row, .mc-prayer-row { display: flex; align-items: baseline; gap: 14px; }
    .mc-num { font-family: ui-monospace, monospace; font-size: 13px; font-weight: 600; color: var(--accent); font-variant-numeric: tabular-nums; flex-shrink: 0; }
    .mc-row-text { font-size: 15px; line-height: 1.6; }
    .mc-muted { color: var(--muted); }
    .mc-item-title { font-size: 16px; font-weight: 600; line-height: 1.42; }
    .mc-item-desc { font-size: 14px; color: var(--muted); line-height: 1.6; margin: 4px 0 0; }
    .mc-hero-stat { padding: 18px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .mc-stat-big { font-family: ui-monospace, monospace; font-size: clamp(38px, 10vw, 52px); font-weight: 700; color: var(--accent); font-variant-numeric: tabular-nums; line-height: 1.05; }
    .mc-stat-desc { font-size: 15px; margin-top: 8px; }
    .mc-stat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .mc-stat-num { font-family: ui-monospace, monospace; font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .mc-stat-label { font-size: 13px; color: var(--muted); margin-top: 4px; line-height: 1.45; }
    .mc-chart-list { display: flex; flex-direction: column; gap: 16px; }
    .mc-chart-meta { display: flex; justify-content: space-between; gap: 12px; font-size: 14px; margin-bottom: 6px; font-weight: 600; }
    .mc-bar { width: 100%; height: 8px; background: var(--line); border-radius: 2px; overflow: hidden; margin-top: 6px; }
    .mc-bar > div { height: 100%; border-radius: 2px; }
    .mc-media-stack { display: flex; flex-direction: column; gap: 12px; }
    .mc-figure { margin: 0; }
    .mc-figure img { width: 100%; height: auto; max-height: 360px; object-fit: cover; border-radius: 4px; display: block; }
    .mc-figure figcaption { margin-top: 6px; font-size: 12px; color: var(--muted); }
    .mc-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .mc-table { width: 100%; border-collapse: collapse; font-size: 13px; font-variant-numeric: tabular-nums; }
    .mc-table th, .mc-table td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--line); white-space: nowrap; }
    .mc-details summary { list-style: none; }
    .mc-details summary::-webkit-details-marker { display: none; }
    .mc-more-btn { margin-top: 6px; padding: 0; border: 0; background: transparent; color: var(--accent); font-size: 13.5px; font-weight: 600; cursor: pointer; min-height: 44px; display: inline-flex; align-items: center; }
    .mc-full { margin-top: 4px; padding-top: 10px; border-top: 1px solid var(--line); }
    .reader-bottom {
      flex-shrink: 0;
      height: calc(50px + env(safe-area-inset-bottom));
      padding: 0 12px env(safe-area-inset-bottom);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border-top: 1px solid var(--line);
      background: var(--bar);
      backdrop-filter: blur(8px);
      z-index: 20;
    }
    .nav-btn {
      min-width: 68px;
      min-height: 44px;
      border: 0;
      background: transparent;
      color: var(--ink);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .nav-btn:disabled { opacity: 0.3; cursor: default; }
    .nav-counter {
      font-family: ui-monospace, monospace;
      font-size: 13px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
  </style>
</head>
<body>
  <div class="reader-shell">
    <header class="reader-top">
      <div class="reader-brand">${safeTitle}</div>
      <div class="mode-switch" role="group" aria-label="열람 방식">
        <button type="button" class="mode-btn ${initialMode === 'swipe' ? 'active' : ''}" data-set-mode="swipe">카드</button>
        <button type="button" class="mode-btn ${initialMode === 'scroll' ? 'active' : ''}" data-set-mode="scroll">스크롤</button>
      </div>
    </header>
    <div class="progress-track"><div class="progress-fill" id="progress-fill"></div></div>
    <main class="deck-viewport" id="deck-viewport" data-mode="${initialMode}">
      ${cardsHtml}
    </main>
    <nav class="reader-bottom" id="reader-bottom" ${initialMode === 'scroll' ? 'hidden' : ''}>
      <button type="button" class="nav-btn" id="prev-btn">이전</button>
      <span class="nav-counter" id="nav-counter">1 / ${Math.max(1, pickedSlides.length)}</span>
      <button type="button" class="nav-btn" id="next-btn">다음</button>
    </nav>
  </div>
  <script>
    (function () {
      var viewport = document.getElementById('deck-viewport');
      var prevBtn = document.getElementById('prev-btn');
      var nextBtn = document.getElementById('next-btn');
      var counter = document.getElementById('nav-counter');
      var fill = document.getElementById('progress-fill');
      var bottomBar = document.getElementById('reader-bottom');
      var total = ${Math.max(1, pickedSlides.length)};
      var currentIdx = 0;

      function updateHud(idx) {
        currentIdx = Math.max(0, Math.min(total - 1, idx));
        counter.textContent = (currentIdx + 1) + ' / ' + total;
        fill.style.width = Math.round(((currentIdx + 1) / total) * 100) + '%';
        prevBtn.disabled = currentIdx === 0;
        nextBtn.disabled = currentIdx >= total - 1;
      }

      function goTo(idx) {
        var clamped = Math.max(0, Math.min(total - 1, idx));
        viewport.scrollTo({ left: clamped * viewport.clientWidth, behavior: 'smooth' });
        updateHud(clamped);
      }

      prevBtn.addEventListener('click', function () { goTo(currentIdx - 1); });
      nextBtn.addEventListener('click', function () { goTo(currentIdx + 1); });

      viewport.addEventListener('scroll', function () {
        if (viewport.getAttribute('data-mode') === 'swipe') {
          var w = viewport.clientWidth || 1;
          var idx = Math.round(viewport.scrollLeft / w);
          if (idx !== currentIdx) updateHud(idx);
        } else {
          var maxScroll = Math.max(1, viewport.scrollHeight - viewport.clientHeight);
          var pct = Math.min(100, Math.max(8, Math.round((viewport.scrollTop / maxScroll) * 100)));
          fill.style.width = pct + '%';
        }
      }, { passive: true });

      document.querySelectorAll('[data-set-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mode = btn.getAttribute('data-set-mode') || 'swipe';
          viewport.setAttribute('data-mode', mode);
          document.querySelectorAll('[data-set-mode]').forEach(function (b) {
            b.classList.toggle('active', b === btn);
          });
          bottomBar.hidden = mode !== 'swipe';
          if (mode === 'swipe') {
            viewport.scrollTop = 0;
            goTo(currentIdx);
          } else {
            viewport.scrollLeft = 0;
          }
        });
      });

      updateHud(0);
    })();
  </script>
</body>
</html>`;
}
