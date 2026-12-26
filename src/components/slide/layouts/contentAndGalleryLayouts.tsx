import React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { renderTextWithIcons } from '../../../utils/slideIcons';
import { SlideImageView } from '../SlideRendererImageView';
import { parseMarkdownImageToken, renderContentWithLinks } from '../slideTextEditingUtils';
import { SlideLayoutRenderContext } from './layoutTypes';

export function renderContentAndGalleryLayout(ctx: SlideLayoutRenderContext): React.ReactNode {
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

    // 6. 비대칭 에디토리얼 넘버드 리스트 (list) - 박스/배지 제거
    if (slide.type === 'list' || slide.layoutPreset === 'list' || slide.layoutPreset === 'bullets' || slide.layoutPreset === 'bullet') {
      const nonImgItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const listItems = nonImgItems.length > 0 ? nonImgItems : nonImgContent;
      const remainingContent = nonImgItems.length > 0 ? nonImgContent : [];

      return (
        <div className="w-full h-full grid grid-cols-12 gap-x-16 items-stretch text-left">
          {/* Left Anchor Column (4/12) */}
          <div className="col-span-4 flex flex-col justify-between pr-4">
            <div>
              {renderBadge()}
              <h2 className="font-semibold mb-4 tracking-[-0.02em] leading-[1.16] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(64, 'title'), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
                )}
              </h2>
              <div className="w-12 h-px bg-current opacity-20 my-6" />
              {slide.subtitle && (
                <p className="opacity-70 font-normal leading-[1.72] tracking-[0.01em] break-keep whitespace-pre-line slide-desc" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28, 'subtitle') }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                  )}
                </p>
              )}
            </div>

            {remainingContent.length > 0 && (
              <div className="border-t border-current/12 pt-6 opacity-80 leading-[1.75] space-y-2" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(22) }}>
                {remainingContent.map((c, cIdx) => {
                  if (c.startsWith('### ')) {
                    const headingBody = c.replace(/^###\s+/, '');
                    return (
                      <h3 key={cIdx} className={`font-semibold ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily, fontSize: getFontSize(26, `heading:${cIdx}`) }}>
                        {wrapEditable(
                          headingBody,
                          renderTextWithIcons(headingBody, 24, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'heading', singleLine: true, scaleKey: `heading:${cIdx}` }
                        )}
                      </h3>
                    );
                  }
                  return (
                    <p key={cIdx} style={{ fontSize: getFontSize(22, `content:${cIdx}`) }}>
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
          </div>

          {/* Right Ruled List Column (8/12) */}
          <div className="col-span-8 min-w-0 flex flex-col justify-center gap-6">
            {listItems.length > 0 && (
              <div className="w-full flex flex-col">
                {listItems.map((itm, iIdx) => (
                  <div
                    key={iIdx}
                    className="border-t border-current/12 py-6 first:border-t-0 first:pt-0 last:pb-0 flex items-baseline gap-8"
                  >
                    <span className={`font-mono tracking-[0.18em] tabular-nums opacity-60 shrink-0 ${currentTheme.accent}`} style={{ fontSize: getFontSize(17) }}>
                      {String(iIdx + 1).padStart(2, '0')}
                    </span>
                    <div
                      className="leading-[1.68] tracking-[0.01em] flex-1 min-w-0 opacity-92 font-sans"
                      style={{
                        fontFamily: bodyFontFamily,
                        fontSize: getFontSize(30, `${slide.items.length > 0 ? 'item' : 'content'}:${iIdx}`),
                      }}
                    >
                      {wrapEditable(
                        itm,
                        renderContentWithLinks(itm, currentTheme, onNavigateToSlide),
                        {
                          fieldHint: slide.items.length > 0 ? 'item' : 'content',
                          scaleKey: `${slide.items.length > 0 ? 'item' : 'content'}:${iIdx}`,
                        }
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {slide.table && renderEditorialTable(slide.table, true)}
          </div>
        </div>
      );
    }

    // 6-B. 본문 집중 레이아웃 (content-focus) - 긴 호흡의 글을 위한 서적형 에디토리얼 스프레드
    if (slide.type === 'content-focus' || slide.layoutPreset === 'content-focus' || slide.layoutPreset === 'reading' || slide.layoutPreset === 'text-focus') {
      const readingImages = slide.images || [];
      const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));
      const hasImage = readingImages.length > 0;

      return (
        <div className={`w-full h-full flex flex-col justify-center ${alignClass} max-w-5xl mx-auto`}>
          {/* Header */}
          <div className="mb-10 w-full">
            {renderBadge()}
            <h2 className="font-semibold mb-4 tracking-[-0.02em] slide-heading leading-[1.18] text-balance break-keep whitespace-pre-line" style={{ fontSize: getFontSize(62, 'title'), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-70 mb-7 font-normal leading-[1.72] tracking-[0.01em] max-w-3xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(29, 'subtitle'), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                )}
              </p>
            )}
            <div
              className="w-14 h-px opacity-25"
              style={{ backgroundColor: currentTheme.accentHex || 'currentColor' }}
            />
          </div>

          {/* Reading Column & Optional Inset Illustration */}
          <div className="flex-1 w-full grid grid-cols-12 gap-14 items-center my-auto overflow-hidden">
            <div className={`${hasImage ? 'col-span-7' : 'col-span-11'} flex flex-col justify-center space-y-6 text-left`}>
              {nonImageContent.map((para, pIdx) => {
                if (para.startsWith('### ')) {
                  const headingBody = para.replace(/^###\s+/, '');
                  return (
                    <h3
                      key={pIdx}
                      className={`font-semibold tracking-[-0.01em] leading-[1.32] slide-heading pt-2 ${currentTheme.accent}`}
                      style={{ fontSize: getFontSize(34, `heading:${pIdx}`), fontFamily: headingFontFamily }}
                    >
                      {wrapEditable(
                        headingBody,
                        renderTextWithIcons(headingBody, 30, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'heading', singleLine: true, scaleKey: `heading:${pIdx}` }
                      )}
                    </h3>
                  );
                }
                if (para.startsWith('> ')) {
                  const quoteBody = para.replace(/^>\s*/, '');
                  return (
                    <blockquote
                      key={pIdx}
                      className="py-4 my-2 border-y border-current/12 leading-[1.76] italic opacity-92"
                      style={{ fontSize: getFontSize(29, `quote:${pIdx}`), fontFamily: headingFontFamily }}
                    >
                      {wrapEditable(
                        quoteBody,
                        renderTextWithIcons(quoteBody, 26, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'quote', scaleKey: `quote:${pIdx}` }
                      )}
                    </blockquote>
                  );
                }
                const isFirst = pIdx === 0;
                const useDropCap = isFirst && para.trim().length > 32 && !para.startsWith('![');
                return (
                  <p
                    key={pIdx}
                    className={`max-w-[70ch] leading-[1.86] tracking-[0.012em] font-sans ${
                      isFirst ? 'opacity-95 font-medium' : 'opacity-86'
                    } ${
                      useDropCap
                        ? 'first-letter:float-left first-letter:text-[72px] first-letter:leading-[0.86] first-letter:mr-4 first-letter:mt-1 first-letter:font-sans first-letter:font-bold first-letter:tracking-[-0.03em]'
                        : ''
                    }`}
                    style={{ fontSize: getFontSize(isFirst ? 30 : 27, `content:${pIdx}`), fontFamily: bodyFontFamily }}
                  >
                    {wrapEditable(
                      para,
                      renderContentWithLinks(para, currentTheme, onNavigateToSlide),
                      { fieldHint: 'content', scaleKey: `content:${pIdx}` }
                    )}
                  </p>
                );
              })}

              {slide.items.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-current/10">
                  {slide.items.map((it, iIdx) => (
                    <div
                      key={iIdx}
                      className="leading-[1.78] tracking-[0.01em] opacity-88 flex items-baseline gap-4 font-sans"
                      style={{ fontSize: getFontSize(26, `item:${iIdx}`), fontFamily: bodyFontFamily }}
                    >
                      <span className={`${currentTheme.accent} opacity-55 select-none`}>—</span>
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
              )}

              {slide.table && <div className="pt-2 w-full">{renderEditorialTable(slide.table, hasImage)}</div>}
            </div>

            {/* Optional elegant editorial inset image */}
            {hasImage && (
              <div className="col-span-5 h-full max-h-[460px] flex items-center justify-center">
                <SlideImageView
                  image={readingImages[0]}
                  currentTheme={currentTheme}
                  maxHeight="max-h-[440px]"
                  imageClassName="object-cover"
                />
              </div>
            )}
          </div>
        </div>
      );
    }

    // 7. 비대칭 이미지 갤러리 및 자동 반응형 레이아웃 배치
    const isExplicitGallery = slide.type === 'gallery' || slide.layoutPreset === 'gallery' || slide.layoutPreset === 'image-gallery';
    const slideImages = slide.images || [];
    const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));

    // 7-A. 갤러리 레이아웃 (명시적 gallery 또는 2장 이상의 이미지 감지)
    if (isExplicitGallery || slideImages.length >= 2) {
      if (slideImages.length === 0) {
        return (
          <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
            {renderBadge()}
            <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading w-full" style={{ fontSize: getFontSize(62, 'title'), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-68 mb-8 font-normal leading-[1.7] tracking-[0.01em] break-keep whitespace-pre-line slide-desc w-full" style={{ fontSize: getFontSize(29, 'subtitle'), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                )}
              </p>
            )}
            <div className="flex-1 w-full rounded-[2px] border border-current/12 flex flex-col items-center justify-center p-10 my-auto">
              <ImageIcon className={`w-8 h-8 mb-5 opacity-40 ${currentTheme.accent}`} strokeWidth={1.3} />
              <h3 className="font-semibold mb-3 break-keep" style={{ fontFamily: headingFontFamily, fontSize: getFontSize(30) }}>
                이미지 갤러리 레이아웃
              </h3>
              <p className="opacity-68 leading-[1.78] max-w-md text-center font-sans break-keep" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(22) }}>
                이미지를 추가하면 비대칭 에디토리얼 비율로 자동 배치됩니다.
              </p>
            </div>
          </div>
        );
      }

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          <div className="w-full flex items-end justify-between mb-6 gap-12">
            <div className="flex-1 min-w-0">
              {renderBadge()}
              <h2 className="font-semibold mb-2 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(58, 'title'), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
                )}
              </h2>
              {slide.subtitle && (
                <p className="opacity-68 font-normal leading-[1.68] tracking-[0.01em] break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(28, 'subtitle'), fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                  )}
                </p>
              )}
            </div>
            <span className="font-mono tracking-[0.14em] opacity-55 tabular-nums shrink-0 pb-1" style={{ fontSize: getFontSize(16) }}>
              {String(slideImages.length).padStart(2, '0')} 도판
            </span>
          </div>

          {/* 비대칭 에디토리얼 갤러리 */}
          {slideImages.length === 1 ? (
            <div className="flex-1 w-full max-w-4xl mx-auto flex items-center justify-center my-auto">
              <SlideImageView image={slideImages[0]} currentTheme={currentTheme} maxHeight="max-h-[520px]" imageClassName="object-cover" />
            </div>
          ) : slideImages.length === 2 ? (
            <div className="flex-1 w-full grid grid-cols-12 gap-12 my-auto items-center">
              <div className="col-span-7 h-full max-h-[520px]">
                <SlideImageView image={slideImages[0]} currentTheme={currentTheme} maxHeight="max-h-[480px]" imageClassName="object-cover" />
              </div>
              <div className="col-span-5 h-full max-h-[440px] pt-10">
                <SlideImageView image={slideImages[1]} currentTheme={currentTheme} maxHeight="max-h-[390px]" imageClassName="object-cover" />
              </div>
            </div>
          ) : slideImages.length === 3 ? (
            <div className="flex-1 w-full grid grid-cols-12 gap-8 my-auto items-stretch">
              <div className="col-span-7 h-full max-h-[540px]">
                <SlideImageView image={slideImages[0]} currentTheme={currentTheme} maxHeight="max-h-[500px]" imageClassName="object-cover" />
              </div>
              <div className="col-span-5 flex flex-col gap-6 justify-between max-h-[540px]">
                <div className="flex-1 min-h-0">
                  <SlideImageView image={slideImages[1]} currentTheme={currentTheme} maxHeight="max-h-[225px]" imageClassName="object-cover" />
                </div>
                <div className="flex-1 min-h-0">
                  <SlideImageView image={slideImages[2]} currentTheme={currentTheme} maxHeight="max-h-[225px]" imageClassName="object-cover" />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-4 gap-8 my-auto items-stretch">
              {slideImages.map((img, idx) => (
                <div key={idx} className={idx % 2 === 1 ? 'pt-6' : ''}>
                  <SlideImageView
                    image={img}
                    currentTheme={currentTheme}
                    maxHeight="max-h-[400px]"
                    imageClassName="object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          {(nonImageContent.length > 0 || slide.items.length > 0) && (
            <div
              className={`mt-5 pt-4 border-t border-current/12 grid gap-x-10 gap-y-2.5 opacity-85 leading-[1.6] font-sans ${
                slide.items.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
              style={{ fontFamily: bodyFontFamily }}
            >
              {nonImageContent.map((c, cIdx) => {
                const isHeading = c.startsWith('### ');
                const clean = isHeading ? c.replace(/^###\s+/, '') : c;
                return (
                  <p
                    key={`c-${cIdx}`}
                    className={`break-keep ${isHeading ? `font-semibold ${currentTheme.accent}` : ''}`}
                    style={{ fontSize: getFontSize(isHeading ? 24 : 22, `${isHeading ? 'heading' : 'content'}:${cIdx}`) }}
                  >
                    {wrapEditable(
                      clean,
                      renderContentWithLinks(clean, currentTheme, onNavigateToSlide),
                      { fieldHint: isHeading ? 'heading' : 'content', scaleKey: `${isHeading ? 'heading' : 'content'}:${cIdx}` }
                    )}
                  </p>
                );
              })}
              {slide.items.map((it, iIdx) => (
                <div
                  key={`i-${iIdx}`}
                  className="flex items-baseline gap-3 break-keep"
                  style={{ fontSize: getFontSize(22, `item:${iIdx}`) }}
                >
                  <span className={`${currentTheme.accent} opacity-55 shrink-0`}>—</span>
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
          )}
        </div>
      );
    }

    // 7-B. 단일 이미지 + 텍스트/목록/표 -> 비대칭 분할 에디토리얼 레이아웃 (Split Image-Text)
    if (slideImages.length === 1 && (slide.items.length > 0 || nonImageContent.length > 0 || Boolean(slide.table))) {
      const isReverse = slide.align === 'right';

      return (
        <div className={`w-full h-full flex items-center gap-20 text-left ${isReverse ? 'flex-row-reverse' : ''}`}>
          {/* 텍스트/목록 컬럼 (52%) */}
          <div className="flex-1 flex flex-col justify-center space-y-6">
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
                <p className="opacity-72 mb-6 font-normal leading-[1.72] tracking-[0.01em] break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(30, 'subtitle'), fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                  )}
                </p>
              )}
              <div className="w-12 h-px bg-current opacity-20" />
            </div>

            {nonImageContent.length > 0 && (
              <div className="space-y-5">
                {nonImageContent.map((p, pIdx) => {
                  if (p.startsWith('### ')) {
                    const headingBody = p.replace(/^###\s+/, '');
                    return (
                      <h3 key={pIdx} className={`font-semibold tracking-[-0.01em] slide-heading ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily, fontSize: getFontSize(32, `heading:${pIdx}`) }}>
                        {wrapEditable(
                          headingBody,
                          renderTextWithIcons(headingBody, 28, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'heading', singleLine: true, scaleKey: `heading:${pIdx}` }
                        )}
                      </h3>
                    );
                  }
                  if (p.startsWith('> ')) {
                    const quoteBody = p.replace(/^>\s*/, '');
                    return (
                      <blockquote key={pIdx} className="py-4 border-y border-current/12 italic leading-[1.76] opacity-92" style={{ fontFamily: headingFontFamily, fontSize: getFontSize(28, `quote:${pIdx}`) }}>
                        {wrapEditable(
                          quoteBody,
                          renderTextWithIcons(quoteBody, 26, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'quote', scaleKey: `quote:${pIdx}` }
                        )}
                      </blockquote>
                    );
                  }
                  return (
                    <p key={pIdx} className="leading-[1.82] tracking-[0.012em] opacity-92 font-sans" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(27, `content:${pIdx}`) }}>
                      {wrapEditable(
                        p,
                        renderTextWithIcons(p, 24, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'content', scaleKey: `content:${pIdx}` }
                      )}
                    </p>
                  );
                })}
              </div>
            )}

            {slide.items.length > 0 && (
              <div className="space-y-4 pt-1">
                {slide.items.map((itm, iIdx) => (
                  <p key={iIdx} className="leading-[1.78] tracking-[0.01em] opacity-88 flex items-baseline gap-4 font-sans" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, `item:${iIdx}`) }}>
                    <span className={`${currentTheme.accent} opacity-55 shrink-0`}>—</span>
                    <span className="flex-1 min-w-0">
                      {wrapEditable(
                        itm,
                        renderTextWithIcons(itm, 24, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'item', scaleKey: `item:${iIdx}` }
                      )}
                    </span>
                  </p>
                ))}
              </div>
            )}

            {slide.table && renderEditorialTable(slide.table, true)}
          </div>

          {/* 이미지 컬럼 (46%) */}
          <div className="w-[46%] h-full max-h-[580px] flex items-center justify-center">
            <SlideImageView
              image={slideImages[0]}
              currentTheme={currentTheme}
              maxHeight="max-h-[580px]"
              imageClassName="object-cover"
            />
          </div>
        </div>
      );
    }

    // 7-C. 단일 이미지 히어로 슬라이드 (설명 최소)
    if (slideImages.length === 1 && slide.items.length === 0 && nonImageContent.length <= 1) {
      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading w-full" style={{ fontSize: getFontSize(62, 'title'), fontFamily: headingFontFamily }}>
            {wrapEditable(
              slide.title,
              renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
              { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
            )}
          </h2>
          {slide.subtitle && (
            <p className="opacity-68 mb-6 font-normal leading-[1.7] tracking-[0.01em] break-keep whitespace-pre-line slide-desc w-full" style={{ fontSize: getFontSize(29, 'subtitle'), fontFamily: bodyFontFamily }}>
              {wrapEditable(
                slide.subtitle,
                renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
              )}
            </p>
          )}

          <div className="flex-1 w-full max-w-[880px] aspect-video max-h-[520px] my-auto mx-auto flex items-center justify-center">
            <SlideImageView
              image={slideImages[0]}
              currentTheme={currentTheme}
              maxHeight="max-h-[520px]"
              imageClassName="object-cover"
            />
          </div>

          {nonImageContent.length > 0 && (
            <p className="mt-5 text-center opacity-75 leading-[1.7] font-sans w-full" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(24, 'content:0') }}>
              {wrapEditable(
                nonImageContent[0],
                renderTextWithIcons(nonImageContent[0], 22, `${currentTheme.accent} inline-block mr-1`),
                { fieldHint: 'content', scaleKey: 'content:0' }
              )}
            </p>
          )}
        </div>
      );
    }

    // 7-D. 기본 텍스트 / 에디토리얼 슬라이드 (인라인 이미지 및 표 파싱 포함)
    return (
      <div className={`w-full h-full flex flex-col justify-start ${alignClass} ${slide.table ? 'max-w-6xl' : 'max-w-5xl'}`}>
        {renderBadge()}
        <h2 className="font-semibold mb-4 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading w-full" style={{ fontSize: getFontSize(68, 'title'), fontFamily: headingFontFamily }}>
          {wrapEditable(
            slide.title,
            renderTextWithIcons(slide.title, 58, `${currentTheme.accent} inline-block mr-2`),
            { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
          )}
        </h2>
        {slide.subtitle && (
          <p className="opacity-68 mb-10 font-normal leading-[1.7] tracking-[0.01em] break-keep whitespace-pre-line slide-desc w-full" style={{ fontSize: getFontSize(31, 'subtitle'), fontFamily: bodyFontFamily }}>
            {wrapEditable(
              slide.subtitle,
              renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`),
              { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
            )}
          </p>
        )}

        <div className="flex-1 w-full flex flex-col justify-center space-y-6">
          {slide.content.map((p, pIdx) => {
            const inlineImg = parseMarkdownImageToken(p);
            if (inlineImg) {
              return (
                <div key={pIdx} className="my-4 w-full max-w-[640px] mx-auto aspect-video max-h-[360px] flex items-center justify-center">
                  <SlideImageView image={inlineImg} currentTheme={currentTheme} maxHeight="max-h-[360px]" imageClassName="object-cover" />
                </div>
              );
            }
            if (p.startsWith('### ')) {
              const headingBody = p.replace(/^###\s+/, '');
              return (
                <h3
                  key={pIdx}
                  className={`font-semibold mt-4 mb-2 tracking-[-0.01em] leading-[1.32] ${currentTheme.accent}`}
                  style={{ fontSize: getFontSize(36, `heading:${pIdx}`), fontFamily: headingFontFamily }}
                >
                  {wrapEditable(
                    headingBody,
                    renderTextWithIcons(headingBody, 32, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'heading', singleLine: true, scaleKey: `heading:${pIdx}` }
                  )}
                </h3>
              );
            }
            if (p.startsWith('> ')) {
              const quoteBody = p.replace(/^>\s*/, '');
              return (
                <blockquote
                  key={pIdx}
                  className="py-5 my-3 border-y border-current/12 leading-[1.68] italic opacity-92"
                  style={{ fontSize: getFontSize(33, `quote:${pIdx}`), fontFamily: headingFontFamily }}
                >
                  {wrapEditable(
                    quoteBody,
                    renderTextWithIcons(quoteBody, 30, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'quote', scaleKey: `quote:${pIdx}` }
                  )}
                </blockquote>
              );
            }
            return (
              <p key={pIdx} className="leading-[1.82] tracking-[0.012em] opacity-92" style={{ fontSize: getFontSize(29, `content:${pIdx}`), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  p,
                  renderContentWithLinks(p, currentTheme, onNavigateToSlide),
                  { fieldHint: 'content', scaleKey: `content:${pIdx}` }
                )}
              </p>
            );
          })}
          {slide.table && renderEditorialTable(slide.table)}
          {slide.items.map((itm, iIdx) => {
            const inlineItemImg = parseMarkdownImageToken(itm);
            if (inlineItemImg) {
              return (
                <div key={iIdx} className="my-2 w-full max-w-[440px] aspect-video max-h-[240px]">
                  <SlideImageView image={inlineItemImg} currentTheme={currentTheme} maxHeight="max-h-[240px]" imageClassName="object-cover" />
                </div>
              );
            }
            return (
              <p key={iIdx} className="leading-[1.78] tracking-[0.01em] opacity-90 flex items-baseline gap-4" style={{ fontSize: getFontSize(28, `item:${iIdx}`), fontFamily: bodyFontFamily }}>
                <span className={`${currentTheme.accent} opacity-55 shrink-0`}>—</span>
                <span className="flex-1 min-w-0">
                  {wrapEditable(
                    itm,
                    renderContentWithLinks(itm, currentTheme, onNavigateToSlide),
                    { fieldHint: 'item', scaleKey: `item:${iIdx}` }
                  )}
                </span>
              </p>
            );
          })}
        </div>
      </div>
    );
}
