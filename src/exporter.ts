import { SlideData, ThemeId, SlideTheme, ExporterConfig } from './types';
import { getSlideCategory } from './utils/slideUtils';
import { replaceIconTokensWithSvg, getSlideIconSvgString } from './utils/slideIcons';
import { formatMasterPageNumber, getMasterFontFamilyCss } from './utils/masterUtils';
import { getCuratedFontSet } from './utils/typography';

// 럭셔리 미니멀리즘 테마 정의 맵
export const SLIDE_THEMES: Record<ThemeId, SlideTheme> = {
  'sacred-ivory': {
    id: 'sacred-ivory',
    name: '아틀리에 아이보리 (Sacred Ivory)',
    bg: 'bg-[#faf7f0]',
    text: 'text-[#2a2723]',
    accent: 'text-[#b45309]',
    muted: 'text-[#78716c]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#b45309]/10',
    accentBorder: 'border-[#b45309]/30',
    categoryBadge: 'EDITORIAL',
    previewColors: {
      bg: '#FAF7F0',
      card: '#FFFFFF',
      text: '#2A2723',
      accent: '#B45309'
    }
  },
  'dawn-indigo': {
    id: 'dawn-indigo',
    name: '새벽 인디고 (Dawn Indigo)',
    bg: 'bg-[#0f172a]',
    text: 'text-[#f8fafc]',
    accent: 'text-[#38bdf8]',
    muted: 'text-[#94a3b8]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#1e293b]',
    accentBg: 'bg-[#38bdf8]/15',
    accentBorder: 'border-[#38bdf8]/40',
    categoryBadge: 'DAWN',
    previewColors: {
      bg: '#0F172A',
      card: '#1E293B',
      text: '#F8FAFC',
      accent: '#38BDF8'
    }
  },
  'calm-monochrome': {
    id: 'calm-monochrome',
    name: '차분한 모노크롬 (Calm Monochrome)',
    bg: 'bg-[#18181b]',
    text: 'text-[#fafafa]',
    accent: 'text-[#e4e4e7]',
    muted: 'text-[#a1a1aa]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#27272a]',
    accentBg: 'bg-white/10',
    accentBorder: 'border-white/20',
    categoryBadge: 'MONOCHROME',
    previewColors: {
      bg: '#18181B',
      card: '#27272A',
      text: '#FAFAFA',
      accent: '#E4E4E7'
    }
  },
  'modern-contemporary': {
    id: 'modern-contemporary',
    name: '모던 컨템포러리 (Modern Contemporary)',
    bg: 'bg-[#fafaf9]',
    text: 'text-[#1c1917]',
    accent: 'text-[#0284c7]',
    muted: 'text-[#78716c]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#0284c7]/10',
    accentBorder: 'border-[#0284c7]/30',
    categoryBadge: 'CONTEMPORARY',
    previewColors: {
      bg: '#FAFAF9',
      card: '#FFFFFF',
      text: '#1C1917',
      accent: '#0284C7'
    }
  },
  'sacred-burgundy': {
    id: 'sacred-burgundy',
    name: '성스러운 버건디 (Sacred Burgundy)',
    bg: 'bg-[#2d0b17]',
    text: 'text-[#fef2f2]',
    accent: 'text-[#fbbf24]',
    muted: 'text-[#fca5a5]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#401221]',
    accentBg: 'bg-[#fbbf24]/15',
    accentBorder: 'border-[#fbbf24]/40',
    categoryBadge: 'SACRED',
    previewColors: {
      bg: '#2D0B17',
      card: '#401221',
      text: '#FEF2F2',
      accent: '#FBBF24'
    }
  },
  'forest-sage': {
    id: 'forest-sage',
    name: '포레스트 세이지 (Forest Sage)',
    bg: 'bg-[#0d1a14]',
    text: 'text-[#f0fdf4]',
    accent: 'text-[#34d399]',
    muted: 'text-[#86efac]/70',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#15271f]',
    accentBg: 'bg-[#34d399]/15',
    accentBorder: 'border-[#34d399]/40',
    categoryBadge: 'BOTANICAL',
    previewColors: {
      bg: '#0D1A14',
      card: '#15271F',
      text: '#F0FDF4',
      accent: '#34D399'
    }
  },
  'warm-terracotta': {
    id: 'warm-terracotta',
    name: '웜 테라코타 (Warm Terracotta)',
    bg: 'bg-[#fbf6f0]',
    text: 'text-[#2b1f1a]',
    accent: 'text-[#c2410c]',
    muted: 'text-[#8c6d62]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#c2410c]/10',
    accentBorder: 'border-[#c2410c]/30',
    categoryBadge: 'EARTHEN',
    previewColors: {
      bg: '#FBF6F0',
      card: '#FFFFFF',
      text: '#2B1F1A',
      accent: '#C2410C'
    }
  },
  'midnight-sapphire': {
    id: 'midnight-sapphire',
    name: '미드나잇 사파이어 (Midnight Sapphire)',
    bg: 'bg-[#070e24]',
    text: 'text-[#f1f5f9]',
    accent: 'text-[#60a5fa]',
    muted: 'text-[#94a3b8]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#101b42]',
    accentBg: 'bg-[#60a5fa]/15',
    accentBorder: 'border-[#60a5fa]/40',
    categoryBadge: 'SAPPHIRE',
    previewColors: {
      bg: '#070E24',
      card: '#101B42',
      text: '#F1F5F9',
      accent: '#60A5FA'
    }
  },
  'desert-sand': {
    id: 'desert-sand',
    name: '데저트 샌드 (Desert Sand)',
    bg: 'bg-[#f5efe6]',
    text: 'text-[#2e261f]',
    accent: 'text-[#a16207]',
    muted: 'text-[#7d6f61]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ede3d3]',
    accentBg: 'bg-[#a16207]/15',
    accentBorder: 'border-[#a16207]/35',
    categoryBadge: 'DESERT',
    previewColors: {
      bg: '#F5EFE6',
      card: '#EDE3D3',
      text: '#2E261F',
      accent: '#A16207'
    }
  },
  'espresso-bronze': {
    id: 'espresso-bronze',
    name: '에스프레소 브론즈 (Espresso Bronze)',
    bg: 'bg-[#14100e]',
    text: 'text-[#f7f2ee]',
    accent: 'text-[#f59e0b]',
    muted: 'text-[#a89c94]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#251d1a]',
    accentBg: 'bg-[#f59e0b]/15',
    accentBorder: 'border-[#f59e0b]/40',
    categoryBadge: 'BRONZE',
    previewColors: {
      bg: '#14100E',
      card: '#251D1A',
      text: '#F7F2EE',
      accent: '#F59E0B'
    }
  },
  'nordic-frost': {
    id: 'nordic-frost',
    name: '노르딕 프로스트 (Nordic Frost)',
    bg: 'bg-[#f8fafc]',
    text: 'text-[#0f172a]',
    accent: 'text-[#0284c7]',
    muted: 'text-[#64748b]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#0284c7]/10',
    accentBorder: 'border-[#0284c7]/30',
    categoryBadge: 'NORDIC',
    previewColors: {
      bg: '#F8FAFC',
      card: '#FFFFFF',
      text: '#0F172A',
      accent: '#0284C7'
    }
  },
  'dark-obsidian': {
    id: 'dark-obsidian',
    name: '다크 옵시디언 (Dark Obsidian)',
    bg: 'bg-[#090b0d]',
    text: 'text-[#f8fafc]',
    accent: 'text-[#f5c75d]',
    muted: 'text-[#64748b]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#14181f]',
    accentBg: 'bg-[#f5c75d]/15',
    accentBorder: 'border-[#f5c75d]/40',
    categoryBadge: 'MINIMAL',
    previewColors: {
      bg: '#090B0D',
      card: '#14181F',
      text: '#F8FAFC',
      accent: '#F5C75D'
    }
  },
  'swiss-light': {
    id: 'swiss-light',
    name: '스위스 미니멀 (Swiss Light)',
    bg: 'bg-[#ffffff]',
    text: 'text-[#111111]',
    accent: 'text-[#e11d48]',
    muted: 'text-[#666666]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#f4f4f5]',
    accentBg: 'bg-[#e11d48]/10',
    accentBorder: 'border-[#e11d48]/40',
    categoryBadge: 'PRECISION',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F4F4F5',
      text: '#111111',
      accent: '#E11D48'
    }
  },
  'modern-business': {
    id: 'modern-business',
    name: '모던 비즈니스 (Modern Business)',
    bg: 'bg-[#ffffff]',
    text: 'text-[#111827]',
    accent: 'text-[#1e3a8a]',
    muted: 'text-[#64748b]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#f8fafc]',
    accentBg: 'bg-[#dbeafe]/50',
    accentBorder: 'border-[#bfdbfe]',
    categoryBadge: 'ENTERPRISE',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F8FAFC',
      text: '#111827',
      accent: '#1E3A8A'
    }
  },
  'cosmic-slate': {
    id: 'cosmic-slate',
    name: '우주적 슬레이트 (Cosmic Slate)',
    bg: 'bg-[#15191e]',
    text: 'text-[#f1f5f9]',
    accent: 'text-[#38bdf8]',
    muted: 'text-[#707e94]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#202730]',
    accentBg: 'bg-[#38bdf8]/15',
    accentBorder: 'border-[#38bdf8]/50',
    categoryBadge: 'COSMIC',
    previewColors: {
      bg: '#15191E',
      card: '#202730',
      text: '#F1F5F9',
      accent: '#38BDF8'
    }
  },
  'deep-mission': {
    id: 'deep-mission',
    name: '아카이브 버건디 (Deep Mission)',
    bg: 'bg-[#1b0d14]',
    text: 'text-[#F4EFEB]',
    accent: 'text-[#D4AF37]',
    muted: 'text-[#a2959d]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#28151f]',
    accentBg: 'bg-[#D4AF37]/10',
    accentBorder: 'border-[#D4AF37]/50',
    categoryBadge: 'CURATED',
    previewColors: {
      bg: '#1B0D14',
      card: '#28151F',
      text: '#F4EFEB',
      accent: '#D4AF37'
    }
  }
};

export { getSlideCategory } from './utils/slideUtils';

/**
 * 전 세계 어디서든 링크만 있으면 16:9 슬라이드 쇼로 프레젠테이션이 가능한
 * 배포 최적화용 단일 인덱스 HTML 코드를 실시간 생성합니다.
 */
export function generateSingleHtmlCode(
  slides: SlideData[],
  config: ExporterConfig,
  customTitle: string = "16:9 프레젠테이션",
  fontSetId?: string,
  themeOverride?: SlideTheme
): string {
  const currentTheme = themeOverride || SLIDE_THEMES[config.themeId] || SLIDE_THEMES['sacred-ivory'];
  const activeFontId = fontSetId || config.fontSetId;
  const activeFontSet = activeFontId ? getCuratedFontSet(activeFontId) : null;
  const slideStyles = getEmbeddedStyles();
  const slidesHtml = slides.map((slide, idx) => {
    const isActive = idx === 0 ? 'active' : '';
    let layoutClass = 'layout-text';
    let contentHtml = '';

    const title = replaceIconTokensWithSvg(slide.title);
    const subtitle = slide.subtitle ? replaceIconTokensWithSvg(slide.subtitle) : '';
    const content = slide.content.map(c => replaceIconTokensWithSvg(c));
    const items = slide.items.map(it => replaceIconTokensWithSvg(it));

    const badgeText = getSlideCategory(slide);
    const hasBadge = badgeText && badgeText !== '없음' && badgeText !== 'none';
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
      const itemsHtml = items.map((t, i) => {
        let cleanText = t;
        let targetIndex = i + 1;
        const linkMatch = t.match(/\[([^\]]+)\]\((#[^)]+)\)/);
        if (linkMatch) {
          cleanText = linkMatch[1];
          const numMatch = linkMatch[2].match(/^#(?:slide-)?(\d+)$/i);
          if (numMatch) {
            targetIndex = parseInt(numMatch[1], 10) - 1;
          }
        } else {
          const colon = t.indexOf(':');
          const titleOnly = colon !== -1 ? t.slice(0, colon).trim().replace(/^[-*]\s*/, '') : t.replace(/^[-*]\s*/, '');
          const stripped = titleOnly.replace(/^(\d+[\.\)]|\b[0-9]{2}\b[\.\:\s])\s*/, '').trim();
          const matchSlide = slides.findIndex((s, sIdx) => sIdx !== idx && (s.title.trim().toLowerCase() === stripped.toLowerCase() || s.title.trim().toLowerCase() === titleOnly.toLowerCase()));
          if (matchSlide !== -1) targetIndex = matchSlide;
        }
        const validTarget = targetIndex >= 0 && targetIndex < slides.length ? targetIndex : null;
        const clickAttr = validTarget !== null ? `onclick="goToSlide(${validTarget}); return false;" style="cursor: pointer;"` : '';

        return `
        <div class="toc-item-row" ${clickAttr} style="animation-delay: ${i * 0.1}s; cursor: pointer; display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 16px;">
            <div class="toc-num">${i + 1}</div>
            <div class="toc-title">${cleanText}</div>
          </div>
          ${validTarget !== null ? `<div style="font-family: monospace; font-size: 14px; opacity: 0.55; color: var(--accent-color, #fbbf24);">SLIDE 0${validTarget + 1} →</div>` : ''}
        </div>
      `;
      }).join('');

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

      // 항목별 타깃 슬라이드 번호 파싱
      const parsedAgenda = agendaItems.map((it, i) => {
        const colonIdx = it.indexOf(':');
        let rawMain = colonIdx !== -1 ? it.slice(0, colonIdx).trim() : it;
        let subNote = colonIdx !== -1 ? it.slice(colonIdx + 1).trim() : `SECTION // 0${i + 1}`;

        let cleanTitle = rawMain;
        let targetIndex = i + 1;
        const linkMatch = rawMain.match(/\[([^\]]+)\]\((#[^)]+)\)/);
        if (linkMatch) {
          cleanTitle = linkMatch[1];
          const numMatch = linkMatch[2].match(/^#(?:slide-)?(\d+)$/i);
          if (numMatch) {
            targetIndex = parseInt(numMatch[1], 10) - 1;
          }
        } else {
          const stripped = cleanTitle.replace(/^(\d+[\.\)]|\b[0-9]{2}\b[\.\:\s])\s*/, '').trim();
          const matchedIdx = slides.findIndex((s, sIdx) => sIdx !== idx && (s.title.trim().toLowerCase() === stripped.toLowerCase() || s.title.trim().toLowerCase() === cleanTitle.toLowerCase()));
          if (matchedIdx !== -1) targetIndex = matchedIdx;
        }

        const validTarget = targetIndex >= 0 && targetIndex < slides.length ? targetIndex : null;
        return { cleanTitle, subNote, validTarget, originalIndex: i };
      });

      // 현재 슬라이드 위치 또는 명시된 activeItemIndex 확인
      let resolvedActiveIdx = -1;
      if (typeof slide.activeItemIndex === 'number' && slide.activeItemIndex >= 0 && slide.activeItemIndex < parsedAgenda.length) {
        resolvedActiveIdx = slide.activeItemIndex;
      } else {
        for (let j = 0; j < parsedAgenda.length; j++) {
          const currTarget = parsedAgenda[j].validTarget ?? j;
          const nextTarget = j < parsedAgenda.length - 1 ? (parsedAgenda[j + 1].validTarget ?? (j + 1)) : 999999;
          if (idx >= currTarget && idx < nextTarget) {
            resolvedActiveIdx = j;
            break;
          }
        }
        if (resolvedActiveIdx === -1) {
          resolvedActiveIdx = 0;
        }
      }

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
          <div style="flex: 1; display: grid; grid-template-columns: repeat(${parsedAgenda.length <= 2 ? 2 : parsedAgenda.length <= 4 ? 2 : 3}, 1fr); gap: 22px; align-items: stretch; margin: auto 0; width: 100%;">
            ${parsedAgenda.map((item, i) => {
              const isActive = i === resolvedActiveIdx;
              const isPast = resolvedActiveIdx !== -1 && i < resolvedActiveIdx;
              const clickAttr = item.validTarget !== null ? `onclick="goToSlide(${item.validTarget}); return false;" style="cursor: pointer;"` : '';
              const activeClass = isActive ? 'agenda-item-active' : '';

              return `
                <div ${clickAttr} class="agenda-item-row ${activeClass}" style="display: flex; flex-direction: column; justify-content: space-between; padding: 26px 28px; border-radius: 18px; border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.03); cursor: pointer; transition: all 0.25s ease;">
                  <div>
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 12px;">
                      <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="agenda-number-badge ${isActive ? 'active' : ''}" style="width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center; border-radius: 10px; font-family: monospace; font-size: 15px; font-weight: bold; background: ${isActive ? 'var(--accent-color, #fbbf24)' : 'rgba(255,255,255,0.06)'}; color: ${isActive ? '#0b0f17' : 'inherit'};">0${i + 1}</span>
                        <span style="font-family: monospace; font-size: 11px; letter-spacing: 0.2em; opacity: 0.5; text-transform: uppercase;">CHAPTER // 0${i + 1}</span>
                      </div>
                      ${isActive ? `<span style="display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 9999px; background: rgba(245, 158, 11, 0.2); border: 1px solid rgba(245, 158, 11, 0.5); font-family: monospace; font-size: 11px; font-weight: bold; color: #f59e0b;"><span class="agenda-live-dot"></span>NOW</span>` : ''}
                      ${isPast ? `<span style="font-family: monospace; font-size: 11px; opacity: 0.5; text-transform: uppercase;">DONE ✓</span>` : ''}
                    </div>
                    <h3 style="font-size: 26px; font-weight: ${isActive ? '800' : '700'}; margin-bottom: 8px; line-height: 1.25;">${item.cleanTitle}</h3>
                    <p style="font-size: 17px; opacity: 0.75; line-height: 1.5; margin-bottom: 12px;">${item.subNote}</p>
                  </div>
                  <div style="border-top: 1px solid rgba(255,255,255,0.08); padding-top: 14px; margin-top: 14px; display: flex; align-items: center; justify-content: space-between; font-family: monospace; font-size: 12px;">
                    <span style="opacity: 0.4;">${item.validTarget !== null ? `SLIDE 0${item.validTarget + 1}` : 'OVERVIEW'}</span>
                    <span style="color: var(--accent-color, #fbbf24); font-weight: bold;">슬라이드로 이동 →</span>
                  </div>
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
              <div style="border: 1px solid rgba(255,255,255,0.15); border-radius: 16px; overflow: hidden; background: rgba(255,255,255,0.03); display: flex; flex-direction: column;">
                <div style="flex: 1; overflow: hidden; display: flex; align-items: center; justify-content: center;">
                  <img src="${img.url}" alt="${img.alt || 'Slide image'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
                </div>
                ${img.alt ? `<div style="padding: 10px 14px; font-size: 13px; font-family: monospace; opacity: 0.6; text-transform: uppercase; border-top: 1px solid rgba(255,255,255,0.08);">${img.alt}</div>` : ''}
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
          <div style="width: 48%; height: 100%; max-height: 540px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.15); overflow: hidden; background: rgba(255,255,255,0.03); display: flex; flex-direction: column;">
            <div style="flex: 1; overflow: hidden; display: flex; align-items: center; justify-content: center;">
              <img src="${singleImg.url}" alt="${singleImg.alt || 'Slide visual'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
            </div>
            ${singleImg.alt ? `<div style="padding: 10px 14px; font-size: 13px; font-family: monospace; opacity: 0.6; text-transform: uppercase; border-top: 1px solid rgba(255,255,255,0.08);">${singleImg.alt}</div>` : ''}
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
          return `<div class="text-img-box" style="margin: 20px 0; max-height: 400px; border-radius: 16px; overflow: hidden; display: flex; align-items: center; justify-content: center;"><img src="${imgMatch[2]}" alt="${imgMatch[1] || 'Slide Visual'}" style="max-height: 400px; width: auto; object-fit: contain; border-radius: 16px;" /></div>`;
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

    // 슬라이드 마스터 레이아웃 요소 생성 (로고, 페이지 번호, 머리글/바닥글)
    const master = config.masterConfig;
    let masterOverlayHtml = '';
    if (master && master.enabled) {
      const isCover = slide.type === 'cover';
      const canShowLogo = (!isCover || master.showLogoOnCover) && master.logoType !== 'none';
      const canShowPageNumber = (!isCover || master.showPageNumberOnCover) && master.pageNumberPosition !== 'none';
      const canShowHeader = (!isCover || master.showHeaderOnCover) && (Boolean(master.headerText) || master.showHeaderLine);
      const canShowFooter = (!isCover || master.showFooterOnCover) && (Boolean(master.footerText) || master.showFooterLine);

      let logoPositionStyle = 'bottom: 30px; left: 80px;';
      if (master.logoPosition === 'top-left') logoPositionStyle = 'top: 36px; left: 80px;';
      else if (master.logoPosition === 'top-right') logoPositionStyle = 'top: 36px; right: 80px;';
      else if (master.logoPosition === 'bottom-right') logoPositionStyle = 'bottom: 30px; right: 80px;';

      let logoContent = '';
      if (canShowLogo) {
        if (master.logoType === 'image' && master.logoUrl) {
          logoContent = `<div class="master-logo-el" style="position: absolute; ${logoPositionStyle} opacity: ${master.logoOpacity}; z-index: 25; pointer-events: none;"><img src="${master.logoUrl}" alt="Logo" style="height: ${master.logoHeight}px; max-height: 80px; width: auto; object-fit: contain;" /></div>`;
        } else if (master.logoType === 'text' && master.logoText) {
          const fontSize = Math.max(12, Math.round(master.logoHeight * 0.65));
          logoContent = `<div class="master-logo-el" style="position: absolute; ${logoPositionStyle} opacity: ${master.logoOpacity}; z-index: 25; pointer-events: none; font-family: monospace; font-weight: bold; letter-spacing: 0.25em; text-transform: uppercase; font-size: ${fontSize}px;">${master.logoText}</div>`;
        }
      }

      let pageNumberStyle = 'bottom: 30px; right: 80px; text-align: right;';
      if (master.pageNumberPosition === 'top-left') pageNumberStyle = 'top: 36px; left: 80px; text-align: left;';
      else if (master.pageNumberPosition === 'top-right') pageNumberStyle = 'top: 36px; right: 80px; text-align: right;';
      else if (master.pageNumberPosition === 'bottom-left') pageNumberStyle = 'bottom: 30px; left: 80px; text-align: left;';
      else if (master.pageNumberPosition === 'bottom-center') pageNumberStyle = 'bottom: 30px; left: 50%; transform: translateX(-50%); text-align: center;';

      let pageNumberContent = '';
      if (canShowPageNumber) {
        const pageText = formatMasterPageNumber(idx + 1, slides.length, master.pageNumberFormat);
        pageNumberContent = `<div class="master-pagenum-el" style="position: absolute; ${pageNumberStyle} font-family: monospace; font-size: 15px; letter-spacing: 0.15em; opacity: 0.45; z-index: 25; pointer-events: none;">${pageText}</div>`;
      }

      let headerContent = '';
      if (canShowHeader) {
        headerContent = `
          <div class="master-header-el" style="position: absolute; top: 36px; left: 80px; right: 80px; display: flex; justify-content: space-between; align-items: center; z-index: 25; pointer-events: none;">
            <div style="font-size: 13px; font-family: monospace; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.4; max-width: 70%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${master.headerText || ''}</div>
            ${master.showHeaderLine ? '<div style="position: absolute; bottom: 0; left: 0; right: 0; height: 1px; background: currentColor; opacity: 0.15;"></div>' : ''}
          </div>
        `;
      }

      let footerContent = '';
      if (canShowFooter) {
        footerContent = `
          <div class="master-footer-el" style="position: absolute; bottom: 28px; left: 80px; right: 80px; z-index: 25; pointer-events: none;">
            ${master.showFooterLine ? '<div style="width: 100%; height: 1px; background: currentColor; opacity: 0.15; margin-bottom: 8px;"></div>' : ''}
            ${master.footerText ? `<div style="font-size: 12px; font-family: monospace; letter-spacing: 0.1em; opacity: 0.35; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${master.footerText}</div>` : ''}
          </div>
        `;
      }

      masterOverlayHtml = `${headerContent}${logoContent}${pageNumberContent}${footerContent}`;
    }

    return `
      <!-- Slide ${idx + 1} -->
      <div class="slide ${isActive} ${layoutClass} align-${slide.align || 'left'} size-${slide.fontSize || 'normal'}" data-slide-index="${idx}">
        ${masterOverlayHtml}
        <div class="slide-interior">
          ${contentHtml}
        </div>
        <!-- 숨겨진 메모 홀더 및 다음페이지 스펙 -->
        <div class="raw-next-title" style="display: none;">
          ${slides[idx + 1] ? `${idx + 2}페이지: ${slides[idx + 1].title}${slides[idx + 1].subtitle ? ` (${slides[idx + 1].subtitle})` : ''}` : "마지막 슬라이드입니다."}
        </div>
      </div>
    `;
  }).join('\n');

  // 큐레이션 서체 및 마스터 폰트 오버라이드
  const typographyOverride = activeFontSet
    ? `
    :root {
      --slide-font-family: ${activeFontSet.fontFamily};
      --slide-heading-font: ${activeFontSet.headingFont};
      --slide-body-font: ${activeFontSet.bodyFont};
    }
    .slide, .slide-interior {
      font-family: ${activeFontSet.fontFamily} !important;
    }
    .cover-title, .section-title, .slide h1, .slide h2, .slide h3 {
      font-family: ${activeFontSet.headingFont} !important;
    }
    .slide p, .slide li, .text-p-bullet {
      font-family: ${activeFontSet.bodyFont} !important;
    }
    `
    : '';

  const masterFontOverride = config.masterConfig?.globalFontFamily && config.masterConfig.globalFontFamily !== 'default'
    ? `.slide, .slide-interior, .slide h1, .slide h2, .slide h3, .slide p, .slide div { font-family: ${getMasterFontFamilyCss(config.masterConfig.globalFontFamily)} !important; }`
    : typographyOverride;

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${customTitle}</title>
  <!-- 우아한 웹폰트 탑재 -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css">
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Noto+Serif+KR:wght@400;600;700;900&family=Gowun+Batang:wght@400;700&family=Gowun+Dodum&family=Song+Myung&family=Nanum+Myeongjo:wght@400;700;800&family=Nanum+Gothic:wght@400;700;800&family=Black+Han+Sans&family=Jua&family=Cinzel:wght@500;700;900&family=IBM+Plex+Sans+KR:wght@300;400;500;600;700&family=IBM+Plex+Sans:wght@400;600;700&family=Montserrat:wght@400;600;700;800&family=Oswald:wght@400;600;700&family=Quicksand:wght@500;600;700&display=swap" rel="stylesheet">
  
  <style>
    ${slideStyles}
    ${masterFontOverride}
  </style>
</head>
<body class="theme-${config.themeId}">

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
      <span class="theme-badge">${currentTheme.name}</span>
    </div>
    <div class="control-center">
      <button class="nav-btn" id="prev-btn" title="이전 (◀ / PageUp)">이전</button>
      <button class="nav-btn active-run" id="play-btn" title="자동 슬라이드쇼 시작 (Space)">시작</button>
      <button class="nav-btn" id="next-btn" title="다음 (▶ / PageDown / Space)">다음</button>
    </div>
    <div class="control-right">
      <select class="theme-select" id="theme-select-box">
        <option value="deep-mission" ${config.themeId === 'deep-mission' ? 'selected' : ''}>경건한 사역 테마</option>
        <option value="sacred-ivory" ${config.themeId === 'sacred-ivory' ? 'selected' : ''}>클래식 크림 테마</option>
        <option value="cosmic-slate" ${config.themeId === 'cosmic-slate' ? 'selected' : ''}>우주적 슬레이트</option>
        <option value="swiss-light" ${config.themeId === 'swiss-light' ? 'selected' : ''}>스위스 미니멀</option>
        <option value="dark-obsidian" ${config.themeId === 'dark-obsidian' ? 'selected' : ''}>다크 옵시디언 테마</option>
        <option value="modern-business" ${config.themeId === 'modern-business' ? 'selected' : ''}>모던 비즈니스</option>
      </select>
      <button class="nav-btn" id="notes-btn" title="발표자 메모 토글 (N)" style="border-color: rgba(251,191,36,0.35); color: #fbbf24;">N 발표자 메모</button>
      <button class="nav-btn" id="fullscreen-btn" title="전체화면 (F)">F 전체화면</button>
    </div>
  </div>

  <!-- 단축키 안내 오버레이 -->
  <div class="help-overlay" id="help-overlay">
    <div class="help-box">
      <h3>단축키 안내</h3>
      <ul>
        <li><strong>다음 슬라이드:</strong> 오른쪽 방향키 (▶) / Spacebar / PageDown / 마우스 휠 아래 / 클릭</li>
        <li><strong>이전 슬라이드:</strong> 왼쪽 방향키 (◀) / PageUp / 마우스 휠 위</li>
        <li><strong>전체화면 토글:</strong> F 키 (대소문자 무관)</li>
        <li><strong>처음으로 / 끝으로:</strong> Home / End 키</li>
        <li><strong>도움말 끄기:</strong> Esc 또는 화면 클릭</li>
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
    const themeSelectBox = document.getElementById('theme-select-box');
    const helpOverlay = document.getElementById('help-overlay');
    const helpCloseBtn = document.getElementById('help-close-btn');
    const helpTriggerBtn = document.getElementById('help-trigger-btn');

    // 발표자용 패널 DOM 참조
    const notesBtn = document.getElementById('notes-btn');
    const presenterSidebar = document.getElementById('presenter-sidebar');
    const notesPageIdx = document.getElementById('notes-page-idx');
    const notesContentBox = document.getElementById('notes-content-box');
    const nextSlideTitle = document.getElementById('next-slide-title');
    const timerEl = document.getElementById('lecture-timer');

    // 16:9 렌더링 유지 기술 (Scale-to-Fit)
    function resizeSlides() {
      const stageWidth = stage.clientWidth;
      const stageHeight = stage.clientHeight;
      
      const designWidth = 1920;
      const designHeight = 1080;
      
      const scaleX = stageWidth / designWidth;
      const scaleY = stageHeight / designHeight;
      const scale = Math.min(scaleX, scaleY);
      
      viewport.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
    }

    // 슬라이드 변경 메커니즘
    function goToSlide(index) {
      if (index < 0) index = 0;
      if (index >= totalSlides) index = totalSlides - 1;

      slides[currentSlide].classList.remove('active');
      currentSlide = index;
      slides[currentSlide].classList.add('active');

      // 지표 갱신
      indicator.textContent = (currentSlide + 1) + " / " + totalSlides;

      // 이전/다음 버튼 비활성화 제어
      prevBtn.disabled = currentSlide === 0;
      nextBtn.disabled = currentSlide === totalSlides - 1;
    }

    function nextSlide() {
      if (currentSlide < totalSlides - 1) {
        goToSlide(currentSlide + 1);
      } else if (isPlaying) {
        togglePlay(); // 끝에 다다르면 자동 중지
      }
    }


    // 타이머 가동 기믹 (스피치 흐름 관리)
    let startTime = Date.now();
    function updateTimer() {
      if (!timerEl) return;
      const elapsedMs = Date.now() - startTime;
      const totalSecs = Math.floor(elapsedMs / 1000);
      const hours = Math.floor(totalSecs / 3600);
      const minutes = Math.floor((totalSecs % 3600) / 60);
      const seconds = totalSecs % 60;
      
      const hStr = hours < 10 ? '0' + hours : hours;
      const mStr = minutes < 10 ? '0' + minutes : minutes;
      const sStr = seconds < 10 ? '0' + seconds : seconds;
      
      timerEl.textContent = hStr + ':' + mStr + ':' + sStr;
    }
    
    setInterval(updateTimer, 1000);
    
    if (timerEl) {
      timerEl.addEventListener('click', function() {
        if (confirm('강연 진행 타이머를 처음 장단으로 리셋하시겠습니까?')) {
          startTime = Date.now();
          updateTimer();
        }
      });
    }

    function prevSlide() {
      if (currentSlide > 0) {
        goToSlide(currentSlide - 1);
      }
    }

    // 마우스 클릭 시 다음 슬라이드로 이동 (컨트롤 바 및 발표자 사이드바 영역 외 클릭 시)
    document.addEventListener('click', function(e) {
      if (!document.getElementById('control-panel').contains(e.target) && 
          !presenterSidebar.contains(e.target) && 
          !helpOverlay.contains(e.target) && 
          e.target !== helpTriggerBtn) {
        nextSlide();
      }
    });

    // 자동재생 토글
    function togglePlay() {
      if (isPlaying) {
        clearInterval(playInterval);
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
        document.exitFullscreen();
      }
    }

    // 이벤트 리스너 바인딩
    window.addEventListener('resize', resizeSlides);
    
    prevBtn.addEventListener('click', prevSlide);
    nextBtn.addEventListener('click', nextSlide);
    playBtn.addEventListener('click', togglePlay);
    fullscreenBtn.addEventListener('click', toggleFullscreen);

    // 마우스 휠로 위/아래 슬라이드 이동
    let lastWheelTime = 0;
    window.addEventListener('wheel', function(e) {
      if (e.target && e.target.closest && (e.target.closest('.help-overlay') || e.target.closest('.presenter-sidebar') || e.target.closest('input, textarea, select'))) {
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

    themeSelectBox.addEventListener('change', function(e) {
      document.body.className = "theme-" + e.target.value;
    });

    helpTriggerBtn.addEventListener('click', function() {
      helpOverlay.classList.add('active');
    });

    helpCloseBtn.addEventListener('click', function() {
      helpOverlay.classList.remove('active');
    });

    helpOverlay.addEventListener('click', function(e) {
      if (e.target === helpOverlay) {
        helpOverlay.classList.remove('active');
      }
    });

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
          helpOverlay.classList.remove('active');
          break;
      }
    });

    // 내부 슬라이드 하이퍼링크 (#slide-N) 자동 인터셉트 및 점프
    document.addEventListener('click', function(e) {
      const link = e.target.closest('a[href^="#slide-"], a[href^="#"]');
      if (link) {
        const href = link.getAttribute('href');
        const numMatch = href.match(/^#(?:slide-)?(\d+)$/i);
        if (numMatch) {
          e.preventDefault();
          const target = parseInt(numMatch[1], 10) - 1;
          if (target >= 0 && target < totalSlides) {
            goToSlide(target);
          }
        }
      }
    });

    // 시작 시 최적화 로드
    resizeSlides();
    goToSlide(0);
    updatePresenterNotes();
  </script>
</body>
</html>
`;
}

// 빌트인 임베디드 완성형 글로벌 CSS 템플릿
function getEmbeddedStyles(): string {
  return `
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
      background-color: #0f1115;
      font-size: 16px;
      transition: background-color 0.5s ease;
    }

    /* 테마별 색상셋 설정 */
    /* 1. 경건한 사역 테마 */
    body.theme-deep-mission {
      background-color: #170911;
      font-family: 'Nanum Myeongjo', Georgia, serif;
      color: #F4EFEB;
    }
    body.theme-deep-mission .presentation-stage {
      background-gradient: linear-gradient(135deg, #170911 0%, #200f19 100%);
    }
    body.theme-deep-mission .slide-interior {
      background-color: #1f0d17;
      border: 1px solid rgba(212, 175, 55, 0.15);
      box-shadow: 0 40px 100px rgba(0,0,0,0.6);
    }
    body.theme-deep-mission .church-accent-line {
      background: linear-gradient(90deg, transparent, #D4AF37, transparent);
    }
    body.theme-deep-mission .cover-title {
      color: #D4AF37;
    }
    body.theme-deep-mission .verse-num {
      color: #D4AF37;
    }
    body.theme-deep-mission .bible-badge {
      background-color: rgba(212, 175, 55, 0.15);
      border: 1px solid #D4AF37;
      color: #D4AF37;
    }
    body.theme-deep-mission .stat-card {
      background-color: #2b1421;
      border-left: 5px solid #D4AF37;
    }
    body.theme-deep-mission .stat-number {
      color: #D4AF37;
    }
    body.theme-deep-mission .list-bullet {
      color: #D4AF37;
    }

    /* 2. 클래식 아이보리 테마 */
    body.theme-sacred-ivory {
      background-color: #ece7db;
      font-family: 'Nanum Myeongjo', Georgia, serif;
      color: #2e3532;
    }
    body.theme-sacred-ivory .presentation-stage {
      background: #ece7db;
    }
    body.theme-sacred-ivory .slide-interior {
      background-color: #FAF7F0;
      border: 1px solid rgba(14, 92, 50, 0.1);
      box-shadow: 0 30px 80px rgba(46, 53, 50, 0.12);
    }
    body.theme-sacred-ivory .church-accent-line {
      background: linear-gradient(90deg, transparent, #0e5c32, transparent);
    }
    body.theme-sacred-ivory .cover-title {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .verse-num {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .bible-badge {
      background-color: rgba(14, 92, 50, 0.1);
      border: 1px solid #0e5c32;
      color: #0e5c32;
    }
    body.theme-sacred-ivory .stat-card {
      background-color: #ffffff;
      border-left: 5px solid #0e5c32;
      box-shadow: 0 4px 20px rgba(0,0,0,0.03);
    }
    body.theme-sacred-ivory .stat-number {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .list-bullet {
      color: #0e5c32;
    }

    /* 3. 우주적 슬레이트 */
    body.theme-cosmic-slate {
      background-color: #090c0f;
      font-family: 'Nanum Gothic', sans-serif;
      color: #f1f5f9;
    }
    body.theme-cosmic-slate .presentation-stage {
      background: #090c0f;
    }
    body.theme-cosmic-slate .slide-interior {
      background-color: #13171d;
      border: 1px solid rgba(56, 189, 248, 0.12);
      box-shadow: 0 40px 100px rgba(0,0,0,0.7);
    }
    body.theme-cosmic-slate .church-accent-line {
      background: linear-gradient(90deg, transparent, #38bdf8, transparent);
    }
    body.theme-cosmic-slate .cover-title {
      color: #ffffff;
      text-shadow: 0 4px 20px rgba(56, 189, 248, 0.2);
    }
    body.theme-cosmic-slate .verse-num {
      color: #38bdf8;
    }
    body.theme-cosmic-slate .bible-badge {
      background-color: rgba(56, 189, 248, 0.15);
      border: 1px solid #38bdf8;
      color: #38bdf8;
    }
    body.theme-cosmic-slate .stat-card {
      background-color: #1b2028;
      border-left: 5px solid #38bdf8;
    }
    body.theme-cosmic-slate .stat-number {
      color: #38bdf8;
    }
    body.theme-cosmic-slate .list-bullet {
      color: #38bdf8;
    }

    /* 4. 스위스 미니멀 */
    body.theme-swiss-light {
      background-color: #f4f4f5;
      font-family: 'Nanum Gothic', sans-serif;
      color: #111111;
    }
    body.theme-swiss-light .presentation-stage {
      background: #f4f4f5;
    }
    body.theme-swiss-light .slide-interior {
      background-color: #ffffff;
      border: 1px solid rgba(0, 0, 0, 0.08);
      box-shadow: 0 20px 60px rgba(0,0,0,0.06);
    }
    body.theme-swiss-light .church-accent-line {
      background: #e11d48;
    }
    body.theme-swiss-light .cover-title {
      color: #111111;
      font-weight: 800;
    }
    body.theme-swiss-light .verse-num {
      color: #e11d48;
    }
    body.theme-swiss-light .bible-badge {
      background-color: #e11d48;
      color: #ffffff;
    }
    body.theme-swiss-light .stat-card {
      background-color: #f4f4f5;
      border-left: 5px solid #111111;
    }
    body.theme-swiss-light .stat-number {
      color: #e11d48;
      font-weight: 800;
    }
    body.theme-swiss-light .list-bullet {
      color: #e11d48;
    }

    /* 5. 다크 옵시디언 */
    body.theme-dark-obsidian {
      background-color: #07090c;
      font-family: 'Nanum Gothic', sans-serif;
      color: #f8fafc;
    }
    body.theme-dark-obsidian .presentation-stage {
      background: #07090c;
    }
    body.theme-dark-obsidian .slide-interior {
      background-color: #14181f;
      border: 1px solid rgba(245, 199, 93, 0.25);
      box-shadow: 0 25px 70px rgba(0,0,0,0.5);
    }
    body.theme-dark-obsidian .church-accent-line {
      background: #f5c75d;
    }
    body.theme-dark-obsidian .cover-title {
      color: #f8fafc;
      font-weight: 800;
    }
    body.theme-dark-obsidian .verse-num {
      color: #f5c75d;
    }
    body.theme-dark-obsidian .bible-badge {
      background-color: rgba(245, 199, 93, 0.15);
      border: 1px solid #f5c75d;
      color: #f5c75d;
    }
    body.theme-dark-obsidian .stat-card {
      background-color: #0b0d10;
      border-left: 5px solid #f5c75d;
    }
    body.theme-dark-obsidian .stat-number {
      color: #f5c75d;
      font-weight: 800;
    }
    body.theme-dark-obsidian .list-bullet {
      color: #f5c75d;
    }

    /* 6. 모던 비즈니스 */
    body.theme-modern-business {
      background-color: #ffffff;
      font-family: 'Nanum Gothic', sans-serif;
      color: #111827;
    }
    body.theme-modern-business .presentation-stage {
      background: #ffffff;
    }
    body.theme-modern-business .slide-interior {
      background-color: #f8fafc;
      border: 1px solid #bfdbfe;
      box-shadow: 0 10px 30px rgba(0,0,0,0.05);
    }
    body.theme-modern-business .church-accent-line {
      background: linear-gradient(90deg, transparent, #1e3a8a, transparent);
    }
    body.theme-modern-business .cover-title {
      color: #111827;
      font-weight: 800;
    }
    body.theme-modern-business .verse-num {
      color: #1e3a8a;
    }
    body.theme-modern-business .bible-badge {
      background-color: rgba(219, 234, 254, 0.5);
      border: 1px solid #1e3a8a;
      color: #1e3a8a;
    }
    body.theme-modern-business .stat-card {
      background-color: #ffffff;
      border-left: 5px solid #1e3a8a;
      box-shadow: 0 4px 15px rgba(0,0,0,0.05);
    }
    body.theme-modern-business .stat-number {
      color: #1e3a8a;
      font-weight: 800;
    }
    body.theme-modern-business .list-bullet {
      color: #1e3a8a;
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

    /* 표준 PPT 1920x1080 뷰포트 배치 */
    .slides-viewport {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 1920px;
      height: 1080px;
      transform-origin: center center;
    }

    .slide {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.4s cubic-bezier(0.25, 1, 0.5, 1);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .slide.active {
      opacity: 1;
      pointer-events: auto;
    }

    /* 슬라이드 화려한 카드 마운팅 */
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
      transition: background-color 0.4s, border-color 0.4s, box-shadow 0.4s;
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

    /* AGENDA 레이아웃 스타일 */
    .layout-agenda { display: flex; flex-direction: column; justify-content: center; }
    .agenda-container { padding: 3.5rem; width: 100%; }
    .agenda-item-row {
      position: relative;
      display: flex;
      align-items: center;
      gap: 1.25rem;
      padding: 0.9rem 1.4rem;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.02);
      transition: all 0.25s ease;
    }
    .agenda-item-row:hover {
      background: rgba(255, 255, 255, 0.06);
      border-color: rgba(255, 255, 255, 0.18);
    }
    .agenda-item-active {
      background: linear-gradient(90deg, rgba(217, 119, 6, 0.16) 0%, rgba(217, 119, 6, 0.04) 100%) !important;
      border-color: rgba(217, 119, 6, 0.5) !important;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
    }
    .agenda-item-active::before {
      content: '';
      position: absolute;
      left: 0;
      top: 15%;
      bottom: 15%;
      width: 4px;
      border-radius: 4px;
      background: #f59e0b;
    }
    .agenda-number-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 44px;
      height: 38px;
      padding: 0 10px;
      border-radius: 8px;
      font-family: monospace;
      font-weight: 700;
      font-size: 1.1rem;
      border: 1px solid rgba(255, 255, 255, 0.15);
      background: rgba(255, 255, 255, 0.05);
      color: var(--accent-color, #fbbf24);
    }
    .agenda-number-badge.active {
      background: #f59e0b !important;
      color: #1a0f02 !important;
      border-color: #f59e0b !important;
      box-shadow: 0 0 12px rgba(245, 158, 11, 0.5);
    }
    .agenda-leader-track {
      flex: 1;
      height: 2px;
      margin: 0 16px;
      background-image: radial-gradient(circle, rgba(255, 255, 255, 0.3) 1px, transparent 1.5px);
      background-size: 10px 2px;
      background-repeat: repeat-x;
    }
    .agenda-item-active .agenda-leader-track {
      background-image: radial-gradient(circle, #f59e0b 1px, transparent 1.5px);
    }
    @keyframes agenda-live-pulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.4); opacity: 0.5; }
    }
    .agenda-live-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #f59e0b;
      box-shadow: 0 0 8px #f59e0b;
      animation: agenda-live-pulse 1.8s infinite ease-in-out;
      display: inline-block;
    }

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
