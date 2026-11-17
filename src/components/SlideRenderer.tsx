import React, { useState } from 'react';
import { SlideData, SlideTheme, SlideImage, SlideMasterConfig } from '../types';
import { getSlideCategory } from '../utils/slideUtils';
import { SlideChart } from './SlideChart';
import { Image as ImageIcon } from 'lucide-react';
import { getFontFamilyValue } from '../utils/fontUtils';
import { SlideIconSvg, renderTextWithIcons } from '../utils/slideIcons';
import { getMasterFontFamilyCss } from '../utils/masterUtils';
import { getCuratedFontSet } from '../utils/typography';
import { SlideMasterOverlay } from './SlideMasterOverlay';
import { hexToRgba } from '../utils/themePalettes';

export interface SlideImageViewProps {
  image: SlideImage;
  currentTheme: SlideTheme;
  className?: string;
  imageClassName?: string;
  showCaption?: boolean;
  maxHeight?: string;
}

export const SlideImageView = React.memo(function SlideImageView({
  image,
  currentTheme,
  className = '',
  imageClassName = '',
  showCaption = true,
  maxHeight = 'max-h-[500px]'
}: SlideImageViewProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  if (hasError) {
    return (
      <div className={`w-full ${maxHeight} min-h-[160px] rounded-2xl border ${currentTheme.accentBorder} ${currentTheme.cardBg} flex flex-col items-center justify-center p-6 text-center transition-all ${className}`}>
        <ImageIcon className={`w-10 h-10 mb-2 opacity-40 ${currentTheme.accent}`} />
        <p className="text-base font-medium opacity-75 font-sans mb-1">{image.alt || '이미지 로드 불가'}</p>
        <p className="text-xs font-mono opacity-40 truncate max-w-xs">{image.url}</p>
      </div>
    );
  }

  return (
    <figure className={`flex flex-col items-center justify-center w-full h-full relative group ${className}`}>
      <div className={`w-full h-full ${maxHeight} rounded-2xl border ${currentTheme.accentBorder} ${currentTheme.cardBg} overflow-hidden flex items-center justify-center relative shadow-sm`}>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/[0.04]">
            <ImageIcon className="w-8 h-8 opacity-20" />
          </div>
        )}
        <img
          src={image.url}
          alt={image.alt || 'Slide visual'}
          loading="lazy"
          decoding="async"
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
          className={`w-full h-full object-contain md:object-cover transition-transform duration-500 ease-out group-hover:scale-[1.01] ${imageClassName} ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        />
      </div>
      {showCaption && image.alt && (
        <figcaption className="mt-2 text-[14px] font-mono tracking-wider opacity-60 text-center uppercase truncate max-w-full">
          {image.alt}
        </figcaption>
      )}
    </figure>
  );
});

export function parseMarkdownImageToken(str: string): SlideImage | null {
  const match = str.match(/^!\[(.*?)\]\((.*?)\)$/);
  if (match) {
    return { alt: match[1]?.trim() || '', url: match[2]?.trim() || '', caption: match[1]?.trim() || undefined };
  }
  return null;
}

/**
 * 텍스트 내의 내부 슬라이드 링크([텍스트](#slide-3)) 및 웹 링크를 인터랙티브 앵커로 변환
 */
export function renderContentWithLinks(
  text: string,
  currentTheme: SlideTheme,
  onNavigateToSlide?: (slideIndex: number) => void
): React.ReactNode {
  if (!text || typeof text !== 'string') return text;

  const linkRegex = /\[([^\]]+)\]\((#[^)]+|https?:\/\/[^\s)]+)\)/g;
  if (!linkRegex.test(text)) {
    return renderTextWithIcons(text, 24, `${currentTheme.accent} inline-block mr-2`);
  }

  linkRegex.lastIndex = 0;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        renderTextWithIcons(text.substring(lastIndex, match.index), 24, `${currentTheme.accent} inline-block mr-2`)
      );
    }

    const linkText = match[1];
    const linkUrl = match[2];

    const slideNumMatch = linkUrl.match(/^#(?:slide-)?(\d+)$/i);
    if (slideNumMatch) {
      const targetIdx = parseInt(slideNumMatch[1], 10) - 1;
      nodes.push(
        <a
          key={`anchor-${match.index}`}
          href={linkUrl}
          onClick={(e) => {
            e.preventDefault();
            if (targetIdx >= 0 && onNavigateToSlide) {
              onNavigateToSlide(targetIdx);
            }
          }}
          className={`underline underline-offset-4 decoration-current/40 hover:decoration-current font-semibold transition-all cursor-pointer ${currentTheme.accent}`}
          title={`클릭하여 ${targetIdx + 1}번 슬라이드로 이동`}
        >
          {renderTextWithIcons(linkText, 22, 'inline-block mr-1')}
        </a>
      );
    } else if (linkUrl.startsWith('http')) {
      nodes.push(
        <a
          key={`ext-${match.index}`}
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline underline-offset-4 decoration-current/40 hover:decoration-current font-semibold transition-all ${currentTheme.accent}`}
        >
          {renderTextWithIcons(linkText, 22, 'inline-block mr-1')}
        </a>
      );
    } else {
      nodes.push(
        <a
          key={`link-${match.index}`}
          href={linkUrl}
          className={`underline underline-offset-4 decoration-current/40 hover:decoration-current font-semibold transition-all ${currentTheme.accent}`}
        >
          {renderTextWithIcons(linkText, 22, 'inline-block mr-1')}
        </a>
      );
    }

    lastIndex = linkRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(
      renderTextWithIcons(text.substring(lastIndex), 24, `${currentTheme.accent} inline-block mr-2`)
    );
  }

  return <>{nodes}</>;
}

export interface SlideRendererProps {
  slide: SlideData;
  currentTheme: SlideTheme;
  slideIndex?: number;
  totalSlides?: number;
  masterConfig?: SlideMasterConfig;
  onNavigateToSlide?: (slideIndex: number) => void;
  allSlides?: SlideData[];
  transitionType?: string;
  transitionDuration?: number;
  fontSetId?: string;
}

function SlideRendererComponent({ 
  slide, 
  currentTheme,
  slideIndex,
  totalSlides,
  masterConfig,
  onNavigateToSlide,
  fontSetId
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

  const renderBadge = (isCover: boolean = false) => {
    if (!showBadge && !hasIcon) return null;
    return (
      <div className={`flex items-center gap-3.5 mb-8 shrink-0 ${slideAlign === 'center' ? 'self-center justify-center' : slideAlign === 'right' ? 'self-end justify-end' : 'self-start justify-start'}`}>
        {hasIcon && (
          <div className={`p-2.5 md:p-3 rounded-xl border flex items-center justify-center transition-transform ${currentTheme.cardBg} ${currentTheme.accentBorder} ${currentTheme.accent}`}>
            <SlideIconSvg id={slide.icon!} size={isCover ? 38 : 26} strokeWidth={1.8} />
          </div>
        )}
        {showBadge && (
          <div className={`text-[18px] tracking-[0.2em] font-medium uppercase transition-all ${currentTheme.accent}`}>
            {badgeText}
          </div>
        )}
      </div>
    );
  };

  const masterFont = masterConfig?.globalFontFamily && masterConfig.globalFontFamily !== 'default'
    ? getMasterFontFamilyCss(masterConfig.globalFontFamily)
    : null;
  const customSlideFont = slide.fontFamily ? getFontFamilyValue(slide.fontFamily) : null;
  const activeFontSet = fontSetId ? getCuratedFontSet(fontSetId) : undefined;

  const currentFontFamily = masterFont || customSlideFont || (activeFontSet ? activeFontSet.fontFamily : 'var(--slide-font-family, sans-serif)');
  const headingFontFamily = masterFont || customSlideFont || (activeFontSet ? activeFontSet.headingFont : 'var(--slide-heading-font, var(--slide-font-family, serif))');
  const bodyFontFamily = masterFont || customSlideFont || (activeFontSet ? activeFontSet.bodyFont : 'var(--slide-body-font, var(--slide-font-family, sans-serif))');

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
        if (slide.items.length > 1) {
          normalLines.push(...slide.items.slice(1));
        }
      } else if (slide.items.length > 0) {
        normalLines.push(...slide.items);
      }

      if (!quoteText && author) {
        quoteText = author;
        author = '';
      }

      return (
        <div className={`w-full h-full flex flex-col justify-center ${alignClass} max-w-5xl mx-auto`}>
          <div className="flex items-center gap-3 mb-6">
            <span className={`text-[15px] font-mono tracking-[0.3em] uppercase opacity-50`}>
              {slide.category || 'MANIFESTO & STATEMENT'}
            </span>
          </div>

          <div className="relative border-l-2 border-current/25 pl-10 md:pl-14 py-2">
            <p 
              className={`italic leading-[1.3] tracking-tight slide-heading ${currentTheme.text}`}
              style={{ fontSize: getFontSize(48), fontFamily: headingFontFamily }}
            >
              “{renderTextWithIcons(quoteText || slide.title, 44, `${currentTheme.accent} inline-block mr-2`)}”
            </p>

            {author && (
              <div className="mt-8 flex items-center gap-4">
                <div className="w-8 h-px bg-current/40" />
                <span className={`text-[24px] font-sans font-medium tracking-wide ${currentTheme.accent}`}>
                  {renderTextWithIcons(author, 22, `${currentTheme.accent} inline-block mr-2`)}
                </span>
                {slide.subtitle && (
                  <span className="text-[18px] opacity-50 font-sans">
                    • {slide.subtitle}
                  </span>
                )}
              </div>
            )}
          </div>

          {normalLines.length > 0 && (
            <div className="mt-10 space-y-2 text-[22px] opacity-75 font-sans pl-10 md:pl-14">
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

      // 텍스트 문단만 존재하고 ### 헤더가 없던 경우에도 모든 내용을 카드 목록으로 완벽 보존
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

      const gridCols = cards.length <= 2 ? 'grid-cols-2' : cards.length === 3 ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-4';

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-2 tracking-tight slide-heading" style={{ fontSize: getFontSize(60), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 52, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-8 font-normal" style={{ fontSize: getFontSize(28), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          <div className={`flex-1 w-full grid ${gridCols} gap-6 my-auto items-stretch`}>
            {cards.map((card, cIdx) => (
              <div 
                key={cIdx}
                className={`p-8 rounded-2xl border flex flex-col justify-between transition-all ${currentTheme.cardBg} ${currentTheme.accentBorder}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-6 pb-3 border-b border-current/10">
                    <span className={`font-mono text-sm tracking-widest font-semibold ${currentTheme.accent}`}>
                      COLLECTION // {card.indexStr}
                    </span>
                    <span className="text-xs opacity-40 uppercase tracking-widest font-mono">EDITION</span>
                  </div>
                  <h3 className="text-[28px] font-bold tracking-tight mb-4 slide-heading" style={{ fontFamily: headingFontFamily }}>
                    {renderTextWithIcons(card.title, 24, `${currentTheme.accent} inline-block mr-1`)}
                  </h3>
                  {card.desc && (
                    <p className="text-[20px] opacity-80 leading-relaxed font-sans" style={{ fontFamily: bodyFontFamily }}>
                      {renderTextWithIcons(card.desc, 18, `${currentTheme.accent} inline-block mr-1`)}
                    </p>
                  )}
                </div>

                <div className="pt-6 mt-6 border-t border-current/10 flex items-center justify-between">
                  <span className="text-xs tracking-widest uppercase opacity-40 font-mono">DETAIL SPEC</span>
                  <span className={`text-sm font-mono ${currentTheme.accent}`}>→</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 0-C. 4:6 분할 내러티브 레이아웃 (split / narrative / feature)
    if (slide.type === 'split' || slide.layoutPreset === 'split' || slide.layoutPreset === 'narrative') {
      return (
        <div className="w-full h-full flex items-stretch gap-12">
          {/* Left Column (40%): Typographic Focal Point */}
          <div className="w-[42%] flex flex-col justify-between pr-8 border-r border-current/15">
            <div>
              {renderBadge()}
              <h2 className="font-bold leading-[1.08] tracking-tight mb-6 slide-heading" style={{ fontSize: getFontSize(68), fontFamily: headingFontFamily }}>
                {renderTextWithIcons(slide.title, 60, `${currentTheme.accent} inline-block mr-2`)}
              </h2>
              {slide.subtitle && (
                <p className="opacity-70 leading-relaxed text-[28px] font-sans">
                  {renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`)}
                </p>
              )}
            </div>

            <div className="pt-6 border-t border-current/10">
              <div className="text-xs font-mono tracking-[0.25em] uppercase opacity-40">
                FRAMEWORK ARCHITECTURE • ATELIER
              </div>
            </div>
          </div>

          {/* Right Column (58%): Narrative Body & Points */}
          <div className="flex-1 flex flex-col justify-center space-y-6 pl-4">
            {slide.content.map((p, pIdx) => {
              if (p.startsWith('### ')) {
                return (
                  <h3 key={pIdx} className={`text-[32px] font-bold tracking-tight mt-2 ${currentTheme.accent}`}>
                    {renderTextWithIcons(p.replace(/^###\s+/, ''), 28, `${currentTheme.accent} inline-block mr-2`)}
                  </h3>
                );
              }
              return (
                <p key={pIdx} className="text-[26px] leading-relaxed opacity-90 font-sans">
                  {renderTextWithIcons(p, 24, `${currentTheme.accent} inline-block mr-2`)}
                </p>
              );
            })}

            {slide.items.map((itm, iIdx) => (
              <div key={iIdx} className="flex items-start gap-4 text-[26px] leading-relaxed opacity-90 font-sans">
                <span className={`font-mono text-sm mt-1.5 opacity-50 ${currentTheme.accent}`}>0{iIdx + 1}</span>
                <span className="flex-1">{renderTextWithIcons(itm, 24, `${currentTheme.accent} inline-block mr-2`)}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 1. 모던 에디토리얼 코드 / 로그 레이아웃 (terminal / dos)
    if (slide.type === 'terminal' || slide.layoutPreset === 'terminal') {
      return (
        <div className={`w-full h-full flex flex-col justify-start text-left font-mono`}>
          <div className="w-full flex items-center justify-between border-b pb-3 mb-6 border-current/15">
            <div className="flex items-center gap-2">
              <span className="text-[20px] font-bold tracking-wider">{slide.title || 'SPECIFICATION & LOG'}</span>
            </div>
            <div className="text-[15px] opacity-50 tracking-wider">ARCHITECTURE / VERIFIED</div>
          </div>

          {slide.subtitle && (
            <div className={`text-[24px] opacity-80 mb-6 ${currentTheme.accent}`}>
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
    if (slide.type === 'two-column' || slide.layoutPreset === 'two-column' || slide.layoutPreset === '2-column' || slide.layoutPreset === 'compare' || slide.layoutPreset === 'comparison') {
      const h3Indices: number[] = [];
      slide.content.forEach((line, idx) => {
        if (line.startsWith('### ')) h3Indices.push(idx);
      });

      let col1Title = 'OVERVIEW';
      let col2Title = 'DETAILS';
      let col1Content: string[] = [];
      let col2Content: string[] = [];

      const nonH3Content = slide.content.filter(l => !l.startsWith('### '));
      const allTextEntries = [
        ...nonH3Content.map(l => l.replace(/^[-*]\s*/, '')),
        ...slide.items
      ].filter(Boolean);

      if (h3Indices.length >= 2) {
        col1Title = slide.content[h3Indices[0]].replace(/^###\s+/, '');
        col2Title = slide.content[h3Indices[1]].replace(/^###\s+/, '');
        col1Content = slide.content.slice(h3Indices[0] + 1, h3Indices[1]);
        col2Content = slide.content.slice(h3Indices[1] + 1);
      } else if (slide.items.length > 0 && nonH3Content.length > 0) {
        // 본문 문단(content)과 항목 목록(items)이 모두 있는 경우 1열과 2열로 자연스럽게 분할
        col1Title = 'OVERVIEW';
        col2Title = 'KEY POINTS';
        col1Content = nonH3Content;
        col2Content = slide.items.map(i => `- ${i}`);
      } else if (allTextEntries.length > 0) {
        // 단일 텍스트 문단들이나 항목들을 양쪽 열로 균등 배분 (내용 소실 방지)
        const half = Math.ceil(allTextEntries.length / 2);
        col1Content = allTextEntries.slice(0, half).map(i => `- ${i}`);
        col2Content = allTextEntries.slice(half).map(i => `- ${i}`);
      }

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-3 tracking-tight slide-heading" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-8 font-normal" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          <div className="flex-1 w-full grid grid-cols-2 gap-10 mt-2 text-left">
            <div className={`p-8 rounded-2xl border flex flex-col gap-5 ${currentTheme.cardBg} ${currentTheme.accentBorder}`}>
              <h3 className={`text-[32px] font-semibold border-b pb-3 border-current/15 slide-heading ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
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
                    <div key={cIdx} className="text-[26px] leading-relaxed flex items-start gap-3">
                      <span className={`${currentTheme.accent} opacity-60 mt-0.5`}>—</span>
                      <span>{renderTextWithIcons(cleanText, 24, `${currentTheme.accent} inline-block mr-2`)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`p-8 rounded-2xl border flex flex-col gap-5 ${currentTheme.cardBg} ${currentTheme.accentBorder}`}>
              <h3 className={`text-[32px] font-semibold border-b pb-3 border-current/15 slide-heading ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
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
                    <div key={cIdx} className="text-[26px] leading-relaxed flex items-start gap-3">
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
            type: (slide.layoutPreset?.includes('line') ? 'line' : 'bar') as 'bar' | 'line',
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
          <h2 className="font-bold mb-2 tracking-tight slide-heading" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-6 font-normal" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}
          {activeChart ? (
            <div className="flex-1 w-full flex flex-col items-center justify-center">
              <SlideChart chart={activeChart} currentTheme={currentTheme} getFontSize={getFontSize} />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              <div className="p-6 rounded-xl border border-current/20 bg-current/5 max-w-xl text-center">
                <p className="opacity-80 text-lg font-sans mb-3 font-semibold">
                  수치 데이터 시각화 차트
                </p>
                <p className="opacity-60 text-sm font-sans leading-relaxed">
                  슬라이드 본문에 <code className="px-1.5 py-0.5 rounded bg-current/10 font-mono">항목명: 85</code> 형식으로 데이터를 입력하면 실시간 차트가 생성됩니다.
                </p>
              </div>
              {(slide.items.length > 0 || slide.content.length > 0) && (
                <div className="w-full max-w-2xl space-y-2 opacity-75 text-[20px] font-sans">
                  {slide.items.map((it, iIdx) => (
                    <div key={iIdx} className="flex items-center gap-2">
                      <span className="opacity-40">—</span>
                      <span>{it}</span>
                    </div>
                  ))}
                  {slide.content.map((c, cIdx) => (
                    <p key={cIdx}>{c}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    // 4. 커버 표지 슬라이드
    if (slide.type === 'cover' || slide.layoutPreset === 'cover' || slide.layoutPreset === 'title') {
      const coverImages = slide.images || [];
      const hasCoverImage = coverImages.length > 0;
      const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));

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
                className="font-bold leading-[1.12] mb-6 tracking-tight slide-heading"
                style={{ fontSize: getFontSize(72), fontFamily: headingFontFamily }}
              >
                {renderTextWithIcons(slide.title, 64, `${currentTheme.accent} inline-block mr-3`)}
              </h1>
              {slide.subtitle && (
                <h2 
                  className="font-normal opacity-85 leading-relaxed max-w-2xl mb-8 slide-desc"
                  style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}
                >
                  {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
                </h2>
              )}
              {slide.items.length > 0 && (
                <div className="space-y-2 opacity-75 text-[22px] font-sans">
                  {slide.items.map((it, iIdx) => (
                    <div key={iIdx} className="flex items-center gap-2">
                      <span className="opacity-40">—</span>
                      <span>{it}</span>
                    </div>
                  ))}
                </div>
              )}
              {nonImageContent.length > 0 && (
                <div className="mt-4 space-y-2 opacity-80 text-[22px] font-sans">
                  {nonImageContent.map((c, cIdx) => (
                    <p key={cIdx}>{renderTextWithIcons(c, 20, `${currentTheme.accent} inline-block mr-2`)}</p>
                  ))}
                </div>
              )}
              <div className="mt-10 text-[14px] tracking-[0.25em] opacity-40 uppercase font-sans">
                EDITORIAL ARCHITECTURE • PURE TYPOGRAPHY
              </div>
            </div>

            {/* Right Column: Hero Visual Frame */}
            <div className="w-[45%] h-full max-h-[580px] flex items-center justify-center">
              <SlideImageView
                image={coverImages[0]}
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
            className="font-bold leading-[1.15] mb-6 tracking-tight slide-heading"
            style={{ fontSize: getFontSize(86), fontFamily: headingFontFamily }}
          >
            {renderTextWithIcons(slide.title, 75, `${currentTheme.accent} inline-block mr-3`)}
          </h1>
          {slide.subtitle && (
            <h2 
              className="font-normal opacity-85 leading-relaxed max-w-4xl slide-desc"
              style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}
            >
              {renderTextWithIcons(slide.subtitle, 32, `${currentTheme.accent} inline-block mr-2`)}
            </h2>
          )}
          {slide.items.length > 0 && (
            <div className="mt-8 space-y-2 opacity-75 text-[22px] font-sans" style={{ fontFamily: bodyFontFamily }}>
              {slide.items.map((it, iIdx) => (
                <div key={iIdx} className="flex items-center gap-2">
                  <span className="opacity-40">—</span>
                  <span>{it}</span>
                </div>
              ))}
            </div>
          )}
          {nonImageContent.length > 0 && (
            <div className="mt-6 space-y-2 opacity-80 text-[24px] font-sans max-w-4xl" style={{ fontFamily: bodyFontFamily }}>
              {nonImageContent.map((c, cIdx) => (
                <p key={cIdx}>{renderTextWithIcons(c, 22, `${currentTheme.accent} inline-block mr-2`)}</p>
              ))}
            </div>
          )}
          <div className="mt-14 text-[16px] tracking-[0.25em] opacity-40 uppercase font-sans">
            EDITORIAL ARCHITECTURE • PURE TYPOGRAPHY
          </div>
        </div>
      );
    }

    // 5. 통계/지표 슬라이드 (stats)
    if (slide.type === 'stats' || slide.layoutPreset === 'stats' || slide.layoutPreset === 'stat' || slide.layoutPreset === 'metrics' || slide.layoutPreset === 'metric' || slide.layoutPreset === 'numbers') {
      const combinedItems = [...slide.items, ...slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/))];
      // 항목이 비어있는 경우에도 제목/부제목 기반으로 표시
      const displayCards = combinedItems.length > 0 ? combinedItems : (slide.subtitle ? [slide.subtitle] : ['100%: 완료']);

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-3 tracking-tight slide-heading" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-8 font-normal" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-3 gap-6 my-auto">
            {displayCards.map((val, idx) => {
              const colonIdx = val.indexOf(':');
              let num = '';
              let label = val;

              if (colonIdx !== -1) {
                num = val.slice(0, colonIdx).trim().replace(/^[-*]\s*/, '');
                label = val.slice(colonIdx + 1).trim();
              } else {
                const match = val.match(/(\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|배|ms|fps|KB|MB)\b|\b\d+-FILE\b)/i);
                if (match) {
                  num = match[1];
                  label = val.replace(num, '').trim().replace(/^[-*:\s]+/, '');
                } else {
                  num = String(idx + 1).padStart(2, '0');
                  label = val.replace(/^[-*]\s*/, '');
                }
              }

              return (
                <div 
                  key={idx} 
                  className={`p-8 rounded-2xl border flex flex-col justify-between ${currentTheme.cardBg} ${currentTheme.accentBorder}`}
                >
                  <div className={`text-[62px] font-bold font-mono tabular-nums leading-none mb-3 ${currentTheme.accent}`}>
                    {num || '01'}
                  </div>
                  <div className="text-[24px] opacity-85 leading-snug font-sans" style={{ fontFamily: bodyFontFamily }}>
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
    if (slide.type === 'list' || slide.layoutPreset === 'list' || slide.layoutPreset === 'bullets' || slide.layoutPreset === 'bullet') {
      const listItems = slide.items.length > 0 ? slide.items : slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));
      const remainingContent = slide.items.length > 0 ? slide.content : [];

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-3 tracking-tight slide-heading" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
            {renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`)}
          </h2>
          {slide.subtitle && (
            <p className="opacity-60 mb-8 font-normal" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
              {renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`)}
            </p>
          )}

          <div className="flex-1 w-full flex flex-col justify-center space-y-6">
            {listItems.map((itm, iIdx) => (
              <div 
                key={iIdx} 
                className={`p-6 rounded-xl border flex items-center gap-6 ${currentTheme.cardBg} ${currentTheme.accentBorder}`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-mono font-bold text-[18px] tabular-nums ${currentTheme.accentBg} ${currentTheme.accent}`}>
                  {String(iIdx + 1).padStart(2, '0')}
                </div>
                <div className="text-[30px] leading-snug flex-1 font-sans">
                  {renderContentWithLinks(itm, currentTheme, onNavigateToSlide)}
                </div>
              </div>
            ))}
            {remainingContent.length > 0 && (
              <div className="mt-4 opacity-75 text-[22px] font-sans">
                {remainingContent.map((c, cIdx) => (
                  <p key={cIdx}>{renderContentWithLinks(c, currentTheme, onNavigateToSlide)}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 6-B. 본문 집중 레이아웃 (content-focus) - 긴 호흡의 글, 설교, 묵상, 칼럼을 위한 에디토리얼 가독성 중심 레이아웃
    if (slide.type === 'content-focus' || slide.layoutPreset === 'content-focus' || slide.layoutPreset === 'reading' || slide.layoutPreset === 'text-focus') {
      const readingImages = slide.images || [];
      const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));
      const hasImage = readingImages.length > 0;

      return (
        <div className={`w-full h-full flex flex-col justify-between ${alignClass} py-2 max-w-5xl mx-auto`}>
          {/* Header */}
          <div>
            {renderBadge()}
            <h2 className="font-bold mb-3 tracking-tight slide-heading leading-tight" style={{ fontSize: getFontSize(56), fontFamily: headingFontFamily }}>
              {renderTextWithIcons(slide.title, 48, `${currentTheme.accent} inline-block mr-2`)}
            </h2>
            {slide.subtitle && (
              <p className="opacity-70 mb-4 font-normal" style={{ fontSize: getFontSize(28), fontFamily: bodyFontFamily }}>
                {renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`)}
              </p>
            )}
            <div 
              className="w-16 h-0.5 rounded-full mb-6 opacity-60"
              style={{ backgroundColor: currentTheme.accentHex || '#8EC5FC' }}
            />
          </div>

          {/* Reading Column & Optional Inset Illustration */}
          <div className="flex-1 w-full flex items-start gap-8 my-auto overflow-hidden">
            <div className={`flex-1 flex flex-col justify-center space-y-4 text-left ${hasImage ? 'max-w-[62%]' : 'w-full'}`}>
              {nonImageContent.map((para, pIdx) => {
                if (para.startsWith('### ')) {
                  return (
                    <h3 
                      key={pIdx} 
                      className={`font-semibold text-[28px] tracking-tight slide-heading mt-2 ${currentTheme.accent}`}
                      style={{ fontFamily: headingFontFamily }}
                    >
                      {renderTextWithIcons(para.replace(/^###\s+/, ''), 26, `${currentTheme.accent} inline-block mr-2`)}
                    </h3>
                  );
                }
                if (para.startsWith('> ')) {
                  return (
                    <blockquote 
                      key={pIdx}
                      className={`p-5 rounded-r-xl border-l-4 my-2 text-[24px] leading-relaxed italic ${currentTheme.cardBg} ${currentTheme.accentBorder}`}
                      style={{ fontFamily: bodyFontFamily }}
                    >
                      {renderTextWithIcons(para.replace(/^>\s*/, ''), 22, `${currentTheme.accent} inline-block mr-2`)}
                    </blockquote>
                  );
                }
                // First paragraph gets slight emphasis
                const isFirst = pIdx === 0;
                return (
                  <p 
                    key={pIdx} 
                    className={`leading-[1.75] font-sans ${isFirst ? 'opacity-95 text-[26px] font-medium' : 'opacity-85 text-[24px]'}`}
                    style={{ fontFamily: bodyFontFamily }}
                  >
                    {renderContentWithLinks(para, currentTheme, onNavigateToSlide)}
                  </p>
                );
              })}

              {slide.items.length > 0 && (
                <div className="space-y-3 pt-2">
                  {slide.items.map((it, iIdx) => (
                    <div 
                      key={iIdx} 
                      className="leading-relaxed opacity-85 text-[23px] flex items-start gap-3 font-sans"
                      style={{ fontFamily: bodyFontFamily }}
                    >
                      <span className={`${currentTheme.accent} opacity-70 mt-1 select-none`}>—</span>
                      <span className="flex-1">{renderContentWithLinks(it, currentTheme, onNavigateToSlide)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Optional elegant editorial inset image */}
            {hasImage && (
              <div className="w-[38%] h-full max-h-[440px] flex items-center justify-center my-auto">
                <SlideImageView
                  image={readingImages[0]}
                  currentTheme={currentTheme}
                  maxHeight="max-h-[420px]"
                  imageClassName="object-cover rounded-xl shadow-lg border border-white/10"
                />
              </div>
            )}
          </div>

          {/* Minimalist Reader Footer Rule */}
          <div className="mt-4 pt-3 border-t border-current/10 flex items-center justify-between opacity-50 text-[13px] font-mono tracking-widest uppercase">
            <span>CONTENT FOCUS • 가독성 최적화 본문</span>
            <span>{nonImageContent.length} PARAGRAPHS</span>
          </div>
        </div>
      );
    }

    // 7. 이미지 갤러리 및 자동 반응형 레이아웃 배치
    const isExplicitGallery = slide.type === 'gallery' || slide.layoutPreset === 'gallery' || slide.layoutPreset === 'image-gallery';
    const slideImages = slide.images || [];
    const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));

    // 7-A. 갤러리 레이아웃 (명시적 gallery 또는 2장 이상의 이미지 감지)
    if (isExplicitGallery || slideImages.length >= 2) {
      if (slideImages.length === 0) {
        return (
          <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
            {renderBadge()}
            <h2 className="font-bold mb-2 tracking-tight slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
              {renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`)}
            </h2>
            {slide.subtitle && (
              <p className="opacity-60 mb-6 font-normal" style={{ fontSize: getFontSize(28), fontFamily: bodyFontFamily }}>
                {renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`)}
              </p>
            )}
            <div className={`flex-1 w-full rounded-2xl border border-dashed border-current/25 ${currentTheme.cardBg} flex flex-col items-center justify-center p-8 my-auto`}>
              <div className={`w-16 h-16 rounded-full mb-4 flex items-center justify-center ${currentTheme.accentBg} ${currentTheme.accent}`}>
                <ImageIcon className="w-8 h-8" />
              </div>
              <h3 className="text-[26px] font-semibold mb-2" style={{ fontFamily: headingFontFamily }}>
                이미지 갤러리 레이아웃
              </h3>
              <p className="opacity-70 text-[18px] max-w-md text-center font-sans mb-4">
                마크다운 이미지(![설명](URL))를 추가하면 감각적인 반응형 에디토리얼 그리드로 자동 정렬됩니다.
              </p>
            </div>
          </div>
        );
      }

      const gridCols = 
        slideImages.length === 1 ? 'grid-cols-1 max-w-3xl mx-auto' :
        slideImages.length === 2 ? 'grid-cols-1 md:grid-cols-2' :
        slideImages.length === 3 ? 'grid-cols-1 md:grid-cols-3' :
        'grid-cols-2 md:grid-cols-4';

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-2 tracking-tight slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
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
                maxHeight={slideImages.length === 1 ? 'max-h-[500px]' : 'max-h-[460px]'}
                imageClassName="object-cover rounded-xl"
              />
            ))}
          </div>

          {(nonImageContent.length > 0 || slide.items.length > 0) && (
            <div className="mt-4 pt-4 border-t border-current/10 flex flex-wrap items-center gap-6 opacity-80 text-[20px] font-sans" style={{ fontFamily: bodyFontFamily }}>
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
              <h2 className="font-bold mb-3 tracking-tight slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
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
                      <h3 key={pIdx} className={`font-semibold text-[28px] tracking-tight slide-heading ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                        {renderTextWithIcons(p.replace(/^###\s+/, ''), 26, `${currentTheme.accent} inline-block mr-2`)}
                      </h3>
                    );
                  }
                  if (p.startsWith('> ')) {
                    return (
                      <blockquote key={pIdx} className={`p-4 border-l-2 text-[24px] italic leading-relaxed ${currentTheme.cardBg} ${currentTheme.accentBorder}`} style={{ fontFamily: bodyFontFamily }}>
                        {renderTextWithIcons(p.replace(/^>\s*/, ''), 22, `${currentTheme.accent} inline-block mr-2`)}
                      </blockquote>
                    );
                  }
                  return (
                    <p key={pIdx} className="leading-relaxed opacity-90 text-[24px] font-sans" style={{ fontFamily: bodyFontFamily }}>
                      {renderTextWithIcons(p, 22, `${currentTheme.accent} inline-block mr-2`)}
                    </p>
                  );
                })}
              </div>
            )}

            {slide.items.length > 0 && (
              <div className="space-y-3">
                {slide.items.map((itm, iIdx) => (
                  <p key={iIdx} className="leading-relaxed opacity-85 text-[24px] pl-2 flex items-start gap-3 font-sans" style={{ fontFamily: bodyFontFamily }}>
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
          <h2 className="font-bold mb-2 tracking-tight slide-heading" style={{ fontSize: getFontSize(56), fontFamily: headingFontFamily }}>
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
            <p className="mt-4 text-center opacity-70 text-[20px] font-sans" style={{ fontFamily: bodyFontFamily }}>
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
        <h2 className="font-bold mb-4 tracking-tight slide-heading" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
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
                  style={{ fontSize: getFontSize(34) }}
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
                >
                  {renderTextWithIcons(p.replace(/^>\s*/, ''), 30, `${currentTheme.accent} inline-block mr-2`)}
                </blockquote>
              );
            }
            return (
              <p key={pIdx} className="leading-relaxed opacity-90 text-[30px]">
                {renderContentWithLinks(p, currentTheme, onNavigateToSlide)}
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
              <p key={iIdx} className="leading-relaxed opacity-85 text-[28px] pl-4 flex items-start gap-3">
                <span className={`${currentTheme.accent} opacity-60 mt-0.5`}>—</span>
                <span>{renderContentWithLinks(itm, currentTheme, onNavigateToSlide)}</span>
              </p>
            );
          })}
        </div>
      </div>
    );
  };

  const themeColors = currentTheme.previewColors;

  return (
    <div 
      data-slide-renderer
      className={`w-full h-full p-[80px] md:p-[100px] flex flex-col justify-center relative select-text cursor-default ${currentTheme.bg} ${currentTheme.text} transition-all duration-300 overflow-hidden`}
      style={{ 
        fontFamily: currentFontFamily,
        ['--slide-font-family' as any]: currentFontFamily,
        ['--slide-heading-font' as any]: headingFontFamily,
        ['--slide-body-font' as any]: bodyFontFamily,
        ...(themeColors ? {
          backgroundColor: themeColors.bg,
          color: themeColors.text,
          ['--slide-bg' as any]: themeColors.bg,
          ['--slide-text' as any]: themeColors.text,
          ['--slide-card-bg' as any]: themeColors.card,
          ['--accent-color' as any]: themeColors.accent,
          ['--accent-bg' as any]: hexToRgba(themeColors.accent, 0.14),
          ['--accent-border' as any]: hexToRgba(themeColors.accent, 0.35),
        } : {})
      }}
    >
      {/* Master Layout Elements Overlay (Logo, Page Number, Header/Footer) */}
      {masterConfig && typeof slideIndex === 'number' && (
        <SlideMasterOverlay
          masterConfig={masterConfig}
          slideIndex={slideIndex}
          totalSlides={totalSlides ?? 1}
          isCover={slide.type === 'cover'}
          currentTheme={currentTheme}
        />
      )}

      {/* Main Slide Content */}
      <div className="relative z-10 w-full h-full flex flex-col">
        {renderSlideBody()}
      </div>
    </div>
  );
}

// 레이아웃 속성 및 내용 변경 시 불필요한 전체 재렌더링 방지 및 내용 보존 검증용 비교 함수
function areSlidePropsEqual(prev: SlideRendererProps, next: SlideRendererProps): boolean {
  if (
    prev.slide === next.slide &&
    prev.currentTheme?.id === next.currentTheme?.id &&
    prev.slideIndex === next.slideIndex &&
    prev.totalSlides === next.totalSlides &&
    prev.transitionType === next.transitionType &&
    prev.transitionDuration === next.transitionDuration &&
    prev.masterConfig === next.masterConfig &&
    prev.fontSetId === next.fontSetId &&
    prev.allSlides?.length === next.allSlides?.length
  ) {
    return true;
  }

  const ps = prev.slide;
  const ns = next.slide;
  if (!ps || !ns) return ps === ns;

  if (
    ps.id !== ns.id ||
    ps.rawText !== ns.rawText ||
    ps.type !== ns.type ||
    ps.layoutPreset !== ns.layoutPreset ||
    ps.title !== ns.title ||
    ps.subtitle !== ns.subtitle ||
    ps.align !== ns.align ||
    ps.fontSize !== ns.fontSize ||
    ps.fontFamily !== ns.fontFamily ||
    ps.category !== ns.category ||
    ps.icon !== ns.icon ||
    ps.activeItemIndex !== ns.activeItemIndex
  ) {
    return false;
  }

  if (ps.content.length !== ns.content.length) return false;
  for (let i = 0; i < ps.content.length; i++) {
    if (ps.content[i] !== ns.content[i]) return false;
  }

  if (ps.items.length !== ns.items.length) return false;
  for (let i = 0; i < ps.items.length; i++) {
    if (ps.items[i] !== ns.items[i]) return false;
  }

  const pImgs = ps.images || [];
  const nImgs = ns.images || [];
  if (pImgs.length !== nImgs.length) return false;
  for (let i = 0; i < pImgs.length; i++) {
    if (pImgs[i].url !== nImgs[i].url || pImgs[i].alt !== nImgs[i].alt) return false;
  }

  if (Boolean(ps.chart) !== Boolean(ns.chart)) return false;
  if (ps.chart && ns.chart) {
    if (ps.chart.type !== ns.chart.type) return false;
    if (ps.chart.title !== ns.chart.title) return false;
    const pPts = ps.chart.dataPoints || [];
    const nPts = ns.chart.dataPoints || [];
    if (pPts.length !== nPts.length) return false;
    for (let i = 0; i < pPts.length; i++) {
      if (pPts[i].label !== nPts[i].label || pPts[i].value !== nPts[i].value) return false;
    }
  }

  if (prev.currentTheme?.id !== next.currentTheme?.id) return false;
  if (prev.currentTheme?.accentHex !== next.currentTheme?.accentHex) return false;
  if (
    prev.currentTheme?.previewColors?.bg !== next.currentTheme?.previewColors?.bg ||
    prev.currentTheme?.previewColors?.card !== next.currentTheme?.previewColors?.card ||
    prev.currentTheme?.previewColors?.text !== next.currentTheme?.previewColors?.text ||
    prev.currentTheme?.previewColors?.accent !== next.currentTheme?.previewColors?.accent
  ) {
    return false;
  }
  if (prev.fontSetId !== next.fontSetId) return false;
  if (prev.slideIndex !== next.slideIndex) return false;
  if (prev.totalSlides !== next.totalSlides) return false;
  if (prev.transitionType !== next.transitionType) return false;
  if (prev.transitionDuration !== next.transitionDuration) return false;
  if (prev.allSlides?.length !== next.allSlides?.length) return false;

  if (prev.masterConfig !== next.masterConfig) {
    const pm = prev.masterConfig;
    const nm = next.masterConfig;
    if (Boolean(pm) !== Boolean(nm)) return false;
    if (pm && nm) {
      if (
        pm.enabled !== nm.enabled ||
        pm.logoType !== nm.logoType ||
        pm.logoUrl !== nm.logoUrl ||
        pm.logoText !== nm.logoText ||
        pm.logoPosition !== nm.logoPosition ||
        pm.pageNumberPosition !== nm.pageNumberPosition ||
        pm.pageNumberFormat !== nm.pageNumberFormat ||
        pm.headerText !== nm.headerText ||
        pm.footerText !== nm.footerText ||
        pm.globalFontFamily !== nm.globalFontFamily
      ) {
        return false;
      }
    }
  }

  return true;
}

export const SlideRenderer = React.memo(SlideRendererComponent, areSlidePropsEqual);
