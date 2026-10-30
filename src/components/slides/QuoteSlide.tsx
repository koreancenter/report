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
};
