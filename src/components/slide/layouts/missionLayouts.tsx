import React from 'react';
import { parseDiagramEntries } from '../../../utils/slideUtils';
import { parseMarkdownImageToken, renderContentWithLinks } from '../slideTextEditingUtils';
import { SlideImageView } from '../SlideRendererImageView';
import { SlideLayoutRenderContext } from './layoutTypes';

function isImageOnlyLine(raw: string): boolean {
  return Boolean(parseMarkdownImageToken(raw.trim()));
}

/**
 * Extracts a percentage (0–100) from a stewardship entry such as
 * "교육 · 장학 지원 : 45% · ₩21,600,000" or falls back to null.
 */
export function parseStewardshipAllocation(entry: string): {
  label: string;
  detail: string;
  percent: number | null;
} {
  const colonIdx = entry.indexOf(':');
  const dashIdx = entry.indexOf('—');
  let label = entry.trim();
  let detail = '';

  if (colonIdx > 0 && (dashIdx === -1 || colonIdx < dashIdx)) {
    label = entry.slice(0, colonIdx).trim();
    detail = entry.slice(colonIdx + 1).trim();
  } else if (dashIdx > 0) {
    label = entry.slice(0, dashIdx).trim();
    detail = entry.slice(dashIdx + 1).trim();
  }

  const pctMatch = (detail || entry).match(/(\d+(?:\.\d+)?)\s*%/);
  const percent = pctMatch ? Math.max(0, Math.min(100, parseFloat(pctMatch[1]))) : null;

  return { label, detail, percent };
}

export function renderMissionLayout(ctx: SlideLayoutRenderContext): React.ReactNode | null {
  const {
    slide,
    currentTheme,
    alignClass,
    slideAlign,
    headingFontFamily,
    bodyFontFamily,
    accentColor,
    showBadge,
    hasIcon,
    getFontSize,
    renderBadge,
    renderEditorialTable,
    wrapEditable,
    onNavigateToSlide,
  } = ctx;

  const fmt = (text: string) => renderContentWithLinks(text, currentTheme, onNavigateToSlide);

  const isCentered = slideAlign === 'center';
  const nonImgContent = slide.content.filter((c) => !isImageOnlyLine(c));
  const nonImgItems = slide.items.filter((it) => !isImageOnlyLine(it));
  const primaryImage = slide.images && slide.images.length > 0 ? slide.images[0] : null;

  // ===========================================================================
  // 1. Scripture Focus (말씀 · 본문 강해)
  // ===========================================================================
  if (slide.type === 'scripture' || slide.layoutPreset === 'scripture') {
    const quoteLines = nonImgContent.filter((l) => l.trim().startsWith('> '));
    const proseLines = nonImgContent.filter(
      (l) => !l.trim().startsWith('> ') && !l.trim().startsWith('### ') && !/^[—\-–]\s*/.test(l.trim())
    );
    const citationLine = nonImgContent.find((l) => /^[—\-–]\s*/.test(l.trim()));

    const verseText =
      quoteLines.length > 0
        ? quoteLines.map((q) => q.replace(/^>\s*/, '').replace(/^["'“”]+|["'“”]+$/g, '')).join(' ')
        : proseLines[0] || slide.subtitle || slide.title;

    const verseCitation = citationLine
      ? citationLine.replace(/^[—\-–]\s*/, '').trim()
      : slide.subtitle || '';

    const reflectionEntries = parseDiagramEntries(nonImgItems, []);
    const verseRawSource = quoteLines[0] || proseLines[0] || slide.title;
    const isVerseLong = verseText.length > 120;

    return (
      <div
        className={`w-full h-full flex flex-col justify-between ${
          isCentered ? 'items-center text-center' : alignClass
        }`}
      >
        {/* Quiet top editorial header */}
        <div className={`w-full flex flex-col ${isCentered ? 'items-center' : 'items-start'}`}>
          {(showBadge || hasIcon) && renderBadge()}
          <div className={`flex flex-wrap items-baseline gap-x-5 gap-y-1 ${isCentered ? 'justify-center' : ''}`}>
            {wrapEditable(
              slide.title,
              <h2
                className="font-semibold tracking-[0.02em] leading-tight"
                style={{
                  fontFamily: headingFontFamily,
                  fontSize: getFontSize(34, 'title'),
                  color: accentColor,
                }}
              >
                {fmt(slide.title)}
              </h2>,
              { fieldHint: 'title', scaleKey: 'title' }
            )}
            {slide.subtitle && (
              <>
                <span className="opacity-25 text-[24px]" aria-hidden="true">
                  ·
                </span>
                {wrapEditable(
                  slide.subtitle,
                  <p
                    className="opacity-65 tracking-[0.04em]"
                    style={{
                      fontFamily: bodyFontFamily,
                      fontSize: getFontSize(26, 'subtitle'),
                    }}
                  >
                    {fmt(slide.subtitle)}
                  </p>,
                  { fieldHint: 'subtitle', scaleKey: 'subtitle' }
                )}
              </>
            )}
          </div>
        </div>

        {/* Centerpiece Scripture Passage framed by delicate top/bottom hairlines */}
        <div className={`w-full max-w-[1440px] my-auto py-12 border-t border-b border-current/15 ${isCentered ? 'mx-auto text-center' : 'text-left'}`}>
          {wrapEditable(
            verseRawSource,
            <blockquote
              className="leading-[1.68] font-normal italic break-keep"
              style={{
                fontFamily: headingFontFamily,
                fontSize: getFontSize(isVerseLong ? 44 : 54, 'quote:0'),
                textWrap: 'balance',
              }}
            >
              “{fmt(verseText)}”
            </blockquote>,
            { fieldHint: quoteLines.length > 0 ? 'content' : 'title', scaleKey: 'quote:0' }
          )}
          {verseCitation && (
            <div
              className="mt-8 font-medium tracking-[0.08em] opacity-65"
              style={{
                fontFamily: bodyFontFamily,
                fontSize: getFontSize(22, 'subtitle'),
              }}
            >
              {citationLine ? wrapEditable(
                citationLine,
                <span>— {fmt(verseCitation)}</span>,
                { fieldHint: 'content', scaleKey: 'citation' }
              ) : (
                <span>— {fmt(verseCitation)}</span>
              )}
            </div>
          )}
        </div>

        {/* Optional quiet application strip below scripture */}
        {reflectionEntries.length > 0 ? (
          <div
            className={`w-full grid gap-10 pt-2 ${
              reflectionEntries.length >= 3
                ? 'grid-cols-3'
                : reflectionEntries.length === 2
                ? 'grid-cols-2'
                : 'grid-cols-1'
            } ${isCentered ? 'text-center' : 'text-left'}`}
          >
            {reflectionEntries.slice(0, 3).map((entry, idx) => (
              <div key={idx} className="space-y-2">
                <div
                  className="text-sm font-mono tabular-nums tracking-[0.14em] opacity-40"
                  style={{ fontSize: getFontSize(16) }}
                >
                  {String(idx + 1).padStart(2, '0')}
                </div>
                {wrapEditable(
                  nonImgItems[idx] || entry.label,
                  <div className="space-y-1.5">
                    <div
                      className="font-semibold tracking-[-0.01em] leading-snug break-keep"
                      style={{
                        fontFamily: headingFontFamily,
                        fontSize: getFontSize(24, `item:${idx}`),
                        color: accentColor,
                      }}
                    >
                      {fmt(entry.label)}
                    </div>
                    {entry.body && (
                      <p
                        className="opacity-80 leading-[1.6] break-keep"
                        style={{
                          fontFamily: bodyFontFamily,
                          fontSize: getFontSize(21, `item:${idx}`),
                        }}
                      >
                        {fmt(entry.body)}
                      </p>
                    )}
                  </div>,
                  { fieldHint: 'item', scaleKey: `item:${idx}` }
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="h-4" />
        )}
      </div>
    );
  }

  // ===========================================================================
  // 2. Prayer Requests (중보기도 제목)
  // ===========================================================================
  if (slide.type === 'prayer' || slide.layoutPreset === 'prayer') {
    const entries = parseDiagramEntries(nonImgItems, nonImgContent);
    const quoteLine = nonImgContent.find((l) => l.trim().startsWith('> '));
    const displayEntries = entries.slice(0, 6);
    const isDense = displayEntries.length >= 5;

    return (
      <div className="w-full h-full grid grid-cols-12 gap-16 items-stretch text-left">
        {/* Left Anchor Column */}
        <div className="col-span-4 flex flex-col justify-between pr-6 border-r border-current/12">
          <div>
            {(showBadge || hasIcon) && renderBadge()}
            {wrapEditable(
              slide.title,
              <h2
                className="font-semibold tracking-[-0.025em] leading-[1.2] break-keep"
                style={{
                  fontFamily: headingFontFamily,
                  fontSize: getFontSize(56, 'title'),
                  textWrap: 'balance',
                }}
              >
                {fmt(slide.title)}
              </h2>,
              { fieldHint: 'title', scaleKey: 'title' }
            )}
            {slide.subtitle &&
              wrapEditable(
                slide.subtitle,
                <p
                  className="mt-6 opacity-65 leading-[1.65] break-keep"
                  style={{
                    fontFamily: bodyFontFamily,
                    fontSize: getFontSize(25, 'subtitle'),
                  }}
                >
                  {fmt(slide.subtitle)}
                </p>,
                { fieldHint: 'subtitle', scaleKey: 'subtitle' }
              )}
          </div>

          <div className="space-y-6 pt-8">
            {quoteLine &&
              wrapEditable(
                quoteLine,
                <p
                  className="italic opacity-75 leading-[1.65] pt-6 border-t border-current/15 break-keep"
                  style={{
                    fontFamily: headingFontFamily,
                    fontSize: getFontSize(23, 'quote:0'),
                  }}
                >
                  {fmt(quoteLine.replace(/^>\s*/, ''))}
                </p>,
                { fieldHint: 'content', scaleKey: 'quote:0' }
              )}
            <div
              className="font-mono tabular-nums tracking-[0.14em] opacity-45"
              style={{ fontSize: getFontSize(17) }}
            >
              {String(displayEntries.length).padStart(2, '0')} 기도 제목
            </div>
          </div>
        </div>

        {/* Right Numbered Prayer Ledger */}
        <div className="col-span-8 flex flex-col justify-center divide-y divide-current/12">
          {displayEntries.map((entry, idx) => (
            <div
              key={idx}
              className={`${isDense ? 'py-5' : 'py-7'} flex items-baseline gap-8 first:pt-0 last:pb-0`}
            >
              <span
                className="font-mono tabular-nums font-medium shrink-0 w-10"
                style={{
                  fontSize: getFontSize(22),
                  color: accentColor,
                }}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>
              {wrapEditable(
                nonImgItems[idx] || entry.raw || entry.label,
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div
                    className="font-semibold tracking-[-0.015em] leading-snug break-keep"
                    style={{
                      fontFamily: headingFontFamily,
                      fontSize: getFontSize(isDense ? 27 : 31, `item:${idx}`),
                    }}
                  >
                    {fmt(entry.label)}
                  </div>
                  {entry.body && (
                    <p
                      className="opacity-80 leading-[1.65] break-keep"
                      style={{
                        fontFamily: bodyFontFamily,
                        fontSize: getFontSize(isDense ? 22 : 25, `item:${idx}`),
                      }}
                    >
                      {fmt(entry.body)}
                    </p>
                  )}
                </div>,
                { fieldHint: nonImgItems[idx] ? 'item' : 'content', scaleKey: `item:${idx}` }
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // 3. Field Report (현장 사역 보고)
  // ===========================================================================
  if (slide.type === 'field-report' || slide.layoutPreset === 'field-report') {
    const proseLines = nonImgContent.filter(
      (l) => !l.trim().startsWith('### ') && !l.trim().startsWith('> ')
    );
    const metaSegments = slide.subtitle
      ? slide.subtitle.split(/\s*[·|]\s*/).map((s) => s.trim()).filter(Boolean)
      : [];
    const entries = parseDiagramEntries(nonImgItems, []);
    const flipMedia = slideAlign === 'right';

    return (
      <div className="w-full h-full flex flex-col justify-between gap-10 text-left">
        {/* Institutional Header + Accession Metadata Strip */}
        <div className="border-b border-current/15 pb-7 space-y-4">
          {(showBadge || hasIcon) && renderBadge()}
          <div className="flex flex-wrap items-end justify-between gap-6">
            {wrapEditable(
              slide.title,
              <h2
                className="font-semibold tracking-[-0.025em] leading-[1.16] break-keep"
                style={{
                  fontFamily: headingFontFamily,
                  fontSize: getFontSize(58, 'title'),
                  textWrap: 'balance',
                }}
              >
                {fmt(slide.title)}
              </h2>,
              { fieldHint: 'title', scaleKey: 'title' }
            )}
          </div>
          {metaSegments.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-4 gap-y-1 opacity-65 font-normal tracking-[0.02em]"
              style={{
                fontFamily: bodyFontFamily,
                fontSize: getFontSize(22, 'subtitle'),
              }}
            >
              {metaSegments.map((seg, i) => (
                <React.Fragment key={i}>
                  {i > 0 && (
                    <span className="opacity-35" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <span>{fmt(seg)}</span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* Body Grid: Documentary Visual + Narrative & Key Findings */}
        <div className="flex-1 min-h-0 grid grid-cols-12 gap-14 items-stretch">
          {primaryImage && (
            <div className={`col-span-6 min-h-0 flex flex-col justify-center ${flipMedia ? 'order-2' : 'order-1'}`}>
              <SlideImageView
                image={primaryImage}
                currentTheme={currentTheme}
                maxHeight="max-h-[580px]"
                imageClassName="aspect-[16/10] w-full h-full object-cover rounded-[2px]"
                showCaption={true}
              />
            </div>
          )}

          <div
            className={`${
              primaryImage ? 'col-span-6' : 'col-span-12 grid grid-cols-12 gap-14'
            } flex flex-col justify-between ${flipMedia ? 'order-1' : 'order-2'}`}
          >
            {proseLines.length > 0 && (
              <div className={`${primaryImage ? 'space-y-4' : 'col-span-6 space-y-5'}`}>
                {proseLines.map((p, idx) => (
                  <React.Fragment key={idx}>
                    {wrapEditable(
                      p,
                      <p
                        className="opacity-88 leading-[1.74] break-keep"
                        style={{
                          fontFamily: bodyFontFamily,
                          fontSize: getFontSize(primaryImage ? 25 : 28, `content:${idx}`),
                        }}
                      >
                        {fmt(p)}
                      </p>,
                      { fieldHint: 'content', scaleKey: `content:${idx}` }
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}

            {entries.length > 0 && (
              <div
                className={`${
                  primaryImage
                    ? 'mt-6 pt-6 border-t border-current/15 space-y-4'
                    : 'col-span-6 border-t border-current/15 pt-6 space-y-5'
                }`}
              >
                {entries.slice(0, 5).map((entry, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-4 items-baseline">
                    <div
                      className="col-span-4 font-semibold leading-snug break-keep"
                      style={{
                        fontFamily: headingFontFamily,
                        fontSize: getFontSize(22, `item:${idx}`),
                        color: accentColor,
                      }}
                    >
                      {fmt(entry.label)}
                    </div>
                    {wrapEditable(
                      nonImgItems[idx] || entry.label,
                      <div
                        className="col-span-8 opacity-85 leading-[1.6] break-keep"
                        style={{
                          fontFamily: bodyFontFamily,
                          fontSize: getFontSize(22, `item:${idx}`),
                        }}
                      >
                        {fmt(entry.body || entry.label)}
                      </div>,
                      { fieldHint: 'item', scaleKey: `item:${idx}` }
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // 4. Financial Stewardship (재정 · 후원 보고)
  // ===========================================================================
  if (slide.type === 'stewardship' || slide.layoutPreset === 'stewardship') {
    const allocations = nonImgItems.map((it) => parseStewardshipAllocation(it));
    const hasTable = Boolean(slide.table && slide.table.headers.length > 0);
    const totalLineMatch = (slide.subtitle || '').match(/(?:₩|\$|USD\s*|KRW\s*)[\d,]+(?:\.\d+)?(?:억|만|천)?/);
    const totalHighlight = totalLineMatch ? totalLineMatch[0] : null;
    const proseLines = nonImgContent.filter(
      (l) => !l.trim().startsWith('### ') && !l.trim().startsWith('> ')
    );

    return (
      <div className="w-full h-full flex flex-col justify-between gap-10 text-left">
        {/* Header Row with Optional Total Highlight */}
        <div className="flex items-end justify-between gap-12 border-b border-current/15 pb-7">
          <div className="min-w-0 flex-1">
            {(showBadge || hasIcon) && renderBadge()}
            {wrapEditable(
              slide.title,
              <h2
                className="font-semibold tracking-[-0.025em] leading-[1.16] break-keep"
                style={{
                  fontFamily: headingFontFamily,
                  fontSize: getFontSize(58, 'title'),
                  textWrap: 'balance',
                }}
              >
                {fmt(slide.title)}
              </h2>,
              { fieldHint: 'title', scaleKey: 'title' }
            )}
            {slide.subtitle &&
              wrapEditable(
                slide.subtitle,
                <p
                  className="mt-3 opacity-65 leading-[1.55] break-keep"
                  style={{
                    fontFamily: bodyFontFamily,
                    fontSize: getFontSize(25, 'subtitle'),
                  }}
                >
                  {fmt(slide.subtitle)}
                </p>,
                { fieldHint: 'subtitle', scaleKey: 'subtitle' }
              )}
          </div>

          {totalHighlight && (
            <div className="text-right shrink-0">
              <div
                className="opacity-50 tracking-[0.08em] mb-1"
                style={{
                  fontFamily: bodyFontFamily,
                  fontSize: getFontSize(17),
                }}
              >
                총 집행 기준액
              </div>
              <div
                className="font-semibold font-mono tabular-nums tracking-[-0.03em] leading-none"
                style={{
                  fontSize: getFontSize(46),
                  color: accentColor,
                }}
              >
                {totalHighlight}
              </div>
            </div>
          )}
        </div>

        {/* Main Stewardship Grid */}
        <div className={`flex-1 min-h-0 grid gap-14 items-start ${hasTable ? 'grid-cols-12' : 'grid-cols-1'}`}>
          {/* Allocation Hairline Bars */}
          <div className={`${hasTable ? 'col-span-5' : 'w-full max-w-[1320px]'} flex flex-col gap-7 pt-2`}>
            {allocations.map((alloc, idx) => (
              <div key={idx} className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-4">
                  {wrapEditable(
                    nonImgItems[idx],
                    <span
                      className="font-semibold leading-snug break-keep"
                      style={{
                        fontFamily: headingFontFamily,
                        fontSize: getFontSize(25, `item:${idx}`),
                      }}
                    >
                      {fmt(alloc.label)}
                    </span>,
                    { fieldHint: 'item', scaleKey: `item:${idx}` }
                  )}
                  <span
                    className="font-mono tabular-nums opacity-80 shrink-0"
                    style={{
                      fontSize: getFontSize(21),
                      color: idx === 0 ? accentColor : undefined,
                    }}
                  >
                    {alloc.detail}
                  </span>
                </div>
                {alloc.percent !== null && (
                  <div className="w-full h-[6px] bg-current/10 overflow-hidden rounded-[1px]">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${alloc.percent}%`,
                        backgroundColor: idx === 0 ? accentColor : 'currentColor',
                        opacity: idx === 0 ? 1 : Math.max(0.28, 0.72 - idx * 0.14),
                      }}
                    />
                  </div>
                )}
              </div>
            ))}

            {proseLines.length > 0 && (
              <div className="pt-4 border-t border-current/12 space-y-2">
                {proseLines.map((p, idx) => (
                  <p
                    key={idx}
                    className="opacity-72 leading-[1.65] break-keep"
                    style={{
                      fontFamily: bodyFontFamily,
                      fontSize: getFontSize(21, `content:${idx}`),
                    }}
                  >
                    {fmt(p)}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Transparent Ledger Table */}
          {hasTable && slide.table && (
            <div className="col-span-7 min-w-0">
              {renderEditorialTable(slide.table, true)}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // 5. Ministry Testimony (사역 간증 · 스토리)
  // ===========================================================================
  if (slide.type === 'testimony' || slide.layoutPreset === 'testimony') {
    const quoteLines = nonImgContent.filter((l) => l.trim().startsWith('> '));
    const proseLines = nonImgContent.filter(
      (l) => !l.trim().startsWith('> ') && !l.trim().startsWith('### ')
    );
    const pullQuote = quoteLines[0]?.replace(/^>\s*/, '').replace(/^["'“”]+|["'“”]+$/g, '') || '';
    const flipMedia = slideAlign === 'right';
    const attributionParts = (slide.subtitle || '')
      .split(/\s*[·|]\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    const initials = (attributionParts[0] || slide.title || 'M').trim().slice(0, 2);

    return (
      <div className="w-full h-full grid grid-cols-12 gap-16 items-stretch text-left">
        {/* Left Portrait Column (photo or dignified typographic monogram) */}
        <div className={`col-span-4 flex flex-col justify-center min-h-0 ${flipMedia ? 'order-2' : 'order-1'}`}>
          {primaryImage ? (
            <SlideImageView
              image={primaryImage}
              currentTheme={currentTheme}
              maxHeight="max-h-[760px]"
              imageClassName="aspect-[3/4] w-full h-full object-cover rounded-[2px]"
              showCaption={false}
            />
          ) : (
            <div className="w-full aspect-[3/4] max-h-[680px] border border-current/15 bg-current/[0.03] flex flex-col items-center justify-center p-10 text-center">
              <div
                className="font-normal tracking-[0.06em] opacity-75"
                style={{
                  fontFamily: headingFontFamily,
                  fontSize: getFontSize(88),
                  color: accentColor,
                }}
              >
                {initials}
              </div>
              {attributionParts[0] && (
                <div
                  className="mt-6 pt-5 border-t border-current/15 opacity-75"
                  style={{
                    fontFamily: bodyFontFamily,
                    fontSize: getFontSize(22),
                  }}
                >
                  {attributionParts[0]}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Testimony Story Column */}
        <div className={`col-span-8 flex flex-col justify-between py-2 ${flipMedia ? 'order-1' : 'order-2'}`}>
          <div>
            {(showBadge || hasIcon) && renderBadge()}
            {wrapEditable(
              slide.title,
              <h2
                className="font-semibold tracking-[-0.025em] leading-[1.18] break-keep"
                style={{
                  fontFamily: headingFontFamily,
                  fontSize: getFontSize(54, 'title'),
                  textWrap: 'balance',
                }}
              >
                {fmt(slide.title)}
              </h2>,
              { fieldHint: 'title', scaleKey: 'title' }
            )}
          </div>

          <div className="my-auto py-8 space-y-8">
            {pullQuote &&
              wrapEditable(
                quoteLines[0],
                <blockquote
                  className="italic leading-[1.58] py-7 border-t border-b border-current/15 break-keep"
                  style={{
                    fontFamily: headingFontFamily,
                    fontSize: getFontSize(38, 'quote:0'),
                    color: accentColor,
                    textWrap: 'balance',
                  }}
                >
                  “{fmt(pullQuote)}”
                </blockquote>,
                { fieldHint: 'content', scaleKey: 'quote:0' }
              )}

            {proseLines.length > 0 && (
              <div className="space-y-5 max-w-[920px]">
                {proseLines.map((p, idx) => (
                  <React.Fragment key={idx}>
                    {wrapEditable(
                      p,
                      <p
                        className="opacity-86 leading-[1.78] break-keep"
                        style={{
                          fontFamily: bodyFontFamily,
                          fontSize: getFontSize(26, `content:${idx}`),
                        }}
                      >
                        {fmt(p)}
                      </p>,
                      { fieldHint: 'content', scaleKey: `content:${idx}` }
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}

            {nonImgItems.length > 0 && (
              <div className="space-y-3 pt-2">
                {nonImgItems.map((it, idx) => (
                  <div key={idx} className="flex items-baseline gap-4">
                    <span className="opacity-45 shrink-0">—</span>
                    {wrapEditable(
                      it,
                      <span
                        className="opacity-88 leading-[1.6] break-keep"
                        style={{
                          fontFamily: bodyFontFamily,
                          fontSize: getFontSize(25, `item:${idx}`),
                        }}
                      >
                        {fmt(it)}
                      </span>,
                      { fieldHint: 'item', scaleKey: `item:${idx}` }
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attributable Footer Line */}
          {slide.subtitle && (
            <div className="pt-5 border-t border-current/15 flex flex-wrap items-center gap-x-4 gap-y-1">
              {attributionParts.map((part, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && (
                    <span className="opacity-30" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <span
                    className={idx === 0 ? 'font-semibold' : 'opacity-65'}
                    style={{
                      fontFamily: idx === 0 ? headingFontFamily : bodyFontFamily,
                      fontSize: getFontSize(22, 'subtitle'),
                    }}
                  >
                    {fmt(part)}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // 6. Mission Partnership / Commissioning (파송 · 동역 안내)
  // ===========================================================================
  if (slide.type === 'partnership' || slide.layoutPreset === 'partnership') {
    const bodyBlocks = slide.bodyBlocks || [];
    interface PartnerCol {
      heading: string;
      headingScaleKey?: string;
      entries: { text: string; scaleKey: string; fieldHint: 'item' | 'content' }[];
    }

    const columns: PartnerCol[] = [];
    let currentCol: PartnerCol | null = null;
    let headingIdx = 0;
    let itemIdx = 0;
    let contentIdx = 0;

    for (const block of bodyBlocks) {
      if (block.kind === 'heading' || block.text.startsWith('### ')) {
        currentCol = {
          heading: block.text.replace(/^###\s+/, '').trim(),
          headingScaleKey: `heading:${headingIdx++}`,
          entries: [],
        };
        columns.push(currentCol);
      } else if (block.kind === 'item') {
        const entry = {
          text: block.text.replace(/^[-*]\s*/, '').trim(),
          scaleKey: `item:${itemIdx++}`,
          fieldHint: 'item' as const,
        };
        if (!currentCol) {
          currentCol = { heading: '동역 안내', entries: [] };
          columns.push(currentCol);
        }
        currentCol.entries.push(entry);
      } else if (block.kind !== 'image' && !isImageOnlyLine(block.text)) {
        const entry = {
          text: block.text.replace(/^>\s*/, '').trim(),
          scaleKey: `content:${contentIdx++}`,
          fieldHint: 'content' as const,
        };
        if (!currentCol) {
          currentCol = { heading: '동역 안내', entries: [] };
          columns.push(currentCol);
        }
        currentCol.entries.push(entry);
      }
    }

    const finalColumns: PartnerCol[] =
      columns.length > 0
        ? columns.slice(0, 3)
        : nonImgItems.length > 0
        ? [
            {
              heading: '기도 · 동역',
              entries: nonImgItems.map((t, idx) => ({
                text: t,
                scaleKey: `item:${idx}`,
                fieldHint: 'item' as const,
              })),
            },
          ]
        : [];

    const colGridClass =
      finalColumns.length === 3
        ? 'grid-cols-3'
        : finalColumns.length === 2
        ? 'grid-cols-2'
        : 'grid-cols-1';

    return (
      <div className="w-full h-full flex flex-col justify-between text-left">
        {/* Closing Hero Statement */}
        <div className="max-w-[1400px] pt-4">
          {(showBadge || hasIcon) && renderBadge()}
          {wrapEditable(
            slide.title,
            <h2
              className="font-semibold tracking-[-0.03em] leading-[1.12] break-keep"
              style={{
                fontFamily: headingFontFamily,
                fontSize: getFontSize(72, 'title'),
                textWrap: 'balance',
              }}
            >
              {fmt(slide.title)}
            </h2>,
            { fieldHint: 'title', scaleKey: 'title' }
          )}
          {slide.subtitle &&
            wrapEditable(
              slide.subtitle,
              <p
                className="mt-6 opacity-68 leading-[1.6] break-keep"
                style={{
                  fontFamily: bodyFontFamily,
                  fontSize: getFontSize(30, 'subtitle'),
                }}
              >
                {fmt(slide.subtitle)}
              </p>,
              { fieldHint: 'subtitle', scaleKey: 'subtitle' }
            )}
        </div>

        {/* Structured 2-3 Column Partnership Hairline Ledger */}
        {finalColumns.length > 0 && (
          <div className={`w-full grid ${colGridClass} gap-14 pt-10 border-t border-current/18`}>
            {finalColumns.map((col, cIdx) => (
              <div key={cIdx} className="space-y-6">
                <div className="flex items-baseline justify-between gap-4 border-b border-current/10 pb-4">
                  {col.headingScaleKey ? (
                    wrapEditable(
                      `### ${col.heading}`,
                      <h3
                        className="font-semibold tracking-[-0.015em]"
                        style={{
                          fontFamily: headingFontFamily,
                          fontSize: getFontSize(30, col.headingScaleKey),
                          color: accentColor,
                        }}
                      >
                        {fmt(col.heading)}
                      </h3>,
                      { fieldHint: 'content', scaleKey: col.headingScaleKey }
                    )
                  ) : (
                    <h3
                      className="font-semibold tracking-[-0.015em]"
                      style={{
                        fontFamily: headingFontFamily,
                        fontSize: getFontSize(30),
                        color: accentColor,
                      }}
                    >
                      {col.heading}
                    </h3>
                  )}
                  <span
                    className="font-mono tabular-nums opacity-40"
                    style={{ fontSize: getFontSize(17) }}
                  >
                    {String(cIdx + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="space-y-4">
                  {col.entries.map((entry, eIdx) => (
                    <div key={eIdx} className="flex items-baseline gap-3.5">
                      <span className="opacity-40 shrink-0">—</span>
                      {wrapEditable(
                        entry.text,
                        <p
                          className="opacity-88 leading-[1.68] break-keep tabular-nums"
                          style={{
                            fontFamily: bodyFontFamily,
                            fontSize: getFontSize(25, entry.scaleKey),
                          }}
                        >
                          {fmt(entry.text)}
                        </p>,
                        { fieldHint: entry.fieldHint, scaleKey: entry.scaleKey }
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}
