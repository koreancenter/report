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
    <div className={`w-full h-full flex flex-col justify-center ${alignClass} max-w-5xl mx-auto px-6`}>
      {slide.category && (
        <div className="mb-8">
          <span className={`text-[15px] tracking-[0.22em] opacity-55 ${currentTheme.accent}`} style={{ fontFamily: bodyFontFamily }}>
            {slide.category}
          </span>
        </div>
      )}

      <div className="relative py-4">
        <div className="w-10 h-px bg-current opacity-25 mb-10" />
        <p 
          className={`italic leading-[1.48] tracking-[0.005em] ${currentTheme.text}`}
          style={{ fontSize: getFontSize(46), fontFamily: headingFontFamily }}
        >
          “{renderTextWithIcons(quoteText || slide.title, 44, `${currentTheme.accent} inline-block mr-2`)}”
        </p>

        {author && (
          <div className="mt-10 flex items-center gap-4">
            <span className={`text-[24px] font-medium tracking-[0.04em] ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
              {renderTextWithIcons(author, 22, `${currentTheme.accent} inline-block mr-2`)}
            </span>
            {slide.subtitle && (
              <span className="text-[18px] opacity-50 tracking-wide" style={{ fontFamily: bodyFontFamily }}>
                — {slide.subtitle}
              </span>
            )}
          </div>
        )}
      </div>

      {normalLines.length > 0 && (
        <div className="mt-10 space-y-3 text-[22px] leading-[1.8] opacity-75" style={{ fontFamily: bodyFontFamily }}>
          {normalLines.map((nl, nIdx) => (
            <p key={nIdx}>{renderTextWithIcons(nl, 20, `${currentTheme.accent} inline-block mr-2`)}</p>
          ))}
        </div>
      )}
    </div>
  );
};
