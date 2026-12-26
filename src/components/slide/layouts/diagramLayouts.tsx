import React from 'react';
import { parseDiagramEntries } from '../../../utils/slideUtils';
import { renderTextWithIcons } from '../../../utils/slideIcons';
import { renderContentWithLinks } from '../slideTextEditingUtils';
import { SlideLayoutRenderContext } from './layoutTypes';

export function renderDiagramLayout(ctx: SlideLayoutRenderContext): React.ReactNode | null {
  const {
    slide,
    currentTheme,
    editable,
    alignClass,
    slideAlign,
    headingFontFamily,
    bodyFontFamily,
    accentColor,
    showBadge,
    hasIcon,
    selectedObject,
    getFontSize,
    renderBadge,
    renderEditorialTable,
    wrapEditable,
    handleSelectObject,
    onUpdateObjectLayout,
    handleAnchorUpdated,
    handleObjectInteractionEnd,
    setActiveSnapGuides,
    onChangeChartType,
    onNavigateToSlide,
  } = ctx;

    // 0-0A. 구조화된 프로세스 다이어그램 (process: 단계별 흐름 3~5단계)
    if (slide.type === 'process' || slide.layoutPreset === 'process') {
      const steps = parseDiagramEntries(slide.items, slide.content, 5);
      const extraNotes = slide.items.length > 0
        ? slide.content.filter(c => !c.match(/^!\[(.*?)\]\s*\((.*?)\)$/) && !c.startsWith('<!--'))
        : [];

      return (
        <div className={`w-full h-full flex flex-col justify-between ${alignClass}`}>
          <div className="w-full">
            {renderBadge()}
            <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(64, 'title'), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-70 font-normal leading-[1.7] tracking-[0.01em] max-w-4xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(29, 'subtitle'), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                )}
              </p>
            )}
          </div>

          <div className="flex-1 w-full flex flex-col justify-center my-auto py-4 text-left">
            {steps.length === 0 ? (
              <div className="border-y border-current/15 py-12 text-center opacity-65" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(24) }}>
                <code className="font-mono border-b border-current/25 px-1.5 py-0.5">- 단계명 : 핵심 설명</code> 형식으로 3~5개 항목을 입력하면 단계별 흐름이 생성됩니다.
              </div>
            ) : (
              <div className="w-full flex items-stretch gap-3">
                {steps.map((step, sIdx) => (
                  <React.Fragment key={sIdx}>
                    <div className="flex-1 min-w-0 border-t border-current/20 pt-6 flex flex-col justify-start">
                      <div className="flex items-center justify-between mb-4">
                        <span className={`font-mono tracking-[0.2em] tabular-nums font-semibold opacity-80 ${currentTheme.accent}`} style={{ fontSize: getFontSize(16) }}>
                          STEP {String(sIdx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="w-1.5 h-1.5 rounded-full opacity-75 shrink-0"
                          style={{ backgroundColor: accentColor }}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="min-w-0">
                        {wrapEditable(
                          step.raw,
                          <div>
                            <h3
                              className="font-semibold tracking-[-0.015em] leading-[1.3] mb-3 slide-heading"
                              style={{
                                fontFamily: headingFontFamily,
                                fontSize: getFontSize(steps.length >= 5 ? 26 : 30, `${step.fromItem ? 'item' : 'content'}:${sIdx}`),
                              }}
                            >
                              {renderTextWithIcons(step.label, 24, `${currentTheme.accent} inline-block mr-1.5`)}
                            </h3>
                            {step.body && (
                              <p
                                className="opacity-84 leading-[1.7] tracking-[0.008em]"
                                style={{
                                  fontFamily: bodyFontFamily,
                                  fontSize: getFontSize(steps.length >= 5 ? 21 : 24, `${step.fromItem ? 'item' : 'content'}:${sIdx}`),
                                }}
                              >
                                {renderContentWithLinks(step.body, currentTheme, onNavigateToSlide)}
                              </p>
                            )}
                          </div>,
                          { fieldHint: step.fromItem ? 'item' : 'content', scaleKey: `${step.fromItem ? 'item' : 'content'}:${sIdx}` }
                        )}
                      </div>
                    </div>
                    {sIdx < steps.length - 1 && (
                      <div
                        className={`shrink-0 flex items-start pt-[22px] px-1 opacity-45 select-none ${currentTheme.accent}`}
                        aria-hidden="true"
                      >
                        <svg width="24" height="16" viewBox="0 0 24 16" fill="none">
                          <path d="M2 8h18m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
            {slide.table && <div className="mt-6">{renderEditorialTable(slide.table, true)}</div>}
          </div>

          {extraNotes.length > 0 && (
            <div className="w-full pt-5 border-t border-current/12 flex flex-wrap gap-x-8 gap-y-2 opacity-72 leading-[1.65]" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(22) }}>
              {extraNotes.map((n, nIdx) => (
                <p key={nIdx} style={{ fontSize: getFontSize(22, `content:${nIdx}`) }}>
                  {wrapEditable(n, renderContentWithLinks(n, currentTheme, onNavigateToSlide), { fieldHint: 'content', scaleKey: `content:${nIdx}` })}
                </p>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 0-0B. 구조화된 타임라인 다이어그램 (timeline: 연혁/일정 `시기: 내용`)
    if (slide.type === 'timeline' || slide.layoutPreset === 'timeline') {
      const entries = parseDiagramEntries(slide.items, slide.content);
      const isHorizontal = entries.length > 0 && entries.length <= 4;

      return (
        <div className={`w-full h-full flex flex-col justify-between ${alignClass}`}>
          <div className="w-full">
            {renderBadge()}
            <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(64, 'title'), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-70 font-normal leading-[1.7] tracking-[0.01em] max-w-4xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(29, 'subtitle'), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                )}
              </p>
            )}
          </div>

          <div className="flex-1 w-full flex flex-col justify-center my-auto py-4 text-left">
            {entries.length === 0 ? (
              <div className="border-y border-current/15 py-12 text-center opacity-65" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(24) }}>
                <code className="font-mono border-b border-current/25 px-1.5 py-0.5">- 2024 : 발리 센터 개소</code> 형식으로 항목을 입력하면 타임라인이 생성됩니다.
              </div>
            ) : isHorizontal ? (
              <div className="w-full relative pt-2">
                {/* Continuous horizontal hairline axis passing cleanly through the milestone dots */}
                <div className="absolute left-0 right-0 top-[50px] h-px bg-current/20" aria-hidden="true" />
                <div
                  className="w-full grid gap-10"
                  style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(0, 1fr))` }}
                >
                  {entries.map((entry, eIdx) => {
                    const period = entry.body ? entry.label : String(eIdx + 1).padStart(2, '0');
                    const detail = entry.body || entry.label;
                    const entryKey = `${entry.fromItem ? 'item' : 'content'}:${eIdx}`;
                    return (
                      <div key={eIdx} className="min-w-0 flex flex-col">
                        <div className="h-[36px] flex items-end pb-2">
                          <span className={`font-mono font-semibold tracking-[0.06em] tabular-nums truncate ${currentTheme.accent}`} style={{ fontSize: getFontSize(20) }}>
                            {period}
                          </span>
                        </div>
                        <div className="relative z-10 h-[14px] flex items-center mb-5">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: accentColor }}
                            aria-hidden="true"
                          />
                        </div>
                        <div className="w-px h-5 bg-current/18 mb-4" aria-hidden="true" />
                        <div className="min-w-0 leading-[1.68] opacity-90 font-normal" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(25, entryKey) }}>
                          {wrapEditable(
                            entry.raw,
                            renderContentWithLinks(detail, currentTheme, onNavigateToSlide),
                            { fieldHint: entry.fromItem ? 'item' : 'content', scaleKey: entryKey }
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="w-full max-w-5xl relative pl-9 border-l border-current/20 space-y-6">
                {entries.slice(0, 7).map((entry, eIdx) => {
                  const period = entry.body ? entry.label : String(eIdx + 1).padStart(2, '0');
                  const detail = entry.body || entry.label;
                  const entryKey = `${entry.fromItem ? 'item' : 'content'}:${eIdx}`;
                  return (
                    <div key={eIdx} className="relative grid grid-cols-12 gap-8 items-baseline">
                      <span
                        className="absolute -left-[41.5px] top-[9px] w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: accentColor }}
                        aria-hidden="true"
                      />
                      <div className={`col-span-3 font-mono font-semibold tracking-[0.05em] tabular-nums ${currentTheme.accent}`} style={{ fontSize: getFontSize(21) }}>
                        {period}
                      </div>
                      <div className="col-span-9 leading-[1.66] opacity-90 min-w-0" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(25, entryKey) }}>
                        {wrapEditable(
                          entry.raw,
                          renderContentWithLinks(detail, currentTheme, onNavigateToSlide),
                          { fieldHint: entry.fromItem ? 'item' : 'content', scaleKey: entryKey }
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {slide.table && <div className="mt-6">{renderEditorialTable(slide.table, true)}</div>}
          </div>
        </div>
      );
    }

    // 0-0C. 구조화된 2x2 매트릭스 다이어그램 (matrix: 2x2 핵심 비교)
    if (slide.type === 'matrix' || slide.layoutPreset === 'matrix') {
      const quadrants = parseDiagramEntries(slide.items, slide.content, 4);

      return (
        <div className={`w-full h-full flex flex-col justify-between ${alignClass}`}>
          <div className="w-full mb-4">
            {renderBadge()}
            <h2 className="font-semibold mb-2 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(62, 'title'), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 52, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-70 font-normal leading-[1.7] tracking-[0.01em] max-w-4xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(28, 'subtitle'), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                )}
              </p>
            )}
          </div>

          <div className="flex-1 w-full grid grid-cols-2 grid-rows-2 text-left my-auto pt-2">
            {[0, 1, 2, 3].map((qIdx) => {
              const q = quadrants[qIdx];
              const borderClasses =
                qIdx === 0
                  ? 'border-r border-b border-current/15 pr-12 pb-8'
                  : qIdx === 1
                  ? 'border-b border-current/15 pl-12 pb-8'
                  : qIdx === 2
                  ? 'border-r border-current/15 pr-12 pt-8'
                  : 'pl-12 pt-8';

              return (
                <div key={qIdx} className={`flex flex-col justify-start min-w-0 ${borderClasses}`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`font-mono tracking-[0.22em] tabular-nums opacity-70 ${currentTheme.accent}`} style={{ fontSize: getFontSize(16) }}>
                      {String(qIdx + 1).padStart(2, '0')} · QUADRANT
                    </span>
                  </div>
                  {q ? (
                    <div className="min-w-0">
                      {wrapEditable(
                        q.raw,
                        <div>
                          <h3
                            className="font-semibold tracking-[-0.015em] leading-[1.28] mb-3 slide-heading"
                            style={{
                              fontFamily: headingFontFamily,
                              fontSize: getFontSize(32, `${q.fromItem ? 'item' : 'content'}:${qIdx}`),
                            }}
                          >
                            {renderTextWithIcons(q.label, 28, `${currentTheme.accent} inline-block mr-1.5`)}
                          </h3>
                          {q.body && (
                            <p
                              className="opacity-84 leading-[1.72] tracking-[0.008em]"
                              style={{
                                fontFamily: bodyFontFamily,
                                fontSize: getFontSize(25, `${q.fromItem ? 'item' : 'content'}:${qIdx}`),
                              }}
                            >
                              {renderContentWithLinks(q.body, currentTheme, onNavigateToSlide)}
                            </p>
                          )}
                        </div>,
                        { fieldHint: q.fromItem ? 'item' : 'content', scaleKey: `${q.fromItem ? 'item' : 'content'}:${qIdx}` }
                      )}
                    </div>
                  ) : (
                    <span className="opacity-25 text-[24px]">—</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

  return null;
}
