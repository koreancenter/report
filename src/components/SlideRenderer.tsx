import React from 'react';
import { motion } from 'motion/react';
import { SlideData, SlideTheme, TransitionType } from '../types';
import { getSlideCategory } from '../utils/slideUtils';
import { SlideChart } from './SlideChart';
import { getFontFamilyValue } from '../utils/fontUtils';
import { SlideIconSvg, renderTextWithIcons } from '../utils/slideIcons';
import { SlideImageView, parseMarkdownImageToken } from './SlideImageView';

export { SlideImageView, parseMarkdownImageToken };

export interface SlideRendererProps {
  slide: SlideData;
  currentTheme: SlideTheme;
  transitionType?: TransitionType;
  transitionDuration?: number;
}

export const SlideRenderer = React.memo(function SlideRenderer({ 
  slide, 
  currentTheme,
  transitionType = 'none',
  transitionDuration = 0.3
}: SlideRendererProps) {
  // 슬라이드 내 텍스트 밀도 자동 감지 (오버플로우 방지)
  const totalCharCount = (slide.title + (slide.subtitle || '') + slide.content.join(' ') + slide.items.join(' ')).length;
  const totalItems = slide.items.length + slide.content.length;
  const densityFactor = 
    totalCharCount > 500 || totalItems > 8 ? 0.76 :
    totalCharCount > 320 || totalItems > 5 ? 0.86 :
    totalCharCount > 200 ? 0.94 :
    1.0;

  const getFontSize = (baseSize: number) => {
    const mult = 
      slide.fontSize === 'large' ? 1.18 :
      slide.fontSize === 'xl' ? 1.38 :
      slide.fontSize === 'xxl' ? 1.6 :
      1.0;
    const scaledBase = Math.round(baseSize * mult * densityFactor);
    return `clamp(${Math.round(scaledBase * 0.5)}px, ${scaledBase}px, ${Math.round(scaledBase * 1.5)}px)`;
  };

  const slideAlign = slide.align || 'left';
  const alignClass = 
    slideAlign === 'center' ? 'text-center items-center' :
    slideAlign === 'right' ? 'text-right items-end' :
    'text-left items-start';

  const badgeText = getSlideCategory(slide) || currentTheme.categoryBadge;
  const showBadge = badgeText && badgeText !== '없음' && badgeText !== 'none';
  const hasIcon = Boolean(slide.icon);

  // Curated typography font cascade (Heading & Body distinction)
  const headingFontFamily = slide.fontFamily 
    ? getFontFamilyValue(slide.fontFamily) 
    : 'var(--slide-heading-font, var(--slide-font-family, serif))';

  const bodyFontFamily = slide.fontFamily 
    ? getFontFamilyValue(slide.fontFamily) 
    : 'var(--slide-body-font, var(--slide-font-family, sans-serif))';

  const renderBadge = (isCover: boolean = false) => {
    if (!showBadge && !hasIcon) return null;
    return (
      <div className={`flex items-center gap-3.5 mb-8 shrink-0 ${slideAlign === 'center' ? 'self-center justify-center' : slideAlign === 'right' ? 'self-end justify-end' : 'self-start justify-start'}`}>
        {hasIcon && (
          <div className={`p-2.5 md:p-3 rounded-xl border flex items-center justify-center ${currentTheme.cardBg} ${currentTheme.accentBorder} ${currentTheme.accent}`}>
            <SlideIconSvg id={slide.icon!} size={isCover ? 38 : 26} strokeWidth={1.8} />
          </div>
        )}
        {showBadge && (
          <div 
            className={`text-[18px] tracking-[0.2em] font-medium uppercase ${currentTheme.accent}`}
            style={{ fontFamily: headingFontFamily }}
          >
            {badgeText}
          </div>
        )}
      </div>
    );
  };

  const renderSlideBody = () => {
    // 0-A. 에디토리얼 매니페스토 / 대형 인용문 레이아웃 (quote / statement)
    if (slide.type === 'quote' || slide.layoutPreset === 'quote' || slide.layoutPreset === 'statement' || slide.layoutPreset === 'manifesto') {
      let quoteText = '';
      let author = '';
      const normalLines: string[] = [];

      slide.content.forEach(line => {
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

      if (!quoteText && slide.content.length > 0) {
        quoteText = slide.content.join('\n');
      }
      if (!author && slide.items.length > 0) {
        author = slide.items[0];
      }

      return (
        <div className={`w-full h-full flex flex-col justify-center ${alignClass} max-w-5xl mx-auto`}>
          <div className="flex items-center gap-3 mb-6">
            <span className="text-[15px] font-mono tracking-[0.3em] uppercase opacity-50">
              {slide.category || 'MANIFESTO & STATEMENT'}
            </span>
          </div>

          <div className="relative border-l-2 border-current/25 pl-10 md:pl-14 py-2">
            <p 
              className={`italic leading-[1.3] tracking-tight ${currentTheme.text}`}
              style={{ fontSize: getFontSize(48), fontFamily: headingFontFamily }}
            >
              “{renderTextWithIcons(quoteText || slide.title, 44, `${currentTheme.accent} inline-block mr-2`)}”
            </p>

            {author && (
              <div className="mt-8 flex items-center gap-4">
                <div className="w-8 h-px bg-current/40" />
                <span className={`text-[24px] font-medium tracking-wide ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                  {renderTextWithIcons(author, 22, `${currentTheme.accent} inline-block mr-2`)}
                </span>
                {slide.subtitle && (
                  <span className="text-[18px] opacity-50" style={{ fontFamily: bodyFontFamily }}>
                    • {slide.subtitle}
                  </span>
                )}
              </div>
            )}
          </div>

          {normalLines.length > 0 && (
            <div className="mt-10 space-y-2 text-[22px] opacity-75 pl-10 md:pl-14" style={{ fontFamily: bodyFontFamily }}>
              {normalLines.map((nl, nIdx) => (
                <p key={nIdx}>{renderTextWithIcons(nl, 20, `${currentTheme.accent} inline-block mr-2`)}</p>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 0-B. 에디토리얼 그리드 / 룩북 컬렉션 (lookbook / grid / catalog)
    if (slide.type === 'lookbook' || slide.layoutPreset === 'lookbook' || slide.layoutPreset === 'grid' || slide.layoutPreset === 'catalog') {
      const cards: { title: string; desc: string; indexStr: string }[] = [];
      let currentCard: { title: string; desc: string; indexStr: string } | null = null;
      let cardIdx = 1;

      slide.content.forEach(line => {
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

      if (cards.length === 0 && slide.images && slide.images.length > 0) {
        slide.images.forEach((img, i) => {
          cards.push({
            title: img.caption || img.alt || `사역 현장 0${i + 1}`,
            desc: '',
            indexStr: String(i + 1).padStart(2, '0'),
            imageUrl: img.url
          } as any);
        });
      }

      const gridCols = cards.length <= 2 ? 'grid-cols-2' : cards.length === 3 ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-4';

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-2 tracking-tight" style={{ fontSize: getFontSize(60), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 52, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-8 font-normal" style={{ fontSize: getFontSize(28), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          <div className={`flex-1 w-full grid ${gridCols} gap-6 my-auto items-stretch`}>
            {cards.map((card: any, cIdx) => (
              <div 
                key={cIdx}
                className={`p-6 rounded-2xl border flex flex-col justify-between transition-all overflow-hidden ${currentTheme.cardBg} ${currentTheme.accentBorder}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4 pb-2 border-b border-current/10">
                    <span className={`font-mono text-sm tracking-widest font-semibold ${currentTheme.accent}`}>
                      MISSION // {card.indexStr}
                    </span>
                    <span className="text-xs opacity-40 uppercase tracking-widest font-mono">ARCHIVE</span>
                  </div>
                  {card.imageUrl && (
                    <div className="w-full h-44 mb-4">
                      <SlideImageView
                        image={{ url: card.imageUrl, alt: card.title }}
                        currentTheme={currentTheme}
                        maxHeight="h-44"
                        showCaption={false}
                      />
                    </div>
                  )}
                  <h3 className="text-[26px] font-bold tracking-tight mb-2" style={{ fontFamily: headingFontFamily }}>
                    {renderTextWithIcons(card.title, 22, `${currentTheme.accent} inline-block mr-1`)}
                  </h3>
                  {card.desc && (
                    <p className="text-[18px] opacity-80 leading-relaxed" style={{ fontFamily: bodyFontFamily }}>
                      {renderTextWithIcons(card.desc, 16, `${currentTheme.accent} inline-block mr-1`)}
                    </p>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-current/10 flex items-center justify-between">
                  <span className="text-xs tracking-widest uppercase opacity-40 font-mono">사역 현장 기록</span>
                  <span className={`text-sm font-mono ${currentTheme.accent}`}>→</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 0-C. 4:6 분할 내러티브 레이아웃 (split / narrative / feature / visual-split)
    if (slide.type === 'split' || slide.layoutPreset === 'split' || slide.layoutPreset === 'narrative' || slide.layoutPreset === 'visual-split') {
      const splitImages = slide.images || [];
      const hasImage = splitImages.length > 0;

      if (hasImage) {
        return (
          <div className="w-full h-full flex items-stretch gap-10">
            {/* Left Column (46%): Typographic Focal Point & Narrative */}
            <div className="w-[46%] flex flex-col justify-between pr-6 border-r border-current/15">
              <div>
                {renderBadge()}
                <h2 className="font-bold leading-[1.08] tracking-tight mb-4" style={{ fontSize: getFontSize(62), fontFamily: headingFontFamily }}>
                  {renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`)}
                </h2>
                {slide.subtitle && (
                  <p className="opacity-70 leading-relaxed text-[24px] mb-5" style={{ fontFamily: bodyFontFamily }}>
                    {renderTextWithIcons(slide.subtitle, 22, `${currentTheme.accent} inline-block mr-2`)}
                  </p>
                )}

                {slide.content.length > 0 && (
                  <div className="space-y-3.5 text-[22px] opacity-85" style={{ fontFamily: bodyFontFamily }}>
                    {slide.content.map((p, pIdx) => {
                      if (p.startsWith('### ')) {
                        return (
                          <h3 key={pIdx} className={`text-[26px] font-bold tracking-tight mt-2 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                            {renderTextWithIcons(p.replace(/^###\s+/, ''), 24, `${currentTheme.accent} inline-block mr-2`)}
                          </h3>
                        );
                      }
                      if (p.startsWith('> ')) {
                        return (
                          <blockquote key={pIdx} className={`p-4 border-l-2 text-[22px] italic leading-relaxed ${currentTheme.cardBg} ${currentTheme.accentBorder}`} style={{ fontFamily: headingFontFamily }}>
                            {renderTextWithIcons(p.replace(/^>\s*/, ''), 20, `${currentTheme.accent} inline-block mr-2`)}
                          </blockquote>
                        );
                      }
                      return (
                        <p key={pIdx} className="leading-relaxed">
                          {renderTextWithIcons(p, 20, `${currentTheme.accent} inline-block mr-2`)}
                        </p>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bottom Prayer / Highlights Bullets */}
              {slide.items.length > 0 && (
                <div className="pt-4 border-t border-current/10 space-y-2 mt-4">
                  {slide.items.map((itm, iIdx) => (
                    <div key={iIdx} className="flex items-start gap-3 text-[20px] leading-relaxed opacity-90" style={{ fontFamily: bodyFontFamily }}>
                      <span className={`font-mono text-xs mt-1.5 opacity-50 ${currentTheme.accent}`}>0{iIdx + 1}</span>
                      <span className="flex-1">{renderTextWithIcons(itm, 19, `${currentTheme.accent} inline-block mr-2`)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column (54%): High-Resolution Visual Showcase */}
            <div className="flex-1 flex flex-col justify-center items-center h-full max-h-[580px] my-auto pl-2">
              {splitImages.length === 1 ? (
                <SlideImageView
                  image={splitImages[0]}
                  currentTheme={currentTheme}
                  maxHeight="max-h-[560px]"
                  imageClassName="object-cover"
                />
              ) : (
                <div className="grid grid-cols-2 gap-4 w-full h-full max-h-[560px]">
                  {splitImages.slice(0, 4).map((img, idx) => (
                    <SlideImageView
                      key={idx}
                      image={img}
                      currentTheme={currentTheme}
                      maxHeight="max-h-[270px]"
                      imageClassName="object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }

      return (
        <div className="w-full h-full flex items-stretch gap-12">
          {/* Left Column (42%): Typographic Focal Point */}
          <div className="w-[42%] flex flex-col justify-between pr-8 border-r border-current/15">
            <div>
              {renderBadge()}
              <h2 className="font-bold leading-[1.08] tracking-tight mb-6" style={{ fontSize: getFontSize(68), fontFamily: headingFontFamily }}>
                {renderTextWithIcons(slide.title, 60, `${currentTheme.accent} inline-block mr-2`)}
              </h2>
              {slide.subtitle && (
                <p className="opacity-70 leading-relaxed text-[28px]" style={{ fontFamily: bodyFontFamily }}>
                  {renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`)}
                </p>
              )}
            </div>
          </div>

          {/* Right Column (58%): Narrative Body & Points */}
          <div className="flex-1 flex flex-col justify-center space-y-6 pl-4">
            {slide.content.map((p, pIdx) => {
              if (p.startsWith('### ')) {
                return (
                  <h3 key={pIdx} className={`text-[32px] font-bold tracking-tight mt-2 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                    {renderTextWithIcons(p.replace(/^###\s+/, ''), 28, `${currentTheme.accent} inline-block mr-2`)}
                  </h3>
                );
              }
              return (
                <p key={pIdx} className="text-[26px] leading-relaxed opacity-90" style={{ fontFamily: bodyFontFamily }}>
                  {renderTextWithIcons(p, 24, `${currentTheme.accent} inline-block mr-2`)}
                </p>
              );
            })}

            {slide.items.map((itm, iIdx) => (
              <div key={iIdx} className="flex items-start gap-4 text-[26px] leading-relaxed opacity-90" style={{ fontFamily: bodyFontFamily }}>
                <span className={`font-mono text-sm mt-1.5 opacity-50 ${currentTheme.accent}`}>0{iIdx + 1}</span>
                <span className="flex-1">{renderTextWithIcons(itm, 24, `${currentTheme.accent} inline-block mr-2`)}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 0-D. 아젠다 / 전시 도록 목차 (agenda / toc / index)
    if (slide.type === 'agenda' || slide.type === 'toc' || slide.layoutPreset === 'agenda' || slide.layoutPreset === 'toc' || slide.layoutPreset === 'index') {
      const agendaItems = slide.items.length > 0 ? slide.items : slide.content;

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <div className="w-full flex items-end justify-between border-b pb-4 mb-10 border-current/15">
            <div>
              <span className="text-xs font-mono tracking-[0.3em] uppercase opacity-50 block mb-2">INDEX & CATALOGUE</span>
              <h2 className="font-bold tracking-tight" style={{ fontSize: getFontSize(62), fontFamily: headingFontFamily }}>
                {renderTextWithIcons(slide.title || 'AGENDA', 55, `${currentTheme.accent} inline-block mr-2`)}
              </h2>
            </div>
            {slide.subtitle && (
              <div className="text-[22px] opacity-60 pb-1 max-w-md text-right" style={{ fontFamily: bodyFontFamily }}>
                {slide.subtitle}
              </div>
            )}
          </div>

          <div className="flex-1 w-full flex flex-col justify-center space-y-5">
            {agendaItems.map((item, idx) => {
              const colonIdx = item.indexOf(':');
              let mainText = item;
              let subNote = '';
              if (colonIdx !== -1) {
                mainText = item.slice(0, colonIdx).trim().replace(/^[-*]\s*/, '');
                subNote = item.slice(colonIdx + 1).trim();
              } else {
                mainText = item.replace(/^[-*]\s*/, '');
              }

              return (
                <div 
                  key={idx}
                  className="flex items-center gap-6 group py-2"
                >
                  <span className={`font-mono text-[24px] font-semibold tabular-nums opacity-60 ${currentTheme.accent}`}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  
                  <span className="text-[32px] font-medium tracking-tight" style={{ fontFamily: bodyFontFamily }}>
                    {renderTextWithIcons(mainText, 28, `${currentTheme.accent} inline-block mr-2`)}
                  </span>

                  <div className="flex-1 border-b border-dotted border-current/25 mx-2 h-0" />

                  {subNote ? (
                    <span className="text-[20px] opacity-60 tracking-wider" style={{ fontFamily: bodyFontFamily }}>
                      {subNote}
                    </span>
                  ) : (
                    <span className="text-[16px] font-mono opacity-40 uppercase tracking-widest">
                      SECTION // 0{idx + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 1. 모던 에디토리얼 코드 / 로그 레이아웃 (terminal / dos)
    if (slide.type === 'terminal' || slide.layoutPreset === 'terminal') {
      return (
        <div className="w-full h-full flex flex-col justify-start text-left font-mono">
          <div className="w-full flex items-center justify-between border-b pb-3 mb-6 border-current/15">
            <div className="flex items-center gap-2">
              <span className="text-[20px] font-bold tracking-wider">{slide.title || 'SPECIFICATION & LOG'}</span>
            </div>
            <div className="text-[15px] opacity-50 tracking-wider">ARCHITECTURE / VERIFIED</div>
          </div>

          {slide.subtitle && (
            <div className={`text-[24px] opacity-80 mb-6 ${currentTheme.accent}`} style={{ fontFamily: bodyFontFamily }}>
              {slide.subtitle}
            </div>
          )}

          <div className={`flex-1 p-8 rounded-xl border ${currentTheme.cardBg} ${currentTheme.accentBorder} flex flex-col justify-start gap-4 overflow-hidden`}>
            {slide.content.map((line, lIdx) => (
              <div key={lIdx} className="text-[26px] leading-relaxed flex items-start gap-3">
                <span className={`${currentTheme.accent} select-none opacity-60`}>—</span>
                <span className="opacity-95">{renderTextWithIcons(line, 24, `${currentTheme.accent} inline-block mr-2`)}</span>
              </div>
            ))}
            {slide.items.map((it, iIdx) => (
              <div key={iIdx} className="text-[26px] leading-relaxed flex items-start gap-3 pl-4">
                <span className={`${currentTheme.accent} select-none opacity-60`}>·</span>
                <span className="opacity-90">{renderTextWithIcons(it, 24, `${currentTheme.accent} inline-block mr-2`)}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 2. 2열 비교 분할 레이아웃 (two-column)
    if (slide.type === 'two-column' || slide.layoutPreset === 'two-column' || slide.layoutPreset === '2-column') {
      const h3Indices: number[] = [];
      slide.content.forEach((line, idx) => {
        if (line.startsWith('### ')) h3Indices.push(idx);
      });

      let col1Title = 'OVERVIEW';
      let col2Title = 'DETAILS';
      let col1Content: string[] = [];
      let col2Content: string[] = [];

      if (h3Indices.length >= 2) {
        col1Title = slide.content[h3Indices[0]].replace(/^###\s+/, '');
        col2Title = slide.content[h3Indices[1]].replace(/^###\s+/, '');
        col1Content = slide.content.slice(h3Indices[0] + 1, h3Indices[1]);
        col2Content = slide.content.slice(h3Indices[1] + 1);
      } else {
        const half = Math.ceil(slide.items.length / 2) || 1;
        col1Content = slide.items.slice(0, half).map(i => `- ${i}`);
        col2Content = slide.items.slice(half).map(i => `- ${i}`);
      }

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-3 tracking-tight" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-8 font-normal" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          <div className="flex-1 w-full grid grid-cols-2 gap-10 mt-2 text-left">
            <div className={`p-8 rounded-2xl border flex flex-col gap-5 ${currentTheme.cardBg} ${currentTheme.accentBorder}`}>
              <h3 className={`text-[32px] font-semibold border-b pb-3 border-current/15 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                {col1Title}
              </h3>
              <div className="space-y-4">
                {col1Content.map((c, cIdx) => {
                  const cleanText = c.replace(/^[-*]\s*/, '');
                  const img = parseMarkdownImageToken(cleanText);
                  if (img) {
                    return (
                      <div key={cIdx} className="my-2">
                        <SlideImageView image={img} currentTheme={currentTheme} maxHeight="max-h-[280px]" />
                      </div>
                    );
                  }
                  return (
                    <div key={cIdx} className="text-[26px] leading-relaxed flex items-start gap-3" style={{ fontFamily: bodyFontFamily }}>
                      <span className={`${currentTheme.accent} opacity-60 mt-0.5`}>—</span>
                      <span>{renderTextWithIcons(cleanText, 24, `${currentTheme.accent} inline-block mr-2`)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`p-8 rounded-2xl border flex flex-col gap-5 ${currentTheme.cardBg} ${currentTheme.accentBorder}`}>
              <h3 className={`text-[32px] font-semibold border-b pb-3 border-current/15 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                {col2Title}
              </h3>
              <div className="space-y-4">
                {col2Content.map((c, cIdx) => {
                  const cleanText = c.replace(/^[-*]\s*/, '');
                  const img = parseMarkdownImageToken(cleanText);
                  if (img) {
                    return (
                      <div key={cIdx} className="my-2">
                        <SlideImageView image={img} currentTheme={currentTheme} maxHeight="max-h-[280px]" />
                      </div>
                    );
                  }
                  return (
                    <div key={cIdx} className="text-[26px] leading-relaxed flex items-start gap-3" style={{ fontFamily: bodyFontFamily }}>
                      <span className={`${currentTheme.accent} opacity-60 mt-0.5`}>—</span>
                      <span>{renderTextWithIcons(cleanText, 24, `${currentTheme.accent} inline-block mr-2`)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 3. 차트 레이아웃
    if (((slide.layoutPreset && ['chart', 'bar-chart', 'line-chart', 'bar', 'line'].includes(slide.layoutPreset)) || slide.type === 'chart')) {
      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-2 tracking-tight" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-6 font-normal" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}
          {slide.chart ? (
            <div className="flex-1 w-full flex flex-col items-center justify-center">
              <SlideChart chart={slide.chart} currentTheme={currentTheme} getFontSize={getFontSize} />
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center opacity-40 text-lg" style={{ fontFamily: bodyFontFamily }}>
              수치 데이터를 입력하면 시각화 차트가 즉시 렌더링됩니다.
            </div>
          )}
        </div>
      );
    }

    // 4. 커버 표지 슬라이드
    if (slide.type === 'cover') {
      const coverImages = slide.images || [];
      const hasCoverImage = coverImages.length > 0;

      if (hasCoverImage) {
        return (
          <div className="w-full h-full flex items-center gap-12 text-left">
            {/* Left Column: Typography */}
            <div className="flex-1 flex flex-col justify-center">
              {renderBadge(true)}
              {!showBadge && !hasIcon && (
                <div className="w-[120px] h-1 rounded-full mb-8 bg-current opacity-25"></div>
              )}
              <h1 
                className="font-bold leading-[1.12] mb-6 tracking-tight"
                style={{ fontSize: getFontSize(72), fontFamily: headingFontFamily }}
              >
                {renderTextWithIcons(slide.title, 64, `${currentTheme.accent} inline-block mr-3`)}
              </h1>
              {slide.subtitle && (
                <h2 
                  className="font-normal opacity-85 leading-relaxed max-w-2xl mb-8"
                  style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}
                >
                  {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
                </h2>
              )}
              {slide.items.length > 0 && (
                <div className="space-y-2 opacity-75 text-[22px]" style={{ fontFamily: bodyFontFamily }}>
                  {slide.items.map((it, iIdx) => (
                    <div key={iIdx} className="flex items-center gap-2">
                      <span className="opacity-40">—</span>
                      <span>{it}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-10 text-[14px] tracking-[0.25em] opacity-40 uppercase" style={{ fontFamily: headingFontFamily }}>
                EDITORIAL ARCHITECTURE • PURE TYPOGRAPHY
              </div>
            </div>

            {/* Right Column: Hero Visual Frame */}
            <div className="w-[45%] h-full max-h-[580px] flex items-center justify-center">
              <SlideImageView
                image={coverImages[coverImages.length - 1] || coverImages[0]}
                currentTheme={currentTheme}
                maxHeight="max-h-[580px]"
                imageClassName="object-cover"
              />
            </div>
          </div>
        );
      }

      return (
        <div className={`flex flex-col justify-center h-full ${alignClass}`}>
          {renderBadge(true)}
          {!showBadge && !hasIcon && (
            <div className="w-[120px] h-1 rounded-full mb-8 bg-current opacity-25"></div>
          )}
          <h1 
            className="font-bold leading-[1.15] mb-6 tracking-tight"
            style={{ fontSize: getFontSize(86), fontFamily: headingFontFamily }}
          >
            {renderTextWithIcons(slide.title, 75, `${currentTheme.accent} inline-block mr-3`)}
          </h1>
          {slide.subtitle && (
            <h2 
              className="font-normal opacity-85 leading-relaxed max-w-4xl"
              style={{ fontSize: getFontSize(36), fontFamily: bodyFontFamily }}
            >
              {renderTextWithIcons(slide.subtitle, 32, `${currentTheme.accent} inline-block mr-2`)}
            </h2>
          )}
          {slide.items.length > 0 && (
            <div className="mt-8 space-y-2 opacity-75 text-[22px]" style={{ fontFamily: bodyFontFamily }}>
              {slide.items.map((it, iIdx) => (
                <div key={iIdx} className="flex items-center gap-2">
                  <span className="opacity-40">—</span>
                  <span>{it}</span>
                </div>
              ))}
            </div>
          )}
          <div className="mt-14 text-[16px] tracking-[0.25em] opacity-40 uppercase" style={{ fontFamily: headingFontFamily }}>
            EDITORIAL ARCHITECTURE • PURE TYPOGRAPHY
          </div>
        </div>
      );
    }

    // 5. 통계/지표 슬라이드 (stats) - 핵심 지표와 레이블이 선택된 서체 세트를 온전히 반영
    if (slide.type === 'stats') {
      const combinedItems = [...slide.items, ...slide.content];
      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-3 tracking-tight" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-8 font-normal" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-3 gap-6 my-auto">
            {combinedItems.map((val, idx) => {
              const colonIdx = val.indexOf(':');
              let num = '';
              let label = val;

              if (colonIdx !== -1) {
                num = val.slice(0, colonIdx).trim().replace(/^[-*]\s*/, '');
                label = val.slice(colonIdx + 1).trim();
              } else {
                const match = val.match(/(\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|배|ms|fps|KB|MB|개교|개처|가정)\b|\b\d+-FILE\b)/i);
                if (match) {
                  num = match[1];
                  label = val.replace(num, '').trim().replace(/^[-*:\s]+/, '');
                }
              }

              return (
                <div 
                  key={idx} 
                  className={`p-8 rounded-2xl border flex flex-col justify-between ${currentTheme.cardBg} ${currentTheme.accentBorder}`}
                >
                  <div 
                    className={`text-[62px] font-bold tabular-nums leading-none mb-3 ${currentTheme.accent}`}
                    style={{ fontFamily: headingFontFamily }}
                  >
                    {num || '01'}
                  </div>
                  <div 
                    className="text-[24px] opacity-85 leading-snug"
                    style={{ fontFamily: bodyFontFamily }}
                  >
                    {renderTextWithIcons(label, 22, `${currentTheme.accent} inline-block mr-1`)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 6. 리스트 슬라이드 (list)
    if (slide.type === 'list') {
      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-3 tracking-tight" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-8 font-normal" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          <div className="flex-1 w-full flex flex-col justify-center space-y-6">
            {slide.items.map((itm, iIdx) => (
              <div 
                key={iIdx} 
                className={`p-6 rounded-xl border flex items-center gap-6 ${currentTheme.cardBg} ${currentTheme.accentBorder}`}
              >
                <div 
                  className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-[18px] tabular-nums ${currentTheme.accentBg} ${currentTheme.accent}`}
                  style={{ fontFamily: headingFontFamily }}
                >
                  {String(iIdx + 1).padStart(2, '0')}
                </div>
                <div className="text-[30px] leading-snug flex-1" style={{ fontFamily: bodyFontFamily }}>
                  {renderTextWithIcons(itm, 26, `${currentTheme.accent} inline-block mr-2`)}
                </div>
              </div>
            ))}
            {slide.content.length > 0 && (
              <div className="mt-4 opacity-75 text-[22px]" style={{ fontFamily: bodyFontFamily }}>
                {slide.content.map((c, cIdx) => (
                  <p key={cIdx}>{renderTextWithIcons(c, 20, `${currentTheme.accent} inline-block mr-2`)}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 7. 이미지 감지 및 자동 반응형 레이아웃 배치
    const slideImages = slide.images || [];
    const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));

    // 7-A. 다중 이미지 슬라이드 (2장 이상) -> 반응형 에디토리얼 갤러리 그리드
    if (slideImages.length >= 2) {
      const gridCols = 
        slideImages.length === 2 ? 'grid-cols-1 md:grid-cols-2' :
        slideImages.length === 3 ? 'grid-cols-1 md:grid-cols-3' :
        'grid-cols-2 md:grid-cols-4';

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-2 tracking-tight" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-6 font-normal" style={{ fontSize: getFontSize(28), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          {/* 반응형 갤러리 그리드 */}
          <div className={`flex-1 w-full grid ${gridCols} gap-6 my-auto items-stretch`}>
            {slideImages.map((img, idx) => (
              <SlideImageView
                key={idx}
                image={img}
                currentTheme={currentTheme}
                maxHeight="max-h-[460px]"
                imageClassName="object-cover"
              />
            ))}
          </div>

          {(nonImageContent.length > 0 || slide.items.length > 0) && (
            <div className="mt-4 pt-4 border-t border-current/10 flex flex-wrap items-center gap-6 opacity-80 text-[20px]" style={{ fontFamily: bodyFontFamily }}>
              {nonImageContent.map((c, cIdx) => (
                <span key={cIdx}>{renderTextWithIcons(c, 20, `${currentTheme.accent} inline-block mr-1`)}</span>
              ))}
              {slide.items.map((it, iIdx) => (
                <span key={iIdx} className="flex items-center gap-2">
                  <span className={`${currentTheme.accent} opacity-50`}>—</span>
                  <span>{renderTextWithIcons(it, 20, `${currentTheme.accent} inline-block mr-1`)}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 7-B. 단일 이미지 + 텍스트/목록 -> 2열 분할 반응형 에디토리얼 레이아웃 (Split Image-Text)
    if (slideImages.length === 1 && (slide.items.length > 0 || nonImageContent.length > 0)) {
      const isReverse = slide.align === 'right';

      return (
        <div className={`w-full h-full flex items-center gap-12 text-left ${isReverse ? 'flex-row-reverse' : ''}`}>
          {/* 텍스트/목록 컬럼 (52%) */}
          <div className="flex-1 flex flex-col justify-center space-y-6">
            <div>
              {renderBadge()}
              <h2 className="font-bold mb-3 tracking-tight" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
                {renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`)}
              </h2>
              {slide.subtitle && (
                <p className="opacity-60 mb-4 font-normal" style={{ fontSize: getFontSize(28), fontFamily: bodyFontFamily }}>
                  {renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`)}
                </p>
              )}
            </div>

            {nonImageContent.length > 0 && (
              <div className="space-y-4">
                {nonImageContent.map((p, pIdx) => {
                  if (p.startsWith('### ')) {
                    return (
                      <h3 key={pIdx} className={`font-semibold text-[28px] tracking-tight ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                        {renderTextWithIcons(p.replace(/^###\s+/, ''), 26, `${currentTheme.accent} inline-block mr-2`)}
                      </h3>
                    );
                  }
                  if (p.startsWith('> ')) {
                    return (
                      <blockquote key={pIdx} className={`p-4 border-l-2 text-[24px] italic leading-relaxed ${currentTheme.cardBg} ${currentTheme.accentBorder}`} style={{ fontFamily: headingFontFamily }}>
                        {renderTextWithIcons(p.replace(/^>\s*/, ''), 22, `${currentTheme.accent} inline-block mr-2`)}
                      </blockquote>
                    );
                  }
                  return (
                    <p key={pIdx} className="leading-relaxed opacity-90 text-[24px]" style={{ fontFamily: bodyFontFamily }}>
                      {renderTextWithIcons(p, 22, `${currentTheme.accent} inline-block mr-2`)}
                    </p>
                  );
                })}
              </div>
            )}

            {slide.items.length > 0 && (
              <div className="space-y-3">
                {slide.items.map((itm, iIdx) => (
                  <p key={iIdx} className="leading-relaxed opacity-85 text-[24px] pl-2 flex items-start gap-3" style={{ fontFamily: bodyFontFamily }}>
                    <span className={`${currentTheme.accent} opacity-60 mt-0.5`}>—</span>
                    <span>{renderTextWithIcons(itm, 22, `${currentTheme.accent} inline-block mr-2`)}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* 이미지 컬럼 (48%) */}
          <div className="w-[48%] h-full max-h-[560px] flex items-center justify-center">
            <SlideImageView
              image={slideImages[0]}
              currentTheme={currentTheme}
              maxHeight="max-h-[560px]"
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
          <h2 className="font-bold mb-2 tracking-tight" style={{ fontSize: getFontSize(56), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-5 font-normal" style={{ fontSize: getFontSize(26), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          <div className="flex-1 w-full max-h-[540px] my-auto flex items-center justify-center">
            <SlideImageView
              image={slideImages[0]}
              currentTheme={currentTheme}
              maxHeight="max-h-[520px]"
              imageClassName="object-contain"
            />
          </div>

          {nonImageContent.length > 0 && (
            <p className="mt-4 text-center opacity-70 text-[20px]" style={{ fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(nonImageContent[0], 20, `${currentTheme.accent} inline-block mr-1`)}
            </p>
          )}
        </div>
      );
    }

    // 7-D. 기본 텍스트 / 인용문 슬라이드 (인라인 이미지 파싱 포함)
    return (
      <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
        {renderBadge()}
        <h2 className="font-bold mb-4 tracking-tight" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
          {renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`)}
        </h2>
        {slide.subtitle && (
          <p className="opacity-60 mb-8 font-normal" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
            {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
          </p>
        )}
        
        <div className="flex-1 w-full flex flex-col justify-center space-y-6">
          {slide.content.map((p, pIdx) => {
            const inlineImg = parseMarkdownImageToken(p);
            if (inlineImg) {
              return (
                <div key={pIdx} className="my-4 max-h-[380px] w-full flex items-center justify-center">
                  <SlideImageView image={inlineImg} currentTheme={currentTheme} maxHeight="max-h-[360px]" />
                </div>
              );
            }
            if (p.startsWith('### ')) {
              return (
                <h3 
                  key={pIdx} 
                  className={`font-semibold mt-4 mb-2 tracking-tight ${currentTheme.accent}`}
                  style={{ fontSize: getFontSize(34), fontFamily: headingFontFamily }}
                >
                  {renderTextWithIcons(p.replace(/^###\s+/, ''), 30, `${currentTheme.accent} inline-block mr-2`)}
                </h3>
              );
            }
            if (p.startsWith('> ')) {
              return (
                <blockquote 
                  key={pIdx}
                  className={`p-8 border-l-2 my-4 text-[34px] leading-relaxed italic ${currentTheme.cardBg} ${currentTheme.accentBorder}`}
                  style={{ fontFamily: headingFontFamily }}
                >
                  {renderTextWithIcons(p.replace(/^>\s*/, ''), 30, `${currentTheme.accent} inline-block mr-2`)}
                </blockquote>
              );
            }
            return (
              <p key={pIdx} className="leading-relaxed opacity-90 text-[30px]" style={{ fontFamily: bodyFontFamily }}>
                {renderTextWithIcons(p, 26, `${currentTheme.accent} inline-block mr-2`)}
              </p>
            );
          })}
          {slide.items.map((itm, iIdx) => {
            const inlineItemImg = parseMarkdownImageToken(itm);
            if (inlineItemImg) {
              return (
                <div key={iIdx} className="my-2 max-h-[260px] w-full">
                  <SlideImageView image={inlineItemImg} currentTheme={currentTheme} maxHeight="max-h-[240px]" />
                </div>
              );
            }
            return (
              <p key={iIdx} className="leading-relaxed opacity-85 text-[28px] pl-4 flex items-start gap-3" style={{ fontFamily: bodyFontFamily }}>
                <span className={`${currentTheme.accent} opacity-60 mt-0.5`}>—</span>
                <span>{renderTextWithIcons(itm, 26, `${currentTheme.accent} inline-block mr-2`)}</span>
              </p>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div 
      className={`w-full h-full p-[80px] md:p-[100px] flex flex-col justify-center relative select-text cursor-default ${currentTheme.bg} ${currentTheme.text} overflow-hidden`}
      style={{ fontFamily: bodyFontFamily }}
    >
      {/* Main Slide Content with Interior Staggered Micro-Motion */}
      {transitionType !== 'none' ? (
        <motion.div 
          key={slide.id}
          initial={
            transitionType === 'rise' ? { opacity: 0, y: 14 } :
            transitionType === 'slide' ? { opacity: 0, x: 20 } :
            transitionType === 'zoom' ? { opacity: 0, scale: 0.97 } :
            transitionType === 'blur' ? { opacity: 0, filter: 'blur(8px)' } :
            transitionType === 'flip' ? { opacity: 0, rotateY: 15 } :
            transitionType === 'stack' ? { opacity: 0, y: 18, scale: 0.97 } :
            { opacity: 0 }
          }
          animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotateY: 0, filter: 'blur(0px)' }}
          transition={{ duration: Math.min(0.45, Math.max(0.18, transitionDuration * 0.9)), ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full h-full flex flex-col"
        >
          {renderSlideBody()}
        </motion.div>
      ) : (
        <div className="relative z-10 w-full h-full flex flex-col">
          {renderSlideBody()}
        </div>
      )}
    </div>
  );
});
