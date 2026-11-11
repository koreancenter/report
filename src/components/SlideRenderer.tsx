import React, { useState, useRef } from 'react';
import { SlideData, SlideTheme, SlideImage, SlideMasterConfig } from '../types';
import { getSlideCategory } from '../utils/slideUtils';
import { SlideChart } from './SlideChart';
import { BarChart3, LayoutGrid, Terminal as TerminalIcon, Image as ImageIcon, ChevronRight, ArrowRight, Link2, GripVertical, ChevronUp, ChevronDown, RotateCcw, Trash2, CopyPlus, CheckSquare, Square, Target, Radio, CheckCircle2 } from 'lucide-react';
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
          <div className="absolute inset-0 flex items-center justify-center bg-black/5 dark:bg-white/5 animate-pulse">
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
 * 목차/아젠다 슬라이드 내 항목을 분석하여
 * 하이퍼링크 타깃 슬라이드 인덱스, 앵커 href, 정제된 제목 및 부제목을 도출합니다.
 */
export function resolveTocItemTarget(
  item: string,
  itemIdx: number,
  allSlides?: SlideData[],
  currentSlideIdx?: number
): {
  cleanTitle: string;
  subNote: string;
  targetIndex: number | null;
  href: string;
} {
  let cleanTitle = item.replace(/^[-*]\s*/, '').trim();
  let subNote = '';
  let targetIndex: number | null = null;

  // 1. 마크다운 링크 매칭: [제목](#slide-3) 또는 [제목](#3) 또는 [제목](#slug)
  const mdLinkMatch = cleanTitle.match(/\[([^\]]+)\]\((#[^)]+)\)/);
  if (mdLinkMatch) {
    cleanTitle = mdLinkMatch[1].trim();
    const rawHref = mdLinkMatch[2].trim();

    // 링크 뒤에 콜론(:) 부제목이 있는 경우 파싱
    const matchFull = mdLinkMatch[0];
    const matchStart = item.indexOf(matchFull);
    const afterMatch = item.slice(matchStart + matchFull.length).trim();
    if (afterMatch.startsWith(':')) {
      subNote = afterMatch.replace(/^:\s*/, '').trim();
    } else if (cleanTitle.includes(':')) {
      const cIdx = cleanTitle.indexOf(':');
      subNote = cleanTitle.slice(cIdx + 1).trim();
      cleanTitle = cleanTitle.slice(0, cIdx).trim();
    }

    // #slide-3 또는 #3 파싱
    const slideNumMatch = rawHref.match(/^#(?:slide-)?(\d+)$/i);
    if (slideNumMatch) {
      const slideNum = parseInt(slideNumMatch[1], 10);
      if (!isNaN(slideNum) && slideNum >= 1) {
        targetIndex = slideNum - 1; // 1-based slide number to 0-based index
      }
    } else if (allSlides && rawHref.startsWith('#')) {
      const slug = rawHref.slice(1).toLowerCase().replace(/[-_]/g, ' ');
      const matchIdx = allSlides.findIndex((s, idx) => {
        if (typeof currentSlideIdx === 'number' && idx === currentSlideIdx) return false;
        const sTitle = s.title.toLowerCase().replace(/[-_]/g, ' ');
        return sTitle.includes(slug) || slug.includes(sTitle);
      });
      if (matchIdx !== -1) {
        targetIndex = matchIdx;
      }
    }
  } else {
    // 2. 일반 텍스트 형태 (콜론 분리): "제목 : 부제목"
    const colonIdx = cleanTitle.indexOf(':');
    if (colonIdx !== -1) {
      subNote = cleanTitle.slice(colonIdx + 1).trim();
      cleanTitle = cleanTitle.slice(0, colonIdx).trim();
    }
  }

  // 앞단의 순번 접두사 제거 (예: "01. ", "1) ", "[01] ")
  const strippedTitle = cleanTitle.replace(/^(\d+[\.\)]|\b[0-9]{2}\b[\.\:\s]|\[\d+\])\s*/, '').trim() || cleanTitle;

  // 3. 만약 명시적 타깃 인덱스를 아직 못 찾았고 allSlides가 있다면 제목 또는 인덱스로 스마트 매칭
  if (targetIndex === null && allSlides && allSlides.length > 0) {
    // 3-A. 제목 완전 일치 검색 (현재 목차 슬라이드 제외)
    const exactIdx = allSlides.findIndex((s, idx) => {
      if (typeof currentSlideIdx === 'number' && idx === currentSlideIdx) return false;
      const sTitle = s.title.replace(/^(\d+[\.\)]|\b[0-9]{2}\b[\.\:\s]|\[\d+\])\s*/, '').trim().toLowerCase();
      return sTitle === strippedTitle.toLowerCase();
    });

    if (exactIdx !== -1) {
      targetIndex = exactIdx;
    } else {
      // 3-B. 제목 부분 일치 검색
      const partialIdx = allSlides.findIndex((s, idx) => {
        if (typeof currentSlideIdx === 'number' && idx === currentSlideIdx) return false;
        const sTitle = s.title.replace(/^(\d+[\.\)]|\b[0-9]{2}\b[\.\:\s]|\[\d+\])\s*/, '').trim().toLowerCase();
        if (sTitle.length >= 2 && strippedTitle.length >= 2) {
          return sTitle.includes(strippedTitle.toLowerCase()) || strippedTitle.toLowerCase().includes(sTitle);
        }
        return false;
      });

      if (partialIdx !== -1) {
        targetIndex = partialIdx;
      } else {
        // 3-C. 순차적 목차 슬라이드 매핑 (목차 슬라이드 이후의 일반 슬라이드들)
        const contentSlides = allSlides
          .map((s, idx) => ({ s, idx }))
          .filter(({ s, idx }) => {
            if (typeof currentSlideIdx === 'number' && idx === currentSlideIdx) return false;
            if (idx === 0 && allSlides.length > 1) return false; // 표지 슬라이드 제외
            const isToc = s.type === 'agenda' || s.type === 'toc' || s.layoutPreset === 'agenda' || s.layoutPreset === 'toc';
            return !isToc;
          });

        if (contentSlides[itemIdx]) {
          targetIndex = contentSlides[itemIdx].idx;
        }
      }
    }
  }

  // 유효 범위 검증
  if (allSlides && targetIndex !== null) {
    if (targetIndex < 0 || targetIndex >= allSlides.length) {
      targetIndex = null;
    }
  }

  const href = targetIndex !== null ? `#slide-${targetIndex + 1}` : '#';

  return {
    cleanTitle: strippedTitle,
    subNote,
    targetIndex,
    href
  };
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
  onReorderTocItems?: (newItems: string[]) => void;
  onResetTocOrder?: () => void;
  onDeleteTocItems?: (selectedIndices: number[]) => void;
  onCreateSlideFromTocItems?: (selectedItems: string[]) => void;
  activeSectionIndex?: number;
  onSetActiveSection?: (itemIndex: number) => void;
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
  allSlides,
  onReorderTocItems,
  onResetTocOrder,
  onDeleteTocItems,
  onCreateSlideFromTocItems,
  activeSectionIndex,
  onSetActiveSection,
  fontSetId
}: SlideRendererProps) {
  const [draggedTocIdx, setDraggedTocIdx] = useState<number | null>(null);
  const [dragOverTocIdx, setDragOverTocIdx] = useState<number | null>(null);
  const [selectedTocIndices, setSelectedTocIndices] = useState<number[]>([]);
  const wasDraggingRef = useRef(false);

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

    // 0-D. 아젠다 / 전시 도록 목차 (agenda / toc / index)
    const isAgendaLayout = 
      slide.type === 'agenda' || 
      slide.type === 'toc' || 
      slide.layoutPreset === 'agenda' || 
      slide.layoutPreset === 'toc' || 
      slide.layoutPreset === 'index' ||
      slide.category?.toUpperCase() === 'AGENDA' ||
      /^(목차|AGENDA|INDEX|TABLE OF CONTENTS)/i.test(slide.title?.trim() || '');

    if (isAgendaLayout) {
      const agendaItems = slide.items.length > 0 ? slide.items : slide.content;
      const isReorderable = typeof onReorderTocItems === 'function' && agendaItems.length > 0;

      const handleMoveItem = (fromIdx: number, toIdx: number) => {
        if (toIdx < 0 || toIdx >= agendaItems.length) return;
        const reordered = [...agendaItems];
        const [moved] = reordered.splice(fromIdx, 1);
        reordered.splice(toIdx, 0, moved);
        if (onReorderTocItems) {
          onReorderTocItems(reordered);
        }
      };

      const handleItemDrop = (targetIdx: number) => {
        if (draggedTocIdx === null || draggedTocIdx === targetIdx) return;
        const reordered = [...agendaItems];
        const [moved] = reordered.splice(draggedTocIdx, 1);
        reordered.splice(targetIdx, 0, moved);
        if (onReorderTocItems) {
          onReorderTocItems(reordered);
        }
        setDraggedTocIdx(null);
        setDragOverTocIdx(null);
        setTimeout(() => {
          wasDraggingRef.current = false;
        }, 100);
      };

      const toggleSelectTocItem = (idx: number) => {
        setSelectedTocIndices(prev => 
          prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
        );
      };

      const toggleSelectAll = () => {
        if (selectedTocIndices.length === agendaItems.length) {
          setSelectedTocIndices([]);
        } else {
          setSelectedTocIndices(agendaItems.map((_, i) => i));
        }
      };

      const handleDeleteSelected = () => {
        if (selectedTocIndices.length === 0 || !onDeleteTocItems) return;
        onDeleteTocItems(selectedTocIndices);
        setSelectedTocIndices([]);
      };

      const handleCreateSlideSelected = () => {
        if (selectedTocIndices.length === 0 || !onCreateSlideFromTocItems) return;
        const selectedItems = [...selectedTocIndices]
          .sort((a, b) => a - b)
          .map(i => agendaItems[i])
          .filter(Boolean);
        onCreateSlideFromTocItems(selectedItems);
      };

      // 1. 현재 슬라이드 위치 또는 지정된 활성 섹션 계산
      const resolvedActiveIdx: number | null = (() => {
        // A. 마크다운 주석에 명시된 active: N (1-based 우선)
        if (typeof slide.activeItemIndex === 'number' && slide.activeItemIndex >= 1 && slide.activeItemIndex <= agendaItems.length) {
          return slide.activeItemIndex - 1;
        }
        if (typeof slide.activeItemIndex === 'number' && slide.activeItemIndex === 0) {
          return 0;
        }

        // B. 외부 prop으로 전달된 activeSectionIndex
        if (typeof activeSectionIndex === 'number' && activeSectionIndex >= 0 && activeSectionIndex < agendaItems.length) {
          return activeSectionIndex;
        }

        // C. 현재 슬라이드 번호(slideIndex) 및 타깃 슬라이드 번호 기반 자동 감지
        if (typeof slideIndex === 'number' && allSlides && allSlides.length > 0) {
          const targets = agendaItems.map((item, i) => resolveTocItemTarget(item, i, allSlides, slideIndex).targetIndex);
          
          // 정확히 일치하는 타깃 슬라이드가 있는 경우
          const exact = targets.findIndex(t => t !== null && t === slideIndex);
          if (exact !== -1) return exact;

          // 현재 슬라이드 위치보다 작거나 같은 최근 타깃 섹션 검색
          let bestIdx = -1;
          for (let i = 0; i < targets.length; i++) {
            const t = targets[i];
            if (t !== null && t <= slideIndex) {
              bestIdx = i;
            }
          }
          if (bestIdx !== -1) return bestIdx;

          // 만약 모든 타깃보다 앞선 목차 슬라이드라면 첫 번째 항목을 초기 위치로 표시
          if (targets.some(t => t !== null && t > slideIndex)) {
            return 0;
          }
        }

        return null;
      })();

      const totalAgendaCount = agendaItems.length;

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <div className="w-full flex items-end justify-between border-b pb-4 mb-5 border-current/15">
            <div>
              <div className="flex items-center gap-2.5 mb-2 flex-wrap">
                <span className="text-xs font-mono tracking-[0.3em] uppercase opacity-50 block">INDEX & CATALOGUE</span>
                <span className="text-[11px] font-mono tracking-wider uppercase opacity-85 px-2.5 py-0.5 rounded-md border border-amber-500/35 bg-amber-500/10 text-amber-500 flex items-center gap-1.5">
                  <Radio className="w-3 h-3 text-amber-500 animate-pulse" />
                  현재 위치 실시간 하이라이트
                </span>
                {onResetTocOrder && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onResetTocOrder();
                      setSelectedTocIndices([]);
                    }}
                    className="text-[11px] font-mono tracking-wider opacity-60 hover:opacity-100 px-2.5 py-0.5 rounded-md border border-current/20 hover:border-current/40 hover:bg-current/10 flex items-center gap-1 transition-all cursor-pointer"
                    title="슬라이드 본래 번호 순서로 목차 재정렬"
                  >
                    <RotateCcw className="w-3 h-3 text-amber-500" />
                    원래 순서로 초기화
                  </button>
                )}
              </div>
              <h2 className="font-bold tracking-tight slide-heading" style={{ fontSize: getFontSize(56), fontFamily: headingFontFamily }}>
                {renderTextWithIcons(slide.title || 'AGENDA', 50, `${currentTheme.accent} inline-block mr-2`)}
              </h2>
            </div>
            {slide.subtitle && (
              <div className="text-[20px] opacity-60 font-sans pb-1 max-w-md text-right leading-relaxed">
                {slide.subtitle}
              </div>
            )}
          </div>

          {/* 목차 항목 체크박스 선택 및 일괄 작업 툴바 */}
          {isReorderable && (
            <div className="w-full flex items-center justify-between pb-3 mb-5 border-b border-current/10 text-xs font-mono select-none">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSelectAll();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-current/20 hover:border-current/40 hover:bg-current/5 transition-colors cursor-pointer text-xs"
                  title="모든 항목 선택 또는 선택 해제"
                >
                  {selectedTocIndices.length === agendaItems.length && agendaItems.length > 0 ? (
                    <CheckSquare className="w-3.5 h-3.5 text-amber-500" />
                  ) : (
                    <Square className="w-3.5 h-3.5 opacity-60" />
                  )}
                  <span>{selectedTocIndices.length === agendaItems.length && agendaItems.length > 0 ? '전체 해제' : '전체 선택'}</span>
                </button>

                {selectedTocIndices.length > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-md bg-amber-500/20 text-amber-500 border border-amber-500/35 font-bold animate-fadeIn text-xs">
                    {selectedTocIndices.length}개 선택됨
                  </span>
                ) : (
                  <span className="opacity-40 text-[11px] hidden sm:inline">
                    카드를 클릭하여 해당 슬라이드로 즉시 이동하거나 드래그하여 순서를 변경할 수 있습니다.
                  </span>
                )}
              </div>

              {/* 액션 버튼 그룹 */}
              <div className="flex items-center gap-2">
                {onCreateSlideFromTocItems && (
                  <button
                    type="button"
                    disabled={selectedTocIndices.length === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCreateSlideSelected();
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border transition-all cursor-pointer font-sans text-xs ${
                      selectedTocIndices.length > 0
                        ? 'border-amber-500/60 bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 font-semibold shadow-sm hover:scale-[1.02] active:scale-[0.98]'
                        : 'border-current/10 opacity-30 cursor-not-allowed text-inherit'
                    }`}
                    title={selectedTocIndices.length > 0 ? '선택한 항목들만으로 새로운 목차 슬라이드를 생성합니다' : '항목을 먼저 체크해 주세요'}
                  >
                    <CopyPlus className="w-3.5 h-3.5 text-amber-400" />
                    <span>선택 항목만 별도 슬라이드 생성{selectedTocIndices.length > 0 ? ` (${selectedTocIndices.length})` : ''}</span>
                  </button>
                )}

                {onDeleteTocItems && (
                  <button
                    type="button"
                    disabled={selectedTocIndices.length === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSelected();
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border transition-all cursor-pointer font-sans text-xs ${
                      selectedTocIndices.length > 0
                        ? 'border-rose-500/50 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 font-semibold shadow-sm hover:scale-[1.02] active:scale-[0.98]'
                        : 'border-current/10 opacity-30 cursor-not-allowed text-inherit'
                    }`}
                    title={selectedTocIndices.length > 0 ? '선택한 항목들을 목차에서 제거합니다' : '항목을 먼저 체크해 주세요'}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>선택 항목 제거{selectedTocIndices.length > 0 ? ` (${selectedTocIndices.length})` : ''}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 에디토리얼 카드형 목차 그리드 (Card-based Editorial Agenda Grid) */}
          <div className="flex-1 w-full grid grid-cols-6 gap-6 my-auto items-stretch">
            {agendaItems.map((item, idx) => {
              const { cleanTitle, subNote, targetIndex, href } = resolveTocItemTarget(
                item,
                idx,
                allSlides,
                slideIndex
              );
              const isClickable = targetIndex !== null && typeof onNavigateToSlide === 'function';
              const isBeingDragged = draggedTocIdx === idx;
              const isDragTarget = dragOverTocIdx === idx && draggedTocIdx !== idx;
              const isSelected = selectedTocIndices.includes(idx);
              const isActive = resolvedActiveIdx === idx;
              const isCompleted = resolvedActiveIdx !== null && idx < resolvedActiveIdx;

              // 6열 그리드 기반 동적 균형 컬럼 계산 (1~6개 이상 완벽 대칭 정렬)
              let colSpanClass = 'col-span-2';
              if (totalAgendaCount <= 2) {
                colSpanClass = 'col-span-3';
              } else if (totalAgendaCount === 3) {
                colSpanClass = 'col-span-2';
              } else if (totalAgendaCount === 4) {
                colSpanClass = 'col-span-3';
              } else if (totalAgendaCount === 5) {
                // 1행 3개(각 2열), 2행 2개 중앙 정렬(1열 띄우고 각 2열)
                if (idx < 3) {
                  colSpanClass = 'col-span-2';
                } else if (idx === 3) {
                  colSpanClass = 'col-span-2 col-start-2';
                } else {
                  colSpanClass = 'col-span-2';
                }
              } else if (totalAgendaCount === 6) {
                colSpanClass = 'col-span-2';
              } else {
                colSpanClass = 'col-span-2';
              }

              return (
                <div
                  key={`${item}-${idx}`}
                  draggable={isReorderable}
                  onDragStart={(e) => {
                    if (!isReorderable) return;
                    wasDraggingRef.current = true;
                    setDraggedTocIdx(idx);
                    e.dataTransfer.setData('text/plain', String(idx));
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    if (!isReorderable) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverTocIdx !== idx) {
                      setDragOverTocIdx(idx);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverTocIdx === idx) {
                      setDragOverTocIdx(null);
                    }
                  }}
                  onDrop={(e) => {
                    if (!isReorderable) return;
                    e.preventDefault();
                    e.stopPropagation();
                    handleItemDrop(idx);
                  }}
                  onDragEnd={() => {
                    setDraggedTocIdx(null);
                    setDragOverTocIdx(null);
                    setTimeout(() => {
                      wasDraggingRef.current = false;
                    }, 100);
                  }}
                  className={`agenda-item-row group relative p-7 rounded-2xl border flex flex-col justify-between transition-all duration-300 select-none overflow-hidden ${colSpanClass} ${
                    isBeingDragged
                      ? 'opacity-30 scale-[0.98] border-dashed border-amber-500/80 bg-amber-500/10'
                      : isDragTarget
                      ? 'ring-2 ring-amber-500 bg-amber-500/20 scale-[1.02] shadow-2xl z-20'
                      : isSelected
                      ? 'border-amber-500/60 bg-amber-500/10 shadow-lg ring-1 ring-amber-500/30'
                      : isActive
                      ? 'agenda-item-active z-10'
                      : `${currentTheme.cardBg} ${currentTheme.accentBorder} hover:border-amber-500/40 hover:shadow-xl`
                  }`}
                >
                  {/* 상단 메타 바: 체크박스, 드래그 핸들, 순번 배지, 진행 상태 */}
                  <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-current/10">
                    <div className="flex items-center gap-2.5">
                      {isReorderable && (
                        <label
                          className="flex items-center justify-center p-1 rounded hover:bg-current/10 transition-colors cursor-pointer select-none shrink-0"
                          onClick={(e) => e.stopPropagation()}
                          title={isSelected ? '선택 해제' : '선택'}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              e.stopPropagation();
                              toggleSelectTocItem(idx);
                            }}
                            className="w-4 h-4 rounded text-amber-500 border-current/40 focus:ring-amber-500 cursor-pointer accent-amber-500"
                          />
                        </label>
                      )}

                      {isReorderable && (
                        <div 
                          className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 select-none"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              handleMoveItem(idx, idx - 1);
                            }}
                            className={`p-1 rounded hover:bg-current/15 transition-all text-xs ${
                              idx === 0 ? 'opacity-20 cursor-not-allowed' : 'cursor-pointer hover:scale-110 active:scale-95'
                            }`}
                            title="앞으로 이동"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === agendaItems.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              handleMoveItem(idx, idx + 1);
                            }}
                            className={`p-1 rounded hover:bg-current/15 transition-all text-xs ${
                              idx === agendaItems.length - 1 ? 'opacity-20 cursor-not-allowed' : 'cursor-pointer hover:scale-110 active:scale-95'
                            }`}
                            title="뒤로 이동"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <div
                            className="p-1 rounded cursor-grab active:cursor-grabbing hover:bg-current/15 transition-colors"
                            title="드래그하여 순서 변경"
                          >
                            <GripVertical className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100 text-amber-500" />
                          </div>
                        </div>
                      )}

                      <div className={`agenda-number-badge ${
                        isActive ? 'bg-amber-500 text-black font-bold shadow-md' : 'text-current/75'
                      }`}>
                        {String(idx + 1).padStart(2, '0')}
                      </div>

                      <span className={`font-mono text-xs tracking-[0.25em] uppercase font-semibold ${
                        isActive ? 'text-amber-400 opacity-90' : 'opacity-45'
                      }`}>
                        CHAPTER // 0{idx + 1}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isReorderable && onSetActiveSection && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            onSetActiveSection(isActive ? 0 : idx + 1);
                          }}
                          className={`p-1.5 rounded transition-all text-xs shrink-0 select-none cursor-pointer flex items-center gap-1 ${
                            isActive
                              ? 'opacity-100 bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold'
                              : 'opacity-0 group-hover:opacity-75 hover:opacity-100 hover:bg-current/10 text-slate-400 hover:text-amber-400'
                          }`}
                          title={isActive ? '현재 위치 표시 해제' : '이 항목을 현재 진행 위치(NOW)로 지정'}
                        >
                          <Target className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-current'}`} />
                        </button>
                      )}

                      {isActive && (
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-wider uppercase bg-amber-500 text-black shadow-md shrink-0">
                          <span className="relative flex h-2 w-2">
                            <span className="agenda-live-dot absolute inline-flex h-full w-full rounded-full bg-black opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-black"></span>
                          </span>
                          <span>NOW // 진행 중</span>
                        </div>
                      )}

                      {isCompleted && !isActive && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-mono opacity-60 border border-current/20 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>DONE</span>
                        </span>
                      )}

                      {targetIndex !== null && !isActive && (
                        <span className={`hidden sm:inline-flex items-center gap-1 text-xs font-mono font-semibold tracking-wider opacity-60 group-hover:opacity-100 transition-all ${currentTheme.accent}`}>
                          <span>SLIDE 0{targetIndex + 1}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 카드 본문: 클릭 시 해당 슬라이드로 이동하는 앵커 */}
                  <a
                    href={href}
                    onClick={(e) => {
                      e.preventDefault();
                      if (wasDraggingRef.current) return;
                      if (targetIndex !== null && onNavigateToSlide) {
                        onNavigateToSlide(targetIndex);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (targetIndex !== null && onNavigateToSlide) {
                          onNavigateToSlide(targetIndex);
                        }
                      }
                    }}
                    tabIndex={isClickable ? 0 : undefined}
                    role={isClickable ? 'link' : undefined}
                    title={targetIndex !== null ? `클릭하여 ${targetIndex + 1}번 슬라이드로 즉시 이동` : undefined}
                    className="flex-1 flex flex-col justify-between no-underline text-inherit select-none group/link my-1"
                  >
                    <div>
                      <h3 
                        className={`font-bold tracking-tight mb-2.5 leading-snug transition-colors slide-heading ${
                          isActive 
                            ? `${currentTheme.accent} font-extrabold` 
                            : `group-hover:${currentTheme.accent}`
                        }`}
                        style={{ fontSize: getFontSize(totalAgendaCount <= 4 ? 32 : 28), fontFamily: headingFontFamily }}
                      >
                        {renderTextWithIcons(cleanTitle, 26, `${currentTheme.accent} inline-block mr-2`)}
                      </h3>

                      {subNote ? (
                        <p 
                          className="opacity-75 leading-relaxed font-sans line-clamp-2 transition-opacity group-hover:opacity-95"
                          style={{ fontSize: getFontSize(totalAgendaCount <= 4 ? 20 : 18) }}
                        >
                          {renderTextWithIcons(subNote, 18, `${currentTheme.accent} inline-block mr-1`)}
                        </p>
                      ) : (
                        <p className="text-[13px] font-mono tracking-widest uppercase opacity-40">
                          EDITORIAL PRESENTATION CHAPTER
                        </p>
                      )}
                    </div>

                    <div className="pt-4 mt-4 border-t border-current/10 flex items-center justify-between text-xs font-mono">
                      <span className="text-[11px] opacity-40 uppercase tracking-widest">
                        {targetIndex !== null ? `SLIDE 0${targetIndex + 1}` : 'OVERVIEW'}
                      </span>
                      <span className={`flex items-center gap-1.5 text-xs font-semibold tracking-wider transition-all duration-200 ${
                        isActive ? 'text-amber-400 font-bold' : `${currentTheme.accent} opacity-60 group-hover:opacity-100 group-hover:translate-x-1`
                      }`}>
                        <span>슬라이드로 이동</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </a>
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
              style={{ backgroundColor: currentTheme.accentHex || '#c8a97e' }}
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
    prev.activeSectionIndex === next.activeSectionIndex &&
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
  if (prev.activeSectionIndex !== next.activeSectionIndex) return false;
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
