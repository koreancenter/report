import React from 'react';
import { SlideData, SlideMasterConfig, SlideTheme } from '../types';
import { resolveCanonicalLayoutId } from '../data/slideLayouts';
import { getCuratedFontSet } from '../utils/typography';
import { getMasterFontFamilyCss } from '../utils/masterUtils';
import { resolveSlideBackgroundLayers } from '../utils/slideBackgrounds';
import { parseDiagramEntries } from '../utils/slideUtils';
import { extractChartData } from '../utils/chartUtils';
import { isLightHex } from '../utils/studioTheme';
import {
  MOBILE_RATIO_SPECS,
  MobileCardRatio,
  PublicOgMetadata,
  isSafeMediaUrl,
  stripMarkdownToPlainText,
  truncateTextSmart,
} from '../utils/mobileReportEngine';

export interface MobileCardRendererProps {
  slide: SlideData;
  currentTheme: SlideTheme;
  cardIndex: number;
  totalCards: number;
  ratio: MobileCardRatio;
  masterConfig?: SlideMasterConfig;
  fontSetId?: string;
  activeAccentHex?: string;
  brandLabel?: string;
  slideFontScale?: number;
}

const isRawImageToken = (raw: string) => /^!\[[^\]]*\]\s*\([^)]+\)$/.test(raw.trim());

function parseEntryPair(entry: string): { label: string; body: string } {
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

function getCardImageList(slide: SlideData) {
  const list: Array<{ url: string; alt: string }> = [];
  if (slide.images && slide.images.length > 0) {
    for (const img of slide.images) {
      if (img.url && isSafeMediaUrl(img.url)) {
        list.push({ url: img.url, alt: img.alt || slide.title });
      }
    }
  }
  if (list.length === 0) {
    for (const line of [...slide.content, ...slide.items]) {
      const m = line.match(/!\[([^\]]*)\]\s*\(([^)]+)\)/);
      if (m?.[2] && isSafeMediaUrl(m[2])) {
        list.push({ url: m[2].trim(), alt: m[1] || slide.title });
      }
    }
  }
  return list;
}

export const MobileCardRenderer: React.FC<MobileCardRendererProps> = React.memo(({
  slide,
  currentTheme,
  cardIndex,
  totalCards,
  ratio,
  masterConfig,
  fontSetId,
  activeAccentHex,
  brandLabel = 'Report M',
  slideFontScale = 1,
}) => {
  const slideFontSizeMult =
    slide.fontSize === 'large'
      ? 1.18
      : slide.fontSize === 'xl'
      ? 1.38
      : slide.fontSize === 'xxl'
      ? 1.6
      : 1.0;
  const fs = (baseSize: number) => Math.max(14, Math.round(baseSize * slideFontSizeMult * slideFontScale));

  const dims = MOBILE_RATIO_SPECS[ratio];
  const isTall = ratio === '9:16';
  const bgHex = currentTheme.previewColors?.bg || '#FBF9F5';
  const textHex = currentTheme.previewColors?.text || '#1C1917';
  const isLight = isLightHex(bgHex);
  const accentHex = activeAccentHex || currentTheme.accentHex || currentTheme.previewColors?.accent || '#B81D24';
  const mutedColor = isLight ? 'rgba(28, 25, 23, 0.62)' : 'rgba(248, 246, 242, 0.66)';
  const hairline = isLight ? 'rgba(28, 25, 23, 0.14)' : 'rgba(248, 246, 242, 0.16)';
  const surfaceSoft = isLight ? 'rgba(28, 25, 23, 0.04)' : 'rgba(255, 255, 255, 0.06)';

  const activeFontSet = fontSetId ? getCuratedFontSet(fontSetId as any) : null;
  const masterFontCss =
    masterConfig?.globalFontFamily && masterConfig.globalFontFamily !== 'default'
      ? getMasterFontFamilyCss(masterConfig.globalFontFamily)
      : '';
  const headingFont =
    masterFontCss ||
    activeFontSet?.headingFont ||
    '"Noto Serif KR", "Pretendard", sans-serif';
  const bodyFont =
    masterFontCss ||
    activeFontSet?.bodyFont ||
    '"Pretendard", "Noto Sans KR", sans-serif';

  const bgLayers = resolveSlideBackgroundLayers({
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

  const canonical = resolveCanonicalLayoutId(slide.layoutPreset || slide.type || 'text');
  const title = stripMarkdownToPlainText(slide.title) || `소식 ${cardIndex + 1}`;
  const subtitle = stripMarkdownToPlainText(slide.subtitle || '');
  const rawParagraphs = slide.content
    .filter((l) => !isRawImageToken(l) && !l.trim().startsWith('<!--'))
    .map((l) => l.trim())
    .filter(Boolean);
  const cleanParagraphs = rawParagraphs
    .filter((l) => !l.startsWith('### ') && !l.startsWith('> '))
    .map((l) => stripMarkdownToPlainText(l))
    .filter(Boolean);
  const quoteLines = rawParagraphs
    .filter((l) => l.startsWith('> '))
    .map((l) => stripMarkdownToPlainText(l))
    .filter(Boolean);
  const cleanItems = slide.items
    .filter((it) => !isRawImageToken(it))
    .map((it) => stripMarkdownToPlainText(it))
    .filter(Boolean);
  const images = getCardImageList(slide);

  const kickerLabel =
    slide.category ||
    (canonical === 'cover'
      ? ''
      : canonical === 'scripture'
      ? '말씀'
      : canonical === 'prayer'
      ? '기도 제목'
      : canonical === 'field-report'
      ? '현장 보고'
      : canonical === 'stewardship'
      ? '재정 보고'
      : canonical === 'testimony'
      ? '간증'
      : canonical === 'partnership'
      ? '동역 안내'
      : canonical === 'stats'
      ? '핵심 지표'
      : canonical === 'chart'
      ? '데이터 요약'
      : canonical === 'timeline'
      ? '타임라인'
      : canonical === 'process'
      ? '단계 흐름'
      : canonical === 'matrix'
      ? '핵심 정리'
      : '현장 소식');

  const padX = 84;
  const padTop = isTall ? 112 : 84;
  const padBottom = isTall ? 104 : 76;

  const renderCardBody = () => {
    // 1. Cover
    if (canonical === 'cover') {
      const leadImg = images[0];
      return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 40 }}>
          <div style={{ marginTop: leadImg ? 20 : 'auto', marginBottom: leadImg ? 0 : 'auto' }}>
            <div style={{ width: 64, height: 3, backgroundColor: accentHex, marginBottom: 40 }} />
            <h1
              style={{
                fontFamily: headingFont,
                fontSize: fs(title.length > 26 ? 68 : 82),
                lineHeight: 1.18,
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: textHex,
                wordBreak: 'keep-all',
                margin: 0,
              }}
            >
              {title}
            </h1>
            {subtitle && (
              <p
                style={{
                  fontSize: fs(34),
                  lineHeight: 1.55,
                  color: mutedColor,
                  marginTop: 28,
                  wordBreak: 'keep-all',
                }}
              >
                {subtitle}
              </p>
            )}
            {cleanParagraphs.length > 0 && (
              <p
                style={{
                  fontSize: fs(28),
                  lineHeight: 1.65,
                  color: textHex,
                  opacity: 0.82,
                  marginTop: 24,
                  wordBreak: 'keep-all',
                }}
              >
                {truncateTextSmart(cleanParagraphs.join(' '), 110)}
              </p>
            )}
            {cleanItems.length > 0 && !leadImg && (
              <div style={{ marginTop: 48, borderTop: `1px solid ${hairline}`, paddingTop: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {cleanItems.slice(0, 3).map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 18, alignItems: 'baseline', fontSize: fs(28), lineHeight: 1.45 }}>
                    <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: fs(22), color: accentHex, fontVariantNumeric: 'tabular-nums' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span style={{ wordBreak: 'keep-all' }}>{truncateTextSmart(item, 56)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {leadImg && (
            <figure style={{ margin: 0 }}>
              <img
                src={leadImg.url}
                alt={leadImg.alt}
                referrerPolicy="no-referrer"
                style={{
                  width: '100%',
                  height: isTall ? 700 : 480,
                  objectFit: 'cover',
                  borderRadius: 4,
                  display: 'block',
                }}
              />
              {leadImg.alt && leadImg.alt !== title && (
                <figcaption style={{ marginTop: 14, fontSize: fs(22), color: mutedColor }}>
                  {truncateTextSmart(leadImg.alt, 60)}
                </figcaption>
              )}
            </figure>
          )}
        </div>
      );
    }

    // 2. Scripture / Quote
    if (canonical === 'scripture' || canonical === 'quote') {
      const verse = quoteLines.join(' ') || cleanParagraphs[0] || subtitle || title;
      const citationLine = rawParagraphs.find((l) => /^[—\-–]\s*/.test(l));
      const citation = citationLine ? citationLine.replace(/^[—\-–]\s*/, '').trim() : subtitle;
      const reflections = cleanItems.slice(0, isTall ? 3 : 2).map(parseEntryPair);
      return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 40 }}>
          <div>
            <h2
              style={{
                fontFamily: headingFont,
                fontSize: fs(42),
                fontWeight: 600,
                color: accentHex,
                lineHeight: 1.3,
                margin: 0,
                wordBreak: 'keep-all',
              }}
            >
              {title}
            </h2>
          </div>

          <div
            style={{
              padding: '56px 0',
              borderTop: `1px solid ${hairline}`,
              borderBottom: `1px solid ${hairline}`,
              marginTop: 'auto',
              marginBottom: 'auto',
            }}
          >
            <blockquote
              style={{
                fontFamily: headingFont,
                fontSize: fs(verse.length > 120 ? 40 : verse.length > 70 ? 48 : 56),
                lineHeight: 1.62,
                fontStyle: 'italic',
                margin: 0,
                color: textHex,
                wordBreak: 'keep-all',
              }}
            >
              “{truncateTextSmart(verse, isTall ? 220 : 165)}”
            </blockquote>
            {citation && (
              <div style={{ marginTop: 32, fontSize: fs(28), color: mutedColor, letterSpacing: '0.03em' }}>
                — {citation}
              </div>
            )}
          </div>

          {reflections.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {reflections.map((entry, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 20, alignItems: 'baseline' }}>
                  <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: fs(22), color: accentHex, fontVariantNumeric: 'tabular-nums' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div style={{ fontSize: fs(28), lineHeight: 1.55, wordBreak: 'keep-all' }}>
                    <strong style={{ fontWeight: 600 }}>{entry.label}</strong>
                    {entry.body ? <span style={{ color: mutedColor }}> · {truncateTextSmart(entry.body, 58)}</span> : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ height: 12 }} />
          )}
        </div>
      );
    }

    // 3. Prayer
    if (canonical === 'prayer') {
      const entries = parseDiagramEntries(
        slide.items.filter((it) => !isRawImageToken(it)),
        rawParagraphs
      ).slice(0, isTall ? 6 : 5);
      return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 36 }}>
          <div style={{ borderBottom: `1px solid ${hairline}`, paddingBottom: 32 }}>
            <h2 style={{ fontFamily: headingFont, fontSize: fs(64), fontWeight: 700, lineHeight: 1.2, margin: 0, wordBreak: 'keep-all' }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: fs(30), color: mutedColor, marginTop: 18, marginBottom: 0, lineHeight: 1.55, wordBreak: 'keep-all' }}>
                {subtitle}
              </p>
            )}
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {entries.map((entry, idx) => (
              <div
                key={idx}
                style={{
                  padding: entries.length >= 5 ? '26px 0' : '34px 0',
                  borderTop: idx === 0 ? 'none' : `1px solid ${hairline}`,
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 28,
                }}
              >
                <span
                  style={{
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: fs(30),
                    fontWeight: 600,
                    color: accentHex,
                    width: 48,
                    flexShrink: 0,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: fs(entries.length >= 5 ? 32 : 36), fontWeight: 600, lineHeight: 1.38, wordBreak: 'keep-all' }}>
                    {truncateTextSmart(stripMarkdownToPlainText(entry.label), 46)}
                  </div>
                  {entry.body && (
                    <p style={{ fontSize: fs(entries.length >= 5 ? 25 : 28), color: mutedColor, lineHeight: 1.58, margin: '8px 0 0', wordBreak: 'keep-all' }}>
                      {truncateTextSmart(stripMarkdownToPlainText(entry.body), 72)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 4. Stats / Stewardship
    if (canonical === 'stats' || canonical === 'stewardship') {
      const sourceItems = cleanItems.length > 0 ? cleanItems : cleanParagraphs.slice(0, 4);
      const parsed = sourceItems.slice(0, 5).map((item, idx) => {
        const pair = parseEntryPair(item);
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
      return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 36 }}>
          <div>
            <h2 style={{ fontFamily: headingFont, fontSize: fs(58), fontWeight: 700, lineHeight: 1.2, margin: 0, wordBreak: 'keep-all' }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: fs(28), color: mutedColor, marginTop: 14, marginBottom: 0, wordBreak: 'keep-all' }}>
                {subtitle}
              </p>
            )}
          </div>

          {hero && (
            <div style={{ padding: '44px 0', borderTop: `1px solid ${hairline}`, borderBottom: `1px solid ${hairline}` }}>
              <div
                style={{
                  fontFamily: 'ui-monospace, monospace',
                  fontSize: fs(96),
                  fontWeight: 700,
                  lineHeight: 1.02,
                  color: accentHex,
                  letterSpacing: '-0.03em',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {hero.metric}
              </div>
              {hero.desc && (
                <div style={{ fontSize: fs(32), marginTop: 18, lineHeight: 1.5, wordBreak: 'keep-all' }}>
                  {truncateTextSmart(hero.desc, 64)}
                </div>
              )}
              {hero.pct !== null && canonical === 'stewardship' && (
                <div style={{ marginTop: 26, width: '100%', height: 10, backgroundColor: hairline, borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ width: `${hero.pct}%`, height: '100%', backgroundColor: accentHex }} />
                </div>
              )}
            </div>
          )}

          {rest.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: canonical === 'stewardship' ? '1fr' : '1fr 1fr',
                gap: canonical === 'stewardship' ? 28 : '32px 40px',
              }}
            >
              {rest.map((st, idx) => (
                <div key={idx} style={{ borderTop: idx >= (canonical === 'stewardship' ? 1 : 2) ? `1px solid ${hairline}` : 'none', paddingTop: idx >= (canonical === 'stewardship' ? 1 : 2) ? 24 : 0 }}>
                  <div style={{ display: 'flex', justifyContent: canonical === 'stewardship' ? 'space-between' : 'flex-start', alignItems: 'baseline', gap: 16 }}>
                    <div
                      style={{
                        fontFamily: 'ui-monospace, monospace',
                        fontSize: fs(canonical === 'stewardship' ? 34 : 50),
                        fontWeight: 700,
                        color: textHex,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {st.metric}
                    </div>
                    {canonical === 'stewardship' && st.desc && (
                      <div style={{ fontSize: fs(28), color: mutedColor, textAlign: 'right' }}>{truncateTextSmart(st.desc, 36)}</div>
                    )}
                  </div>
                  {canonical !== 'stewardship' && st.desc && (
                    <div style={{ fontSize: fs(26), color: mutedColor, marginTop: 10, lineHeight: 1.45, wordBreak: 'keep-all' }}>
                      {truncateTextSmart(st.desc, 42)}
                    </div>
                  )}
                  {canonical === 'stewardship' && st.pct !== null && (
                    <div style={{ marginTop: 14, width: '100%', height: 8, backgroundColor: hairline, borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ width: `${st.pct}%`, height: '100%', backgroundColor: textHex, opacity: 0.55 }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 5. Chart
    if (canonical === 'chart') {
      const chart = slide.chart || extractChartData(slide);
      const pts = (chart?.dataPoints || []).slice(0, 6);
      const maxVal = Math.max(...pts.map((p) => Math.max(0, p.value)), 1);
      return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 36 }}>
          <div>
            <h2 style={{ fontFamily: headingFont, fontSize: fs(56), fontWeight: 700, lineHeight: 1.2, margin: 0, wordBreak: 'keep-all' }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: fs(28), color: mutedColor, marginTop: 14, marginBottom: 0 }}>{subtitle}</p>
            )}
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30 }}>
            {pts.map((pt, idx) => {
              const pct = Math.max(6, Math.min(100, (Math.max(0, pt.value) / maxVal) * 100));
              const valLabel = pt.formattedValue || `${pt.value}${pt.unit || chart?.unit || ''}`;
              return (
                <div key={idx}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12, gap: 20 }}>
                    <span style={{ fontSize: fs(30), fontWeight: 600, wordBreak: 'keep-all' }}>{pt.label}</span>
                    <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: fs(30), fontWeight: 700, color: idx === 0 ? accentHex : textHex, fontVariantNumeric: 'tabular-nums' }}>
                      {valLabel}
                    </span>
                  </div>
                  <div style={{ width: '100%', height: 22, backgroundColor: surfaceSoft, borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', backgroundColor: idx === 0 ? accentHex : textHex, opacity: idx === 0 ? 1 : Math.max(0.3, 0.78 - idx * 0.1) }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 6. Testimony
    if (canonical === 'testimony') {
      const leadImg = images[0];
      const pullQuote = quoteLines[0] || cleanParagraphs[0] || '';
      const restProse = quoteLines.length > 0 ? cleanParagraphs.slice(0, 2) : cleanParagraphs.slice(1, 3);
      return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 34 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            {leadImg ? (
              <img
                src={leadImg.url}
                alt={leadImg.alt}
                referrerPolicy="no-referrer"
                style={{ width: 136, height: 136, borderRadius: 4, objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <div
                style={{
                  width: 112,
                  height: 112,
                  borderRadius: 4,
                  border: `1px solid ${hairline}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 42,
                  fontFamily: headingFont,
                  color: accentHex,
                  flexShrink: 0,
                }}
              >
                {(subtitle || title).slice(0, 1)}
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontFamily: headingFont, fontSize: fs(48), fontWeight: 700, lineHeight: 1.24, margin: 0, wordBreak: 'keep-all' }}>
                {title}
              </h2>
              {subtitle && <div style={{ fontSize: fs(26), color: mutedColor, marginTop: 10 }}>{subtitle}</div>}
            </div>
          </div>

          {pullQuote && (
            <blockquote
              style={{
                fontFamily: headingFont,
                fontSize: fs(pullQuote.length > 90 ? 38 : 44),
                fontStyle: 'italic',
                lineHeight: 1.58,
                color: accentHex,
                padding: '38px 0',
                borderTop: `1px solid ${hairline}`,
                borderBottom: `1px solid ${hairline}`,
                margin: 0,
                wordBreak: 'keep-all',
              }}
            >
              “{truncateTextSmart(pullQuote, isTall ? 170 : 120)}”
            </blockquote>
          )}

          {restProse.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {restProse.map((p, idx) => (
                <p key={idx} style={{ fontSize: fs(29), lineHeight: 1.66, margin: 0, opacity: 0.88, wordBreak: 'keep-all' }}>
                  {truncateTextSmart(p, isTall ? 150 : 100)}
                </p>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 7. Gallery / Lookbook
    if ((canonical === 'gallery' || canonical === 'lookbook') && images.length > 0) {
      const lead = images[0];
      const others = images.slice(1, 3);
      return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 28 }}>
          <div>
            <h2 style={{ fontFamily: headingFont, fontSize: fs(52), fontWeight: 700, lineHeight: 1.22, margin: 0, wordBreak: 'keep-all' }}>
              {title}
            </h2>
            {subtitle && <p style={{ fontSize: fs(26), color: mutedColor, marginTop: 12, marginBottom: 0 }}>{subtitle}</p>}
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18, justifyContent: 'center' }}>
            <img
              src={lead.url}
              alt={lead.alt}
              referrerPolicy="no-referrer"
              style={{
                width: '100%',
                height: others.length > 0 ? (isTall ? 720 : 450) : isTall ? 1050 : 680,
                objectFit: 'cover',
                borderRadius: 4,
              }}
            />
            {others.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: others.length === 1 ? '1fr' : '1fr 1fr', gap: 18 }}>
                {others.map((img, idx) => (
                  <img
                    key={idx}
                    src={img.url}
                    alt={img.alt}
                    referrerPolicy="no-referrer"
                    style={{
                      width: '100%',
                      height: isTall ? 380 : 250,
                      objectFit: 'cover',
                      borderRadius: 4,
                    }}
                  />
                ))}
              </div>
            )}
            {images.length > 3 && (
              <div style={{ fontSize: fs(24), color: mutedColor, textAlign: 'right' }}>
                외 현장 사진 {images.length - 3}장 (웹 링크에서 전체 확인)
              </div>
            )}
          </div>
        </div>
      );
    }

    // 8. Timeline / Process / Matrix
    if (canonical === 'timeline' || canonical === 'process' || canonical === 'matrix') {
      const entries = parseDiagramEntries(
        slide.items.filter((it) => !isRawImageToken(it)),
        rawParagraphs,
        canonical === 'matrix' ? 4 : isTall ? 5 : 4
      );
      return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 36 }}>
          <div style={{ borderBottom: `1px solid ${hairline}`, paddingBottom: 28 }}>
            <h2 style={{ fontFamily: headingFont, fontSize: fs(56), fontWeight: 700, lineHeight: 1.2, margin: 0, wordBreak: 'keep-all' }}>
              {title}
            </h2>
            {subtitle && <p style={{ fontSize: fs(28), color: mutedColor, marginTop: 14, marginBottom: 0 }}>{subtitle}</p>}
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 28 }}>
            {entries.map((entry, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 28,
                  paddingTop: idx > 0 ? 24 : 0,
                  borderTop: idx > 0 ? `1px solid ${hairline}` : 'none',
                }}
              >
                <div
                  style={{
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: fs(24),
                    fontWeight: 700,
                    color: accentHex,
                    width: canonical === 'timeline' ? 140 : 64,
                    flexShrink: 0,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {canonical === 'timeline' && entry.body
                    ? truncateTextSmart(stripMarkdownToPlainText(entry.label), 12)
                    : String(idx + 1).padStart(2, '0')}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: fs(33), fontWeight: 600, lineHeight: 1.35, wordBreak: 'keep-all' }}>
                    {canonical === 'timeline' && entry.body
                      ? truncateTextSmart(stripMarkdownToPlainText(entry.body), 58)
                      : truncateTextSmart(stripMarkdownToPlainText(entry.label), 44)}
                  </div>
                  {canonical !== 'timeline' && entry.body && (
                    <p style={{ fontSize: fs(26), color: mutedColor, margin: '8px 0 0', lineHeight: 1.56, wordBreak: 'keep-all' }}>
                      {truncateTextSmart(stripMarkdownToPlainText(entry.body), 70)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 9. Default / Field Report / Split / List / Text / Content Focus / Partnership
    const leadImg = images[0];
    const hasTable = Boolean(slide.table && slide.table.headers.length > 0);
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 30 }}>
        <div>
          <h2
            style={{
              fontFamily: headingFont,
              fontSize: fs(title.length > 26 ? 50 : 58),
              fontWeight: 700,
              lineHeight: 1.22,
              margin: 0,
              letterSpacing: '-0.025em',
              wordBreak: 'keep-all',
            }}
          >
            {title}
          </h2>
          {subtitle && (
            <p style={{ fontSize: fs(28), color: mutedColor, marginTop: 14, marginBottom: 0, lineHeight: 1.52, wordBreak: 'keep-all' }}>
              {subtitle}
            </p>
          )}
        </div>

        {leadImg && (
          <img
            src={leadImg.url}
            alt={leadImg.alt}
            referrerPolicy="no-referrer"
            style={{
              width: '100%',
              height: isTall ? 560 : 380,
              objectFit: 'cover',
              borderRadius: 4,
              flexShrink: 0,
            }}
          />
        )}

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: leadImg ? 'flex-start' : 'center', gap: 24 }}>
          {cleanParagraphs.slice(0, isTall ? 3 : 2).map((p, idx) => (
            <p
              key={idx}
              style={{
                fontSize: fs(leadImg ? 29 : 33),
                lineHeight: 1.66,
                margin: 0,
                opacity: 0.9,
                wordBreak: 'keep-all',
              }}
            >
              {truncateTextSmart(p, leadImg ? (isTall ? 155 : 105) : isTall ? 210 : 145)}
            </p>
          ))}

          {quoteLines[0] && (
            <blockquote
              style={{
                fontFamily: headingFont,
                fontSize: fs(32),
                fontStyle: 'italic',
                color: accentHex,
                padding: '22px 0',
                borderTop: `1px solid ${hairline}`,
                borderBottom: `1px solid ${hairline}`,
                margin: 0,
                lineHeight: 1.55,
                wordBreak: 'keep-all',
              }}
            >
              “{truncateTextSmart(quoteLines[0], 100)}”
            </blockquote>
          )}

          {cleanItems.length > 0 && (
            <div style={{ borderTop: cleanParagraphs.length > 0 ? `1px solid ${hairline}` : 'none', paddingTop: cleanParagraphs.length > 0 ? 22 : 0, display: 'flex', flexDirection: 'column', gap: 18 }}>
              {cleanItems.slice(0, leadImg ? (isTall ? 4 : 3) : isTall ? 6 : 5).map((item, idx) => {
                const pair = parseEntryPair(item);
                return (
                  <div key={idx} style={{ display: 'flex', alignItems: 'baseline', gap: 22 }}>
                    <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: fs(22), color: accentHex, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div style={{ fontSize: fs(leadImg ? 27 : 31), lineHeight: 1.52, wordBreak: 'keep-all' }}>
                      {pair.body ? (
                        <>
                          <strong style={{ fontWeight: 600 }}>{pair.label}</strong>
                          <span style={{ color: mutedColor }}> · {truncateTextSmart(pair.body, 56)}</span>
                        </>
                      ) : (
                        truncateTextSmart(pair.label, 68)
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {hasTable && slide.table && (
            <div style={{ borderTop: `1px solid ${hairline}`, display: 'flex', flexDirection: 'column' }}>
              {slide.table.rows.slice(0, 4).map((row, rIdx) => (
                <div
                  key={rIdx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: 20,
                    padding: '16px 0',
                    borderBottom: `1px solid ${hairline}`,
                    fontSize: fs(26),
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{row[0]}</span>
                  <span style={{ color: mutedColor, textAlign: 'right' }}>{row.slice(1).join(' · ')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        position: 'relative',
        width: `${dims.width}px`,
        height: `${dims.height}px`,
        backgroundColor: bgHex,
        color: textHex,
        fontFamily: bodyFont,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: `${padTop}px ${padX}px ${padBottom}px`,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {/* Background image + preset layers */}
      {bgLayers.imageStyle && (
        <div
          aria-hidden="true"
          style={{ position: 'absolute', pointerEvents: 'none', zIndex: 0, ...bgLayers.imageStyle }}
        />
      )}
      {bgLayers.gradientStyle && (
        <div
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0, ...bgLayers.gradientStyle }}
        />
      )}
      {bgLayers.patternStyle && (
        <div
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0, ...bgLayers.patternStyle }}
        />
      )}
      {bgLayers.scrimStyle && (
        <div
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1, ...bgLayers.scrimStyle }}
        />
      )}

      {/* Quiet Editorial Top Meta */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 24,
          borderBottom: `1px solid ${hairline}`,
          marginBottom: 42,
          flexShrink: 0,
        }}
      >
        <div style={{ fontSize: 24, fontWeight: 600, letterSpacing: '0.02em', color: mutedColor }}>
          {brandLabel}
          {kickerLabel ? (
            <>
              <span style={{ margin: '0 14px', opacity: 0.4 }}>·</span>
              <span style={{ color: accentHex }}>{kickerLabel}</span>
            </>
          ) : null}
        </div>
        <div
          style={{
            fontFamily: 'ui-monospace, monospace',
            fontSize: 24,
            fontWeight: 500,
            color: mutedColor,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {String(cardIndex + 1).padStart(2, '0')} / {String(totalCards).padStart(2, '0')}
        </div>
      </div>

      {/* Main Content */}
      <div style={{ position: 'relative', zIndex: 2, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {renderCardBody()}
      </div>

      {/* Minimal Bottom Progress Hairline */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          marginTop: 40,
          paddingTop: 22,
          borderTop: `1px solid ${hairline}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          flexShrink: 0,
        }}
      >
        <div style={{ flex: 1, height: 4, backgroundColor: hairline, borderRadius: 2, overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.round(((cardIndex + 1) / Math.max(1, totalCards)) * 100)}%`,
              height: '100%',
              backgroundColor: accentHex,
            }}
          />
        </div>
        <div style={{ fontSize: 20, color: mutedColor, whiteSpace: 'nowrap' }}>
          {masterConfig?.footerText || 'kwavemission.org'}
        </div>
      </div>
    </div>
  );
});

export interface OgThumbnailCardProps {
  publicOg: PublicOgMetadata;
  currentTheme: SlideTheme;
  activeAccentHex?: string;
  fontSetId?: string;
  totalCards: number;
  isPinProtected: boolean;
}

/**
 * 1200x630 KakaoTalk Link Preview (OG) Thumbnail — strictly uses PUBLIC metadata only.
 */
export const OgThumbnailCard: React.FC<OgThumbnailCardProps> = React.memo(({
  publicOg,
  currentTheme,
  activeAccentHex,
  fontSetId,
  totalCards,
  isPinProtected,
}) => {
  const bgHex = currentTheme.previewColors?.bg || '#FBF9F5';
  const textHex = currentTheme.previewColors?.text || '#1C1917';
  const isLight = isLightHex(bgHex);
  const accentHex = activeAccentHex || currentTheme.accentHex || currentTheme.previewColors?.accent || '#B81D24';
  const mutedColor = isLight ? 'rgba(28, 25, 23, 0.6)' : 'rgba(248, 246, 242, 0.65)';
  const hairline = isLight ? 'rgba(28, 25, 23, 0.14)' : 'rgba(248, 246, 242, 0.16)';
  const activeFontSet = fontSetId ? getCuratedFontSet(fontSetId as any) : null;
  const headingFont = activeFontSet?.headingFont || '"Noto Serif KR", "Pretendard", sans-serif';
  const bodyFont = activeFontSet?.bodyFont || '"Pretendard", "Noto Sans KR", sans-serif';

  return (
    <div
      style={{
        width: '1200px',
        height: '630px',
        backgroundColor: bgHex,
        color: textHex,
        fontFamily: bodyFont,
        padding: '68px 80px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          right: -120,
          top: -120,
          width: 420,
          height: 420,
          borderRadius: '50%',
          background: accentHex,
          opacity: isLight ? 0.08 : 0.14,
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 24, color: mutedColor, borderBottom: `1px solid ${hairline}`, paddingBottom: 24, position: 'relative', zIndex: 2 }}>
        <span style={{ fontWeight: 600 }}>
          {publicOg.siteName || 'Report M'}
          <span style={{ margin: '0 14px', opacity: 0.4 }}>·</span>
          <span style={{ color: accentHex }}>모바일 소식 카드</span>
        </span>
        <span style={{ fontFamily: 'ui-monospace, monospace', fontVariantNumeric: 'tabular-nums' }}>
          {totalCards}장 · {isPinProtected ? 'PIN 보호' : '열람 가능'}
        </span>
      </div>

      <div style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ width: 64, height: 4, backgroundColor: accentHex, marginBottom: 32 }} />
        <h1
          style={{
            fontFamily: headingFont,
            fontSize: publicOg.title.length > 26 ? 56 : 66,
            fontWeight: 700,
            lineHeight: 1.2,
            letterSpacing: '-0.03em',
            margin: 0,
            wordBreak: 'keep-all',
          }}
        >
          {truncateTextSmart(publicOg.title || '현장 소식 브리핑', 46)}
        </h1>
        {publicOg.description && (
          <p style={{ fontSize: 30, lineHeight: 1.5, color: mutedColor, marginTop: 26, marginBottom: 0, wordBreak: 'keep-all', maxWidth: 960 }}>
            {truncateTextSmart(publicOg.description, 88)}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 22, color: mutedColor, borderTop: `1px solid ${hairline}`, paddingTop: 22, position: 'relative', zIndex: 2 }}>
        <span>짧고 자주 나누는 현장 브리핑</span>
        <span>kwavemission.org</span>
      </div>
    </div>
  );
});
