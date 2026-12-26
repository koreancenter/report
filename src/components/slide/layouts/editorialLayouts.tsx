import React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { renderTextWithIcons } from '../../../utils/slideIcons';
import { parseMarkdownImageToken, renderContentWithLinks } from '../slideTextEditingUtils';
import { SlideImageView } from '../SlideRendererImageView';
import { SlideLayoutRenderContext } from './layoutTypes';

export function renderEditorialLayout(ctx: SlideLayoutRenderContext): React.ReactNode | null {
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

    // 0-A. 에디토리얼 매니페스토 / 대형 인용문 레이아웃 (quote / statement)
    if (slide.type === 'quote' || slide.layoutPreset === 'quote' || slide.layoutPreset === 'statement' || slide.layoutPreset === 'manifesto') {
      let quoteText = '';
      let author = '';
      const normalLines: string[] = [];
      const nonImgQuoteContent = slide.content.filter(l => !l.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgQuoteItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const quoteImages = slide.images || [];

      nonImgQuoteContent.forEach(line => {
        if (line.startsWith('> ')) {
          quoteText = (quoteText ? quoteText + '\n' : '') + line.replace(/^>\s*/, '');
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

      if (!quoteText && nonImgQuoteContent.length > 0) {
        quoteText = nonImgQuoteContent.join('\n');
      }
      if (!author && nonImgQuoteItems.length > 0) {
        author = nonImgQuoteItems[0];
        if (nonImgQuoteItems.length > 1) {
          normalLines.push(...nonImgQuoteItems.slice(1));
        }
      } else if (nonImgQuoteItems.length > 0) {
        normalLines.push(...nonImgQuoteItems);
      }

      if (!quoteText && author) {
        quoteText = author;
        author = '';
      }

      const hasQuoteImage = quoteImages.length > 0;
      const quoteBodyNode = (
        <>
          {slide.category && (
            <div className="mb-10">
              <span
                className={`tracking-[0.26em] uppercase opacity-55 ${currentTheme.accent}`}
                style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(17) }}
              >
                {slide.category}
              </span>
            </div>
          )}

          <div className="relative py-2">
            <div
              className={`w-12 h-[2px] mb-11 ${!hasQuoteImage && slideAlign === 'center' ? 'mx-auto' : !hasQuoteImage && slideAlign === 'right' ? 'ml-auto' : ''}`}
              style={{ backgroundColor: currentTheme.accentHex || currentTheme.previewColors?.accent || 'currentColor' }}
            />
            <p
              className={`italic leading-[1.42] tracking-[-0.005em] text-balance break-keep whitespace-pre-line slide-heading ${currentTheme.text}`}
              style={{ fontSize: getFontSize(hasQuoteImage ? 50 : 58, quoteText ? 'quote:0' : 'title'), fontFamily: headingFontFamily }}
            >
              {(() => {
                const rawQuote = quoteText || slide.title;
                const cleanQuote = rawQuote.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim();
                return (
                  <>
                    “{wrapEditable(
                      rawQuote,
                      renderTextWithIcons(cleanQuote, 50, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: quoteText ? 'quote' : 'title', singleLine: !quoteText, scaleKey: quoteText ? 'quote:0' : 'title' }
                    )}”
                  </>
                );
              })()}
            </p>

            {author && (
              <div className="mt-12 flex flex-wrap items-baseline gap-4">
                <span
                  className={`font-sans font-medium tracking-[0.03em] break-keep ${currentTheme.accent}`}
                  style={{ fontSize: getFontSize(28, 'item:0') }}
                >
                  {wrapEditable(
                    author,
                    renderTextWithIcons(author, 26, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'item', singleLine: true, scaleKey: 'item:0' }
                  )}
                </span>
                {slide.subtitle && (
                  <span
                    className="opacity-60 font-sans tracking-[0.02em] break-keep whitespace-pre-line slide-desc"
                    style={{ fontSize: getFontSize(22, 'subtitle') }}
                  >
                    — {wrapEditable(
                      slide.subtitle,
                      renderTextWithIcons(slide.subtitle, 22, `${currentTheme.accent} inline-block mr-1.5`),
                      { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                    )}
                  </span>
                )}
              </div>
            )}
          </div>

          {normalLines.length > 0 && (
            <div className="mt-12 pt-8 border-t border-current/12 space-y-3 leading-[1.82] opacity-80 font-sans max-w-4xl">
              {normalLines.map((nl, nIdx) => {
                if (nl.startsWith('### ')) {
                  const headingBody = nl.replace(/^###\s+/, '');
                  return (
                    <h3
                      key={nIdx}
                      className={`font-semibold tracking-[-0.01em] ${currentTheme.accent}`}
                      style={{ fontFamily: headingFontFamily, fontSize: getFontSize(28, `heading:${nIdx}`) }}
                    >
                      {wrapEditable(
                        headingBody,
                        renderTextWithIcons(headingBody, 26, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'heading', singleLine: true, scaleKey: `heading:${nIdx}` }
                      )}
                    </h3>
                  );
                }
                return (
                  <p key={nIdx} style={{ fontSize: getFontSize(25, `content:${nIdx}`) }}>
                    {wrapEditable(
                      nl,
                      renderTextWithIcons(nl, 24, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: 'content', scaleKey: `content:${nIdx}` }
                    )}
                  </p>
                );
              })}
            </div>
          )}
        </>
      );

      if (hasQuoteImage) {
        const isReverse = slideAlign === 'right';
        return (
          <div className={`w-full h-full flex items-center gap-16 text-left ${isReverse ? 'flex-row-reverse' : ''}`}>
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              {quoteBodyNode}
            </div>
            <div className="w-[38%] h-full max-h-[520px] flex items-center justify-center shrink-0">
              <SlideImageView
                image={quoteImages[0]}
                currentTheme={currentTheme}
                maxHeight="max-h-[500px]"
                imageClassName="object-cover"
              />
            </div>
          </div>
        );
      }

      return (
        <div className={`w-full h-full flex flex-col justify-center ${alignClass} max-w-5xl mx-auto`}>
          {quoteBodyNode}
        </div>
      );
    }

    // 0-B. 비대칭 에디토리얼 매거진 스프레드 / 룩북 컬렉션 (lookbook / grid / catalog)
    if (slide.type === 'lookbook' || slide.layoutPreset === 'lookbook' || slide.layoutPreset === 'grid' || slide.layoutPreset === 'catalog') {
      const cards: { title: string; desc: string; indexStr: string }[] = [];
      let currentCard: { title: string; desc: string; indexStr: string } | null = null;
      let cardIdx = 1;

      slide.content.forEach(line => {
        if (line.match(/^!\[(.*?)\]\s*\((.*?)\)$/)) return;
        if (line.startsWith('### ')) {
          if (currentCard) cards.push(currentCard);
          currentCard = {
            title: line.replace(/^###\s+/, ''),
            desc: '',
            indexStr: String(cardIdx++).padStart(2, '0')
          };
        } else if (currentCard) {
          currentCard.desc = (currentCard.desc ? currentCard.desc + ' ' : '') + line;
        }
      });
      if (currentCard) cards.push(currentCard);

      if (cards.length === 0) {
        slide.items.forEach((it, i) => {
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

      // 텍스트 문단만 존재하고 ### 헤더가 없던 경우에도 모든 내용을 항목 목록으로 보존
      if (cards.length === 0 && slide.content.length > 0) {
        slide.content.forEach((line) => {
          const cleanLine = line.replace(/^[-*]\s*/, '').trim();
          if (!cleanLine || cleanLine.match(/^!\[(.*?)\]\((.*?)\)$/)) return;
          const colonIdx = cleanLine.indexOf(':');
          if (colonIdx !== -1) {
            cards.push({
              title: cleanLine.slice(0, colonIdx).trim(),
              desc: cleanLine.slice(colonIdx + 1).trim(),
              indexStr: String(cards.length + 1).padStart(2, '0')
            });
          } else {
            cards.push({
              title: cleanLine.length > 36 ? cleanLine.slice(0, 36) + '...' : cleanLine,
              desc: cleanLine.length > 36 ? cleanLine : '',
              indexStr: String(cards.length + 1).padStart(2, '0')
            });
          }
        });
      }

      const leadCard = cards[0];
      const restCards = cards.slice(1);
      const lookbookImages = slide.images || [];

      return (
        <div className="w-full h-full grid grid-cols-12 gap-x-16 items-stretch text-left">
          {/* Left Editorial Anchor (4/12): Title & Lead Context */}
          <div className="col-span-4 flex flex-col justify-between pr-4">
            <div>
              {renderBadge()}
              <h2 className="font-semibold mb-5 tracking-[-0.02em] leading-[1.16] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(64, 'title'), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
                )}
              </h2>
              {slide.subtitle && (
                <p className="opacity-70 font-normal leading-[1.72] tracking-[0.01em] break-keep whitespace-pre-line slide-desc" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28, 'subtitle') }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                  )}
                </p>
              )}
              {lookbookImages.length > 0 && (
                <div className={`mt-7 grid gap-3 ${lookbookImages.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {lookbookImages.slice(0, 2).map((img, i) => (
                    <SlideImageView
                      key={i}
                      image={img}
                      currentTheme={currentTheme}
                      maxHeight={lookbookImages.length >= 2 ? 'max-h-[190px]' : 'max-h-[260px]'}
                      imageClassName="object-cover"
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="pt-8 border-t border-current/14 flex items-baseline justify-between opacity-60">
              <span className="font-sans tracking-[0.12em]" style={{ fontSize: getFontSize(16) }}>목차 색인</span>
              <span className="font-mono tabular-nums" style={{ fontSize: getFontSize(16) }}>{String(cards.length).padStart(2, '0')} 항목</span>
            </div>
          </div>

          {/* Right Asymmetric Editorial Spread (8/12): Zero card boxes */}
          <div className="col-span-8 flex flex-col justify-center">
            {cards.length === 3 && leadCard ? (
              <div className="w-full flex flex-col gap-10">
                {/* Lead Feature (01) */}
                <div className="border-t border-current/18 pt-7 pb-2 grid grid-cols-12 gap-8 items-start">
                  <div className="col-span-2">
                    <span className={`font-mono leading-none font-light tabular-nums opacity-75 ${currentTheme.accent}`} style={{ fontSize: getFontSize(46) }}>
                      {leadCard.indexStr}
                    </span>
                  </div>
                  <div className="col-span-10">
                    <h3 className="font-semibold tracking-[-0.015em] leading-[1.28] mb-3.5 slide-heading" style={{ fontFamily: headingFontFamily, fontSize: getFontSize(36, 'heading:0') }}>
                      {wrapEditable(
                        leadCard.title,
                        renderTextWithIcons(leadCard.title, 32, `${currentTheme.accent} inline-block mr-1`),
                        { fieldHint: 'heading', singleLine: true, scaleKey: 'heading:0' }
                      )}
                    </h3>
                    {leadCard.desc && (
                      <p className="opacity-84 leading-[1.76] tracking-[0.01em] max-w-3xl" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, 'content:0') }}>
                        {wrapEditable(
                          leadCard.desc,
                          renderTextWithIcons(leadCard.desc, 24, `${currentTheme.accent} inline-block mr-1`),
                          { fieldHint: 'content', scaleKey: 'content:0' }
                        )}
                      </p>
                    )}
                  </div>
                </div>

                {/* Staggered Two-Column Pair (02 & 03) */}
                <div className="grid grid-cols-2 gap-x-14">
                  {restCards.map((card, rIdx) => (
                    <div
                      key={rIdx}
                      className={`border-t border-current/12 pt-7 flex flex-col ${rIdx === 1 ? 'mt-8' : ''}`}
                    >
                      <span className={`font-mono tracking-[0.22em] tabular-nums opacity-65 mb-4 ${currentTheme.accent}`} style={{ fontSize: getFontSize(16) }}>
                        {card.indexStr}
                      </span>
                      <h3 className="font-semibold tracking-[-0.01em] leading-[1.32] mb-3.5 slide-heading" style={{ fontFamily: headingFontFamily, fontSize: getFontSize(31, `heading:${rIdx + 1}`) }}>
                        {wrapEditable(
                          card.title,
                          renderTextWithIcons(card.title, 28, `${currentTheme.accent} inline-block mr-1`),
                          { fieldHint: 'heading', singleLine: true, scaleKey: `heading:${rIdx + 1}` }
                        )}
                      </h3>
                      {card.desc && (
                        <p className="opacity-82 leading-[1.76] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(24, `content:${rIdx + 1}`) }}>
                          {wrapEditable(
                            card.desc,
                            renderTextWithIcons(card.desc, 22, `${currentTheme.accent} inline-block mr-1`),
                            { fieldHint: 'content', scaleKey: `content:${rIdx + 1}` }
                          )}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : cards.length === 2 ? (
              <div className="grid grid-cols-12 gap-x-12 items-start">
                <div className="col-span-7 border-t border-current/18 pt-8">
                  <span className={`font-mono tracking-[0.22em] tabular-nums opacity-65 block mb-5 ${currentTheme.accent}`} style={{ fontSize: getFontSize(16) }}>
                    {cards[0].indexStr}
                  </span>
                  <h3 className="font-semibold tracking-[-0.015em] leading-[1.28] mb-5 slide-heading" style={{ fontFamily: headingFontFamily, fontSize: getFontSize(38, 'heading:0') }}>
                    {wrapEditable(
                      cards[0].title,
                      renderTextWithIcons(cards[0].title, 34, `${currentTheme.accent} inline-block mr-1`),
                      { fieldHint: 'heading', singleLine: true, scaleKey: 'heading:0' }
                    )}
                  </h3>
                  {cards[0].desc && (
                    <p className="opacity-85 leading-[1.78] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, 'content:0') }}>
                      {wrapEditable(
                        cards[0].desc,
                        renderTextWithIcons(cards[0].desc, 24, `${currentTheme.accent} inline-block mr-1`),
                        { fieldHint: 'content', scaleKey: 'content:0' }
                      )}
                    </p>
                  )}
                </div>
                <div className="col-span-5 border-t border-current/12 pt-8 mt-14">
                  <span className={`font-mono tracking-[0.22em] tabular-nums opacity-60 block mb-5 ${currentTheme.accent}`} style={{ fontSize: getFontSize(16) }}>
                    {cards[1].indexStr}
                  </span>
                  <h3 className="font-semibold tracking-[-0.01em] leading-[1.32] mb-4 slide-heading" style={{ fontFamily: headingFontFamily, fontSize: getFontSize(32, 'heading:1') }}>
                    {wrapEditable(
                      cards[1].title,
                      renderTextWithIcons(cards[1].title, 28, `${currentTheme.accent} inline-block mr-1`),
                      { fieldHint: 'heading', singleLine: true, scaleKey: 'heading:1' }
                    )}
                  </h3>
                  {cards[1].desc && (
                    <p className="opacity-80 leading-[1.78] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(24, 'content:1') }}>
                      {wrapEditable(
                        cards[1].desc,
                        renderTextWithIcons(cards[1].desc, 22, `${currentTheme.accent} inline-block mr-1`),
                        { fieldHint: 'content', scaleKey: 'content:1' }
                      )}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className={`w-full grid ${cards.length === 1 ? 'grid-cols-1 max-w-2xl' : 'grid-cols-2 gap-x-14 gap-y-10'}`}>
                {cards.map((card, cIdx) => (
                  <div
                    key={cIdx}
                    className={`border-t border-current/12 pt-6 flex flex-col ${cIdx % 2 === 1 && cards.length >= 4 ? 'mt-4' : ''}`}
                  >
                    <span className={`font-mono tracking-[0.2em] tabular-nums opacity-65 mb-3.5 ${currentTheme.accent}`} style={{ fontSize: getFontSize(16) }}>
                      {card.indexStr}
                    </span>
                    <h3 className="font-semibold tracking-[-0.01em] leading-[1.32] mb-3 slide-heading" style={{ fontFamily: headingFontFamily, fontSize: getFontSize(31, `heading:${cIdx}`) }}>
                      {wrapEditable(
                        card.title,
                        renderTextWithIcons(card.title, 28, `${currentTheme.accent} inline-block mr-1`),
                        { fieldHint: 'heading', singleLine: true, scaleKey: `heading:${cIdx}` }
                      )}
                    </h3>
                    {card.desc && (
                      <p className="opacity-82 leading-[1.76] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(24, `content:${cIdx}`) }}>
                        {wrapEditable(
                          card.desc,
                          renderTextWithIcons(card.desc, 22, `${currentTheme.accent} inline-block mr-1`),
                          { fieldHint: 'content', scaleKey: `content:${cIdx}` }
                        )}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 0-B2. 비주얼 분할 레이아웃 (visual-split / image-split)
    if (slide.type === 'visual-split' || slide.layoutPreset === 'visual-split' || slide.layoutPreset === 'image-split') {
      const visualImages = slide.images || [];
      const nonImgContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const isReverse = slideAlign === 'right';

      return (
        <div className={`w-full h-full flex items-center gap-16 text-left ${isReverse ? 'flex-row-reverse' : ''}`}>
          {/* 텍스트/목록 컬럼 */}
          <div className="flex-1 min-w-0 flex flex-col justify-center space-y-6">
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

            {nonImgContent.length > 0 && (
              <div className="space-y-5">
                {nonImgContent.map((p, pIdx) => {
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
                        renderContentWithLinks(p, currentTheme, onNavigateToSlide),
                        { fieldHint: 'content', scaleKey: `content:${pIdx}` }
                      )}
                    </p>
                  );
                })}
              </div>
            )}

            {nonImgItems.length > 0 && (
              <div className="space-y-4 pt-1">
                {nonImgItems.map((itm, iIdx) => (
                  <p key={iIdx} className="leading-[1.78] tracking-[0.01em] opacity-88 flex items-baseline gap-4 font-sans" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, `item:${iIdx}`) }}>
                    <span className={`${currentTheme.accent} opacity-55 shrink-0`}>—</span>
                    <span className="flex-1 min-w-0">
                      {wrapEditable(
                        itm,
                        renderContentWithLinks(itm, currentTheme, onNavigateToSlide),
                        { fieldHint: 'item', scaleKey: `item:${iIdx}` }
                      )}
                    </span>
                  </p>
                ))}
              </div>
            )}

            {slide.table && renderEditorialTable(slide.table, true)}
          </div>

          {/* 이미지 컬럼 */}
          <div className="w-[46%] h-full max-h-[580px] flex items-center justify-center shrink-0">
            {visualImages.length > 0 ? (
              <SlideImageView
                image={visualImages[0]}
                currentTheme={currentTheme}
                maxHeight="max-h-[580px]"
                imageClassName="object-cover"
              />
            ) : (
              <div className="w-full h-[460px] rounded-[3px] border border-dashed border-current/22 flex flex-col items-center justify-center p-8 text-center">
                <ImageIcon className={`w-8 h-8 mb-4 opacity-40 ${currentTheme.accent}`} strokeWidth={1.3} />
                <p className="font-medium opacity-75 mb-2" style={{ fontFamily: headingFontFamily, fontSize: getFontSize(24) }}>
                  비주얼 이미지 영역
                </p>
                <p className="opacity-60 mb-5 max-w-xs break-keep" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(18) }}>
                  이미지를 삽입하면 이 영역에 고해상도 비주얼이 배치됩니다.
                </p>
                {editable && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.dispatchEvent(new CustomEvent('atelier-open-image-drawer'));
                    }}
                    className="h-9 px-4 rounded-[3px] border border-current/25 text-[15px] font-medium opacity-85 hover:opacity-100 hover:bg-current/6 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    이미지 추가
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 0-C. 4:6 비대칭 분할 내러티브 레이아웃 (split / narrative / feature)
    if (slide.type === 'split' || slide.layoutPreset === 'split' || slide.layoutPreset === 'narrative') {
      const nonImgSplitContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgSplitItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const splitImages = slide.images || [];
      const isReverse = slideAlign === 'right';

      return (
        <div className={`w-full h-full flex items-stretch gap-20 ${isReverse ? 'flex-row-reverse text-right' : 'text-left'}`}>
          {/* Left Column (40%): Typographic Focal Point */}
          <div className={`w-[40%] flex flex-col justify-center ${isReverse ? 'pl-4' : 'pr-4'}`}>
            <div>
              {renderBadge()}
              <h2 className="font-semibold leading-[1.16] tracking-[-0.02em] mb-7 text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(70, 'title'), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 60, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
                )}
              </h2>
              <div className={`w-12 h-px bg-current opacity-20 mb-7 ${isReverse ? 'ml-auto' : ''}`} />
              {slide.subtitle && (
                <p className="opacity-72 leading-[1.74] tracking-[0.01em] font-sans break-keep whitespace-pre-line slide-desc" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(29, 'subtitle') }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                  )}
                </p>
              )}
              {splitImages.length > 0 && (
                <div className="mt-8 w-full max-h-[260px]">
                  <SlideImageView
                    image={splitImages[0]}
                    currentTheme={currentTheme}
                    maxHeight="max-h-[250px]"
                    imageClassName="object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column (60%): Spacious Narrative Body & Points */}
          <div className="flex-1 min-w-0 flex flex-col justify-center space-y-8 text-left">
            {nonImgSplitContent.map((p, pIdx) => {
              if (p.startsWith('### ')) {
                const headingBody = p.replace(/^###\s+/, '');
                return (
                  <h3 key={pIdx} className={`font-semibold tracking-[-0.01em] leading-[1.32] pt-2 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily, fontSize: getFontSize(34, `heading:${pIdx}`) }}>
                    {wrapEditable(
                      headingBody,
                      renderTextWithIcons(headingBody, 30, `${currentTheme.accent} inline-block mr-2`),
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
                <p key={pIdx} className="leading-[1.82] tracking-[0.012em] opacity-92 font-sans" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(28, `content:${pIdx}`) }}>
                  {wrapEditable(
                    p,
                    renderContentWithLinks(p, currentTheme, onNavigateToSlide),
                    { fieldHint: 'content', scaleKey: `content:${pIdx}` }
                  )}
                </p>
              );
            })}

            {nonImgSplitItems.length > 0 && (
              <div className="space-y-5 pt-2">
                {nonImgSplitItems.map((itm, iIdx) => (
                  <div key={iIdx} className="flex items-baseline gap-6 leading-[1.78] tracking-[0.01em] opacity-90 font-sans border-t border-current/10 pt-5 first:border-t-0 first:pt-0" style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(27, `item:${iIdx}`) }}>
                    <span className={`font-mono tracking-[0.18em] opacity-55 tabular-nums shrink-0 ${currentTheme.accent}`} style={{ fontSize: getFontSize(16) }}>0{iIdx + 1}</span>
                    <span className="flex-1 min-w-0">
                      {wrapEditable(
                        itm,
                        renderContentWithLinks(itm, currentTheme, onNavigateToSlide),
                        { fieldHint: 'item', scaleKey: `item:${iIdx}` }
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {slide.table && renderEditorialTable(slide.table, true)}
          </div>
        </div>
      );
    }

    // 1. 모던 에디토리얼 명세서 레이아웃 (terminal / specification)
    if (slide.type === 'terminal' || slide.layoutPreset === 'terminal') {
      const nonImgTermContent = slide.content.filter(l => !l.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgTermItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));

      return (
        <div className="w-full h-full flex flex-col justify-center text-left max-w-5xl">
          <div className="w-full flex items-baseline justify-between pb-5 mb-8 border-b border-current/15">
            <div className="flex-1 min-w-0 pr-6">
              {renderBadge()}
              <h2 className="font-semibold tracking-[-0.015em] leading-[1.2] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontFamily: headingFontFamily, fontSize: getFontSize(52, 'title') }}>
                {slide.title
                  ? wrapEditable(
                      slide.title,
                      renderTextWithIcons(slide.title, 44, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
                    )
                  : '명세 및 기록'}
              </h2>
            </div>
            <span className="font-sans tracking-[0.12em] opacity-55 shrink-0" style={{ fontSize: getFontSize(16) }}>세부 명세</span>
          </div>

          {slide.subtitle && (
            <div className={`opacity-78 mb-8 leading-[1.7] break-keep whitespace-pre-line slide-desc ${currentTheme.accent}`} style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(26, 'subtitle') }}>
              {wrapEditable(
                slide.subtitle,
                renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
              )}
            </div>
          )}

          <div className="py-8 border-y border-current/12 flex flex-col justify-start gap-5 overflow-hidden font-mono">
            {nonImgTermContent.map((line, lIdx) => {
              const isHeading = line.startsWith('### ');
              const cleanLine = isHeading ? line.replace(/^###\s+/, '') : line;
              return (
                <div
                  key={lIdx}
                  className={`leading-[1.78] flex items-baseline gap-5 ${isHeading ? currentTheme.accent + ' font-semibold' : ''}`}
                  style={{ fontSize: getFontSize(isHeading ? 28 : 25, isHeading ? `heading:${lIdx}` : `content:${lIdx}`) }}
                >
                  <span className={`opacity-50 tabular-nums select-none ${currentTheme.accent}`} style={{ fontSize: getFontSize(16) }}>{String(lIdx + 1).padStart(2, '0')}</span>
                  <span className="opacity-92 flex-1 min-w-0">
                    {wrapEditable(
                      cleanLine,
                      renderTextWithIcons(cleanLine, 24, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: isHeading ? 'heading' : 'content', scaleKey: isHeading ? `heading:${lIdx}` : `content:${lIdx}` }
                    )}
                  </span>
                </div>
              );
            })}
            {nonImgTermItems.map((it, iIdx) => (
              <div key={iIdx} className="leading-[1.78] flex items-baseline gap-5" style={{ fontSize: getFontSize(25, `item:${iIdx}`) }}>
                <span className={`opacity-50 tabular-nums select-none ${currentTheme.accent}`} style={{ fontSize: getFontSize(16) }}>{String(nonImgTermContent.length + iIdx + 1).padStart(2, '0')}</span>
                <span className="opacity-90 flex-1 min-w-0">
                  {wrapEditable(
                    it,
                    renderTextWithIcons(it, 24, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'item', scaleKey: `item:${iIdx}` }
                  )}
                </span>
              </div>
            ))}
          </div>
          {slide.table && <div className="mt-6">{renderEditorialTable(slide.table, false)}</div>}
        </div>
      );
    }


    // 2. 비대칭 2열 에디토리얼 대조 레이아웃 (two-column)
    if (slide.type === 'two-column' || slide.layoutPreset === 'two-column' || slide.layoutPreset === '2-column' || slide.layoutPreset === 'compare' || slide.layoutPreset === 'comparison') {
      interface TwoColEntry {
        text: string;
        kind: 'item' | 'content' | 'quote' | 'image';
        scaleKey: string;
      }

      let col1Title = 'OVERVIEW';
      let col2Title = 'DETAILS';
      let col1HasEditableHeading = false;
      let col2HasEditableHeading = false;
      let col1Entries: TwoColEntry[] = [];
      let col2Entries: TwoColEntry[] = [];

      const bodyBlocks = slide.bodyBlocks || [];
      const headingBlockIndices: number[] = [];
      bodyBlocks.forEach((b, idx) => {
        if (b.kind === 'heading' || b.text.startsWith('### ')) {
          headingBlockIndices.push(idx);
        }
      });

      const nonH3Content = slide.content.filter((l) => !l.startsWith('### '));
      const allTextEntries = [
        ...nonH3Content.map((l) => l.replace(/^[-*]\s*/, '')),
        ...slide.items,
      ].filter(Boolean);

      if (headingBlockIndices.length >= 2) {
        let itemCounter = 0;
        let contentCounter = 0;
        let quoteCounter = 0;
        const mapBlock = (b: (typeof bodyBlocks)[number]): TwoColEntry => {
          const clean = b.text.replace(/^[-*]\s*/, '');
          if (b.kind === 'item') {
            return { text: clean, kind: 'item', scaleKey: `item:${itemCounter++}` };
          }
          if (b.kind === 'quote' || b.text.startsWith('> ')) {
            return { text: b.text.replace(/^>\s*/, ''), kind: 'quote', scaleKey: `quote:${quoteCounter++}` };
          }
          if (b.kind === 'image') {
            return { text: b.text, kind: 'image', scaleKey: `image:${contentCounter++}` };
          }
          return { text: clean, kind: 'content', scaleKey: `content:${contentCounter++}` };
        };

        col1Title = bodyBlocks[headingBlockIndices[0]].text.replace(/^###\s+/, '');
        col2Title = bodyBlocks[headingBlockIndices[1]].text.replace(/^###\s+/, '');
        col1HasEditableHeading = true;
        col2HasEditableHeading = true;
        col1Entries = bodyBlocks
          .slice(headingBlockIndices[0] + 1, headingBlockIndices[1])
          .filter((b) => b.kind !== 'heading' && !b.text.startsWith('### '))
          .map(mapBlock);
        col2Entries = bodyBlocks
          .slice(headingBlockIndices[1] + 1)
          .filter((b) => b.kind !== 'heading' && !b.text.startsWith('### '))
          .map(mapBlock);
      } else if (slide.items.length > 0 && nonH3Content.length > 0) {
        col1Title = headingBlockIndices.length === 1
          ? bodyBlocks[headingBlockIndices[0]].text.replace(/^###\s+/, '')
          : 'OVERVIEW';
        col1HasEditableHeading = headingBlockIndices.length === 1;
        col2Title = 'KEY POINTS';
        col1Entries = nonH3Content.map((c, idx) => ({
          text: c.replace(/^[-*]\s*/, ''),
          kind: 'content',
          scaleKey: `content:${idx}`,
        }));
        col2Entries = slide.items.map((it, idx) => ({
          text: it,
          kind: 'item',
          scaleKey: `item:${idx}`,
        }));
      } else if (allTextEntries.length > 0) {
        const half = Math.ceil(allTextEntries.length / 2);
        const isItemsOnly = nonH3Content.length === 0 && slide.items.length > 0;
        col1Entries = allTextEntries.slice(0, half).map((t, idx) => ({
          text: t,
          kind: isItemsOnly ? 'item' : 'content',
          scaleKey: `${isItemsOnly ? 'item' : 'content'}:${idx}`,
        }));
        col2Entries = allTextEntries.slice(half).map((t, idx) => ({
          text: t,
          kind: isItemsOnly ? 'item' : 'content',
          scaleKey: `${isItemsOnly ? 'item' : 'content'}:${half + idx}`,
        }));
      }

      const renderColEntry = (entry: TwoColEntry, idx: number, baseFontPx: number, opacityClass: string) => {
        const img = entry.kind === 'image' ? parseMarkdownImageToken(entry.text) : parseMarkdownImageToken(entry.text);
        if (img) {
          return (
            <div key={idx} className="my-2">
              <SlideImageView image={img} currentTheme={currentTheme} maxHeight="max-h-[280px]" />
            </div>
          );
        }
        return (
          <div
            key={idx}
            className={`leading-[1.78] tracking-[0.01em] ${opacityClass} flex items-baseline gap-4 break-keep`}
            style={{ fontFamily: bodyFontFamily, fontSize: getFontSize(baseFontPx, entry.scaleKey) }}
          >
            <span className={`${currentTheme.accent} opacity-50 shrink-0`}>—</span>
            <span className="flex-1 min-w-0 break-keep">
              {wrapEditable(
                entry.text,
                renderContentWithLinks(entry.text, currentTheme, onNavigateToSlide),
                { fieldHint: entry.kind === 'item' ? 'item' : entry.kind === 'quote' ? 'quote' : 'content', scaleKey: entry.scaleKey }
              )}
            </span>
          </div>
        );
      };

      return (
        <div className={`w-full h-full flex flex-col justify-between ${alignClass}`}>
          <div className="w-full">
            {renderBadge()}
            <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(66, 'title'), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 56, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true, scaleKey: 'title' }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-68 mb-10 font-normal leading-[1.72] tracking-[0.01em] max-w-4xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(29, 'subtitle'), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true, scaleKey: 'subtitle' }
                )}
              </p>
            )}
          </div>

          {allTextEntries.length === 0 && slide.table ? (
            <div className="flex-1 w-full flex flex-col justify-center text-left my-auto pt-4">
              {renderEditorialTable(slide.table)}
            </div>
          ) : (
            <div className="flex-1 w-full flex flex-col justify-center gap-6 my-auto pt-4 text-left">
              <div className="w-full grid grid-cols-12 gap-x-16 items-start">
                <div className="col-span-6 border-t border-current/18 pt-7 flex flex-col gap-6">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3
                      className={`font-semibold tracking-[-0.01em] break-keep whitespace-pre-line slide-heading flex-1 min-w-0 ${currentTheme.accent}`}
                      style={{ fontFamily: headingFontFamily, fontSize: getFontSize(34, 'heading:0') }}
                    >
                      {col1HasEditableHeading
                        ? wrapEditable(
                            col1Title,
                            renderTextWithIcons(col1Title, 28, `${currentTheme.accent} inline-block mr-1.5`),
                            { fieldHint: 'heading', singleLine: true, scaleKey: 'heading:0' }
                          )
                        : col1Title}
                    </h3>
                    <span className="font-mono opacity-45 tabular-nums shrink-0" style={{ fontSize: getFontSize(16) }}>01</span>
                  </div>
                  <div className="space-y-5">
                    {col1Entries.map((entry, cIdx) => renderColEntry(entry, cIdx, 26, 'opacity-88'))}
                  </div>
                </div>

                <div className="col-span-6 border-t border-current/25 pt-7 mt-4 flex flex-col gap-6">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3
                      className={`font-semibold tracking-[-0.01em] break-keep whitespace-pre-line slide-heading flex-1 min-w-0 ${currentTheme.accent}`}
                      style={{ fontFamily: headingFontFamily, fontSize: getFontSize(34, 'heading:1') }}
                    >
                      {col2HasEditableHeading
                        ? wrapEditable(
                            col2Title,
                            renderTextWithIcons(col2Title, 28, `${currentTheme.accent} inline-block mr-1.5`),
                            { fieldHint: 'heading', singleLine: true, scaleKey: 'heading:1' }
                          )
                        : col2Title}
                    </h3>
                    <span className="font-mono opacity-45 tabular-nums shrink-0" style={{ fontSize: getFontSize(16) }}>02</span>
                  </div>
                  <div className="space-y-5">
                    {col2Entries.map((entry, cIdx) => renderColEntry(entry, cIdx, 26, 'opacity-92'))}
                  </div>
                </div>
              </div>
              {slide.table && renderEditorialTable(slide.table, true)}
            </div>
          )}
        </div>
      );
    }

  return null;
}
