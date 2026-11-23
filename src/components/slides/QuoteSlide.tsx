import React from 'react';
import { SlideLayoutProps } from './types';
import { renderTextWithIcons } from '../../utils/slideIcons';

export const QuoteSlide: React.FC<SlideLayoutProps> = ({
  slide,
  currentTheme,
  headingFontFamily,
  bodyFontFamily,
  getFontSize,
  alignClass
}) => {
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
      {slide.category && (
        <div className="mb-10">
          <span className={`text-[14px] tracking-[0.26em] uppercase opacity-50 ${currentTheme.accent}`} style={{ fontFamily: bodyFontFamily }}>
            {slide.category}
          </span>
        </div>
      )}

      <div className="relative py-2">
        <div
          className="w-12 h-[2px] mb-11"
          style={{ backgroundColor: currentTheme.accentHex || currentTheme.previewColors?.accent || 'currentColor' }}
        />
        <p
          className={`italic leading-[1.42] tracking-[-0.005em] text-balance ${currentTheme.text}`}
          style={{ fontSize: getFontSize(50), fontFamily: headingFontFamily }}
        >
          “{renderTextWithIcons(quoteText || slide.title, 44, `${currentTheme.accent} inline-block mr-2`)}”
        </p>

        {author && (
          <div className="mt-12 flex flex-wrap items-baseline gap-4">
            <span className={`text-[24px] font-medium tracking-[0.03em] ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
              {renderTextWithIcons(author, 22, `${currentTheme.accent} inline-block mr-2`)}
            </span>
            {slide.subtitle && (
              <span className="text-[18px] opacity-50 tracking-[0.02em]" style={{ fontFamily: bodyFontFamily }}>
                — {slide.subtitle}
              </span>
            )}
          </div>
        )}
      </div>

      {normalLines.length > 0 && (
        <div className="mt-12 pt-8 border-t border-current/12 space-y-3 text-[21px] leading-[1.85] opacity-72 max-w-3xl" style={{ fontFamily: bodyFontFamily }}>
          {normalLines.map((nl, nIdx) => (
            <p key={nIdx}>{renderTextWithIcons(nl, 20, `${currentTheme.accent} inline-block mr-2`)}</p>
          ))}
        </div>
      )}
    </div>
  );
};
