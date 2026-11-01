import { SlideData, ThemeId, SlideTheme, ExporterConfig, CuratedFontSetId } from './types';
import { getSlideCategory } from './utils/slideUtils';
import { replaceIconTokensWithSvg, getSlideIconSvgString } from './utils/slideIcons';
import { getCuratedFontSet, CuratedFontSet, DEFAULT_FONT_SET_ID } from './utils/typography';
import { escapeHtml, safeMarkdownInline, sanitizeDangerousHtml } from './utils/sanitize';

// 3대 럭셔리 미니멀리즘 테마 정의
export const CLASSIC_SERIF_THEME: SlideTheme = {
  id: 'sacred-ivory',
  name: '클래식 세리프 (Classic Serif)',
  subtitle: '단아한 한지 미색과 고전적 서재 톤',
  description: '따뜻한 아이보리와 깊은 먹빛 활자, 앤티크 브라스 악센트의 정통 럭셔리',
  bg: 'bg-[#F8F5EE]',
  text: 'text-[#1A1C1E]',
  accent: 'text-[#B88646]',
  muted: 'text-[#6E6A63]',
  fontFamily: '"Cormorant Garamond", "Noto Serif KR", Georgia, serif',
  fontClass: 'font-serif',
  cardBg: 'bg-[#FAF8F3]',
  accentBg: 'bg-[#B88646]/10',
  accentBorder: 'border-[#B88646]/30',
  categoryBadge: 'CLASSIC ATELIER',
  previewColors: {
    bg: '#F8F5EE',
    card: '#FAF8F3',
    text: '#1A1C1E',
    accent: '#B88646'
  }
};

export const CALM_MONOCHROME_THEME: SlideTheme = {
  id: 'calm-monochrome',
  name: '차분한 모노크롬 (Calm Monochrome)',
  subtitle: '절제된 딥 차콜과 티타늄 실버의 순수 미학',
  description: '바우하우스와 라이카 흑백 사진의 깊이감을 담은 하이엔드 미니멀리즘',
  bg: 'bg-[#0C0D10]',
  text: 'text-[#F3F4F6]',
  accent: 'text-[#E4E4E7]',
  muted: 'text-[#71717A]',
  fontFamily: '"Pretendard", "Inter", sans-serif',
  fontClass: 'font-sans',
  cardBg: 'bg-[#141519]',
  accentBg: 'bg-white/[0.06]',
  accentBorder: 'border-white/[0.12]',
  categoryBadge: 'MONOCHROME',
  previewColors: {
    bg: '#0C0D10',
    card: '#141519',
    text: '#F3F4F6',
    accent: '#E4E4E7'
  }
};

export const MODERN_CONTEMPORARY_THEME: SlideTheme = {
  id: 'modern-contemporary',
  name: '현대적 컨템포러리 (Modern Contemporary)',
  subtitle: '웜 그래파이트와 샴페인 골드의 건축적 조화',
  description: '현대 미술관 갤러리와 오트쿠튀르의 세련미를 구현한 웜 옵시디언 톤',
  bg: 'bg-[#15161A]',
  text: 'text-[#EFECE6]',
  accent: 'text-[#C8A97E]',
  muted: 'text-[#8C8880]',
  fontFamily: '"Didot", "Song Myung", "Playfair Display", serif',
  fontClass: 'font-serif',
  cardBg: 'bg-[#1E1F25]',
  accentBg: 'bg-[#C8A97E]/10',
  accentBorder: 'border-[#C8A97E]/30',
  categoryBadge: 'CONTEMPORARY',
  previewColors: {
    bg: '#15161A',
    card: '#1E1F25',
    text: '#EFECE6',
    accent: '#C8A97E'
  }
};

export const DAWN_INDIGO_THEME: SlideTheme = {
  id: 'dawn-indigo',
  name: '새벽 지성',
  subtitle: '청아한 새벽 미스트와 딥 네이비 잉크',
  description: '지적인 사유와 신뢰감을 전달하는 쿨 미스트 그레이와 슬레이트 블루',
  bg: 'bg-[#F1F3F5]',
  text: 'text-[#1B2430]',
  accent: 'text-[#3B5B75]',
  muted: 'text-[#687684]',
  fontFamily: '"Pretendard", "Inter", sans-serif',
  fontClass: 'font-sans',
  cardBg: 'bg-[#F8FAFC]',
  accentBg: 'bg-[#3B5B75]/10',
  accentBorder: 'border-[#3B5B75]/30',
  categoryBadge: 'DAWN INDIGO',
  previewColors: {
    bg: '#F1F3F5',
    card: '#F8FAFC',
    text: '#1B2430',
    accent: '#3B5B75'
  }
};

export const SACRED_BURGUNDY_THEME: SlideTheme = {
  id: 'sacred-burgundy',
  name: '언약과 인장',
  subtitle: '깊은 와인 차콜과 양피지, 인장 붉은빛',
  description: '영원한 언약과 진중한 결단을 상징하는 딥 와인 차콜과 버건디',
  bg: 'bg-[#161214]',
  text: 'text-[#F2ECE4]',
  accent: 'text-[#9E3D3D]',
  muted: 'text-[#7D6B70]',
  fontFamily: '"Cormorant Garamond", "Noto Serif KR", Georgia, serif',
  fontClass: 'font-serif',
  cardBg: 'bg-[#1F1A1D]',
  accentBg: 'bg-[#9E3D3D]/15',
  accentBorder: 'border-[#9E3D3D]/30',
  categoryBadge: 'SACRED BURGUNDY',
  previewColors: {
    bg: '#161214',
    card: '#1F1A1D',
    text: '#F2ECE4',
    accent: '#9E3D3D'
  }
};

export const HANJI_THEME: SlideTheme = CLASSIC_SERIF_THEME;

export const SLIDE_THEMES: Record<ThemeId, SlideTheme> = {
  'sacred-ivory': CLASSIC_SERIF_THEME,
  'dawn-indigo': DAWN_INDIGO_THEME,
  'calm-monochrome': CALM_MONOCHROME_THEME,
  'modern-contemporary': MODERN_CONTEMPORARY_THEME,
  'sacred-burgundy': SACRED_BURGUNDY_THEME,
  'deep-mission': { ...CLASSIC_SERIF_THEME, id: 'deep-mission' },
  'dark-obsidian': { ...CALM_MONOCHROME_THEME, id: 'dark-obsidian' },
  'swiss-light': { ...CLASSIC_SERIF_THEME, id: 'swiss-light' },
  'modern-business': { ...MODERN_CONTEMPORARY_THEME, id: 'modern-business' },
  'cosmic-slate': { ...CALM_MONOCHROME_THEME, id: 'cosmic-slate' }
};

export { getSlideCategory } from './utils/slideUtils';

/**
 * 배포 HTML 내 필요한 웹폰트 태그만 경량 생성합니다 (Lighthouse 최적화).
 */
function getExportFontTags(fontSetId?: CuratedFontSetId): string {
  const families: string[] = ['Noto+Serif+KR:wght@400;600;700;900'];
  if (fontSetId === 'classic-serif') {
    families.push('Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600');
  } else if (fontSetId === 'delicate-batang') {
    families.push('Gowun+Batang:wght@400;700');
    families.push('Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600');
  } else if (fontSetId === 'bold-editorial') {
    families.push('Song+Myung');
    families.push('Playfair+Display:wght@400;600;700;900');
  } else if (fontSetId === 'precision-sans') {
    families.push('Inter:wght@400;500;600;700');
  } else if (fontSetId === 'solid-dodum') {
    families.push('Gowun+Dodum');
    families.push('Plus+Jakarta+Sans:wght@400;600;700;800');
  } else if (fontSetId === 'graceful-myeongjo') {
    families.push('Nanum+Myeongjo:wght@400;700;800');
    families.push('Cinzel:wght@500;700;900');
  } else if (fontSetId === 'modern-grotesque') {
    families.push('IBM+Plex+Sans+KR:wght@300;400;500;600;700');
    families.push('IBM+Plex+Sans:wght@400;600;700');
  } else if (fontSetId === 'pure-gothic') {
    families.push('Nanum+Gothic:wght@400;700;800');
    families.push('Montserrat:wght@400;600;700;800');
  } else if (fontSetId === 'headline-black') {
    families.push('Black+Han+Sans');
    families.push('Oswald:wght@400;600;700');
  } else if (fontSetId === 'warm-humanist') {
    families.push('Jua');
    families.push('Quicksand:wght@500;600;700');
    families.push('Gowun+Dodum');
  } else if (fontSetId === 'modernist') {
    families.push('Plus+Jakarta+Sans:wght@400;600;700;800');
    families.push('Inter:wght@400;500;600;700');
  } else if (fontSetId === 'editorial-minimal') {
    families.push('Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600');
    families.push('Inter:wght@400;500;600;700');
    families.push('Noto+Serif+KR:wght@400;600;700');
  } else if (fontSetId === 'classic-gothic') {
    families.push('Nanum+Gothic:wght@400;700;800');
    families.push('Oswald:wght@400;600;700');
  }

  return `  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=${families.join('&family=')}&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css">`;
}

/**
 * 전 세계 어디서든 링크만 있으면 16:9 슬라이드 쇼로 프레젠테이션이 가능한
 * 배포 최적화용 단일 인덱스 HTML 코드를 실시간 생성합니다.
 */
export function generateSingleHtmlCode(
  slides: SlideData[],
  config: ExporterConfig,
  customTitle: string = "16:9 프레젠테이션",
  fontSetId?: CuratedFontSetId
): string {
  const baseTheme = SLIDE_THEMES[config.themeId] || SLIDE_THEMES['sacred-ivory'];
  const currentTheme = config.customAccentColor
    ? {
        ...baseTheme,
        accentHex: config.customAccentColor,
        previewColors: {
          ...baseTheme.previewColors,
          accent: config.customAccentColor
        }
      }
    : baseTheme;
  const currentFontSet = getCuratedFontSet(fontSetId || config.fontSetId);
  const slideStyles = getEmbeddedStyles(currentFontSet, currentTheme, config.transitionDuration || 0.3);
  const slidesHtml = slides.map((slide, idx) => {
    const isActive = idx === 0 ? 'active' : '';
    let layoutClass = 'layout-text';
    let contentHtml = '';

    const title = replaceIconTokensWithSvg(safeMarkdownInline(slide.title));
    const subtitle = slide.subtitle ? replaceIconTokensWithSvg(safeMarkdownInline(slide.subtitle)) : '';
    const content = slide.content.map(c => replaceIconTokensWithSvg(safeMarkdownInline(c)));
    const items = slide.items.map(it => replaceIconTokensWithSvg(safeMarkdownInline(it)));

    const rawBadge = getSlideCategory(slide);
    const hasBadge = Boolean(rawBadge && rawBadge !== '없음' && rawBadge !== 'none');
    const badgeText = hasBadge ? escapeHtml(rawBadge!) : '';
    const hasIcon = Boolean(slide.icon);
    const iconSvg = hasIcon ? getSlideIconSvgString(slide.icon!, { size: 30, strokeWidth: 1.8 }) : '';
    const iconBadgeHtml = hasIcon ? `<div class="hero-icon-badge" style="display: inline-flex; align-items: center; justify-content: center; padding: 8px 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.15); background: rgba(255,255,255,0.06); color: var(--accent-color, #fbbf24); margin-bottom: 20px;">${iconSvg}</div>` : '';
    const badgeHtml = hasBadge ? `<div class="bible-badge">${badgeText}</div>` : '';
    const headerBadgesHtml = (hasIcon || hasBadge) ? `<div class="slide-header-badges" style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px;">${iconBadgeHtml}${badgeHtml}</div>` : '';
    
    // 프리셋 클래스 제거
    const fontClass = ''; /* font가 제거됨 */

    // 슬라이드별 타입에 따른 커스텀 바닐라-HTML 조립
    if (slide.type === 'cover') {
      layoutClass = `layout-cover`.trim();
      const coverIconSvg = hasIcon ? getSlideIconSvgString(slide.icon!, { size: 44, strokeWidth: 1.8 }) : '';
      const coverIconBadge = hasIcon ? `<div class="hero-icon-badge cover-icon" style="display: inline-flex; align-items: center; justify-content: center; padding: 12px 16px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.08); color: var(--accent-color, #fbbf24); margin-bottom: 24px;">${coverIconSvg}</div>` : '';
      contentHtml = `
        <div class="cover-container">
          ${coverIconBadge}
          ${badgeHtml}
          ${!hasBadge && !hasIcon ? `<div class="church-accent-line"></div>` : ''}
          <h1 class="cover-title">${title}</h1>
          ${subtitle ? `<h2 class="cover-subtitle">${subtitle}</h2>` : ''}
          <div class="cover-footer">Presentation System</div>
        </div>
      `;
    } else if (slide.type === 'stats') {
      layoutClass = `layout-stats`.trim();
      let statsItemsHtml = '';
      
      const combinedItems = [...items, ...content];
      // 0.17% 나 1위, 2위 처럼 강조할 수치와 내용을 수려한 대형 카드 열로 전환
      if (combinedItems.length > 0) {
        statsItemsHtml = `<div class="stats-grid">`;
        combinedItems.forEach(item => {
          // 대괄호 수치 패턴 매칭 (예: [7,400개 종족] 미전도 종족 복음화율)
          const bracketMatch = item.match(/^\[(.*?)\]\s*(.*)/);
          if (bracketMatch) {
            const num = bracketMatch[1].trim();
            const text = bracketMatch[2].trim().replace(/^[:\-\s]+/, '');
            statsItemsHtml += `
              <div class="stat-card">
                <div class="stat-number">${num}</div>
                <div class="stat-label">${text}</div>
              </div>
            `;
            return;
          }

          // 숫자와 설명을 파싱하여 크게 분할
          const numMatch = item.match(/(\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|배))/);
          if (numMatch) {
            const num = numMatch[1];
            const text = item.replace(num, '').trim().replace(/^[:\-\s]+/, '');
            statsItemsHtml += `
              <div class="stat-card">
                <div class="stat-number">${num}</div>
                <div class="stat-label">${text}</div>
              </div>
            `;
          } else {
            statsItemsHtml += `
              <div class="stat-card plain">
                <div class="stat-label-full">${item}</div>
              </div>
            `;
          }
        });
        statsItemsHtml += `</div>`;
      }

      contentHtml = `
        <div class="stats-container">
          ${headerBadgesHtml}
          <h2 class="section-title">${title}</h2>
          ${subtitle ? `<p class="section-subtitle">${subtitle}</p>` : ''}
          ${statsItemsHtml}
        </div>
      `;
    } else if (slide.type === 'chart') {
      layoutClass = `layout-chart`.trim();
      let chartSvgHtml = '';
      if (slide.chart && slide.chart.dataPoints.length > 0) {
        const pts = slide.chart.dataPoints;
        const maxVal = Math.max(...pts.map(p => p.value)) || 1;
        const barsHtml = pts.map(p => {
          const pct = Math.min(100, Math.max(8, (p.value / maxVal) * 100));
          return `
            <div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 320px; gap: 8px;">
              <div style="font-weight: bold; font-size: 16px; color: #f59e0b;">${p.formattedValue || p.value}</div>
              <div style="width: 60%; height: ${pct}%; background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%); border-radius: 8px 8px 0 0; box-shadow: 0 4px 12px rgba(2,132,199,0.3);"></div>
              <div style="font-size: 14px; opacity: 0.85; margin-top: 8px; font-weight: 600; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;">${replaceIconTokensWithSvg(p.label)}</div>
            </div>
          `;
        }).join('');
        chartSvgHtml = `
          <div style="width: 100%; background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 24px; margin-top: 24px;">
            <div style="display: flex; align-items: flex-end; justify-content: space-around; width: 100%; height: 360px; border-bottom: 2px solid rgba(255,255,255,0.15); padding-bottom: 8px;">
              ${barsHtml}
            </div>
          </div>
        `;
      }
      contentHtml = `
        <div class="stats-container">
          ${headerBadgesHtml}
          <h2 class="section-title">${title}</h2>
          ${subtitle ? `<p class="section-subtitle">${subtitle}</p>` : ''}
          ${chartSvgHtml}
        </div>
      `;
    } else if (slide.type === 'list') {
      layoutClass = `layout-list`.trim();
      const itemsHtml = items.map((item, i) => `
        <div class="list-item-row" style="animation-delay: ${i * 0.1}s">
          <div class="list-bullet">●</div>
          <div class="list-text">${item}</div>
        </div>
      `).join('');

      contentHtml = `
        <div class="list-container">
          ${headerBadgesHtml}
          <h2 class="section-title">${title}</h2>
          ${subtitle ? `<p class="section-subtitle">${subtitle}</p>` : ''}
          <div class="list-box">
            ${itemsHtml}
          </div>
          ${content.length > 0 ? `
            <div class="list-footer-desc">
              ${content.map(c => `<p>${c}</p>`).join('')}
            </div>
          ` : ''}
        </div>
      `;
    } else if (slide.type === 'toc') {
      layoutClass = `layout-toc`.trim();
      const itemsHtml = items.map((t, i) => `
        <div class="toc-item-row" style="animation-delay: ${i * 0.1}s">
          <div class="toc-num">${i + 1}</div>
          <div class="toc-title">${t}</div>
        </div>
      `).join('');

      contentHtml = `
        <div class="toc-container">
          ${headerBadgesHtml}
          <h2 class="section-title">목차</h2>
          <div class="toc-list">
            ${itemsHtml}
          </div>
        </div>
      `;
    } else if (slide.type === 'quote') {
      layoutClass = `layout-quote`.trim();
      let quoteText = '';
      let author = '';
      const normalLines: string[] = [];

      content.forEach(line => {
        if (line.startsWith('> ')) {
          quoteText = (quoteText ? quoteText + '<br>' : '') + line.replace(/^>\s*/, '');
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
      if (!quoteText && content.length > 0) quoteText = content.join('<br>');
      if (!author && items.length > 0) author = items[0];

      contentHtml = `
        <div class="quote-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: center; max-width: 900px; margin: 0 auto; text-align: left;">
          <div style="font-size: 14px; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.5; margin-bottom: 24px; font-family: monospace;">
            ${slide.category || 'MANIFESTO & STATEMENT'}
          </div>
          <div style="border-left: 3px solid var(--accent-color, #fbbf24); padding-left: 36px;">
            <p style="font-size: 42px; font-style: italic; line-height: 1.35; font-family: 'Playfair Display', Georgia, serif;">
              “${quoteText || title}”
            </p>
            ${author ? `
              <div style="margin-top: 24px; display: flex; align-items: center; gap: 12px;">
                <span style="font-size: 22px; font-weight: 600; color: var(--accent-color, #fbbf24);">${author}</span>
                ${subtitle ? `<span style="font-size: 18px; opacity: 0.6;">• ${subtitle}</span>` : ''}
              </div>
            ` : ''}
          </div>
          ${normalLines.length > 0 ? `
            <div style="margin-top: 28px; padding-left: 36px; opacity: 0.75; font-size: 20px;">
              ${normalLines.map(l => `<p style="margin-bottom: 8px;">${l}</p>`).join('')}
            </div>
          ` : ''}
        </div>
      `;
    } else if (slide.type === 'lookbook') {
      layoutClass = `layout-lookbook`.trim();
      const cards: { title: string; desc: string; indexStr: string }[] = [];
      let cardIdx = 1;

      items.forEach((it, i) => {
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

      contentHtml = `
        <div class="lookbook-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; text-align: left;">
          ${headerBadgesHtml}
          <h2 class="section-title" style="font-size: 54px; margin-bottom: 8px;">${title}</h2>
          ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.6; margin-bottom: 24px;">${subtitle}</p>` : ''}
          <div style="display: grid; grid-template-columns: repeat(${cards.length <= 2 ? 2 : cards.length === 3 ? 3 : 4}, 1fr); gap: 24px; flex: 1; align-items: stretch; margin-top: 16px;">
            ${cards.map(c => `
              <div style="border: 1px solid rgba(255,255,255,0.15); border-radius: 16px; padding: 28px; display: flex; flex-direction: column; justify-content: space-between; background: rgba(255,255,255,0.03);">
                <div>
                  <div style="font-size: 13px; font-family: monospace; letter-spacing: 0.2em; color: var(--accent-color, #fbbf24); margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
                    COLLECTION // ${c.indexStr}
                  </div>
                  <h3 style="font-size: 26px; font-weight: 700; margin-bottom: 12px;">${c.title}</h3>
                  <p style="font-size: 18px; opacity: 0.8; line-height: 1.5;">${c.desc}</p>
                </div>
                <div style="margin-top: 20px; font-size: 12px; font-family: monospace; opacity: 0.4; letter-spacing: 0.2em; text-transform: uppercase;">
                  SPEC // 0${c.indexStr}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else if (slide.type === 'split') {
      layoutClass = `layout-split`.trim();
      contentHtml = `
        <div class="split-container" style="width: 100%; height: 100%; display: flex; gap: 48px; text-align: left; align-items: stretch;">
          <div style="width: 42%; display: flex; flex-direction: column; justify-content: space-between; border-right: 1px solid rgba(255,255,255,0.15); padding-right: 32px;">
            <div>
              ${headerBadgesHtml}
              <h2 style="font-size: 60px; font-weight: 800; line-height: 1.1; margin-bottom: 20px; letter-spacing: -0.02em;">${title}</h2>
              ${subtitle ? `<p style="font-size: 24px; opacity: 0.7; line-height: 1.4;">${subtitle}</p>` : ''}
            </div>
            <div style="font-size: 12px; font-family: monospace; letter-spacing: 0.25em; opacity: 0.4; text-transform: uppercase;">
              ATELIER ARCHITECTURE
            </div>
          </div>
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 20px;">
            ${content.map(p => `<p style="font-size: 24px; line-height: 1.6; opacity: 0.9;">${p}</p>`).join('')}
            ${items.map((it, i) => `
              <div style="display: flex; gap: 14px; font-size: 22px; opacity: 0.85; align-items: flex-start;">
                <span style="font-family: monospace; font-size: 14px; opacity: 0.5; color: var(--accent-color, #fbbf24); margin-top: 4px;">0${i + 1}</span>
                <span>${it}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else if (slide.type === 'agenda') {
      layoutClass = `layout-agenda`.trim();
      const agendaItems = items.length > 0 ? items : content;
      contentHtml = `
        <div class="agenda-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; text-align: left;">
          ${headerBadgesHtml}
          <div style="border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 16px; margin-bottom: 32px; display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
              <div style="font-size: 12px; font-family: monospace; letter-spacing: 0.3em; opacity: 0.4; text-transform: uppercase;">INDEX & CATALOGUE</div>
              <h2 style="font-size: 54px; font-weight: 800;">${title || 'AGENDA'}</h2>
            </div>
            ${subtitle ? `<div style="font-size: 20px; opacity: 0.6;">${subtitle}</div>` : ''}
          </div>
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 20px;">
            ${agendaItems.map((it, i) => {
              const colonIdx = it.indexOf(':');
              const mainText = colonIdx !== -1 ? it.slice(0, colonIdx).trim() : it;
              const subNote = colonIdx !== -1 ? it.slice(colonIdx + 1).trim() : `SECTION // 0${i + 1}`;
              return `
                <div style="display: flex; align-items: center; gap: 24px; font-size: 28px;">
                  <span style="font-family: monospace; font-size: 22px; font-weight: bold; color: var(--accent-color, #fbbf24); opacity: 0.7;">0${i + 1}</span>
                  <span style="font-weight: 500;">${mainText}</span>
                  <div style="flex: 1; border-bottom: 1px dotted rgba(255,255,255,0.2); margin: 0 12px;"></div>
                  <span style="font-size: 16px; font-family: monospace; opacity: 0.5;">${subNote}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    } else if (slide.type === 'terminal') {
      layoutClass = `layout-terminal`.trim();
      const terminalLinesHtml = [...content, ...items].map(line => `
        <div class="terminal-line" style="display: flex; gap: 12px; margin-bottom: 10px; font-family: monospace; font-size: 22px;">
          <span style="color: var(--accent-color, #fbbf24); opacity: 0.7;">—</span>
          <span>${line}</span>
        </div>
      `).join('');

      contentHtml = `
        <div class="terminal-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; font-family: monospace; text-align: left;">
          <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 12px; margin-bottom: 24px;">
            <div style="font-size: 24px; font-weight: bold;">${title}</div>
            <div style="font-size: 14px; opacity: 0.5; letter-spacing: 0.1em;">SPECIFICATION // ARCHITECTURE</div>
          </div>
          ${subtitle ? `<div style="font-size: 20px; opacity: 0.8; margin-bottom: 20px; color: var(--accent-color, #fbbf24);">${subtitle}</div>` : ''}
          <div class="terminal-box" style="flex: 1; padding: 28px; border: 1px solid rgba(255,255,255,0.15); border-radius: 14px; background: rgba(255,255,255,0.02); overflow: hidden;">
            ${terminalLinesHtml}
          </div>
        </div>
      `;
    } else if (slide.type === 'two-column') {
      layoutClass = `layout-two-column`.trim();
      const half = Math.ceil(items.length / 2) || 1;
      const col1 = items.slice(0, half);
      const col2 = items.slice(half);

      contentHtml = `
        <div class="two-column-container" style="width: 100%; height: 100%; display: flex; flex-direction: column;">
          ${headerBadgesHtml}
          <h2 class="section-title">${title}</h2>
          ${subtitle ? `<p class="section-subtitle">${subtitle}</p>` : ''}
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 30px; flex: 1;">
            <div style="padding: 24px; border: 1px solid rgba(255,255,255,0.15); border-radius: 16px; background: rgba(255,255,255,0.03);">
              <h3 style="font-size: 26px; font-weight: bold; color: var(--accent-color, #fbbf24); margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">OVERVIEW</h3>
              ${col1.map(it => `<div style="font-size: 22px; margin-bottom: 12px;">■ ${it}</div>`).join('')}
              ${content.slice(0, 2).map(c => `<div style="font-size: 20px; opacity: 0.85; margin-bottom: 8px;">${c}</div>`).join('')}
            </div>
            <div style="padding: 24px; border: 1px solid rgba(255,255,255,0.15); border-radius: 16px; background: rgba(255,255,255,0.03);">
              <h3 style="font-size: 26px; font-weight: bold; color: var(--accent-color, #fbbf24); margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">DETAILS</h3>
              ${col2.map(it => `<div style="font-size: 22px; margin-bottom: 12px;">■ ${it}</div>`).join('')}
              ${content.slice(2).map(c => `<div style="font-size: 20px; opacity: 0.85; margin-bottom: 8px;">${c}</div>`).join('')}
            </div>
          </div>
        </div>
      `;
    } else if (slide.images && slide.images.length >= 2) {
      layoutClass = `layout-gallery`.trim();
      const gridCols = slide.images.length === 2 ? 2 : slide.images.length === 3 ? 3 : 4;
      contentHtml = `
        <div class="gallery-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; text-align: left;">
          ${headerBadgesHtml}
          <h2 class="section-title" style="font-size: 54px; margin-bottom: 8px;">${title}</h2>
          ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.6; margin-bottom: 24px;">${subtitle}</p>` : ''}
          <div style="display: grid; grid-template-columns: repeat(${gridCols}, 1fr); gap: 24px; flex: 1; align-items: stretch; margin-top: 16px;">
            ${slide.images.map(img => `
              <div style="border: 1px solid rgba(255,255,255,0.15); border-radius: 16px; overflow: hidden; background: rgba(255,255,255,0.03); display: flex; flex-direction: column; position: relative;">
                <div style="flex: 1; overflow: hidden; display: flex; align-items: center; justify-content: center; position: relative;">
                  <img src="${img.url}" alt="" aria-hidden="true" style="position: absolute; inset: -20px; width: calc(100% + 40px); height: calc(100% + 40px); object-fit: cover; filter: blur(28px) saturate(1.3); opacity: 0.35; transform: scale(1.3); pointer-events: none;" />
                  <div style="position: absolute; inset: 0; background: rgba(0,0,0,0.25); pointer-events: none;"></div>
                  <div style="position: absolute; inset: 0; box-shadow: inset 0 0 35px rgba(0,0,0,0.45); pointer-events: none;"></div>
                  <img src="${img.url}" alt="${img.alt || 'Slide image'}" style="position: relative; z-index: 2; max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 8px; filter: drop-shadow(0 10px 20px rgba(0,0,0,0.4));" loading="lazy" />
                </div>
                ${img.alt ? `<div style="position: relative; z-index: 2; padding: 10px 14px; font-size: 13px; font-family: monospace; opacity: 0.6; text-transform: uppercase; border-top: 1px solid rgba(255,255,255,0.08); text-align: center;">${img.alt}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else if (slide.images && slide.images.length === 1 && (items.length > 0 || content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/)).length > 0)) {
      layoutClass = `layout-split-image`.trim();
      const singleImg = slide.images[0];
      const nonImgContent = content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));
      contentHtml = `
        <div class="split-image-container" style="width: 100%; height: 100%; display: flex; gap: 48px; text-align: left; align-items: center;">
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 20px;">
            ${headerBadgesHtml}
            <h2 style="font-size: 54px; font-weight: 800; line-height: 1.15; margin-bottom: 12px;">${title}</h2>
            ${subtitle ? `<p style="font-size: 24px; opacity: 0.7; margin-bottom: 16px;">${subtitle}</p>` : ''}
            ${nonImgContent.map(p => `<p style="font-size: 22px; line-height: 1.6; opacity: 0.9;">${p}</p>`).join('')}
            ${items.map(it => `<div style="font-size: 22px; opacity: 0.85;">— ${it}</div>`).join('')}
          </div>
          <div style="width: 48%; height: 100%; max-height: 540px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.15); overflow: hidden; background: rgba(255,255,255,0.03); display: flex; flex-direction: column; position: relative;">
            <div style="flex: 1; overflow: hidden; display: flex; align-items: center; justify-content: center; position: relative;">
              <img src="${singleImg.url}" alt="" aria-hidden="true" style="position: absolute; inset: -24px; width: calc(100% + 48px); height: calc(100% + 48px); object-fit: cover; filter: blur(34px) saturate(1.3); opacity: 0.42; transform: scale(1.35); pointer-events: none;" />
              <div style="position: absolute; inset: 0; background: rgba(0,0,0,0.25); pointer-events: none;"></div>
              <div style="position: absolute; inset: 0; box-shadow: inset 0 0 50px rgba(0,0,0,0.55); pointer-events: none;"></div>
              <img src="${singleImg.url}" alt="${singleImg.alt || 'Slide visual'}" style="position: relative; z-index: 2; max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 10px; filter: drop-shadow(0 16px 32px rgba(0,0,0,0.45));" loading="lazy" />
            </div>
            ${singleImg.alt ? `<div style="position: relative; z-index: 2; padding: 10px 14px; font-size: 13px; font-family: monospace; opacity: 0.6; text-transform: uppercase; border-top: 1px solid rgba(255,255,255,0.08); text-align: center;">${singleImg.alt}</div>` : ''}
          </div>
        </div>
      `;
    } else { // general text slide
      layoutClass = `layout-text`.trim();
      const paragraphsHtml = content.map(p => {
        if (p.startsWith('### ')) {
          return `<h3 class="text-h3" style="font-size: 32px; font-weight: 700; margin-top: 16px; margin-bottom: 8px; color: var(--accent-color, #fbbf24);">${p.replace(/^###\s+/, '')}</h3>`;
        }
        const imgMatch = p.match(/^!\[(.*?)\]\((.*?)\)$/);
        if (imgMatch) {
          return `
            <div class="text-img-box" style="margin: 20px 0; max-height: 420px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.15); overflow: hidden; position: relative; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,0.02);">
              <img src="${imgMatch[2]}" alt="" aria-hidden="true" style="position: absolute; inset: -24px; width: calc(100% + 48px); height: calc(100% + 48px); object-fit: cover; filter: blur(32px) saturate(1.3); opacity: 0.38; transform: scale(1.35); pointer-events: none;" />
              <div style="position: absolute; inset: 0; background: rgba(0,0,0,0.25); pointer-events: none;"></div>
              <div style="position: absolute; inset: 0; box-shadow: inset 0 0 45px rgba(0,0,0,0.45); pointer-events: none;"></div>
              <img src="${imgMatch[2]}" alt="${imgMatch[1] || 'Slide Visual'}" style="position: relative; z-index: 2; max-height: 400px; max-width: 100%; object-fit: contain; border-radius: 10px; filter: drop-shadow(0 14px 28px rgba(0,0,0,0.4));" />
            </div>
          `;
        }
        return `<p class="text-p">${p}</p>`;
      }).join('');

      contentHtml = `
        <div class="text-container">
          ${headerBadgesHtml}
          <h2 class="section-title">${title}</h2>
          ${subtitle ? `<p class="section-subtitle">${subtitle}</p>` : ''}
          <div class="text-paragraphs">
            ${paragraphsHtml}
            ${items.map(p => `<p class="text-p-bullet">• ${p}</p>`).join('')}
          </div>
        </div>
      `;
    }

    return `
      <!-- Slide ${idx + 1} -->
      <div class="slide ${isActive} ${layoutClass} align-${slide.align || 'left'} size-${slide.fontSize || 'normal'}" data-slide-index="${idx}">
        <div class="slide-interior">
          ${contentHtml}
        </div>
        <!-- 숨겨진 메모 홀더 및 다음페이지 스펙 -->
        <div class="raw-next-title" style="display: none;">
          ${slides[idx + 1] ? `${idx + 2}페이지: ${escapeHtml(slides[idx + 1].title)}${slides[idx + 1].subtitle ? ` (${escapeHtml(slides[idx + 1].subtitle)})` : ''}` : "마지막 슬라이드입니다."}
        </div>
      </div>
    `;
  }).join('\n');

  // 단축키 매뉴얼 등 포함
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(customTitle)}</title>
  <!-- 큐레이션 서체 세트 최적화 웹폰트 탑재 -->
${getExportFontTags(fontSetId || config.fontSetId)}
  
  <style>
    ${slideStyles}
  </style>
</head>
<body class="theme-sacred-ivory transition-${config.transition || 'none'}">

  <!-- 마스터 스테이지 (16:9 비율 고정 가상 뷰포트) -->
  <div class="presentation-stage" id="presentation-stage">
    <div class="slides-viewport" id="slides-viewport">
      ${slidesHtml}
    </div>
  </div>


  <!-- 하단 플로팅 컨트롤 레일 -->
  <div class="control-panel" id="control-panel">
    <div class="control-left">
      <span class="slide-indicator" id="slide-indicator">1 / ${slides.length}</span>
      <span class="theme-badge" style="border-color: rgba(184,134,70,0.35); color: #c8a97e; background: rgba(184,134,70,0.08);">서체: ${escapeHtml(currentFontSet.shortName)}</span>
      <span class="lecture-timer" id="lecture-timer" title="발표 경과 시간 (클릭 시 리셋)">00:00</span>
    </div>
    <div class="control-center">
      <button class="nav-btn" id="prev-btn" title="이전 (◀ / PageUp)">이전</button>
      <button class="nav-btn active-run" id="play-btn" title="자동 슬라이드쇼 시작 (Space)">시작</button>
      <button class="nav-btn" id="next-btn" title="다음 (▶ / PageDown / Space)">다음</button>
    </div>
    <div class="control-right">
      <button class="nav-btn" id="fullscreen-btn" title="전체화면 (F)">F 전체화면</button>
    </div>
  </div>

  <!-- 단축키 안내 오버레이 -->
  <div class="help-overlay" id="help-overlay">
    <div class="help-box">
      <h3>단축키 안내</h3>
      <ul>
        <li><strong>다음 슬라이드:</strong> 오른쪽 방향키 (▶) / Spacebar / PageDown / 휠 아래 / 터치 스와이프 좌</li>
        <li><strong>이전 슬라이드:</strong> 왼쪽 방향키 (◀) / PageUp / 휠 위 / 터치 스와이프 우</li>
        <li><strong>전체화면 토글:</strong> F 키 (대소문자 무관)</li>
        <li><strong>자동 재생:</strong> Space 키</li>
        <li><strong>처음으로 / 끝으로:</strong> Home / End 키</li>
        <li><strong>도움말 닫기:</strong> Esc 또는 화면 클릭</li>
      </ul>
      <button class="help-close-btn" id="help-close-btn">확인</button>
    </div>
  </div>

  <button class="help-trigger-btn" id="help-trigger-btn" title="단축키 도움말">?</button>

  <script>
    // 상태 관리
    let currentSlide = 0;
    const totalSlides = ${slides.length};
    let isPlaying = false;
    let playInterval = null;

    // DOM 참조
    const stage = document.getElementById('presentation-stage');
    const viewport = document.getElementById('slides-viewport');
    const slides = document.querySelectorAll('.slide');
    const indicator = document.getElementById('slide-indicator');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const playBtn = document.getElementById('play-btn');
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    const helpOverlay = document.getElementById('help-overlay');
    const helpCloseBtn = document.getElementById('help-close-btn');
    const helpTriggerBtn = document.getElementById('help-trigger-btn');
    const timerEl = document.getElementById('lecture-timer');

    // 16:9 렌더링 유지 기술 (Scale-to-Fit & Viewport Maximizer)
    function resizeSlides() {
      const isFs = !!document.fullscreenElement || document.body.classList.contains('is-fullscreen');
      const stageWidth = isFs ? window.innerWidth : (stage ? stage.clientWidth : window.innerWidth);
      const stageHeight = isFs ? window.innerHeight : (stage ? stage.clientHeight : window.innerHeight);
      
      const designWidth = 1920;
      const designHeight = 1080;
      
      const fitWidth = Math.min(stageWidth, stageHeight * (16 / 9));
      const scale = fitWidth / designWidth;
      
      if (viewport) {
        viewport.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
      }
    }

    // 슬라이드 변경 메커니즘
    function goToSlide(index) {
      if (index < 0) index = 0;
      if (index >= totalSlides) index = totalSlides - 1;

      if (slides[currentSlide]) {
        slides[currentSlide].classList.remove('active');
      }
      currentSlide = index;
      if (slides[currentSlide]) {
        slides[currentSlide].classList.add('active');
      }

      // 지표 갱신
      if (indicator) {
        indicator.textContent = (currentSlide + 1) + " / " + totalSlides;
      }

      // 이전/다음 버튼 비활성화 제어
      if (prevBtn) prevBtn.disabled = currentSlide === 0;
      if (nextBtn) nextBtn.disabled = currentSlide === totalSlides - 1;
    }

    function nextSlide() {
      if (currentSlide < totalSlides - 1) {
        goToSlide(currentSlide + 1);
      } else if (isPlaying) {
        togglePlay(); // 끝에 다다르면 자동 중지
      }
    }

    function prevSlide() {
      if (currentSlide > 0) {
        goToSlide(currentSlide - 1);
      }
    }

    // 발표 진행 타이머
    let startTime = Date.now();
    function updateTimer() {
      if (!timerEl) return;
      const elapsedMs = Date.now() - startTime;
      const totalSecs = Math.floor(elapsedMs / 1000);
      const minutes = Math.floor(totalSecs / 60);
      const seconds = totalSecs % 60;
      
      const mStr = minutes < 10 ? '0' + minutes : String(minutes);
      const sStr = seconds < 10 ? '0' + seconds : String(seconds);
      
      timerEl.textContent = mStr + ':' + sStr;
    }
    
    setInterval(updateTimer, 1000);
    
    if (timerEl) {
      timerEl.addEventListener('click', function(e) {
        e.stopPropagation();
        startTime = Date.now();
        updateTimer();
      });
    }

    // 마우스 클릭 시 다음 슬라이드로 이동 (컨트롤 바 및 모달 영역 제외)
    document.addEventListener('click', function(e) {
      const controlPanel = document.getElementById('control-panel');
      if (controlPanel && controlPanel.contains(e.target)) return;
      if (helpOverlay && helpOverlay.contains(e.target)) return;
      if (e.target === helpTriggerBtn) return;
      
      nextSlide();
    });

    // 터치 스와이프 제스처 (모바일/태블릿 지원)
    let touchStartX = 0;
    let touchStartY = 0;
    document.addEventListener('touchstart', function(e) {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    document.addEventListener('touchend', function(e) {
      if (e.changedTouches.length === 1) {
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        const deltaY = e.changedTouches[0].clientY - touchStartY;
        // 수평 스와이프 판별
        if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
          if (deltaX < 0) {
            nextSlide();
          } else {
            prevSlide();
          }
        }
      }
    }, { passive: true });

    // 자동재생 토글
    function togglePlay() {
      if (!playBtn) return;
      if (isPlaying) {
        if (playInterval) clearInterval(playInterval);
        playBtn.textContent = "시작";
        playBtn.classList.remove('active-stop');
        playBtn.classList.add('active-run');
        isPlaying = false;
      } else {
        playInterval = setInterval(nextSlide, 4000); // 4초 주기
        playBtn.textContent = "정지";
        playBtn.classList.remove('active-run');
        playBtn.classList.add('active-stop');
        isPlaying = true;
      }
    }

    // 전체화면 처리
    function toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
          console.log("전체화면 활성화 오류:", err);
        });
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        }
      }
    }

    // 이벤트 리스너 바인딩
    window.addEventListener('resize', resizeSlides);
    document.addEventListener('fullscreenchange', function() {
      const isFs = !!document.fullscreenElement;
      document.body.classList.toggle('is-fullscreen', isFs);
      resizeSlides();
    });
    
    if (prevBtn) prevBtn.addEventListener('click', prevSlide);
    if (nextBtn) nextBtn.addEventListener('click', nextSlide);
    if (playBtn) playBtn.addEventListener('click', togglePlay);
    if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);

    // 마우스 휠로 위/아래 슬라이드 이동
    let lastWheelTime = 0;
    window.addEventListener('wheel', function(e) {
      if (e.target && e.target.closest && (e.target.closest('.help-overlay') || e.target.closest('input, textarea, select'))) {
        return;
      }
      if (Math.abs(e.deltaY) < 15) return;
      const now = Date.now();
      if (now - lastWheelTime < 350) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      lastWheelTime = now;
      if (e.deltaY > 0) {
        nextSlide();
      } else if (e.deltaY < 0) {
        prevSlide();
      }
    }, { passive: false });

    if (helpTriggerBtn && helpOverlay) {
      helpTriggerBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        helpOverlay.classList.add('active');
      });
    }

    if (helpCloseBtn && helpOverlay) {
      helpCloseBtn.addEventListener('click', function() {
        helpOverlay.classList.remove('active');
      });
    }

    if (helpOverlay) {
      helpOverlay.addEventListener('click', function(e) {
        if (e.target === helpOverlay) {
          helpOverlay.classList.remove('active');
        }
      });
    }

    // 키보드 네비게이션
    document.addEventListener('keydown', function(e) {
      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
          nextSlide();
          e.preventDefault();
          break;
        case 'ArrowLeft':
        case 'PageUp':
          prevSlide();
          e.preventDefault();
          break;
        case ' ': // Spacebar
          if (isPlaying) {
            togglePlay();
          } else {
            nextSlide();
          }
          e.preventDefault();
          break;
        case 'f':
        case 'F':
          toggleFullscreen();
          break;
        case 'Home':
          goToSlide(0);
          e.preventDefault();
          break;
        case 'End':
          goToSlide(totalSlides - 1);
          e.preventDefault();
          break;
        case 'Escape':
          if (helpOverlay) helpOverlay.classList.remove('active');
          break;
      }
    });

    // 시작 시 최적화 로드
    resizeSlides();
    goToSlide(0);
  </script>
</body>
</html>
`;
}

// 빌트인 임베디드 완성형 글로벌 CSS 템플릿
function getEmbeddedStyles(currentFontSet: CuratedFontSet, currentTheme: SlideTheme = CLASSIC_SERIF_THEME, transitionDuration: number = 0.3): string {
  const p = currentTheme.previewColors || {
    bg: '#F8F5EE',
    text: '#1A1C1E',
    accent: '#B88646',
    card: '#FAF8F3'
  };
  const borderColor = currentTheme.id === 'calm-monochrome' 
    ? 'rgba(255, 255, 255, 0.14)' 
    : currentTheme.id === 'modern-contemporary' 
    ? 'rgba(200, 169, 126, 0.28)' 
    : currentTheme.id === 'dawn-indigo'
    ? 'rgba(59, 91, 117, 0.25)'
    : currentTheme.id === 'sacred-burgundy'
    ? 'rgba(158, 61, 61, 0.3)'
    : 'rgba(184, 134, 70, 0.25)';
  const mutedColor = currentTheme.id === 'calm-monochrome'
    ? '#71717A'
    : currentTheme.id === 'modern-contemporary'
    ? '#8C8880'
    : currentTheme.id === 'dawn-indigo'
    ? '#687684'
    : currentTheme.id === 'sacred-burgundy'
    ? '#7D6B70'
    : '#6E6A63';

  return `
    :root {
      --slide-font-family: ${currentFontSet.fontFamily};
      --slide-heading-font: ${currentFontSet.headingFont};
      --slide-body-font: ${currentFontSet.bodyFont};
      --theme-bg: ${p.bg};
      --theme-text: ${p.text};
      --theme-accent: ${p.accent};
      --accent-color: ${p.accent};
      --theme-card-bg: ${p.card};
      --theme-border: ${borderColor};
      --theme-muted: ${mutedColor};
      --slide-transition-duration: ${transitionDuration}s;
    }

    /* 제로 베이스 여백 */
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #0c0d0f;
      font-size: 16px;
      font-family: var(--slide-font-family);
      color: var(--theme-text);
      transition: background-color 0.5s ease;
    }

    /* 미니멀리즘 럭셔리 슬라이드 테마 */
    .slide-interior {
      background-color: var(--theme-bg);
      color: var(--theme-text);
      font-family: var(--slide-font-family);
      border: 1px solid var(--theme-border);
      box-shadow: 0 40px 100px -20px rgba(0,0,0,0.7), 0 20px 50px -15px rgba(0,0,0,0.5);
    }
    .church-accent-line {
      background: var(--theme-accent);
    }
    .cover-title, .section-title, .bible-title, h1, h2 {
      font-family: var(--slide-heading-font);
      color: var(--theme-text);
      font-weight: 700;
    }
    .cover-subtitle, .section-subtitle, .bible-subtitle {
      font-family: var(--slide-body-font);
      color: var(--theme-text);
      opacity: 0.75;
    }
    .verse-num {
      color: var(--theme-accent);
      font-family: var(--slide-heading-font);
    }
    .bible-badge {
      background-color: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--theme-border);
      color: var(--theme-accent);
      font-family: var(--slide-body-font);
    }
    .stat-card {
      background-color: var(--theme-card-bg);
      border: 1px solid var(--theme-border);
      border-left: 4px solid var(--theme-accent);
    }
    .stat-number {
      color: var(--theme-accent);
      font-family: var(--slide-heading-font);
      font-weight: 700;
    }
    .stat-label {
      color: var(--theme-text);
      font-family: var(--slide-body-font);
    }
    .list-bullet {
      color: var(--theme-accent);
    }
    .list-text, .text-p, .bible-paragraph, .verse-text {
      color: var(--theme-text);
      font-family: var(--slide-body-font);
    }

    /* 기저 마스터 레이아웃 (16:9 슬라이드 홀더) */
    .presentation-stage {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 64px; /* 하단 툴바 안전 공간 */
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    /* 전체화면 프레젠테이션 모드 최적화 (Dynamic Viewport Fit & Edge-to-Edge) */
    :fullscreen,
    :-webkit-full-screen,
    body.is-fullscreen {
      overflow: hidden !important;
      background-color: #000000 !important;
    }

    :fullscreen .presentation-stage,
    :-webkit-full-screen .presentation-stage,
    body.is-fullscreen .presentation-stage {
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      max-width: none !important;
      max-height: none !important;
    }

    /* 표준 PPT 1920x1080 뷰포트 배치 */
    .slides-viewport {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 1920px;
      height: 1080px;
      transform-origin: center center;
    }

    :fullscreen .slides-viewport,
    :-webkit-full-screen .slides-viewport,
    body.is-fullscreen .slides-viewport {
      width: min(100vw, calc(100vh * (16 / 9))) !important;
      height: min(100vh, calc(100vw * (9 / 16))) !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }

    :fullscreen .slide-interior,
    :-webkit-full-screen .slide-interior,
    body.is-fullscreen .slide-interior {
      border-radius: 0 !important;
      box-shadow: none !important;
      border: none !important;
    }

    .slide {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      pointer-events: none;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .slide.active {
      opacity: 1;
      pointer-events: auto;
    }

    /* 슬라이드 전환 효과 모드 (Fade, Slide, Zoom, Rise, Flip, Blur, Stack, None) */
    body.transition-none .slide {
      transition: none !important;
    }
    body.transition-fade .slide {
      transition: opacity var(--slide-transition-duration, 0.3s) cubic-bezier(0.25, 1, 0.5, 1);
    }
    body.transition-slide .slide {
      transition: transform var(--slide-transition-duration, 0.3s) cubic-bezier(0.16, 1, 0.3, 1), opacity var(--slide-transition-duration, 0.25s) ease;
      transform: translateX(45px);
    }
    body.transition-slide .slide.active {
      transform: translateX(0);
      opacity: 1;
    }
    body.transition-zoom .slide {
      transition: transform var(--slide-transition-duration, 0.3s) cubic-bezier(0.16, 1, 0.3, 1), opacity var(--slide-transition-duration, 0.25s) ease;
      transform: scale(0.96);
    }
    body.transition-zoom .slide.active {
      transform: scale(1);
      opacity: 1;
    }
    body.transition-rise .slide {
      transition: transform var(--slide-transition-duration, 0.3s) cubic-bezier(0.16, 1, 0.3, 1), opacity var(--slide-transition-duration, 0.25s) ease;
      transform: translateY(24px);
    }
    body.transition-rise .slide.active {
      transform: translateY(0);
      opacity: 1;
    }
    body.transition-flip .slide {
      transition: transform var(--slide-transition-duration, 0.35s) cubic-bezier(0.16, 1, 0.3, 1), opacity var(--slide-transition-duration, 0.3s) ease;
      transform: perspective(1200px) rotateY(18deg) scale(0.96);
    }
    body.transition-flip .slide.active {
      transform: perspective(1200px) rotateY(0deg) scale(1);
      opacity: 1;
    }
    body.transition-blur .slide {
      transition: filter var(--slide-transition-duration, 0.3s) ease, opacity var(--slide-transition-duration, 0.3s) ease, transform var(--slide-transition-duration, 0.3s) cubic-bezier(0.16, 1, 0.3, 1);
      filter: blur(12px);
      transform: scale(0.98);
    }
    body.transition-blur .slide.active {
      filter: blur(0px);
      transform: scale(1);
      opacity: 1;
    }
    body.transition-stack .slide {
      transition: transform var(--slide-transition-duration, 0.35s) cubic-bezier(0.16, 1, 0.3, 1), opacity var(--slide-transition-duration, 0.25s) ease;
      transform: translateY(40px) scale(0.94);
    }
    body.transition-stack .slide.active {
      transform: translateY(0) scale(1);
      opacity: 1;
    }

    /* 슬라이드 카드 마운팅 */
    .slide-interior {
      position: relative;
      width: 92%;
      height: 90%;
      border-radius: 20px;
      padding: 80px 100px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      overflow: hidden;
    }

    /* 1. 커버(표지) 레이아웃 스타일 */
    .layout-cover .cover-container {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
    }
    .church-accent-line {
      width: 250px;
      height: 4px;
      margin-bottom: 40px;
      border-radius: 2px;
    }
    .cover-title {
      font-size: 5.5rem;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 24px;
      letter-spacing: -0.02em;
    }
    .cover-subtitle {
      font-size: 2.5rem;
      font-weight: 400;
      opacity: 0.85;
      line-height: 1.5;
    }
    .cover-footer {
      margin-top: 60px;
      font-size: 1.2rem;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      opacity: 0.45;
    }

    /* 2. 성경(말씀) 레이아웃 스타일 */
    .layout-bible .bible-container {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }
    .bible-badge {
      align-self: flex-start;
      padding: 6px 18px;
      border-radius: 9999px;
      font-size: 1.2rem;
      font-weight: 700;
      margin-bottom: 30px;
      letter-spacing: 0.1em;
    }
    .bible-title {
      font-size: 3.5rem;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .bible-subtitle {
      font-size: 2rem;
      opacity: 0.7;
      margin-bottom: 40px;
    }
    .bible-box {
      flex: 1;
      overflow-y: auto;
      padding-right: 15px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .bible-verse-row {
      display: flex;
      align-items: flex-start;
      gap: 24px;
      margin-bottom: 8px;
    }
    .verse-num {
      font-size: 1.8rem;
      font-weight: 700;
      min-width: 40px;
      text-align: right;
      padding-top: 4px;
    }
    .verse-text {
      font-size: 2.1rem;
      line-height: 1.65;
      opacity: 0.95;
    }
    .bible-paragraph {
      font-size: 2.1rem;
      line-height: 1.65;
      opacity: 0.95;
    }

    /* 3. 통계(수치) 레이아웃 스타일 */
    .layout-stats .stats-container {
      width: 100%;
      display: flex;
      flex-direction: column;
    }
    .section-title {
      font-size: 4rem;
      font-weight: 700;
      margin-bottom: 10px;
      letter-spacing: -0.01em;
    }
    .section-subtitle {
      font-size: 2rem;
      opacity: 0.6;
      margin-bottom: 50px;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 32px;
      margin-top: 20px;
    }
    .stat-card {
      padding: 40px;
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      transition: transform 0.3s;
    }
    .stat-card:hover {
      transform: translateY(-4px);
    }
    .stat-number {
      font-size: 4.5rem;
      font-weight: 800;
      margin-bottom: 12px;
      line-height: 1;
    }
    .stat-label {
      font-size: 1.8rem;
      font-weight: 500;
      line-height: 1.45;
      opacity: 0.9;
    }
    .stat-card.plain {
      background-color: rgba(255, 255, 255, 0.02);
      border-left: 5px solid rgba(255, 255, 255, 0.15);
    }
    .stat-label-full {
      font-size: 2.1rem;
      line-height: 1.5;
      opacity: 0.95;
    }

    /* 4. 불릿 리스트 레이아웃 스타일 */
    .layout-list .list-container {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
    }
    .list-box {
      display: flex;
      flex-direction: column;
      gap: 30px;
      margin: 20px 0;
    }
    .list-item-row {
      display: flex;
      align-items: flex-start;
      gap: 24px;
      opacity: 0;
      animation: slideInItem 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .list-bullet {
      font-size: 1.5rem;
      padding-top: 8px;
    }
    .list-text {
      font-size: 2.3rem;
      line-height: 1.5;
      font-weight: 500;
    }
    .list-footer-desc {
      margin-top: auto;
      border-top: 1px solid rgba(255,255,255,0.08);
      padding-top: 30px;
      font-size: 1.6rem;
      opacity: 0.6;
      line-height: 1.6;
    }

    /* 5. 텍스트 레이아웃 */
    .text-container {
      width: 100%;
      display: flex;
      flex-direction: column;
    }
    .text-paragraphs {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .text-p {
      font-size: 2.2rem;
      line-height: 1.65;
    }
    .text-p-bullet {
      font-size: 2.2rem;
      line-height: 1.6;
      padding-left: 20px;
      opacity: 0.85;
    }

    /* 하단 통제 패널 */
    .control-panel {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 64px;
      background-color: #12141a;
      border-top: 1px solid rgba(255,255,255,0.08);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 30px;
      z-index: 100;
    }
    .control-left, .control-right {
      display: flex;
      align-items: center;
      gap: 15px;
    }
    .slide-indicator {
      font-size: 1.15rem;
      font-weight: 600;
      color: #94a3b8;
    }
    .theme-badge {
      background-color: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.1);
      padding: 4px 12px;
      border-radius: 4px;
      font-size: 0.85rem;
      color: #e2e8f0;
      font-family: inherit;
    }
    .control-center {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .nav-btn {
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.05);
      color: #f8fafc;
      padding: 8px 18px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.95rem;
      font-weight: 600;
      transition: all 0.2s;
      outline: none;
    }
    .nav-btn:hover:not(:disabled) {
      background-color: #334155;
    }
    .nav-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .active-run {
      background-color: #059669;
    }
    .active-run:hover {
      background-color: #047857;
    }
    .active-stop {
      background-color: #dc2626;
    }
    .active-stop:hover {
      background-color: #b91c1c;
    }
    .theme-select {
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.08);
      color: #f1f5f9;
      padding: 8px 14px;
      border-radius: 6px;
      outline: none;
      cursor: pointer;
      font-size: 0.9rem;
    }

    /* 단축키 도움말 오버레이 */
    .help-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0,0,0,0.85);
      backdrop-filter: blur(8px);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.3s;
    }
    .help-overlay.active {
      opacity: 1;
      pointer-events: auto;
    }
    .help-box {
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 16px;
      padding: 40px;
      max-width: 600px;
      width: 90%;
      box-shadow: 0 30px 60px rgba(0,0,0,0.5);
    }
    .help-box h3 {
      font-size: 1.8rem;
      color: #ffffff;
      margin-bottom: 24px;
      font-weight: 700;
    }
    .help-box ul {
      list-style-type: none;
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 30px;
    }
    .help-box li {
      font-size: 1.15rem;
      color: #94a3b8;
    }
    .help-box strong {
      color: #38bdf8;
      display: inline-block;
      min-width: 160px;
    }
    .help-close-btn {
      background-color: #38bdf8;
      color: #0f172a;
      border: none;
      padding: 12px 30px;
      border-radius: 8px;
      font-size: 1.1rem;
      font-weight: 700;
      cursor: pointer;
      display: block;
      margin-left: auto;
      transition: background-color 0.2s;
    }
    .help-close-btn:hover {
      background-color: #0ea5e9;
    }

    .help-trigger-btn {
      position: fixed;
      bottom: 80px;
      right: 30px;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.1);
      color: #f1f5f9;
      font-size: 1.4rem;
      font-weight: 700;
      cursor: pointer;
      z-index: 99;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background-color 0.2s;
    }
    .help-trigger-btn:hover {
      background-color: #334155;
    }

    /* 리스트 아이템 서서히 드러나기 애니메이션 */
    @keyframes slideInItem {
      from {
        opacity: 0;
        transform: translateX(-30px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    /* 발표자 모드 사이드바 및 레이아웃 이동 격자 */
    body.presenter-mode-active .presentation-stage {
      right: 380px !important;
    }
    
    .presenter-sidebar {
      position: absolute;
      top: 0;
      right: 0;
      width: 380px;
      bottom: 64px;
      background-color: #11141a;
      border-left: 1px solid rgba(255,255,255,0.08);
      display: flex;
      flex-direction: column;
      transform: translateX(100%);
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 95;
      padding: 24px;
      gap: 20px;
    }
    
    body.presenter-mode-active .presenter-sidebar {
      transform: translateX(0);
    }
    
    .sidebar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      padding-bottom: 14px;
      flex-shrink: 0;
    }
    
    .sidebar-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #fbbf24;
      letter-spacing: -0.01em;
    }
    
    .lecture-timer {
      font-family: 'Courier New', Courier, monospace;
      font-size: 1.05rem;
      font-weight: bold;
      background-color: rgba(5,150,105,0.15);
      border: 1px solid rgba(5,150,105,0.4);
      padding: 3px 10px;
      border-radius: 6px;
      color: #34d399;
      cursor: pointer;
      transition: all 0.2s;
    }
    .lecture-timer:hover {
      background-color: rgba(220,38,38,0.15);
      border-color: rgba(220,38,38,0.4);
      color: #f87171;
    }
    
    .sidebar-body {
      display: flex;
      flex-direction: column;
      gap: 18px;
      flex: 1;
      min-height: 0;
    }
    
    .sidebar-body .sidebar-section {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
      min-height: 0;
    }
    
    .sidebar-body .sidebar-section.next-preview-sec {
      flex: 0 0 auto;
      border-top: 1px solid rgba(255,255,255,0.08);
      padding-top: 16px;
    }
    
    .section-label {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      font-weight: 700;
    }
    
    .notes-content-box {
      flex: 1;
      background-color: #161a22;
      border: 1px solid rgba(255,255,255,0.04);
      border-radius: 12px;
      padding: 18px;
      overflow-y: auto;
      font-size: 1.1rem;
      line-height: 1.7;
      color: #cbd5e1;
    }
    
    .presenter-note-item {
      margin-bottom: 14px;
      word-break: break-all;
      background-color: rgba(255,255,255,0.01);
      padding: 8px 12px;
      border-radius: 8px;
      border-left: 3px solid #fbbf24;
    }
    
    .presenter-note-item.empty {
      color: #475569;
      font-style: italic;
      border-left: 3px dashed #475569;
      background: transparent;
      padding: 0;
      font-size: 0.9rem;
    }
    
    .next-slide-title {
      background-color: #161a22;
      border: 1px dashed rgba(255,255,255,0.1);
      border-radius: 8px;
      padding: 14px;
      font-size: 0.92rem;
      color: #94a3b8;
      line-height: 1.5;
    }

    /* 개별 슬라이드 정렬 및 글자 스케일 */
    .slide.align-left .slide-interior {
      align-items: flex-start !important;
      text-align: left !important;
    }
    .slide.align-left .bible-badge {
      align-self: flex-start !important;
    }
    .slide.align-left .list-item-row {
      justify-content: flex-start !important;
      text-align: left !important;
    }
    
    .slide.align-center .slide-interior {
      align-items: center !important;
      text-align: center !important;
    }
    .slide.align-center .bible-badge {
      align-self: center !important;
    }
    .slide.align-center .list-item-row {
      justify-content: center !important;
      text-align: center !important;
    }
    .slide.align-center .bible-container,
    .slide.align-center .stats-container,
    .slide.align-center .list-container,
    .slide.align-center .text-container {
      align-items: center !important;
      text-align: center !important;
    }

    .slide.align-right .slide-interior {
      align-items: flex-end !important;
      text-align: right !important;
    }
    .slide.align-right .bible-badge {
      align-self: flex-end !important;
    }
    .slide.align-right .list-item-row {
      justify-content: flex-end !important;
      text-align: right !important;
    }
    .slide.align-right .bible-container,
    .slide.align-right .stats-container,
    .slide.align-right .list-container,
    .slide.align-right .text-container {
      align-items: flex-end !important;
      text-align: right !important;
    }

    /* 포지션 스케일 */
    .slide.size-normal {
      /* 디폴트 배율 */
    }
    .slide.size-large {
      font-size: 1.18em !important;
    }
    .slide.size-large .cover-title { font-size: 6.5rem !important; }
    .slide.size-large .cover-subtitle { font-size: 3rem !important; }
    .slide.size-large .bible-title, 
    .slide.size-large .section-title { font-size: 4.1rem !important; }
    .slide.size-large .bible-subtitle, 
    .slide.size-large .section-subtitle { font-size: 2.3rem !important; }
    .slide.size-large .verse-text, 
    .slide.size-large .bible-paragraph, 
    .slide.size-large .list-text, 
    .slide.size-large .text-p, 
    .slide.size-large .text-p-bullet { font-size: 2.45rem !important; }
    .slide.size-large .stat-number { font-size: 5rem !important; }
    .slide.size-large .stat-label { font-size: 1.85rem !important; }

    .slide.size-xl {
      font-size: 1.38em !important;
    }
    .slide.size-xl .cover-title { font-size: 7.6rem !important; }
    .slide.size-xl .cover-subtitle { font-size: 3.45rem !important; }
    .slide.size-xl .bible-title, 
    .slide.size-xl .section-title { font-size: 4.8rem !important; }
    .slide.size-xl .bible-subtitle, 
    .slide.size-xl .section-subtitle { font-size: 2.7rem !important; }
    .slide.size-xl .verse-text, 
    .slide.size-xl .bible-paragraph, 
    .slide.size-xl .list-text, 
    .slide.size-xl .text-p, 
    .slide.size-xl .text-p-bullet { font-size: 2.85rem !important; }
    .slide.size-xl .stat-number { font-size: 5.8rem !important; }
    .slide.size-xl .stat-label { font-size: 2.15rem !important; }

    .slide.size-xxl {
      font-size: 1.6em !important;
    }
    .slide.size-xxl .cover-title { font-size: 8.8rem !important; }
    .slide.size-xxl .cover-subtitle { font-size: 4rem !important; }
    .slide.size-xxl .bible-title, 
    .slide.size-xxl .section-title { font-size: 5.6rem !important; }
    .slide.size-xxl .bible-subtitle, 
    .slide.size-xxl .section-subtitle { font-size: 3.15rem !important; }
    .slide.size-xxl .verse-text, 
    .slide.size-xxl .bible-paragraph, 
    .slide.size-xxl .list-text, 
    .slide.size-xxl .text-p, 
    .slide.size-xxl .text-p-bullet { font-size: 3.3rem !important; }
    .slide.size-xxl .stat-number { font-size: 6.7rem !important; }
    .slide.size-xxl .stat-label { font-size: 2.5rem !important; }

    /* TOC 스타일 */
    .layout-toc { display: flex; flex-direction: column; justify-content: center; }
    .toc-container { padding: 4rem; width: 100%; }
    .toc-list { display: flex; flex-direction: column; gap: 1.5rem; margin-top: 2rem; }
    .toc-item-row { display: flex; align-items: center; gap: 1.5rem; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 1rem; }
    .toc-num { font-size: 2rem; font-weight: normal; color: var(--accent-color); }
    .toc-title { font-size: 1.5rem; color: #fff; }

    /* H1, H2를 제외한 텍스트 볼드체 제거 */
    strong:not(h1 *):not(h2 *),
    b:not(h1 *):not(h2 *),
    th:not(h1 *):not(h2 *),
    h3, h4, h5, h6,
    .stat-number,
    .sidebar-title,
    .section-label,
    .lecture-timer {
      font-weight: 400 !important;
    }
    h1, h2, h1 *, h2 * {
      font-weight: 700 !important;
    }

    /* 네이티브 벡터 PDF 인쇄 최적화 */
    @media print {
      @page {
        size: landscape;
        margin: 0;
      }
      body, html {
        background: transparent !important;
        overflow: visible !important;
        height: auto !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .control-panel,
      .presenter-sidebar,
      .help-overlay,
      .keyboard-hint,
      #help-modal {
        display: none !important;
      }
      .presentation-stage {
        display: block !important;
        width: 100% !important;
        height: auto !important;
        position: static !important;
        transform: none !important;
      }
      .slides-viewport {
        display: block !important;
        width: 100% !important;
        height: auto !important;
        position: static !important;
        transform: none !important;
      }
      .slide {
        display: block !important;
        position: relative !important;
        opacity: 1 !important;
        visibility: visible !important;
        width: 100vw !important;
        height: 100vh !important;
        page-break-after: always;
        break-after: page;
        box-sizing: border-box !important;
      }
    }
  `;
}
