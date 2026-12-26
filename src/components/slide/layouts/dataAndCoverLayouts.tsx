import React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { parseSlideChartType } from '../../../utils/chartUtils';
import { renderTextWithIcons } from '../../../utils/slideIcons';
import { SlideChart } from '../../SlideChart';
import { FreeTransformObjectWrapper } from '../../FreeTransformObjectWrapper';
import { SlideImageView } from '../SlideRendererImageView';
import { parseMarkdownImageToken, renderContentWithLinks } from '../slideTextEditingUtils';
import { SlideLayoutRenderContext } from './layoutTypes';

export function renderDataAndCoverLayout(ctx: SlideLayoutRenderContext): React.ReactNode | null {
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

    // 3. 차트 레이아웃
    const presetChartType = parseSlideChartType(slide.layoutPreset);
    if (Boolean(presetChartType) || slide.layoutPreset === 'chart' || slide.type === 'chart') {
      let activeChart = slide.chart;
      if (!activeChart) {
        // 기존 텍스트나 항목에서 숫자 쌍 자동 추출 시도 (예: "매출: 120", "Q1 - 45%")
        const candidateLines = [...slide.items, ...slide.content];
        const parsedLabels: string[] = [];
        const parsedValues: number[] = [];

        candidateLines.forEach(line => {
          const match = line.match(/^[-*]?\s*([^:]+)\s*[:—\-]\s*(\d+(?:\.\d+)?)/);
          if (match) {
            parsedLabels.push(match[1].trim());
            parsedValues.push(parseFloat(match[2]));
          }
        });

        if (parsedLabels.length >= 2) {
          activeChart = {
            type: slide.chartType || presetChartType || 'bar',
            title: slide.subtitle || slide.title || '지표',
            dataPoints: parsedLabels.map((lbl, idx) => ({
              label: lbl,
              value: parsedValues[idx]
            }))
          };
        }
      }

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-2 tracking-tight text-balance break-keep whitespace-pre-line slide-heading w-full" style={{ fontSize: getFontSize(68, 'title'), fontFamily: headingFontFamily }}>
            {wrapEditable(
              slide.title,
              renderTextWithIcons(slide.title, 58, `${currentTheme.accent} inline-block mr-2`),
              { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
            )}
          </h2>
          {slide.subtitle && (
            <p className="opacity-68 mb-6 font-normal text-balance break-keep whitespace-pre-line slide-desc w-full" style={{ fontSize: getFontSize(34, 'subtitle'), fontFamily: bodyFontFamily }}>
              {wrapEditable(
                slide.subtitle,
                renderTextWithIcons(slide.subtitle, 30, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
              )}
            </p>
          )}
          {activeChart ? (
            <FreeTransformObjectWrapper
              objectKey="chart"
              transform={slide.objectLayouts?.['chart']}
              selected={Boolean(editable && selectedObject?.kind === 'chart')}
              editable={editable}
              dragMode="body"
              minWidth={360}
              minHeight={240}
              className="flex-1 w-full flex flex-col items-center justify-center rounded-[3px]"
              onSelect={(anchorEl) =>
                handleSelectObject(
                  {
                    kind: 'chart',
                    label: activeChart?.title || '차트',
                    chartType: activeChart?.type || 'bar',
                    transformKey: 'chart',
                  },
                  anchorEl
                )
              }
              onCommitTransform={(key, nextTransform) => onUpdateObjectLayout?.(key, nextTransform)}
              onAnchorUpdated={handleAnchorUpdated}
              onInteractionEnd={handleObjectInteractionEnd}
              onSnapGuidesChange={setActiveSnapGuides}
            >
              {() => (
                <div
                  data-slide-object="chart"
                  onClick={(e) => {
                    if (!editable) return;
                    e.stopPropagation();
                    window.getSelection()?.removeAllRanges();
                    const anchor =
                      (e.currentTarget.closest('[data-transform-key="chart"]') as HTMLElement | null) ||
                      e.currentTarget;
                    handleSelectObject(
                      {
                        kind: 'chart',
                        label: activeChart?.title || '차트',
                        chartType: activeChart?.type || 'bar',
                        transformKey: 'chart',
                      },
                      anchor
                    );
                  }}
                  title={editable ? '드래그하여 이동 · 모서리 핸들로 크기 조절' : undefined}
                  className={`w-full h-full flex flex-col items-center justify-center rounded-[3px] transition-all ${
                    editable ? 'cursor-move' : ''
                  } ${
                    editable && selectedObject?.kind !== 'chart'
                      ? 'hover:ring-1 hover:ring-[var(--studio-accent)]/40'
                      : ''
                  }`}
                >
                  <SlideChart
                    chart={activeChart}
                    currentTheme={currentTheme}
                    getFontSize={getFontSize}
                    onChangeType={editable ? onChangeChartType : undefined}
                  />
                </div>
              )}
            </FreeTransformObjectWrapper>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              <div className="py-10 px-12 border-y border-current/12 max-w-xl text-center">
                <p className="opacity-85 text-lg font-sans mb-3 font-medium">
                  수치 데이터 시각화 차트
                </p>
                <p className="opacity-60 text-sm font-sans leading-[1.8]">
                  슬라이드 본문에 <code className="px-2 py-0.5 font-mono border-b border-current/25">항목명: 85</code> 형식으로 데이터를 입력하면 실시간 차트가 생성됩니다.
                </p>
              </div>
              {(slide.items.length > 0 || slide.content.length > 0) && (
                <div className="w-full max-w-2xl space-y-2 opacity-75 text-[20px] font-sans">
                  {slide.items.map((it, iIdx) => (
                    <div key={iIdx} className="flex items-center gap-2">
                      <span className="opacity-40">—</span>
                      <span className="flex-1 min-w-0">{wrapEditable(it, it, { fieldHint: 'item' })}</span>
                    </div>
                  ))}
                  {slide.content.map((c, cIdx) => {
                    if (c.startsWith('### ')) {
                      const headingBody = c.replace(/^###\s+/, '');
                      return (
                        <h3 key={cIdx} className={`font-semibold text-[22px] ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                          {wrapEditable(
                            headingBody,
                            renderTextWithIcons(headingBody, 20, `${currentTheme.accent} inline-block mr-2`),
                            { fieldHint: 'heading', singleLine: true }
                          )}
                        </h3>
                      );
                    }
                    return (
                      <p key={cIdx}>
                        {wrapEditable(
                          c,
                          renderTextWithIcons(c, 20, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'content' }
                        )}
                      </p>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    // 4. 커버 표지 슬라이드 (Editorial Poster Cover)
    if (slide.type === 'cover' || slide.layoutPreset === 'cover' || slide.layoutPreset === 'title') {
      const coverImages = slide.images || [];
      const hasCoverImage = coverImages.length > 0;
      const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const orderedNonImageBlocks = (slide.bodyBlocks || []).filter(b => b.kind !== 'image');

      const renderCoverTextSection = (compact: boolean) => {
        if (orderedNonImageBlocks.length > 0) {
          // Group consecutive 'item' blocks so numbered agenda items stay together cleanly
          const groups: Array<{ type: 'items'; items: string[] } | { type: 'block'; block: (typeof orderedNonImageBlocks)[number] }> = [];
          for (const b of orderedNonImageBlocks) {
            if (b.kind === 'item') {
              const last = groups[groups.length - 1];
              if (last && last.type === 'items') {
                last.items.push(b.text);
              } else {
                groups.push({ type: 'items', items: [b.text] });
              }
            } else {
              groups.push({ type: 'block', block: b });
            }
          }

          return (
            <div className="space-y-4">
              {groups.map((grp, gIdx) => {
                if (grp.type === 'items') {
                  return (
                    <div
                      key={`grp-${gIdx}`}
                      className="pt-5 border-t border-current/12 space-y-2.5 opacity-86 leading-[1.72] font-sans"
                      style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(compact ? 24 : 26) }}
                    >
                      {grp.items.map((it, iIdx) => (
                        <div key={iIdx} className="flex items-baseline gap-4" style={{ fontSize: getFontSize(compact ? 24 : 26, `item:${iIdx}`) }}>
                          <span className="font-mono opacity-50 tabular-nums shrink-0" style={{ fontSize: getFontSize(16) }}>0{iIdx + 1}</span>
                          <span className="flex-1 min-w-0">
                            {wrapEditable(
                              it,
                              renderContentWithLinks(it, currentTheme, onNavigateToSlide),
                              { fieldHint: 'item', scaleKey: `item:${iIdx}` }
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }

                const b = grp.block;
                if (b.kind === 'heading' || b.text.startsWith('### ')) {
                  const headingTitle = b.text.replace(/^###\s+/, '');
                  return (
                    <h3
                      key={`grp-${gIdx}`}
                      className={`font-semibold tracking-[-0.01em] leading-[1.35] pt-2 ${currentTheme.accent}`}
                      style={{ fontFamily: headingFontFamily, fontSize: getFontSize(compact ? 28 : 32, `heading:${gIdx}`) }}
                    >
                      {wrapEditable(
                        headingTitle,
                        renderTextWithIcons(headingTitle, 26, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'heading', singleLine: true, scaleKey: `heading:${gIdx}` }
                      )}
                    </h3>
                  );
                }
                if (b.kind === 'quote' || b.text.startsWith('> ')) {
                  const quoteBody = b.text.replace(/^>\s*/, '');
                  return (
                    <blockquote
                      key={`grp-${gIdx}`}
                      className="py-3 border-y border-current/12 leading-[1.75] italic opacity-90"
                      style={{ fontFamily: headingFontFamily, fontSize: getFontSize(26, `quote:${gIdx}`) }}
                    >
                      {wrapEditable(
                        quoteBody,
                        renderTextWithIcons(quoteBody, 24, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'quote', scaleKey: `quote:${gIdx}` }
                      )}
                    </blockquote>
                  );
                }
                return (
                  <p
                    key={`grp-${gIdx}`}
                    className="opacity-86 leading-[1.76] font-sans"
                    style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(compact ? 24 : 26, `content:${gIdx}`) }}
                  >
                    {wrapEditable(
                      b.text,
                      renderContentWithLinks(b.text, currentTheme, onNavigateToSlide),
                      { fieldHint: 'content', scaleKey: `content:${gIdx}` }
                    )}
                  </p>
                );
              })}
            </div>
          );
        }

        return (
          <>
            {nonImageContent.length > 0 && (
              <div className="mb-5 space-y-3 opacity-82 text-[21px] leading-[1.78] font-sans" style={{ fontFamily: bodyFontFamily }}>
                {nonImageContent.map((c, cIdx) => {
                  if (c.startsWith('### ')) {
                    const headingBody = c.replace(/^###\s+/, '');
                    return (
                      <h3 key={cIdx} className={`font-semibold text-[24px] tracking-[-0.01em] ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                        {wrapEditable(
                          headingBody,
                          renderTextWithIcons(headingBody, 22, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'heading', singleLine: true }
                        )}
                      </h3>
                    );
                  }
                  return (
                    <p key={cIdx}>
                      {wrapEditable(
                        c,
                        renderContentWithLinks(c, currentTheme, onNavigateToSlide),
                        { fieldHint: 'content' }
                      )}
                    </p>
                  );
                })}
              </div>
            )}
            {slide.items.length > 0 && (
              <div className="pt-6 border-t border-current/12 space-y-2.5 opacity-78 text-[20px] leading-[1.75] font-sans" style={{ fontFamily: bodyFontFamily }}>
                {slide.items.map((it, iIdx) => (
                  <div key={iIdx} className="flex items-baseline gap-4">
                    <span className="font-mono text-xs opacity-45 tabular-nums">0{iIdx + 1}</span>
                    <span className="flex-1 min-w-0">
                      {wrapEditable(
                        it,
                        renderContentWithLinks(it, currentTheme, onNavigateToSlide),
                        { fieldHint: 'item' }
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        );
      };

      if (hasCoverImage) {
        return (
          <div className="w-full h-full grid grid-cols-12 gap-14 items-center text-left">
            {/* Left Column (7/12): Editorial Display Typography */}
            <div className="col-span-7 min-w-0 flex flex-col justify-center pr-2">
              {renderBadge(true)}
              {!showBadge && !hasIcon && (
                <div
                  className="w-16 h-[2px] mb-8"
                  style={{ backgroundColor: currentTheme.accentHex || currentTheme.previewColors?.accent || 'currentColor' }}
                />
              )}
              <h1
                className="font-semibold leading-[1.12] mb-6 tracking-[-0.025em] text-balance break-keep whitespace-pre-line slide-heading"
                style={{ fontSize: getFontSize(76, 'title'), fontFamily: headingFontFamily }}
              >
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 66, `${currentTheme.accent} inline-block mr-3`),
                  { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
                )}
              </h1>
              {slide.subtitle && (
                <h2
                  className="font-normal opacity-80 leading-[1.68] tracking-[0.01em] max-w-2xl mb-7 break-keep whitespace-pre-line slide-desc"
                  style={{ fontSize: getFontSize(30, 'subtitle'), fontFamily: bodyFontFamily }}
                >
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                  )}
                </h2>
              )}
              {renderCoverTextSection(true)}
              {slide.table && <div className="mt-5 w-full">{renderEditorialTable(slide.table, true)}</div>}
            </div>

            {/* Right Column (5/12): Single or Multi-Plate Editorial Gallery */}
            <div className="col-span-5 min-w-0 h-full max-h-[680px] flex flex-col justify-center">
              {coverImages.length === 1 ? (
                <SlideImageView
                  image={coverImages[0]}
                  currentTheme={currentTheme}
                  maxHeight="max-h-[620px]"
                  imageClassName="object-cover"
                />
              ) : coverImages.length === 2 ? (
                <div className="w-full h-full flex flex-col gap-5 justify-center">
                  <div className="flex-1 min-h-0">
                    <SlideImageView
                      image={coverImages[0]}
                      currentTheme={currentTheme}
                      maxHeight="max-h-[290px]"
                      imageClassName="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-h-0">
                    <SlideImageView
                      image={coverImages[1]}
                      currentTheme={currentTheme}
                      maxHeight="max-h-[290px]"
                      imageClassName="object-cover"
                    />
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col gap-4 justify-center">
                  <div className="min-h-0">
                    <SlideImageView
                      image={coverImages[0]}
                      currentTheme={currentTheme}
                      maxHeight="max-h-[340px]"
                      imageClassName="object-cover"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4 min-h-0">
                    <div className="min-w-0 min-h-0">
                      <SlideImageView
                        image={coverImages[1]}
                        currentTheme={currentTheme}
                        maxHeight="max-h-[220px]"
                        imageClassName="object-cover"
                      />
                    </div>
                    <div className="min-w-0 min-h-0 relative">
                      <SlideImageView
                        image={coverImages[2]}
                        currentTheme={currentTheme}
                        maxHeight="max-h-[220px]"
                        imageClassName="object-cover"
                      />
                      {coverImages.length > 3 && (
                        <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-[2px] bg-black/75 text-white font-mono text-[12px]">
                          +{coverImages.length - 3}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      return (
        <div className={`flex flex-col justify-between h-full ${alignClass}`}>
          <div className={`my-auto max-w-5xl ${slideAlign === 'center' ? 'mx-auto' : ''}`}>
            {renderBadge(true)}
            {!showBadge && !hasIcon && (
              <div
                className={`w-16 h-[2px] mb-12 ${slideAlign === 'center' ? 'mx-auto' : slideAlign === 'right' ? 'ml-auto' : ''}`}
                style={{ backgroundColor: currentTheme.accentHex || currentTheme.previewColors?.accent || 'currentColor' }}
              />
            )}
            <h1
              className="font-semibold leading-[1.12] mb-8 tracking-[-0.025em] text-balance break-keep whitespace-pre-line slide-heading"
              style={{ fontSize: getFontSize(98, 'title'), fontFamily: headingFontFamily }}
            >
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 82, `${currentTheme.accent} inline-block mr-3`),
                { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
              )}
            </h1>
            {slide.subtitle && (
              <h2
                className={`font-normal opacity-80 leading-[1.68] tracking-[0.01em] max-w-3xl break-keep whitespace-pre-line slide-desc ${slideAlign === 'center' ? 'mx-auto' : ''}`}
                style={{ fontSize: getFontSize(34, 'subtitle'), fontFamily: bodyFontFamily }}
              >
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 30, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                )}
              </h2>
            )}
            {nonImageContent.length > 0 && (
              <div className="mt-8 space-y-3 opacity-82 leading-[1.78] font-sans max-w-3xl" style={{ fontFamily: bodyFontFamily }}>
                {nonImageContent.map((c, cIdx) => {
                  if (c.startsWith('### ')) {
                    const headingBody = c.replace(/^###\s+/, '');
                    return (
                      <h3 key={cIdx} className={`font-semibold tracking-[-0.01em] pt-2 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily, fontSize: getFontSize(32, `heading:${cIdx}`) }}>
                        {wrapEditable(
                          headingBody,
                          renderTextWithIcons(headingBody, 28, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'heading', singleLine: true, scaleKey: `heading:${cIdx}` }
                        )}
                      </h3>
                    );
                  }
                  return (
                    <p key={cIdx} style={{ fontSize: getFontSize(26, `content:${cIdx}`) }}>
                      {wrapEditable(
                        c,
                        renderContentWithLinks(c, currentTheme, onNavigateToSlide),
                        { fieldHint: 'content', scaleKey: `content:${cIdx}` }
                      )}
                    </p>
                  );
                })}
              </div>
            )}
            {slide.table && <div className="mt-8 w-full text-left">{renderEditorialTable(slide.table, true)}</div>}
          </div>

          {slide.items.length > 0 && (
            <div
              className={`w-full pt-7 border-t border-current/12 flex flex-wrap gap-x-12 gap-y-3 opacity-75 tracking-[0.02em] font-sans ${
                slideAlign === 'center' ? 'justify-center' : slideAlign === 'right' ? 'justify-end' : 'justify-start'
              }`}
              style={{ fontFamily: bodyFontFamily }}
            >
              {slide.items.map((it, iIdx) => (
                <div key={iIdx} className="flex items-baseline gap-2.5" style={{ fontSize: getFontSize(22, `item:${iIdx}`) }}>
                  <span className="font-mono opacity-50 tabular-nums" style={{ fontSize: getFontSize(15) }}>0{iIdx + 1}</span>
                  <span>
                    {wrapEditable(
                      it,
                      renderContentWithLinks(it, currentTheme, onNavigateToSlide),
                      { fieldHint: 'item', singleLine: true, scaleKey: `item:${iIdx}` }
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 5. 비대칭 연차보고서형 통계/지표 스프레드 (stats / metrics)
    if (slide.type === 'stats' || slide.layoutPreset === 'stats' || slide.layoutPreset === 'stat' || slide.layoutPreset === 'metrics' || slide.layoutPreset === 'metric' || slide.layoutPreset === 'numbers') {
      const statItemEntries = slide.items.map((val) => ({ val, fromItem: true }));
      const statContentEntries = slide.content
        .filter((p) => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/))
        .map((val) => ({ val, fromItem: false }));
      const combinedEntries = [...statItemEntries, ...statContentEntries];
      const displayEntries =
        combinedEntries.length > 0
          ? combinedEntries
          : [{ val: slide.subtitle || '100%: 완료', fromItem: false, isSynthetic: true }];

      const parsedMetrics = displayEntries.map((entry: { val: string; fromItem: boolean; isSynthetic?: boolean }, idx) => {
        const val = entry.val;
        const colonIdx = val.indexOf(':');
        let num = '';
        let label = val;

        if (colonIdx !== -1) {
          num = val.slice(0, colonIdx).trim().replace(/^[-*]\s*/, '');
          label = val.slice(colonIdx + 1).trim();
        } else {
          const match = val.match(/(\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|개처|개교|가정|배|ms|fps|KB|MB)\b|\b\d+-FILE\b)/i);
          if (match) {
            num = match[1];
            label = val.replace(num, '').trim().replace(/^[-*:\s]+/, '');
          } else {
            num = String(idx + 1).padStart(2, '0');
            label = val.replace(/^[-*]\s*/, '');
          }
        }
        return {
          num: num || '01',
          label,
          raw: entry.isSynthetic ? '' : val,
          fromItem: entry.fromItem,
        };
      });

      const heroMetric = parsedMetrics[0];
      const secondaryMetrics = parsedMetrics.slice(1);

      return (
        <div className="w-full h-full grid grid-cols-12 gap-x-16 items-stretch text-left">
          {/* Left Focal Column (5/12): Title + Oversized Hero Metric */}
          <div className="col-span-5 flex flex-col justify-between pr-4">
            <div>
              {renderBadge()}
              <h2 className="font-semibold mb-4 tracking-[-0.02em] leading-[1.16] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(64, 'title'), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
                )}
              </h2>
              {slide.subtitle && (
                <p className="opacity-70 font-normal leading-[1.72] tracking-[0.01em] break-keep whitespace-pre-line slide-desc" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(29, 'subtitle') }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                  )}
                </p>
              )}
            </div>

            {heroMetric && (
              <div className="border-t border-current/18 pt-8 mt-6">
                <span className="font-mono tracking-[0.16em] opacity-60 tabular-nums block mb-4" style={{ fontSize: getFontSize(16) }}>
                  01 · 주요 지표
                </span>
                {heroMetric.raw
                  ? wrapEditable(
                      heroMetric.raw,
                      <div>
                        <div
                          className={`font-semibold tabular-nums leading-[0.95] tracking-[-0.03em] mb-4 ${currentTheme.accent}`}
                          style={{ fontSize: getFontSize(108, `${heroMetric.fromItem ? 'item' : 'content'}:0`), fontFamily: headingFontFamily }}
                        >
                          {heroMetric.num}
                        </div>
                        <div className="opacity-88 leading-[1.58] tracking-[0.01em] max-w-md" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28) }}>
                          {renderTextWithIcons(heroMetric.label, 24, `${currentTheme.accent} inline-block mr-1`)}
                        </div>
                      </div>,
                      { fieldHint: heroMetric.fromItem ? 'item' : 'content', scaleKey: `${heroMetric.fromItem ? 'item' : 'content'}:0` }
                    )
                  : (
                    <div>
                      <div
                        className={`font-semibold tabular-nums leading-[0.95] tracking-[-0.03em] mb-4 ${currentTheme.accent}`}
                        style={{ fontSize: getFontSize(108), fontFamily: headingFontFamily }}
                      >
                        {heroMetric.num}
                      </div>
                      <div className="opacity-88 leading-[1.58] tracking-[0.01em] max-w-md" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28) }}>
                        {renderTextWithIcons(heroMetric.label, 24, `${currentTheme.accent} inline-block mr-1`)}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* Right Unboxed Editorial Ledger (7/12) */}
          <div className="col-span-7 flex flex-col justify-center">
            {secondaryMetrics.length === 0 ? (
              <div className="border-t border-current/12 pt-8 opacity-55" style={{ fontSize: getFontSize(24) }}>
                핵심 성과 지표 요약
              </div>
            ) : secondaryMetrics.length <= 3 ? (
              <div className="w-full flex flex-col">
                {secondaryMetrics.map((m, idx) => (
                  <div
                    key={idx}
                    className="border-t border-current/12 py-8 first:border-t-0 first:pt-0"
                  >
                    {m.raw
                      ? wrapEditable(
                          m.raw,
                          <div className="grid grid-cols-12 gap-8 items-baseline">
                            <div
                              className={`col-span-5 font-semibold tabular-nums leading-none tracking-[-0.02em] ${currentTheme.accent}`}
                              style={{ fontFamily: headingFontFamily, fontSize: getFontSize(60, `${m.fromItem ? 'item' : 'content'}:${idx + 1}`) }}
                            >
                              {m.num}
                            </div>
                            <div className="col-span-7 opacity-88 leading-[1.64] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26) }}>
                              {renderTextWithIcons(m.label, 24, `${currentTheme.accent} inline-block mr-1`)}
                            </div>
                          </div>,
                          { fieldHint: m.fromItem ? 'item' : 'content', scaleKey: `${m.fromItem ? 'item' : 'content'}:${idx + 1}` }
                        )
                      : (
                        <div className="grid grid-cols-12 gap-8 items-baseline">
                          <div
                            className={`col-span-5 font-semibold tabular-nums leading-none tracking-[-0.02em] ${currentTheme.accent}`}
                            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(60) }}
                          >
                            {m.num}
                          </div>
                          <div className="col-span-7 opacity-88 leading-[1.64] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26) }}>
                            {renderTextWithIcons(m.label, 24, `${currentTheme.accent} inline-block mr-1`)}
                          </div>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="w-full grid grid-cols-2 gap-x-12 gap-y-9">
                {secondaryMetrics.map((m, idx) => (
                  <div
                    key={idx}
                    className="border-t border-current/12 pt-6 flex flex-col justify-between"
                  >
                    {m.raw
                      ? wrapEditable(
                          m.raw,
                          <div>
                            <div
                              className={`font-semibold tabular-nums leading-none tracking-[-0.02em] mb-3.5 ${currentTheme.accent}`}
                              style={{ fontFamily: headingFontFamily, fontSize: getFontSize(54, `${m.fromItem ? 'item' : 'content'}:${idx + 1}`) }}
                            >
                              {m.num}
                            </div>
                            <div className="opacity-86 leading-[1.62] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(24) }}>
                              {renderTextWithIcons(m.label, 22, `${currentTheme.accent} inline-block mr-1`)}
                            </div>
                          </div>,
                          { fieldHint: m.fromItem ? 'item' : 'content', scaleKey: `${m.fromItem ? 'item' : 'content'}:${idx + 1}` }
                        )
                      : (
                        <div>
                          <div
                            className={`font-semibold tabular-nums leading-none tracking-[-0.02em] mb-3.5 ${currentTheme.accent}`}
                            style={{ fontFamily: headingFontFamily, fontSize: getFontSize(54) }}
                          >
                            {m.num}
                          </div>
                          <div className="opacity-86 leading-[1.62] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(24) }}>
                            {renderTextWithIcons(m.label, 22, `${currentTheme.accent} inline-block mr-1`)}
                          </div>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

  return null;
}
