import React from 'react';
import { SlideLayoutRenderContext } from './layoutTypes';
import { renderContentWithLinks } from '../slideTextEditingUtils';
import { SlideImageView } from '../SlideRendererImageView';

/**
 * Renders the 10 new MS Access–style structured layouts:
 * section-divider, three-column, four-grid, big-number, kpi-triple,
 * before-after, faq-qa, profile-team, schedule-table, image-full.
 */
export function renderStructuredLayout(ctx: SlideLayoutRenderContext): React.ReactNode | null {
  const {
    slide,
    currentTheme,
    headingFontFamily,
    bodyFontFamily,
    accentColor,
    alignClass,
    slideAlign,
    showBadge,
    hasIcon,
    getFontSize,
    renderBadge,
    renderEditorialTable,
    wrapEditable,
    onNavigateToSlide,
  } = ctx;

  const fmt = (text: string) => renderContentWithLinks(text, currentTheme, onNavigateToSlide);
  const layoutId = slide.layoutPreset || slide.type;
  const isCentered = slideAlign === 'center';
  const primaryImage = slide.images && slide.images.length > 0 ? slide.images[0] : null;
  const pairs = slide.pairItems && slide.pairItems.length > 0
    ? slide.pairItems
    : (slide.items || []).map((it) => {
        const idx = it.indexOf(':');
        return idx > 0
          ? { left: it.slice(0, idx).trim(), right: it.slice(idx + 1).trim() }
          : { left: it.trim(), right: '' };
      });
  const cols = slide.columns && slide.columns.length > 0 ? slide.columns : [];
  const bodyLines = (slide.bodyParagraphs && slide.bodyParagraphs.length > 0
    ? slide.bodyParagraphs
    : slide.content || []
  ).filter((l) => l.trim() && !l.trim().startsWith('### ') && !l.trim().startsWith('- '));

  // 1. 장(섹션) 간지 (section-divider)
  if (layoutId === 'section-divider') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-center px-16 gap-8">
        {slide.category && (
          <div
            className="font-mono tracking-[0.22em] font-semibold uppercase"
            style={{ fontSize: getFontSize(22), color: accentColor }}
          >
            {fmt(slide.category)}
          </div>
        )}
        <div className="w-20 h-[2px]" style={{ backgroundColor: accentColor }} />
        {wrapEditable(
          slide.title,
          <h1
            className="font-bold tracking-[-0.03em] leading-[1.12] max-w-[1400px] text-balance"
            style={{
              fontFamily: headingFontFamily,
              fontSize: getFontSize(92, 'title'),
            }}
          >
            {fmt(slide.title)}
          </h1>,
          { fieldHint: 'title', scaleKey: 'title' }
        )}
        {slide.subtitle && (
          <p
            className="opacity-70 leading-[1.6] max-w-[1100px]"
            style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(34, 'subtitle') }}
          >
            {fmt(slide.subtitle)}
          </p>
        )}
      </div>
    );
  }

  // 2. 대표 숫자 강조 (big-number)
  if (layoutId === 'big-number') {
    const val = (slide.bigStatValue || '').trim() || '100';
    const unit = (slide.bigStatUnit || '').trim();
    const label = (slide.bigStatLabel || slide.subtitle || '').trim();
    const note = (slide.bigStatNote || '').trim();
    return (
      <div className="w-full h-full flex flex-col justify-between items-center text-center px-16 py-6">
        <div className="flex flex-col items-center gap-3">
          {(showBadge || hasIcon) && renderBadge()}
          <h2
            className="font-semibold tracking-[-0.01em] opacity-85"
            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(40, 'title') }}
          >
            {fmt(slide.title)}
          </h2>
        </div>

        <div className="flex flex-col items-center gap-5">
          <div className="flex items-baseline justify-center gap-4 tabular-nums">
            <span
              className="font-bold tracking-[-0.04em] leading-none"
              style={{
                fontFamily: headingFontFamily,
                fontSize: getFontSize(220),
                color: accentColor,
              }}
            >
              {fmt(val)}
            </span>
            {unit && (
              <span
                className="font-semibold opacity-80"
                style={{ fontFamily: headingFontFamily, fontSize: getFontSize(72) }}
              >
                {fmt(unit)}
              </span>
            )}
          </div>
          {label && (
            <p
              className="font-semibold max-w-[1100px] leading-[1.4]"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(40) }}
            >
              {fmt(label)}
            </p>
          )}
          {note && (
            <p
              className="opacity-65 font-medium"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28) }}
            >
              {fmt(note)}
            </p>
          )}
        </div>

        <div className="w-24 h-[2px] opacity-30" style={{ backgroundColor: accentColor }} />
      </div>
    );
  }

  // 3. 3대 핵심 숫자 (kpi-triple)
  if (layoutId === 'kpi-triple') {
    const shown = pairs.slice(0, 4);
    return (
      <div className={`w-full h-full flex flex-col justify-between ${alignClass}`}>
        <div className={isCentered ? 'text-center' : ''}>
          {(showBadge || hasIcon) && renderBadge()}
          <h2
            className="font-bold tracking-[-0.02em] leading-[1.18]"
            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(58, 'title') }}
          >
            {fmt(slide.title)}
          </h2>
          {slide.subtitle && (
            <p
              className="opacity-65 mt-3"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28, 'subtitle') }}
            >
              {fmt(slide.subtitle)}
            </p>
          )}
        </div>

        <div
          className={`grid gap-12 my-auto py-8 ${
            shown.length <= 2 ? 'grid-cols-2' : shown.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          {shown.map((p, idx) => (
            <div
              key={idx}
              className="flex flex-col items-center text-center pt-10 pb-8 px-6 border-t-2"
              style={{ borderColor: accentColor }}
            >
              <div
                className="font-bold tabular-nums leading-none mb-5 tracking-[-0.03em]"
                style={{
                  fontFamily: headingFontFamily,
                  fontSize: getFontSize(shown.length >= 4 ? 76 : 96),
                  color: accentColor,
                }}
              >
                {fmt(p.left || '0')}
              </div>
              <div
                className="font-medium leading-[1.45] opacity-85"
                style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(30) }}
              >
                {fmt(p.right || '')}
              </div>
            </div>
          ))}
        </div>
        <div />
      </div>
    );
  }

  // 4. 3열 핵심 요약 (three-column)
  if (layoutId === 'three-column') {
    const displayCols = cols.length > 0 ? cols.slice(0, 3) : [
      { title: '첫째 영역', items: ['내용을 입력하세요'] },
      { title: '둘째 영역', items: ['내용을 입력하세요'] },
      { title: '셋째 영역', items: ['내용을 입력하세요'] },
    ];
    return (
      <div className="w-full h-full flex flex-col gap-10">
        <div>
          {(showBadge || hasIcon) && renderBadge()}
          <h2
            className="font-bold tracking-[-0.02em]"
            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(56, 'title') }}
          >
            {fmt(slide.title)}
          </h2>
          {slide.subtitle && (
            <p
              className="opacity-65 mt-2"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, 'subtitle') }}
            >
              {fmt(slide.subtitle)}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-10 flex-1 items-stretch">
          {displayCols.map((col, idx) => (
            <div
              key={idx}
              className="flex flex-col pt-7 border-t border-current/25 gap-5"
            >
              <div className="flex items-baseline gap-3">
                <span
                  className="font-mono font-bold tabular-nums opacity-80"
                  style={{ fontSize: getFontSize(24), color: accentColor }}
                >
                  0{idx + 1}
                </span>
                <h3
                  className="font-bold leading-snug"
                  style={{ fontFamily: headingFontFamily, fontSize: getFontSize(34) }}
                >
                  {fmt(col.title)}
                </h3>
              </div>
              <ul className="space-y-4">
                {col.items.map((item, i) => (
                  <li
                    key={i}
                    className="leading-[1.55] opacity-85 flex items-start gap-3"
                    style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26) }}
                  >
                    <span className="mt-3 w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: accentColor }} />
                    <span>{fmt(item)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 5. 2×2 네 칸 카드 (four-grid)
  if (layoutId === 'four-grid') {
    const displayCols = Array.from({ length: 4 }, (_, i) => cols[i] || {
      title: `영역 ${i + 1}`,
      items: ['내용을 입력하세요'],
    });
    return (
      <div className="w-full h-full flex flex-col gap-8">
        <div>
          {(showBadge || hasIcon) && renderBadge()}
          <h2
            className="font-bold tracking-[-0.02em]"
            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(54, 'title') }}
          >
            {fmt(slide.title)}
          </h2>
          {slide.subtitle && (
            <p
              className="opacity-65 mt-2"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, 'subtitle') }}
            >
              {fmt(slide.subtitle)}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 grid-rows-2 gap-8 flex-1">
          {displayCols.map((col, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-start p-8 border border-current/18 rounded-[6px] gap-4"
            >
              <div className="flex items-center gap-3">
                <span
                  className="font-mono font-bold tabular-nums"
                  style={{ fontSize: getFontSize(22), color: accentColor }}
                >
                  0{idx + 1}
                </span>
                <h3
                  className="font-bold leading-snug"
                  style={{ fontFamily: headingFontFamily, fontSize: getFontSize(32) }}
                >
                  {fmt(col.title)}
                </h3>
              </div>
              <div className="space-y-2.5">
                {col.items.map((item, i) => (
                  <p
                    key={i}
                    className="leading-[1.55] opacity-85"
                    style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(25) }}
                  >
                    {fmt(item)}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 6. 변화 전 · 후 대비 (before-after)
  if (layoutId === 'before-after') {
    const leftCol = cols[0] || { title: '이전 (Before)', items: ['내용을 입력하세요'] };
    const rightCol = cols[1] || { title: '이후 (After)', items: ['내용을 입력하세요'] };
    return (
      <div className="w-full h-full flex flex-col gap-10">
        <div>
          {(showBadge || hasIcon) && renderBadge()}
          <h2
            className="font-bold tracking-[-0.02em]"
            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(56, 'title') }}
          >
            {fmt(slide.title)}
          </h2>
          {slide.subtitle && (
            <p
              className="opacity-65 mt-2"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, 'subtitle') }}
            >
              {fmt(slide.subtitle)}
            </p>
          )}
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] gap-10 flex-1 items-stretch">
          <div className="p-9 border border-current/20 rounded-[6px] flex flex-col gap-6 opacity-85">
            <h3
              className="font-bold pb-4 border-b border-current/18"
              style={{ fontFamily: headingFontFamily, fontSize: getFontSize(36) }}
            >
              {fmt(leftCol.title)}
            </h3>
            <ul className="space-y-4">
              {leftCol.items.map((it, i) => (
                <li
                  key={i}
                  className="leading-[1.55]"
                  style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28) }}
                >
                  {fmt(it)}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-center">
            <span
              className="font-bold text-[64px] select-none"
              style={{ color: accentColor }}
              aria-hidden="true"
            >
              →
            </span>
          </div>

          <div
            className="p-9 border-2 rounded-[6px] flex flex-col gap-6"
            style={{ borderColor: accentColor }}
          >
            <h3
              className="font-bold pb-4 border-b"
              style={{
                fontFamily: headingFontFamily,
                fontSize: getFontSize(36),
                color: accentColor,
                borderColor: accentColor,
              }}
            >
              {fmt(rightCol.title)}
            </h3>
            <ul className="space-y-4">
              {rightCol.items.map((it, i) => (
                <li
                  key={i}
                  className="leading-[1.55] font-medium"
                  style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28) }}
                >
                  {fmt(it)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // 7. 질문과 답변 (faq-qa)
  if (layoutId === 'faq-qa') {
    return (
      <div className="w-full h-full flex flex-col gap-8">
        <div>
          {(showBadge || hasIcon) && renderBadge()}
          <h2
            className="font-bold tracking-[-0.02em]"
            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(54, 'title') }}
          >
            {fmt(slide.title)}
          </h2>
          {slide.subtitle && (
            <p
              className="opacity-65 mt-2"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, 'subtitle') }}
            >
              {fmt(slide.subtitle)}
            </p>
          )}
        </div>

        <div className="flex flex-col divide-y divide-current/15 flex-1 justify-center">
          {pairs.map((p, idx) => (
            <div key={idx} className="py-6 grid grid-cols-[1fr_1.4fr] gap-10 items-start">
              <div className="flex items-start gap-4">
                <span
                  className="font-bold shrink-0"
                  style={{ fontFamily: headingFontFamily, fontSize: getFontSize(32), color: accentColor }}
                >
                  Q
                </span>
                <p
                  className="font-semibold leading-[1.4]"
                  style={{ fontFamily: headingFontFamily, fontSize: getFontSize(29) }}
                >
                  {fmt(p.left)}
                </p>
              </div>
              <div className="flex items-start gap-4">
                <span
                  className="font-bold opacity-45 shrink-0"
                  style={{ fontFamily: headingFontFamily, fontSize: getFontSize(30) }}
                >
                  A
                </span>
                <p
                  className="leading-[1.6] opacity-85"
                  style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26) }}
                >
                  {fmt(p.right)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 8. 인물 · 선교사 소개 (profile-team)
  if (layoutId === 'profile-team') {
    return (
      <div className="w-full h-full grid grid-cols-[0.82fr_1.18fr] gap-14 items-center">
        <div className="w-full h-[80%] max-h-[760px] rounded-[8px] overflow-hidden border border-current/15 bg-current/5 flex items-center justify-center">
          {primaryImage ? (
            <SlideImageView
              image={primaryImage}
              currentTheme={currentTheme}
              showCaption={false}
              maxHeight="max-h-full"
              className="w-full h-full"
              imageClassName="w-full h-full object-cover"
            />
          ) : (
            <div className="text-center opacity-45 px-8">
              <div
                className="font-bold mb-3"
                style={{ fontFamily: headingFontFamily, fontSize: getFontSize(72) }}
              >
                {(slide.title || '선').slice(0, 1)}
              </div>
              <div style={{ fontSize: getFontSize(22) }}>하단 [내 사진]에서 인물 사진 추가</div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          {(slide.profileRole || slide.subtitle) && (
            <div
              className="font-semibold tracking-[0.02em]"
              style={{ fontSize: getFontSize(26), color: accentColor }}
            >
              {fmt(slide.profileRole || slide.subtitle || '')}
            </div>
          )}
          <h2
            className="font-bold tracking-[-0.025em] leading-tight"
            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(68, 'title') }}
          >
            {fmt(slide.title)}
          </h2>
          <div className="w-16 h-[2px]" style={{ backgroundColor: accentColor }} />
          {bodyLines.map((line, i) => (
            <p
              key={i}
              className="leading-[1.65] opacity-85"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(30) }}
            >
              {fmt(line)}
            </p>
          ))}
          {slide.items && slide.items.length > 0 && (
            <ul className="space-y-2.5 pt-2">
              {slide.items.map((it, idx) => (
                <li
                  key={idx}
                  className="opacity-80 flex items-center gap-3"
                  style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(24) }}
                >
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: accentColor }} />
                  <span>{fmt(it)}</span>
                </li>
              ))}
            </ul>
          )}
          {slide.profileContact && (
            <div
              className="pt-4 mt-2 border-t border-current/15 font-mono opacity-75"
              style={{ fontSize: getFontSize(24) }}
            >
              {fmt(slide.profileContact)}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 9. 일정 · 내역 표 (schedule-table)
  if (layoutId === 'schedule-table') {
    return (
      <div className="w-full h-full flex flex-col gap-8">
        <div>
          {(showBadge || hasIcon) && renderBadge()}
          <h2
            className="font-bold tracking-[-0.02em]"
            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(54, 'title') }}
          >
            {fmt(slide.title)}
          </h2>
          {slide.subtitle && (
            <p
              className="opacity-65 mt-2"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, 'subtitle') }}
            >
              {fmt(slide.subtitle)}
            </p>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-center">
          {slide.table && slide.table.headers.length > 0 ? (
            renderEditorialTable(slide.table)
          ) : (
            <div className="p-12 border border-dashed border-current/25 text-center opacity-55 text-[26px]">
              가운데 편집 패널의 표 칸에서 내용을 입력하세요
            </div>
          )}
        </div>

        {bodyLines.length > 0 && (
          <p
            className="opacity-65 text-center"
            style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(22) }}
          >
            {fmt(bodyLines[0])}
          </p>
        )}
      </div>
    );
  }

  // 10. 전면 큰 사진 + 캡션 (image-full)
  if (layoutId === 'image-full') {
    return (
      <div className="w-full h-full relative rounded-[6px] overflow-hidden flex items-end">
        {primaryImage ? (
          <img
            src={primaryImage.url}
            alt={primaryImage.alt || slide.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center border border-dashed border-current/25 bg-current/5">
            <span className="opacity-50" style={{ fontSize: getFontSize(32) }}>
              하단 [내 사진] 버튼을 눌러 큰 사진을 추가하세요
            </span>
          </div>
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: primaryImage
              ? 'linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.36) 45%, rgba(0,0,0,0.08) 100%)'
              : 'none',
          }}
        />
        <div
          className={`relative z-10 w-full p-14 flex flex-col gap-3 ${
            primaryImage ? 'text-white' : ''
          }`}
        >
          {slide.subtitle && (
            <p
              className="font-medium opacity-85 tracking-[0.02em]"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26) }}
            >
              {fmt(slide.subtitle)}
            </p>
          )}
          <h2
            className="font-bold tracking-[-0.025em] leading-[1.15] max-w-[1400px]"
            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(64, 'title') }}
          >
            {fmt(slide.title)}
          </h2>
          {bodyLines.length > 0 && (
            <p
              className="opacity-90 max-w-[1200px] leading-[1.5]"
              style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28) }}
            >
              {fmt(bodyLines[0])}
            </p>
          )}
        </div>
      </div>
    );
  }

  return null;
}
