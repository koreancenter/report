import { SlideData, SlideTheme, ExporterConfig } from './types';
import { getSlideCategory, parseDiagramEntries } from './utils/slideUtils';
import { getSlideIconSvgString } from './utils/slideIcons';
import { formatMasterPageNumber, getMasterFontFamilyCss } from './utils/masterUtils';
import { getCuratedFontSet } from './utils/typography';
import { extractChartData, parseSlideChartType } from './utils/chartUtils';
import { renderExportedSlideBackgroundHtml } from './utils/slideBackgrounds';
import {
  formatHtmlText,
  escapeExportHtml,
  buildObjectTransformCss,
  renderExportedChartHtml,
  renderExportedCanvasObjectsHtml,
} from './utils/exportRenderers';
import { SLIDE_THEMES } from './data/slideThemes';
import { getEmbeddedStyles } from './utils/exportEmbeddedStyles';

export { SLIDE_THEMES };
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
  themeOverride?: SlideTheme,
  slideFontScale: number = 1
): string {
  const currentTheme = themeOverride || SLIDE_THEMES[config.themeId] || SLIDE_THEMES['sejong-editorial'];
  const activeFontId = fontSetId || config.fontSetId;
  const activeFontSet = activeFontId ? getCuratedFontSet(activeFontId) : null;
  const masterFontCss =
    config.masterConfig?.globalFontFamily && config.masterConfig.globalFontFamily !== 'default'
      ? getMasterFontFamilyCss(config.masterConfig.globalFontFamily)
      : '';
  const resolvedHeadingFont = masterFontCss || activeFontSet?.headingFont || 'sans-serif';
  const resolvedBodyFont = masterFontCss || activeFontSet?.bodyFont || 'sans-serif';
  const slideStyles = getEmbeddedStyles();
  const slidesHtml = slides.map((slide, idx) => {
    const isActive = idx === 0 ? 'active' : '';
    let layoutClass = 'layout-text';
    let contentHtml = '';
    const objectLayouts = slide.objectLayouts || {};
    const getTransformCss = (key: string) => buildObjectTransformCss(objectLayouts[key]);
    const hasCustomHeight = (key: string) => Boolean(objectLayouts[key]?.height);
    const scalePx = (px: number, key?: string) => {
      const elScale = key && slide.textScales?.[key] ? slide.textScales[key] : 1;
      return `${Math.max(12, Math.round(px * slideFontScale * elScale))}px`;
    };

    const title = formatHtmlText(slide.title);
    const subtitle = slide.subtitle ? formatHtmlText(slide.subtitle) : '';
    const isRawImageToken = (raw: string) => /^!\[[^\]]*\]\s*\([^)]+\)$/.test(raw.trim());
    const nonImgRawContent = slide.content.filter((c) => !isRawImageToken(c));
    const nonImgRawItems = slide.items.filter((it) => !isRawImageToken(it));
    const content = slide.content.map(c => formatHtmlText(c));
    const nonImgContent = nonImgRawContent.map(c => formatHtmlText(c));
    const items = nonImgRawItems.map(it => formatHtmlText(it));

    const badgeText = getSlideCategory(slide);
    const hasBadge = badgeText && badgeText !== '없음' && badgeText !== 'none';
    const hasIcon = Boolean(slide.icon);
    const iconSvg = hasIcon ? getSlideIconSvgString(slide.icon!, { size: 28, strokeWidth: 1.6 }) : '';
    const iconBadgeHtml = hasIcon ? `<div class="hero-icon-badge" style="display: inline-flex; align-items: center; justify-content: center; color: var(--accent-color, #B81D24); margin-bottom: 16px;">${iconSvg}</div>` : '';
    const badgeHtml = hasBadge ? `<div class="bible-badge">${badgeText}</div>` : '';
    const headerBadgesHtml = (hasIcon || hasBadge) ? `<div class="slide-header-badges" style="display: flex; align-items: center; gap: 14px; margin-bottom: 24px;">${iconBadgeHtml}${badgeHtml}</div>` : '';

    const renderHtmlTable = (table?: SlideData['table'], compact: boolean = false): string => {
      if (!table || table.headers.length === 0) return '';
      const isDense = compact || table.headers.length >= 5 || table.rows.length >= 6;
      const pad = isDense ? '12px 16px' : '16px 20px';
      const headSize = scalePx(isDense ? 18 : 21);
      const cellSize = scalePx(isDense ? 22 : 25);
      const tableTransformCss = getTransformCss('table');
      return `
        <div class="editorial-table-wrap" style="width: 100%; overflow-x: auto; margin: 12px 0; ${tableTransformCss}">
          <table class="editorial-table" style="width: 100%; border-collapse: collapse; text-align: left; font-variant-numeric: tabular-nums;">
            <thead>
              <tr style="border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent);">
                ${table.headers.map((h, hIdx) => `<th style="padding: ${pad}; ${hIdx === 0 ? 'padding-left: 0;' : ''} ${hIdx === table.headers.length - 1 ? 'padding-right: 0;' : ''} font-size: ${headSize}; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.8; color: var(--accent-color, currentColor); white-space: nowrap;">${formatHtmlText(h)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${table.rows.map(row => `
                <tr style="border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent);">
                  ${row.map((cell, cIdx) => `<td style="padding: ${pad}; ${cIdx === 0 ? 'padding-left: 0; font-weight: 500; opacity: 0.95;' : 'opacity: 0.84;'} ${cIdx === row.length - 1 ? 'padding-right: 0;' : ''} font-size: ${cellSize}; line-height: 1.6; font-variant-numeric: tabular-nums;">${formatHtmlText(cell)}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    };

    // 슬라이드별 타입에 따른 커스텀 바닐라-HTML 조립
    if (slide.type === 'process') {
      layoutClass = `layout-process`.trim();
      const steps = parseDiagramEntries(slide.items, slide.content, 5);
      const extraNotes = slide.items.length > 0
        ? content.filter(c => !c.match(/^!\[(.*?)\]\s*\((.*?)\)$/) && !c.startsWith('<!--'))
        : [];
      const stepsHtml = steps.length === 0
        ? `<div style="border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 48px 0; text-align: center; opacity: 0.6; font-size: 20px;">목록 항목(- 단계명 : 설명)을 입력하면 단계별 흐름이 표시됩니다.</div>`
        : `<div style="width: 100%; display: flex; align-items: stretch; gap: 12px;">
            ${steps.map((step, sIdx) => `
              <div style="flex: 1; min-width: 0; border-top: 1px solid color-mix(in srgb, currentColor 20%, transparent); padding-top: 24px; display: flex; flex-direction: column; justify-content: flex-start;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;">
                  <span style="font-family: monospace; font-size: 13px; letter-spacing: 0.2em; font-weight: 600; color: var(--accent-color, currentColor); opacity: 0.85;">STEP ${String(sIdx + 1).padStart(2, '0')}</span>
                  <span style="width: 6px; height: 6px; border-radius: 9999px; background: var(--accent-color, currentColor); opacity: 0.75;"></span>
                </div>
                <h3 style="font-size: ${steps.length >= 5 ? '23px' : '26px'}; font-weight: 600; line-height: 1.32; letter-spacing: -0.015em; margin-bottom: 12px;">${formatHtmlText(step.label)}</h3>
                ${step.body ? `<p style="font-size: ${steps.length >= 5 ? '17px' : '19px'}; opacity: 0.8; line-height: 1.74;">${formatHtmlText(step.body)}</p>` : ''}
              </div>
              ${sIdx < steps.length - 1 ? `
                <div style="flex-shrink: 0; display: flex; align-items: flex-start; padding: 22px 4px 0; opacity: 0.45; color: var(--accent-color, currentColor);">
                  <svg width="24" height="16" viewBox="0 0 24 16" fill="none"><path d="M2 8h18m-5-5 5 5-5 5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </div>
              ` : ''}
            `).join('')}
          </div>`;

      contentHtml = `
        <div class="process-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
          <div>
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: 56px; line-height: 1.18; margin-bottom: 12px;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.68; margin-bottom: 0; line-height: 1.72;">${subtitle}</p>` : ''}
          </div>
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 16px 0;">
            ${stepsHtml}
            ${renderHtmlTable(slide.table, true)}
          </div>
          ${extraNotes.length > 0 ? `<div style="padding-top: 18px; border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent); opacity: 0.68; font-size: 18px; display: flex; flex-wrap: wrap; gap: 12px 32px;">${extraNotes.map(n => `<span>${n}</span>`).join('')}</div>` : ''}
        </div>
      `;
    } else if (slide.type === 'timeline') {
      layoutClass = `layout-timeline`.trim();
      const entries = parseDiagramEntries(slide.items, slide.content);
      const isHorizontal = entries.length > 0 && entries.length <= 4;
      const timelineBodyHtml = entries.length === 0
        ? `<div style="border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 48px 0; text-align: center; opacity: 0.6; font-size: 20px;">- 2024 : 발리 센터 개소 형식으로 항목을 입력하면 타임라인이 생성됩니다.</div>`
        : isHorizontal
        ? `<div style="width: 100%; position: relative; padding-top: 8px;">
            <div style="position: absolute; left: 0; right: 0; top: 50px; height: 1px; background: color-mix(in srgb, currentColor 20%, transparent);"></div>
            <div style="display: grid; grid-template-columns: repeat(${entries.length}, minmax(0, 1fr)); gap: 40px;">
              ${entries.map((entry, eIdx) => {
                const period = entry.body ? formatHtmlText(entry.label) : String(eIdx + 1).padStart(2, '0');
                const detail = entry.body ? formatHtmlText(entry.body) : formatHtmlText(entry.label);
                return `
                  <div style="min-width: 0; display: flex; flex-direction: column;">
                    <div style="height: 36px; display: flex; align-items: flex-end; padding-bottom: 8px;">
                      <span style="font-family: monospace; font-size: 16px; font-weight: 600; letter-spacing: 0.06em; color: var(--accent-color, currentColor); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${period}</span>
                    </div>
                    <div style="position: relative; z-index: 2; height: 14px; display: flex; align-items: center; margin-bottom: 20px;">
                      <span style="width: 12px; height: 12px; border-radius: 9999px; background: var(--accent-color, currentColor); display: inline-block;"></span>
                    </div>
                    <div style="width: 1px; height: 20px; background: color-mix(in srgb, currentColor 18%, transparent); margin-bottom: 16px;"></div>
                    <div style="font-size: 21px; line-height: 1.72; opacity: 0.88;">${detail}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>`
        : `<div style="width: 100%; max-width: 1024px; position: relative; padding-left: 36px; border-left: 1px solid color-mix(in srgb, currentColor 20%, transparent); display: flex; flex-direction: column; gap: 24px;">
            ${entries.slice(0, 7).map((entry, eIdx) => {
              const period = entry.body ? formatHtmlText(entry.label) : String(eIdx + 1).padStart(2, '0');
              const detail = entry.body ? formatHtmlText(entry.body) : formatHtmlText(entry.label);
              return `
                <div style="position: relative; display: grid; grid-template-columns: 3fr 9fr; gap: 32px; align-items: baseline;">
                  <span style="position: absolute; left: -41.5px; top: 9px; width: 10px; height: 10px; border-radius: 9999px; background: var(--accent-color, currentColor);"></span>
                  <div style="font-family: monospace; font-size: 17px; font-weight: 600; letter-spacing: 0.05em; color: var(--accent-color, currentColor);">${period}</div>
                  <div style="font-size: 21px; line-height: 1.68; opacity: 0.88;">${detail}</div>
                </div>
              `;
            }).join('')}
          </div>`;

      contentHtml = `
        <div class="timeline-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
          <div>
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: 56px; line-height: 1.18; margin-bottom: 12px;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.68; margin-bottom: 0; line-height: 1.72;">${subtitle}</p>` : ''}
          </div>
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 16px 0;">
            ${timelineBodyHtml}
            ${renderHtmlTable(slide.table, true)}
          </div>
        </div>
      `;
    } else if (slide.type === 'matrix') {
      layoutClass = `layout-matrix`.trim();
      const quadrants = parseDiagramEntries(slide.items, slide.content, 4);
      const cellsHtml = [0, 1, 2, 3].map((qIdx) => {
        const q = quadrants[qIdx];
        const hairlineStyle =
          qIdx === 0
            ? 'border-right: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 0 48px 32px 0;'
            : qIdx === 1
            ? 'border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 0 0 32px 48px;'
            : qIdx === 2
            ? 'border-right: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding: 32px 48px 0 0;'
            : 'padding: 32px 0 0 48px;';
        return `
          <div style="display: flex; flex-direction: column; justify-content: flex-start; min-width: 0; ${hairlineStyle}">
            <div style="font-family: monospace; font-size: 12px; letter-spacing: 0.22em; color: var(--accent-color, currentColor); opacity: 0.7; margin-bottom: 12px;">${String(qIdx + 1).padStart(2, '0')} · QUADRANT</div>
            ${q
              ? `<h3 style="font-size: 28px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.3; margin-bottom: 12px;">${formatHtmlText(q.label)}</h3>
                 ${q.body ? `<p style="font-size: 20px; opacity: 0.8; line-height: 1.74;">${formatHtmlText(q.body)}</p>` : ''}`
              : `<span style="opacity: 0.25; font-size: 20px;">—</span>`}
          </div>
        `;
      }).join('');

      contentHtml = `
        <div class="matrix-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
          <div style="margin-bottom: 16px;">
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: 54px; line-height: 1.18; margin-bottom: 8px;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.68; margin-bottom: 0; line-height: 1.7;">${subtitle}</p>` : ''}
          </div>
          <div style="flex: 1; width: 100%; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; padding-top: 8px;">
            ${cellsHtml}
          </div>
        </div>
      `;
    } else if (slide.type === 'scripture' || slide.layoutPreset === 'scripture') {
      layoutClass = `layout-scripture`.trim();
      const quoteLines = nonImgRawContent.filter((l) => l.trim().startsWith('> '));
      const proseLines = nonImgRawContent.filter(
        (l) => !l.trim().startsWith('> ') && !l.trim().startsWith('### ') && !/^[—\-–]\s*/.test(l.trim())
      );
      const citationLine = nonImgRawContent.find((l) => /^[—\-–]\s*/.test(l.trim()));
      const verseText =
        quoteLines.length > 0
          ? quoteLines.map((q) => q.replace(/^>\s*/, '').replace(/^["'“”]+|["'“”]+$/g, '')).join(' ')
          : proseLines[0] || slide.subtitle || slide.title;
      const verseCitation = citationLine ? citationLine.replace(/^[—\-–]\s*/, '').trim() : slide.subtitle || '';
      const reflectionEntries = parseDiagramEntries(nonImgRawItems, []);
      const isCentered = slide.align === 'center';
      const isVerseLong = verseText.length > 120;

      contentHtml = `
        <div style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: ${isCentered ? 'center' : 'left'};">
          <div style="display: flex; flex-direction: column; align-items: ${isCentered ? 'center' : 'flex-start'};">
            ${headerBadgesHtml}
            <div style="display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 20px; justify-content: ${isCentered ? 'center' : 'flex-start'};">
              <h2 style="font-size: ${scalePx(34, 'title')}; font-weight: 600; color: var(--accent-color, #B81D24); margin: 0;">${title}</h2>
              ${subtitle ? `<span style="opacity: 0.25;">·</span><p style="font-size: ${scalePx(26, 'subtitle')}; opacity: 0.65; margin: 0;">${subtitle}</p>` : ''}
            </div>
          </div>
          <div style="max-width: 1440px; width: 100%; margin: auto ${isCentered ? 'auto' : '0'}; padding: 48px 0; border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent);">
            <blockquote style="font-size: ${scalePx(isVerseLong ? 44 : 54, 'quote:0')}; line-height: 1.68; font-style: italic; font-weight: 400; margin: 0; word-break: keep-all;">“${formatHtmlText(verseText)}”</blockquote>
            ${verseCitation ? `<div style="margin-top: 32px; font-size: ${scalePx(22, 'subtitle')}; opacity: 0.65; letter-spacing: 0.08em;">— ${formatHtmlText(verseCitation)}</div>` : ''}
          </div>
          ${reflectionEntries.length > 0 ? `
            <div style="width: 100%; display: grid; grid-template-columns: repeat(${Math.min(3, reflectionEntries.length)}, 1fr); gap: 40px;">
              ${reflectionEntries.slice(0, 3).map((e, i) => `
                <div>
                  <div style="font-family: monospace; font-size: ${scalePx(16)}; opacity: 0.4; margin-bottom: 8px;">${String(i + 1).padStart(2, '0')}</div>
                  <div style="font-size: ${scalePx(24, `item:${i}`)}; font-weight: 600; color: var(--accent-color, #B81D24); margin-bottom: 6px;">${formatHtmlText(e.label)}</div>
                  ${e.body ? `<p style="font-size: ${scalePx(21, `item:${i}`)}; opacity: 0.8; line-height: 1.6; margin: 0;">${formatHtmlText(e.body)}</p>` : ''}
                </div>
              `).join('')}
            </div>
          ` : `<div style="height: 16px;"></div>`}
        </div>
      `;
    } else if (slide.type === 'prayer' || slide.layoutPreset === 'prayer') {
      layoutClass = `layout-prayer`.trim();
      const entries = parseDiagramEntries(nonImgRawItems, nonImgRawContent).slice(0, 6);
      const quoteLine = nonImgRawContent.find((l) => l.trim().startsWith('> '));
      const isDense = entries.length >= 5;

      contentHtml = `
        <div style="width: 100%; height: 100%; display: grid; grid-template-columns: 4fr 8fr; gap: 64px; align-items: stretch; text-align: left;">
          <div style="display: flex; flex-direction: column; justify-content: space-between; padding-right: 24px; border-right: 1px solid color-mix(in srgb, currentColor 12%, transparent);">
            <div>
              ${headerBadgesHtml}
              <h2 class="section-title" style="font-size: ${scalePx(56, 'title')}; line-height: 1.2;">${title}</h2>
              ${subtitle ? `<p class="section-subtitle" style="font-size: ${scalePx(25, 'subtitle')}; margin-top: 24px; opacity: 0.65;">${subtitle}</p>` : ''}
            </div>
            <div style="padding-top: 32px;">
              ${quoteLine ? `<p style="font-style: italic; font-size: ${scalePx(23, 'quote:0')}; opacity: 0.75; line-height: 1.65; padding-top: 24px; border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); margin: 0 0 24px;">${formatHtmlText(quoteLine.replace(/^>\s*/, ''))}</p>` : ''}
              <div style="font-family: monospace; font-size: ${scalePx(17)}; opacity: 0.45; letter-spacing: 0.14em;">${String(entries.length).padStart(2, '0')} 기도 제목</div>
            </div>
          </div>
          <div style="display: flex; flex-direction: column; justify-content: center;">
            ${entries.map((entry, idx) => `
              <div style="padding: ${isDense ? '20px 0' : '28px 0'}; ${idx > 0 ? 'border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent);' : ''} display: flex; align-items: baseline; gap: 32px;">
                <span style="font-family: monospace; font-size: ${scalePx(22)}; color: var(--accent-color, #B81D24); width: 40px; flex-shrink: 0;">${String(idx + 1).padStart(2, '0')}</span>
                <div style="min-width: 0; flex: 1;">
                  <div style="font-size: ${scalePx(isDense ? 27 : 31, `item:${idx}`)}; font-weight: 600; line-height: 1.3; margin-bottom: ${entry.body ? '6px' : '0'}; word-break: keep-all;">${formatHtmlText(entry.label)}</div>
                  ${entry.body ? `<p style="font-size: ${scalePx(isDense ? 22 : 25, `item:${idx}`)}; opacity: 0.8; line-height: 1.65; margin: 0; word-break: keep-all;">${formatHtmlText(entry.body)}</p>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else if (slide.type === 'field-report' || slide.layoutPreset === 'field-report') {
      layoutClass = `layout-field-report`.trim();
      const proseLines = nonImgRawContent.filter((l) => !l.trim().startsWith('### ') && !l.trim().startsWith('> '));
      const metaSegments = slide.subtitle ? slide.subtitle.split(/\s*[·|]\s*/).map((s) => s.trim()).filter(Boolean) : [];
      const entries = parseDiagramEntries(nonImgRawItems, []).slice(0, 5);
      const primaryImg = slide.images && slide.images.length > 0 ? slide.images[0] : null;
      const flipMedia = slide.align === 'right';

      contentHtml = `
        <div style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; gap: 40px; text-align: left;">
          <div style="border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding-bottom: 28px;">
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: ${scalePx(58, 'title')}; line-height: 1.16; margin: 0;">${title}</h2>
            ${metaSegments.length > 0 ? `<div style="margin-top: 16px; display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: ${scalePx(22, 'subtitle')}; opacity: 0.65;">${metaSegments.map((seg, i) => `${i > 0 ? '<span style="opacity:0.35;">·</span>' : ''}<span>${formatHtmlText(seg)}</span>`).join('')}</div>` : ''}
          </div>
          <div style="flex: 1; display: grid; grid-template-columns: ${primaryImg ? '1fr 1fr' : '1fr 1fr'}; gap: 56px; align-items: stretch;">
            ${primaryImg ? `<figure style="margin: 0; order: ${flipMedia ? 2 : 1}; display: flex; flex-direction: column; justify-content: center;"><img src="${primaryImg.url}" alt="${escapeExportHtml(primaryImg.alt || slide.title)}" style="width: 100%; aspect-ratio: 16/10; object-fit: cover; border-radius: 2px;" loading="lazy" />${primaryImg.alt ? `<figcaption style="margin-top: 10px; font-size: ${scalePx(16)}; opacity: 0.55;">${escapeExportHtml(primaryImg.alt)}</figcaption>` : ''}</figure>` : ''}
            <div style="order: ${flipMedia ? 1 : 2}; display: flex; flex-direction: column; justify-content: space-between; ${primaryImg ? '' : 'grid-column: span 2; display: grid; grid-template-columns: 1fr 1fr; gap: 56px;'}">
              <div style="display: flex; flex-direction: column; gap: 16px;">
                ${proseLines.map((p, idx) => `<p style="font-size: ${scalePx(primaryImg ? 25 : 28, `content:${idx}`)}; opacity: 0.88; line-height: 1.74; margin: 0; word-break: keep-all;">${formatHtmlText(p)}</p>`).join('')}
              </div>
              ${entries.length > 0 ? `
                <div style="border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding-top: 24px; display: flex; flex-direction: column; gap: 16px;">
                  ${entries.map((entry, idx) => `
                    <div style="display: grid; grid-template-columns: 4fr 8fr; gap: 16px; align-items: baseline;">
                      <div style="font-size: ${scalePx(22, `item:${idx}`)}; font-weight: 600; color: var(--accent-color, #B81D24);">${formatHtmlText(entry.label)}</div>
                      <div style="font-size: ${scalePx(22, `item:${idx}`)}; opacity: 0.85; line-height: 1.6; word-break: keep-all;">${formatHtmlText(entry.body || entry.label)}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    } else if (slide.type === 'stewardship' || slide.layoutPreset === 'stewardship') {
      layoutClass = `layout-stewardship`.trim();
      const hasTable = Boolean(slide.table && slide.table.headers.length > 0);
      const totalMatch = (slide.subtitle || '').match(/(?:₩|\$|USD\s*|KRW\s*)[\d,]+(?:\.\d+)?(?:억|만|천)?/);
      const allocs = nonImgRawItems.map((entry) => {
        const colonIdx = entry.indexOf(':');
        const dashIdx = entry.indexOf('—');
        let label = entry.trim();
        let detail = '';
        if (colonIdx > 0 && (dashIdx === -1 || colonIdx < dashIdx)) {
          label = entry.slice(0, colonIdx).trim();
          detail = entry.slice(colonIdx + 1).trim();
        } else if (dashIdx > 0) {
          label = entry.slice(0, dashIdx).trim();
          detail = entry.slice(dashIdx + 1).trim();
        }
        const pctMatch = (detail || entry).match(/(\d+(?:\.\d+)?)\s*%/);
        const percent = pctMatch ? Math.max(0, Math.min(100, parseFloat(pctMatch[1]))) : null;
        return { label, detail, percent };
      });

      contentHtml = `
        <div style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; gap: 40px; text-align: left;">
          <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 48px; border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); padding-bottom: 28px;">
            <div>
              ${headerBadgesHtml}
              <h2 class="section-title" style="font-size: ${scalePx(58, 'title')}; line-height: 1.16; margin: 0;">${title}</h2>
              ${subtitle ? `<p class="section-subtitle" style="font-size: ${scalePx(25, 'subtitle')}; margin-top: 12px; opacity: 0.65;">${subtitle}</p>` : ''}
            </div>
            ${totalMatch ? `<div style="text-align: right; flex-shrink: 0;"><div style="font-size: ${scalePx(17)}; opacity: 0.5; margin-bottom: 4px;">총 집행 기준액</div><div style="font-family: monospace; font-variant-numeric: tabular-nums; font-size: ${scalePx(46)}; font-weight: 600; color: var(--accent-color, #B81D24); line-height: 1;">${escapeExportHtml(totalMatch[0])}</div></div>` : ''}
          </div>
          <div style="flex: 1; display: grid; grid-template-columns: ${hasTable ? '5fr 7fr' : '1fr'}; gap: 56px; align-items: start;">
            <div style="display: flex; flex-direction: column; gap: 28px; padding-top: 8px;">
              ${allocs.map((a, idx) => `
                <div>
                  <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-bottom: 10px;">
                    <span style="font-size: ${scalePx(25, `item:${idx}`)}; font-weight: 600;">${formatHtmlText(a.label)}</span>
                    <span style="font-family: monospace; font-variant-numeric: tabular-nums; font-size: ${scalePx(21)}; opacity: 0.8; ${idx === 0 ? 'color: var(--accent-color, #B81D24);' : ''}">${formatHtmlText(a.detail)}</span>
                  </div>
                  ${a.percent !== null ? `<div style="width: 100%; height: 6px; background: color-mix(in srgb, currentColor 10%, transparent); border-radius: 1px; overflow: hidden;"><div style="width: ${a.percent}%; height: 100%; background: ${idx === 0 ? 'var(--accent-color, #B81D24)' : 'currentColor'}; opacity: ${idx === 0 ? 1 : Math.max(0.28, 0.72 - idx * 0.14)};"></div></div>` : ''}
                </div>
              `).join('')}
            </div>
            ${hasTable ? `<div>${renderHtmlTable(slide.table, true)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (slide.type === 'testimony' || slide.layoutPreset === 'testimony') {
      layoutClass = `layout-testimony`.trim();
      const quoteLines = nonImgRawContent.filter((l) => l.trim().startsWith('> '));
      const proseLines = nonImgRawContent.filter((l) => !l.trim().startsWith('> ') && !l.trim().startsWith('### '));
      const pullQuote = quoteLines[0]?.replace(/^>\s*/, '').replace(/^["'“”]+|["'“”]+$/g, '') || '';
      const primaryImg = slide.images && slide.images.length > 0 ? slide.images[0] : null;
      const attrParts = (slide.subtitle || '').split(/\s*[·|]\s*/).map((s) => s.trim()).filter(Boolean);
      const flipMedia = slide.align === 'right';
      const initials = escapeExportHtml((attrParts[0] || slide.title || 'M').slice(0, 2));

      contentHtml = `
        <div style="width: 100%; height: 100%; display: grid; grid-template-columns: 4fr 8fr; gap: 64px; align-items: stretch; text-align: left;">
          <div style="order: ${flipMedia ? 2 : 1}; display: flex; flex-direction: column; justify-content: center;">
            ${primaryImg
              ? `<img src="${primaryImg.url}" alt="${escapeExportHtml(primaryImg.alt || slide.title)}" style="width: 100%; aspect-ratio: 3/4; max-height: 760px; object-fit: cover; border-radius: 2px;" loading="lazy" />`
              : `<div style="width: 100%; aspect-ratio: 3/4; max-height: 680px; border: 1px solid color-mix(in srgb, currentColor 15%, transparent); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px;"><div style="font-size: ${scalePx(88)}; color: var(--accent-color, #B81D24); opacity: 0.75;">${initials}</div></div>`}
          </div>
          <div style="order: ${flipMedia ? 1 : 2}; display: flex; flex-direction: column; justify-content: space-between; padding: 8px 0;">
            <div>
              ${headerBadgesHtml}
              <h2 class="section-title" style="font-size: ${scalePx(54, 'title')}; line-height: 1.18; margin: 0;">${title}</h2>
            </div>
            <div style="margin: auto 0; padding: 32px 0;">
              ${pullQuote ? `<blockquote style="font-size: ${scalePx(38, 'quote:0')}; font-style: italic; line-height: 1.58; color: var(--accent-color, #B81D24); padding: 28px 0; border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); margin: 0 0 32px; word-break: keep-all;">“${formatHtmlText(pullQuote)}”</blockquote>` : ''}
              ${proseLines.map((p, idx) => `<p style="font-size: ${scalePx(26, `content:${idx}`)}; opacity: 0.86; line-height: 1.78; margin: 0 0 20px; word-break: keep-all;">${formatHtmlText(p)}</p>`).join('')}
            </div>
            ${attrParts.length > 0 ? `<div style="padding-top: 20px; border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: ${scalePx(22, 'subtitle')};">${attrParts.map((p, idx) => `${idx > 0 ? '<span style="opacity:0.3;">·</span>' : ''}<span style="${idx === 0 ? 'font-weight:600;' : 'opacity:0.65;'}">${formatHtmlText(p)}</span>`).join('')}</div>` : ''}
          </div>
        </div>
      `;
    } else if (slide.type === 'partnership' || slide.layoutPreset === 'partnership') {
      layoutClass = `layout-partnership`.trim();
      const bodyBlocks = slide.bodyBlocks || [];
      const columns: { heading: string; entries: string[] }[] = [];
      let currentCol: { heading: string; entries: string[] } | null = null;
      for (const b of bodyBlocks) {
        if (b.kind === 'heading' || b.text.startsWith('### ')) {
          currentCol = { heading: b.text.replace(/^###\s+/, '').trim(), entries: [] };
          columns.push(currentCol);
        } else if (b.kind !== 'image' && !isRawImageToken(b.text)) {
          if (!currentCol) {
            currentCol = { heading: '동역 안내', entries: [] };
            columns.push(currentCol);
          }
          currentCol.entries.push(b.text.replace(/^[-*>]\s*/, '').trim());
        }
      }
      const finalCols = columns.length > 0 ? columns.slice(0, 3) : (nonImgRawItems.length > 0 ? [{ heading: '기도 · 동역', entries: nonImgRawItems }] : []);

      contentHtml = `
        <div style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
          <div style="max-width: 1400px; padding-top: 16px;">
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: ${scalePx(72, 'title')}; line-height: 1.12; margin: 0;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: ${scalePx(30, 'subtitle')}; margin-top: 24px; opacity: 0.68;">${subtitle}</p>` : ''}
          </div>
          ${finalCols.length > 0 ? `
            <div style="width: 100%; display: grid; grid-template-columns: repeat(${finalCols.length}, 1fr); gap: 56px; padding-top: 40px; border-top: 1px solid color-mix(in srgb, currentColor 18%, transparent);">
              ${finalCols.map((col, cIdx) => `
                <div>
                  <div style="display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid color-mix(in srgb, currentColor 10%, transparent); padding-bottom: 16px; margin-bottom: 24px;">
                    <h3 style="font-size: ${scalePx(30, `heading:${cIdx}`)}; font-weight: 600; color: var(--accent-color, #B81D24); margin: 0;">${formatHtmlText(col.heading)}</h3>
                    <span style="font-family: monospace; font-size: ${scalePx(17)}; opacity: 0.4;">${String(cIdx + 1).padStart(2, '0')}</span>
                  </div>
                  ${col.entries.map((entry) => `<div style="display: flex; gap: 14px; align-items: baseline; margin-bottom: 16px; font-size: ${scalePx(25)}; line-height: 1.68; opacity: 0.88; word-break: keep-all;"><span style="opacity: 0.4;">—</span><span>${formatHtmlText(entry)}</span></div>`).join('')}
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    } else if (slide.type === 'cover') {
      layoutClass = `layout-cover`.trim();
      const coverIconSvg = hasIcon ? getSlideIconSvgString(slide.icon!, { size: 36, strokeWidth: 1.4 }) : '';
      const coverIconBadge = hasIcon ? `<div class="hero-icon-badge cover-icon" style="display: inline-flex; align-items: center; justify-content: center; color: var(--accent-color, #DFD6C7); margin-bottom: 24px;">${coverIconSvg}</div>` : '';
      const coverImages = slide.images || [];
      const nonImgCoverContent = content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const coverBodyHtml = nonImgCoverContent.map(c => {
        if (c.startsWith('### ')) {
          return `<h3 style="font-size: 24px; font-weight: 600; color: var(--accent-color, #DFD6C7); margin: 16px 0 8px;">${c.replace(/^###\s+/, '')}</h3>`;
        }
        return `<p style="font-size: 21px; line-height: 1.78; opacity: 0.82; margin-bottom: 10px;">${c}</p>`;
      }).join('');

      if (coverImages.length > 0) {
        const renderCoverImgFigure = (img: { url: string; alt?: string }, defaultHeightPx: number, captionSize: string, extraFigureStyle = '') => {
          const key = `image:${img.url}`;
          const tCss = getTransformCss(key);
          const customH = hasCustomHeight(key);
          return `<figure style="${extraFigureStyle} ${customH ? 'display: flex; flex-direction: column;' : ''} ${tCss}"><div style="width: 100%; ${customH ? 'flex: 1; min-height: 0; height: 100%;' : `height: ${defaultHeightPx}px;`} border-radius: 2px; overflow: hidden;"><img src="${img.url}" alt="${img.alt || 'Cover visual'}" style="width: 100%; height: 100%; object-fit: cover;" /></div>${img.alt ? `<figcaption style="margin-top: 8px; font-size: ${captionSize}; opacity: 0.6; text-align: center; flex-shrink: 0;">${img.alt}</figcaption>` : ''}</figure>`;
        };
        const rightCoverMediaHtml = coverImages.length === 1
          ? renderCoverImgFigure(coverImages[0], 540, '13px', 'width: 100%; max-height: 580px;')
          : coverImages.length === 2
          ? `<div style="display: flex; flex-direction: column; gap: 20px;">${coverImages.map(img => renderCoverImgFigure(img, 270, '12px')).join('')}</div>`
          : `<div style="display: flex; flex-direction: column; gap: 16px;">
              ${renderCoverImgFigure(coverImages[0], 320, '12px')}
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                ${coverImages.slice(1, 3).map(img => renderCoverImgFigure(img, 200, '11px')).join('')}
              </div>
            </div>`;

        contentHtml = `
          <div class="cover-container" style="display: grid; grid-template-columns: 7fr 5fr; gap: 56px; align-items: center; text-align: left; width: 100%; height: 100%;">
            <div style="min-width: 0;">
              ${coverIconBadge}
              ${badgeHtml}
              ${!hasBadge && !hasIcon ? `<div class="church-accent-line"></div>` : ''}
              <h1 class="cover-title" style="font-size: 68px; margin-bottom: 22px;">${title}</h1>
              ${subtitle ? `<h2 class="cover-subtitle" style="font-size: 26px; margin-bottom: 26px;">${subtitle}</h2>` : ''}
              ${coverBodyHtml}
              ${items.length > 0 ? `
                <div style="margin-top: 22px; padding-top: 20px; border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent); display: flex; flex-direction: column; gap: 10px; opacity: 0.8; font-size: 19px;">
                  ${items.map((it, iIdx) => `<div style="display: flex; align-items: baseline; gap: 14px;"><span style="font-family: monospace; font-size: 12px; opacity: 0.5;">0${iIdx + 1}</span><span>${it}</span></div>`).join('')}
                </div>
              ` : ''}
            </div>
            <div style="min-width: 0;">${rightCoverMediaHtml}</div>
          </div>
        `;
      } else {
        contentHtml = `
          <div class="cover-container">
            ${coverIconBadge}
            ${badgeHtml}
            ${!hasBadge && !hasIcon ? `<div class="church-accent-line"></div>` : ''}
            <h1 class="cover-title">${title}</h1>
            ${subtitle ? `<h2 class="cover-subtitle">${subtitle}</h2>` : ''}
            ${coverBodyHtml}
            ${items.length > 0 ? `
              <div style="margin-top: 56px; padding-top: 28px; border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent); display: flex; flex-wrap: wrap; gap: 16px 48px; justify-content: center; opacity: 0.78; font-size: 18px;">
                ${items.map((it, iIdx) => `<div style="display: flex; align-items: baseline; gap: 10px;"><span style="font-family: monospace; font-size: 12px; opacity: 0.5;">0${iIdx + 1}</span><span>${it}</span></div>`).join('')}
              </div>
            ` : ''}
          </div>
        `;
      }
    } else if (slide.type === 'stats') {
      layoutClass = `layout-stats`.trim();
      const combinedItems = [...items, ...content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/))];
      const displayItems = combinedItems.length > 0 ? combinedItems : (subtitle ? [subtitle] : ['100%: 완료']);
      const parsedStats = displayItems.map((item, sIdx) => {
        const colonIdx = item.indexOf(':');
        if (colonIdx !== -1) {
          return {
            num: item.slice(0, colonIdx).trim().replace(/^[-*]\s*/, ''),
            label: item.slice(colonIdx + 1).trim()
          };
        }
        const bracketMatch = item.match(/^\[(.*?)\]\s*(.*)/);
        if (bracketMatch) {
          return {
            num: bracketMatch[1].trim(),
            label: bracketMatch[2].trim().replace(/^[:\-\s]+/, '')
          };
        }
        const numMatch = item.match(/(\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|개처|개교|가정|배|ms|fps|KB|MB)\b)/i);
        if (numMatch) {
          const num = numMatch[1];
          return {
            num,
            label: item.replace(num, '').trim().replace(/^[:\-\s]+/, '')
          };
        }
        return {
          num: String(sIdx + 1).padStart(2, '0'),
          label: item.replace(/^[-*]\s*/, '')
        };
      });

      const heroStat = parsedStats[0];
      const restStats = parsedStats.slice(1);
      const ledgerHtml = restStats.length <= 3
        ? `<div style="display: flex; flex-direction: column;">
            ${restStats.map((st, rIdx) => `
              <div style="display: grid; grid-template-columns: 5fr 7fr; gap: 32px; align-items: baseline; padding: 28px 0; ${rIdx === 0 ? 'padding-top: 0;' : 'border-top: 1px solid rgba(255,255,255,0.12);'}">
                <div class="stat-number" style="font-size: 52px; margin-bottom: 0;">${st.num}</div>
                <div class="stat-label" style="font-size: 22px; opacity: 0.85;">${st.label}</div>
              </div>
            `).join('')}
          </div>`
        : `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 36px 48px;">
            ${restStats.map(st => `
              <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 22px;">
                <div class="stat-number" style="font-size: 46px; margin-bottom: 12px;">${st.num}</div>
                <div class="stat-label" style="font-size: 19px; opacity: 0.82;">${st.label}</div>
              </div>
            `).join('')}
          </div>`;

      contentHtml = `
        <div class="stats-container" style="display: grid; grid-template-columns: 5fr 7fr; gap: 64px; height: 100%; align-items: stretch; text-align: left;">
          <div style="display: flex; flex-direction: column; justify-content: space-between; padding-right: 16px;">
            <div>
              ${headerBadgesHtml}
              <h2 class="section-title" style="font-size: 56px; line-height: 1.16; margin-bottom: 14px;">${title}</h2>
              ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; margin-bottom: 0;">${subtitle}</p>` : ''}
            </div>
            ${heroStat ? `
              <div style="border-top: 1px solid rgba(255,255,255,0.18); padding-top: 30px; margin-top: 24px;">
                <div style="font-family: monospace; font-size: 12px; letter-spacing: 0.22em; text-transform: uppercase; opacity: 0.45; margin-bottom: 14px;">Primary Figure · 01</div>
                <div class="stat-number" style="font-size: 98px; line-height: 0.95; letter-spacing: -0.03em; margin-bottom: 16px;">${heroStat.num}</div>
                <div class="stat-label" style="font-size: 23px; opacity: 0.85; line-height: 1.6;">${heroStat.label}</div>
              </div>
            ` : ''}
          </div>
          <div style="display: flex; flex-direction: column; justify-content: center;">
            ${restStats.length > 0 ? ledgerHtml : ''}
          </div>
        </div>
      `;
    } else if (slide.type === 'chart' || Boolean(parseSlideChartType(slide.layoutPreset)) || slide.layoutPreset === 'chart') {
      layoutClass = `layout-chart`.trim();
      const resolvedChart = slide.chart || extractChartData(slide);
      const chartSvgHtml = resolvedChart
        ? renderExportedChartHtml(resolvedChart, currentTheme, getTransformCss('chart'))
        : '';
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
      const listEntries = items.length > 0 ? items : nonImgContent;
      const footerLines = items.length > 0 ? nonImgContent : [];
      const itemsHtml = listEntries.map((item, i) => `
        <div class="list-item-row" style="animation-delay: ${i * 0.08}s; display: flex; align-items: baseline; gap: 28px; padding: 22px 0; ${i === 0 ? 'padding-top: 0;' : 'border-top: 1px solid rgba(255,255,255,0.12);'}">
          <div class="list-bullet" style="font-family: monospace; font-size: 14px; letter-spacing: 0.18em; opacity: 0.55; padding-top: 0; flex-shrink: 0;">${String(i + 1).padStart(2, '0')}</div>
          <div class="list-text" style="font-size: 26px; line-height: 1.72;">${item}</div>
        </div>
      `).join('');

      contentHtml = `
        <div class="list-container" style="display: grid; grid-template-columns: 4fr 8fr; gap: 64px; height: 100%; align-items: stretch; text-align: left;">
          <div style="display: flex; flex-direction: column; justify-content: space-between; padding-right: 16px;">
            <div>
              ${headerBadgesHtml}
              <h2 class="section-title" style="font-size: 56px; line-height: 1.16; margin-bottom: 20px;">${title}</h2>
              <div style="width: 48px; height: 1px; background: currentColor; opacity: 0.2; margin: 24px 0;"></div>
              ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; margin-bottom: 0; opacity: 0.68;">${subtitle}</p>` : ''}
            </div>
            ${footerLines.length > 0 ? `
              <div class="list-footer-desc" style="margin-top: 24px; border-top: 1px solid rgba(255,255,255,0.12); padding-top: 20px; font-size: 18px; opacity: 0.68;">
                ${footerLines.map(c => c.startsWith('### ') ? `<h3 style="font-size: 20px; font-weight: 600; color: var(--accent-color, #DFD6C7); margin-bottom: 6px;">${c.replace(/^###\s+/, '')}</h3>` : `<p>${c}</p>`).join('')}
              </div>
            ` : ''}
          </div>
          <div class="list-box" style="display: flex; flex-direction: column; justify-content: center; margin: 0; gap: 0;">
            ${itemsHtml}
            ${renderHtmlTable(slide.table, true)}
          </div>
        </div>
      `;
    } else if (slide.type === 'content-focus' || slide.layoutPreset === 'content-focus') {
      layoutClass = `layout-content-focus`.trim();
      const readingImages = slide.images || [];
      const hasReadingImg = readingImages.length > 0;
      const bodyParasHtml = nonImgContent.map((para, pIdx) => {
        if (para.startsWith('### ')) {
          return `<h3 style="font-size: 28px; font-weight: 600; color: var(--accent-color, #DFD6C7); margin-top: 8px;">${para.replace(/^###\s+/, '')}</h3>`;
        }
        if (para.startsWith('&gt; ') || para.startsWith('> ')) {
          return `<blockquote style="padding: 16px 0; border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent); border-bottom: 1px solid color-mix(in srgb, currentColor 14%, transparent); font-size: 24px; font-style: italic; line-height: 1.8; opacity: 0.92;">${para.replace(/^(?:&gt;|>)\s*/, '')}</blockquote>`;
        }
        return `<p style="max-width: 70ch; font-size: ${pIdx === 0 ? '26px' : '23px'}; font-weight: ${pIdx === 0 ? '500' : '400'}; line-height: 1.9; opacity: ${pIdx === 0 ? '0.95' : '0.82'};">${para}</p>`;
      }).join('');

      contentHtml = `
        <div class="content-focus-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: center; max-width: 1120px; margin: 0 auto; text-align: left;">
          <div style="margin-bottom: 36px;">
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: 56px; line-height: 1.18; margin-bottom: 14px;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: 25px; opacity: 0.68; margin-bottom: 24px;">${subtitle}</p>` : ''}
            <div style="width: 56px; height: 1px; background: var(--accent-color, currentColor); opacity: 0.3;"></div>
          </div>
          <div style="flex: 1; display: grid; grid-template-columns: ${hasReadingImg ? '7fr 5fr' : '1fr'}; gap: 56px; align-items: center;">
            <div style="display: flex; flex-direction: column; gap: 20px;">
              ${bodyParasHtml}
              ${items.length > 0 ? `<div style="padding-top: 14px; border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent); display: flex; flex-direction: column; gap: 12px;">${items.map(it => `<div style="font-size: 22px; line-height: 1.8; opacity: 0.85; display: flex; gap: 14px;"><span style="opacity: 0.55;">—</span><span>${it}</span></div>`).join('')}</div>` : ''}
              ${renderHtmlTable(slide.table, true)}
            </div>
            ${hasReadingImg ? `<div style="max-height: 460px; border-radius: 2px; overflow: hidden;"><img src="${readingImages[0].url}" alt="${readingImages[0].alt || 'Visual'}" style="width: 100%; height: 100%; max-height: 460px; object-fit: cover;" /></div>` : ''}
          </div>
        </div>
      `;
    } else if (slide.type === 'quote') {
      layoutClass = `layout-quote`.trim();
      let quoteText = '';
      let author = '';
      const normalLines: string[] = [];

      nonImgContent.forEach(line => {
        if (line.startsWith('> ') || line.startsWith('&gt; ')) {
          quoteText = (quoteText ? quoteText + '<br>' : '') + line.replace(/^(?:&gt;|>)\s*/, '');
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
      if (!quoteText && nonImgContent.length > 0) quoteText = nonImgContent.join('<br>');
      if (!author && items.length > 0) author = items[0];

      contentHtml = `
        <div class="quote-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: center; max-width: 1024px; margin: 0 auto; text-align: left;">
          <div style="font-size: 14px; letter-spacing: 0.26em; text-transform: uppercase; opacity: 0.5; margin-bottom: 36px;">
            ${slide.category || 'EDITORIAL STATEMENT'}
          </div>
          <div>
            <div style="width: 56px; height: 1px; background: currentColor; opacity: 0.2; margin-bottom: 40px;"></div>
            <p style="font-size: 48px; font-style: italic; line-height: 1.42; font-family: ui-serif, Georgia, 'AppleMyungjo', 'Batang', 'Playfair Display', serif;">
              “${(quoteText || title).trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim()}”
            </p>
            ${author ? `
              <div style="margin-top: 40px; display: flex; align-items: baseline; gap: 14px;">
                <span style="font-size: 24px; font-weight: 500; color: var(--accent-color, #DFD6C7);">${author}</span>
                ${subtitle ? `<span style="font-size: 18px; opacity: 0.52;">— ${subtitle}</span>` : ''}
              </div>
            ` : ''}
          </div>
          ${normalLines.length > 0 ? `
            <div style="margin-top: 40px; padding-top: 28px; border-top: 1px solid rgba(255,255,255,0.12); opacity: 0.72; font-size: 21px; line-height: 1.8;">
              ${normalLines.map(l => l.startsWith('### ') ? `<h3 style="font-size: 24px; font-weight: 600; color: var(--accent-color, #DFD6C7); margin-bottom: 8px;">${l.replace(/^###\s+/, '')}</h3>` : `<p style="margin-bottom: 8px;">${l}</p>`).join('')}
            </div>
          ` : ''}
        </div>
      `;
    } else if (slide.type === 'lookbook') {
      layoutClass = `layout-lookbook`.trim();
      const cards: { title: string; desc: string; indexStr: string }[] = [];
      let currentCard: { title: string; desc: string; indexStr: string } | null = null;
      let h3CardIdx = 1;

      nonImgContent.forEach(line => {
        if (line.startsWith('### ')) {
          if (currentCard) cards.push(currentCard);
          currentCard = { title: line.replace(/^###\s+/, ''), desc: '', indexStr: String(h3CardIdx++).padStart(2, '0') };
        } else if (currentCard) {
          currentCard.desc = (currentCard.desc ? currentCard.desc + ' ' : '') + line;
        }
      });
      if (currentCard) cards.push(currentCard);

      if (cards.length === 0) {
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
      }

      const leadCard = cards[0];
      const restCards = cards.slice(1);
      const rightSpreadHtml = cards.length === 3 && leadCard
        ? `<div style="display: flex; flex-direction: column; gap: 36px; justify-content: center;">
            <div style="border-top: 1px solid rgba(255,255,255,0.18); padding-top: 28px; display: grid; grid-template-columns: 2fr 10fr; gap: 24px; align-items: start;">
              <div style="font-family: monospace; font-size: 40px; line-height: 1; opacity: 0.7; color: var(--accent-color, #DFD6C7);">${leadCard.indexStr}</div>
              <div>
                <h3 style="font-size: 32px; font-weight: 600; margin-bottom: 12px; line-height: 1.28;">${leadCard.title}</h3>
                <p style="font-size: 21px; opacity: 0.8; line-height: 1.8;">${leadCard.desc}</p>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 48px;">
              ${restCards.map((c, rIdx) => `
                <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 26px; ${rIdx === 1 ? 'margin-top: 28px;' : ''}">
                  <div style="font-family: monospace; font-size: 13px; letter-spacing: 0.2em; color: var(--accent-color, #DFD6C7); opacity: 0.6; margin-bottom: 14px;">${c.indexStr}</div>
                  <h3 style="font-size: 26px; font-weight: 600; margin-bottom: 12px; line-height: 1.32;">${c.title}</h3>
                  <p style="font-size: 19px; opacity: 0.78; line-height: 1.8;">${c.desc}</p>
                </div>
              `).join('')}
            </div>
          </div>`
        : `<div style="display: grid; grid-template-columns: ${cards.length === 1 ? '1fr' : '1fr 1fr'}; gap: 36px 48px; align-content: center;">
            ${cards.map((c, cIdx) => `
              <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 24px; ${cIdx % 2 === 1 ? 'margin-top: 18px;' : ''}">
                <div style="font-family: monospace; font-size: 13px; letter-spacing: 0.2em; color: var(--accent-color, #DFD6C7); opacity: 0.6; margin-bottom: 12px;">${c.indexStr}</div>
                <h3 style="font-size: 26px; font-weight: 600; margin-bottom: 10px; line-height: 1.32;">${c.title}</h3>
                <p style="font-size: 19px; opacity: 0.78; line-height: 1.8;">${c.desc}</p>
              </div>
            `).join('')}
          </div>`;

      contentHtml = `
        <div class="lookbook-container" style="width: 100%; height: 100%; display: grid; grid-template-columns: 4fr 8fr; gap: 64px; text-align: left; align-items: stretch;">
          <div style="display: flex; flex-direction: column; justify-content: space-between; padding-right: 16px;">
            <div>
              ${headerBadgesHtml}
              <h2 class="section-title" style="font-size: 56px; line-height: 1.16; margin-bottom: 18px;">${title}</h2>
              ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.65; margin-bottom: 0; line-height: 1.75;">${subtitle}</p>` : ''}
            </div>
            <div style="padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.12); display: flex; justify-content: space-between; font-family: monospace; font-size: 12px; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.45;">
              <span>Editorial Index</span>
              <span>${String(cards.length).padStart(2, '0')} Entries</span>
            </div>
          </div>
          ${rightSpreadHtml}
        </div>
      `;
    } else if (slide.type === 'visual-split' || slide.layoutPreset === 'visual-split') {
      layoutClass = `layout-split-image`.trim();
      const singleImg = slide.images?.[0];
      const isReverse = slide.align === 'right';
      const singleImgKey = singleImg ? `image:${singleImg.url}` : '';
      const singleImgTransformCss = singleImgKey ? getTransformCss(singleImgKey) : '';
      const singleImgCustomH = singleImgKey ? hasCustomHeight(singleImgKey) : false;

      contentHtml = `
        <div class="split-image-container" style="width: 100%; height: 100%; display: flex; ${isReverse ? 'flex-direction: row-reverse;' : ''} gap: 64px; text-align: left; align-items: center;">
          <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 20px;">
            ${headerBadgesHtml}
            <h2 style="font-size: 56px; font-weight: 700; line-height: 1.15; margin-bottom: 8px; letter-spacing: -0.02em;">${title}</h2>
            ${subtitle ? `<p style="font-size: 24px; opacity: 0.68; margin-bottom: 8px; line-height: 1.72;">${subtitle}</p>` : ''}
            <div style="width: 48px; height: 1px; background: currentColor; opacity: 0.2; margin: 4px 0 8px;"></div>
            ${nonImgContent.map(p => p.startsWith('### ') ? `<h3 style="font-size: 28px; font-weight: 600; color: var(--accent-color, #DFD6C7);">${p.replace(/^###\s+/, '')}</h3>` : `<p style="font-size: 23px; line-height: 1.84; opacity: 0.9;">${p}</p>`).join('')}
            ${items.map(it => `<div style="font-size: 22px; line-height: 1.8; opacity: 0.86; display: flex; gap: 14px;"><span style="opacity: 0.5;">—</span><span>${it}</span></div>`).join('')}
            ${renderHtmlTable(slide.table, true)}
          </div>
          ${singleImg ? `
            <figure style="width: 46%; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; ${singleImgTransformCss}">
              <div style="width: 100%; ${singleImgCustomH ? 'flex: 1; min-height: 0; height: 100%; max-height: none;' : 'max-height: 560px;'} border-radius: 2px; overflow: hidden; box-shadow: 0 22px 54px rgba(0,0,0,0.4);">
                <img src="${singleImg.url}" alt="${singleImg.alt || 'Slide visual'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
              </div>
              ${singleImg.alt ? `<figcaption style="margin-top: 14px; font-size: 13px; letter-spacing: 0.06em; opacity: 0.55; text-align: center; flex-shrink: 0;">${singleImg.alt}</figcaption>` : ''}
            </figure>
          ` : `
            <div style="width: 46%; flex-shrink: 0; height: 440px; border: 1px solid color-mix(in srgb, currentColor 16%, transparent); border-radius: 3px; display: flex; align-items: center; justify-content: center; opacity: 0.45; font-size: 16px;">시각 자료 영역</div>
          `}
        </div>
      `;
    } else if (slide.type === 'split') {
      layoutClass = `layout-split`.trim();
      const isReverse = slide.align === 'right';
      const splitImg = slide.images?.[0];
      contentHtml = `
        <div class="split-container" style="width: 100%; height: 100%; display: flex; ${isReverse ? 'flex-direction: row-reverse;' : ''} gap: 72px; text-align: left; align-items: stretch;">
          <div style="width: 40%; flex-shrink: 0; display: flex; flex-direction: column; justify-content: center; ${isReverse ? 'padding-left: 16px;' : 'padding-right: 16px;'}">
            <div>
              ${headerBadgesHtml}
              <h2 style="font-size: 62px; font-weight: 700; line-height: 1.15; margin-bottom: 24px; letter-spacing: -0.02em;">${title}</h2>
              <div style="width: 48px; height: 1px; background: currentColor; opacity: 0.2; margin-bottom: 24px;"></div>
              ${subtitle ? `<p style="font-size: 24px; opacity: 0.7; line-height: 1.75;">${subtitle}</p>` : ''}
              ${splitImg ? `<div style="margin-top: 24px; border-radius: 2px; overflow: hidden; max-height: 240px;"><img src="${splitImg.url}" alt="${splitImg.alt || 'Visual'}" style="width: 100%; height: 100%; max-height: 240px; object-fit: cover;" /></div>` : ''}
            </div>
          </div>
          <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 26px;">
            ${nonImgContent.map(p => p.startsWith('### ') ? `<h3 style="font-size: 29px; font-weight: 600; color: var(--accent-color, #DFD6C7);">${p.replace(/^###\s+/, '')}</h3>` : `<p style="font-size: 24px; line-height: 1.84; opacity: 0.9;">${p}</p>`).join('')}
            ${items.map((it, i) => `
              <div style="display: flex; gap: 20px; font-size: 23px; opacity: 0.88; align-items: baseline; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 18px;">
                <span style="font-family: monospace; font-size: 13px; opacity: 0.55; color: var(--accent-color, #DFD6C7);">0${i + 1}</span>
                <span>${it}</span>
              </div>
            `).join('')}
            ${renderHtmlTable(slide.table, true)}
          </div>
        </div>
      `;
    } else if (slide.type === 'terminal') {
      layoutClass = `layout-terminal`.trim();
      const allTermLines = [...nonImgContent, ...items];
      const terminalLinesHtml = allTermLines.map((line, lIdx) => `
        <div class="terminal-line" style="display: flex; align-items: baseline; gap: 20px; margin-bottom: 14px; font-family: monospace; font-size: 22px; line-height: 1.75;">
          <span style="color: var(--accent-color, #DFD6C7); opacity: 0.45; font-size: 13px;">${String(lIdx + 1).padStart(2, '0')}</span>
          <span>${line}</span>
        </div>
      `).join('');

      contentHtml = `
        <div class="terminal-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: center; max-width: 1120px; text-align: left;">
          <div style="display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 18px; margin-bottom: 28px;">
            <div style="font-size: 40px; font-weight: 600; letter-spacing: -0.015em;">${title}</div>
            <div style="font-size: 12px; font-family: monospace; opacity: 0.45; letter-spacing: 0.2em; text-transform: uppercase;">Architecture Spec</div>
          </div>
          ${subtitle ? `<div style="font-size: 22px; opacity: 0.78; margin-bottom: 28px; color: var(--accent-color, #DFD6C7);">${subtitle}</div>` : ''}
          <div class="terminal-box" style="padding: 32px 0; border-top: 1px solid rgba(255,255,255,0.12); border-bottom: 1px solid rgba(255,255,255,0.12); overflow: hidden;">
            ${terminalLinesHtml}
          </div>
        </div>
      `;
    } else if (slide.type === 'two-column') {
      layoutClass = `layout-two-column`.trim();
      interface ExportTwoColEntry {
        text: string;
        kind: 'item' | 'content' | 'quote' | 'image';
        scaleKey: string;
      }
      const bodyBlocks = slide.bodyBlocks || [];
      const headingBlockIndices: number[] = [];
      bodyBlocks.forEach((b, idx) => {
        if (b.kind === 'heading' || b.text.startsWith('### ')) {
          headingBlockIndices.push(idx);
        }
      });

      const nonH3Content = slide.content.filter((l) => !l.startsWith('### ') && !isRawImageToken(l));
      const allTextEntries = [
        ...nonH3Content.map((l) => l.replace(/^[-*]\s*/, '')),
        ...nonImgRawItems,
      ].filter(Boolean);

      let col1Title = 'OVERVIEW';
      let col2Title = 'DETAILS';
      let col1Entries: ExportTwoColEntry[] = [];
      let col2Entries: ExportTwoColEntry[] = [];

      if (headingBlockIndices.length >= 2) {
        let itemCounter = 0;
        let contentCounter = 0;
        let quoteCounter = 0;
        const mapBlock = (b: (typeof bodyBlocks)[number]): ExportTwoColEntry => {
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

        col1Title = formatHtmlText(bodyBlocks[headingBlockIndices[0]].text.replace(/^###\s+/, ''));
        col2Title = formatHtmlText(bodyBlocks[headingBlockIndices[1]].text.replace(/^###\s+/, ''));
        col1Entries = bodyBlocks
          .slice(headingBlockIndices[0] + 1, headingBlockIndices[1])
          .filter((b) => b.kind !== 'heading' && !b.text.startsWith('### '))
          .map(mapBlock);
        col2Entries = bodyBlocks
          .slice(headingBlockIndices[1] + 1)
          .filter((b) => b.kind !== 'heading' && !b.text.startsWith('### '))
          .map(mapBlock);
      } else if (nonImgRawItems.length > 0 && nonH3Content.length > 0) {
        col1Title = headingBlockIndices.length === 1
          ? formatHtmlText(bodyBlocks[headingBlockIndices[0]].text.replace(/^###\s+/, ''))
          : 'OVERVIEW';
        col2Title = 'KEY POINTS';
        col1Entries = nonH3Content.map((c, idx) => ({
          text: c.replace(/^[-*]\s*/, ''),
          kind: 'content',
          scaleKey: `content:${idx}`,
        }));
        col2Entries = nonImgRawItems.map((it, idx) => ({
          text: it,
          kind: 'item',
          scaleKey: `item:${idx}`,
        }));
      } else if (allTextEntries.length > 0) {
        const half = Math.ceil(allTextEntries.length / 2);
        const isItemsOnly = nonH3Content.length === 0 && nonImgRawItems.length > 0;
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

      const renderColEntry = (entry: ExportTwoColEntry, opacity: number) => {
        const imgMatch = entry.text.trim().match(/^!\[([^\]]*)\]\s*\(([^)]+)\)$/);
        if (entry.kind === 'image' || imgMatch) {
          if (!imgMatch) return '';
          return `<div style="margin: 8px 0;"><img src="${imgMatch[2]}" alt="${imgMatch[1] || 'Slide image'}" style="width: 100%; max-height: 280px; object-fit: cover; border-radius: 2px;" loading="lazy" /></div>`;
        }
        if (entry.kind === 'quote') {
          return `<blockquote style="border-left: 2px solid var(--accent-color, #DFD6C7); padding-left: 20px; font-style: italic; font-size: ${scalePx(26, entry.scaleKey)}; line-height: 1.72; opacity: 0.92; margin-bottom: 18px;">${formatHtmlText(entry.text)}</blockquote>`;
        }
        return `<div style="font-size: ${scalePx(26, entry.scaleKey)}; line-height: 1.72; opacity: ${opacity}; margin-bottom: 18px; display: flex; gap: 14px; word-break: keep-all;"><span style="opacity: 0.5; flex-shrink: 0;">—</span><span>${formatHtmlText(entry.text)}</span></div>`;
      };

      contentHtml = `
        <div class="two-column-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
          <div>
            ${headerBadgesHtml}
            <h2 class="section-title" style="font-size: ${scalePx(64, 'title')}; line-height: 1.18;">${title}</h2>
            ${subtitle ? `<p class="section-subtitle" style="font-size: ${scalePx(29, 'subtitle')}; margin-bottom: 36px;">${subtitle}</p>` : ''}
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 64px; margin: auto 0; align-items: start;">
            <div style="border-top: 1px solid color-mix(in srgb, currentColor 18%, transparent); padding-top: 26px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 24px;">
                <h3 style="font-size: ${scalePx(32, 'heading:0')}; font-weight: 600; color: var(--accent-color, #DFD6C7);">${col1Title}</h3>
                <span style="font-family: monospace; font-size: ${scalePx(16)}; opacity: 0.45;">01</span>
              </div>
              ${col1Entries.map((entry) => renderColEntry(entry, 0.88)).join('')}
            </div>
            <div style="border-top: 1px solid color-mix(in srgb, currentColor 24%, transparent); padding-top: 26px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 24px;">
                <h3 style="font-size: ${scalePx(32, 'heading:1')}; font-weight: 600; color: var(--accent-color, #DFD6C7);">${col2Title}</h3>
                <span style="font-family: monospace; font-size: ${scalePx(16)}; opacity: 0.45;">02</span>
              </div>
              ${col2Entries.map((entry) => renderColEntry(entry, 0.92)).join('')}
            </div>
          </div>
          ${renderHtmlTable(slide.table, true)}
        </div>
      `;
    } else if (slide.images && slide.images.length >= 2) {
      layoutClass = `layout-gallery`.trim();
      const galleryHtml = slide.images.length === 2
        ? `<div style="display: grid; grid-template-columns: 7fr 5fr; gap: 44px; flex: 1; align-items: center; margin-top: 16px;">
            ${slide.images.map((img, i) => {
              const key = `image:${img.url}`;
              const tCss = getTransformCss(key);
              const customH = hasCustomHeight(key);
              return `
                <figure style="${i === 1 ? 'padding-top: 36px;' : ''} ${customH ? 'display: flex; flex-direction: column;' : ''} ${tCss}">
                  <div style="border-radius: 2px; overflow: hidden; ${customH ? 'flex: 1; min-height: 0; height: 100%;' : `height: ${i === 0 ? '480px' : '400px'};`}">
                    <img src="${img.url}" alt="${img.alt || 'Slide image'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
                  </div>
                  ${img.alt ? `<figcaption style="margin-top: 12px; font-size: 13px; letter-spacing: 0.06em; opacity: 0.55; text-align: center; flex-shrink: 0;">${img.alt}</figcaption>` : ''}
                </figure>
              `;
            }).join('')}
          </div>`
        : `<div style="display: grid; grid-template-columns: repeat(${slide.images.length === 3 ? 3 : 4}, 1fr); gap: 28px; flex: 1; align-items: stretch; margin-top: 16px;">
            ${slide.images.map((img, i) => `
              <figure style="display: flex; flex-direction: column; ${i % 2 === 1 ? 'padding-top: 24px;' : ''} ${getTransformCss(`image:${img.url}`)}">
                <div style="flex: 1; min-height: 0; border-radius: 2px; overflow: hidden;">
                  <img src="${img.url}" alt="${img.alt || 'Slide image'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
                </div>
                ${img.alt ? `<figcaption style="margin-top: 10px; font-size: 13px; letter-spacing: 0.06em; opacity: 0.55; text-align: center; flex-shrink: 0;">${img.alt}</figcaption>` : ''}
              </figure>
            `).join('')}
          </div>`;

      contentHtml = `
        <div class="gallery-container" style="width: 100%; height: 100%; display: flex; flex-direction: column; text-align: left;">
          ${headerBadgesHtml}
          <h2 class="section-title" style="font-size: 54px; margin-bottom: 8px;">${title}</h2>
          ${subtitle ? `<p class="section-subtitle" style="font-size: 24px; opacity: 0.65; margin-bottom: 24px;">${subtitle}</p>` : ''}
          ${galleryHtml}
        </div>
      `;
    } else if (slide.images && slide.images.length === 1 && (items.length > 0 || content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/)).length > 0 || Boolean(slide.table))) {
      layoutClass = `layout-split-image`.trim();
      const singleImg = slide.images[0];
      const singleImgKey = `image:${singleImg.url}`;
      const singleImgTransformCss = getTransformCss(singleImgKey);
      const singleImgCustomH = hasCustomHeight(singleImgKey);
      const nonImgContent = content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));
      contentHtml = `
        <div class="split-image-container" style="width: 100%; height: 100%; display: flex; gap: 68px; text-align: left; align-items: center;">
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 22px;">
            ${headerBadgesHtml}
            <h2 style="font-size: 56px; font-weight: 700; line-height: 1.15; margin-bottom: 8px; letter-spacing: -0.02em;">${title}</h2>
            ${subtitle ? `<p style="font-size: 24px; opacity: 0.68; margin-bottom: 8px; line-height: 1.72;">${subtitle}</p>` : ''}
            <div style="width: 48px; height: 1px; background: currentColor; opacity: 0.2; margin: 4px 0 8px;"></div>
            ${nonImgContent.map(p => `<p style="font-size: 23px; line-height: 1.84; opacity: 0.9;">${p}</p>`).join('')}
            ${items.map(it => `<div style="font-size: 22px; line-height: 1.8; opacity: 0.86; display: flex; gap: 14px;"><span style="opacity: 0.5;">—</span><span>${it}</span></div>`).join('')}
            ${renderHtmlTable(slide.table, true)}
          </div>
          <figure style="width: 46%; display: flex; flex-direction: column; align-items: center; ${singleImgTransformCss}">
            <div style="width: 100%; ${singleImgCustomH ? 'flex: 1; min-height: 0; height: 100%; max-height: none;' : 'max-height: 560px;'} border-radius: 2px; overflow: hidden; box-shadow: 0 22px 54px rgba(0,0,0,0.4);">
              <img src="${singleImg.url}" alt="${singleImg.alt || 'Slide visual'}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
            </div>
            ${singleImg.alt ? `<figcaption style="margin-top: 14px; font-size: 13px; letter-spacing: 0.06em; opacity: 0.55; text-align: center; flex-shrink: 0;">${singleImg.alt}</figcaption>` : ''}
          </figure>
        </div>
      `;
    } else { // general text slide
      layoutClass = `layout-text`.trim();
      const paragraphsHtml = content.map(p => {
        if (p.startsWith('### ')) {
          return `<h3 class="text-h3" style="font-size: 32px; font-weight: 700; margin-top: 16px; margin-bottom: 8px; color: var(--accent-color, #8EC5FC);">${p.replace(/^###\s+/, '')}</h3>`;
        }
        const imgMatch = p.match(/^!\[(.*?)\]\((.*?)\)$/);
        if (imgMatch) {
          const imgUrl = imgMatch[2].trim();
          const imgTransformCss = getTransformCss(`image:${imgUrl}`);
          return `<div class="text-img-box" style="margin: 20px auto; width: 100%; max-width: 720px; aspect-ratio: 16 / 9; max-height: 400px; border-radius: 4px; overflow: hidden; display: flex; align-items: center; justify-content: center; ${imgTransformCss}"><img src="${imgUrl}" alt="${imgMatch[1] || 'Slide Visual'}" style="width: 100%; height: 100%; object-fit: cover;" /></div>`;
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
            ${renderHtmlTable(slide.table)}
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

    const canvasObjectsHtml = renderExportedCanvasObjectsHtml(
      slide.canvasObjects,
      currentTheme,
      resolvedHeadingFont,
      resolvedBodyFont
    );

    const slideBackgroundHtml = renderExportedSlideBackgroundHtml({
      background: slide.background,
      backgroundPattern: slide.backgroundPattern,
      backgroundOpacity: slide.backgroundOpacity,
      backgroundLegibilityGuard: slide.backgroundLegibilityGuard,
      backgroundImage: slide.backgroundImage,
      backgroundImageFit: slide.backgroundImageFit,
      backgroundImageOpacity: slide.backgroundImageOpacity,
      backgroundImagePosition: slide.backgroundImagePosition,
      backgroundImageBrightness: slide.backgroundImageBrightness,
      backgroundImageContrast: slide.backgroundImageContrast,
      backgroundImageBlur: slide.backgroundImageBlur,
      backgroundImageGrayscale: slide.backgroundImageGrayscale,
      backgroundImageScale: slide.backgroundImageScale,
      bgHex: currentTheme.previewColors?.bg || '#FFFFFF',
      accentHex: currentTheme.previewColors?.accent || currentTheme.accentHex || '#B81D24',
      textHex: currentTheme.previewColors?.text || '#111111',
    });

    const slideInnerHtml = slideBackgroundHtml
      ? `<div class="slide-interior" style="overflow:hidden;">
          ${slideBackgroundHtml}
          <div style="position:relative;z-index:2;width:100%;height:100%;display:flex;flex-direction:column;justify-content:inherit;align-items:inherit;text-align:inherit;">
            ${contentHtml}
          </div>
        </div>`
      : `<div class="slide-interior">
          ${contentHtml}
        </div>`;

    return `
      <!-- Slide ${idx + 1} -->
      <div class="slide ${isActive} ${layoutClass} align-${slide.align || 'left'} size-${slide.fontSize || 'normal'}" data-slide-index="${idx}">
        ${masterOverlayHtml}
        ${slideInnerHtml}
        ${canvasObjectsHtml}
        <!-- 숨겨진 메모 홀더 및 다음페이지 스펙 -->
        <div class="raw-next-title" style="display: none;">
          ${slides[idx + 1] ? `${idx + 2}페이지: ${slides[idx + 1].title.replace(/[ \t]*(?:<br\s*\/?>|\\\\|\\n|\r?\n)[ \t]*/gi, ' ')}${slides[idx + 1].subtitle ? ` (${slides[idx + 1].subtitle.replace(/[ \t]*(?:<br\s*\/?>|\\\\|\\n|\r?\n)[ \t]*/gi, ' ')})` : ''}` : "마지막 슬라이드입니다."}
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

  const resolvedAccentHex =
    config.customAccentColor ||
    currentTheme.accentHex ||
    currentTheme.previewColors?.accent ||
    '#B81D24';

  const customThemeCssOverride = (() => {
    const p = currentTheme.previewColors;
    const themeRule = currentTheme.isCustom && p
      ? `
    body.theme-${config.themeId} {
      background-color: ${p.bg};
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", ui-sans-serif, system-ui, sans-serif;
      color: ${p.text};
      --slide-bg: ${p.bg};
      --slide-text: ${p.text};
      --slide-card-bg: ${p.card};
      --accent-color: ${resolvedAccentHex};
    }
    body.theme-${config.themeId} .presentation-stage { background: ${p.bg}; }
    body.theme-${config.themeId} .slide-interior {
      background-color: ${p.bg};
      border-radius: 2px;
      border: 1px solid color-mix(in srgb, ${p.text} 14%, transparent);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.22);
    }
    body.theme-${config.themeId} .cover-title { color: ${p.text}; }
    body.theme-${config.themeId} .church-accent-line { background: ${resolvedAccentHex}; }
    body.theme-${config.themeId} .verse-num,
    body.theme-${config.themeId} .bible-badge,
    body.theme-${config.themeId} .stat-number,
    body.theme-${config.themeId} .list-bullet { color: ${resolvedAccentHex}; }
    `
      : '';

    const accentRule = `
    :root {
      --accent-color: ${resolvedAccentHex};
    }
    ${config.customAccentColor ? `
    body.theme-${config.themeId} .church-accent-line { background: ${config.customAccentColor}; }
    body.theme-${config.themeId} .verse-num,
    body.theme-${config.themeId} .bible-badge,
    body.theme-${config.themeId} .stat-number,
    body.theme-${config.themeId} .list-bullet { color: ${config.customAccentColor}; }
    ` : ''}
    `;

    return `${themeRule}\n${accentRule}`;
  })();

  const safeHtmlTitle = (customTitle || 'Presentation').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeThemeName = (currentTheme.name || config.themeId).replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const robotsMetaTag = config.preventSearchIndexing
    ? `\n  <meta name="robots" content="noindex, nofollow, noarchive, nosnippet">\n  <meta name="googlebot" content="noindex, nofollow">`
    : '';

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">${robotsMetaTag}
  <title>${safeHtmlTitle}</title>
  <!-- 오프라인 제로 지연 시스템 우선 타이포그래피 -->
  <style>
    ${slideStyles}
    ${customThemeCssOverride}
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
      <span class="theme-badge">${safeThemeName}</span>
    </div>
    <div class="control-center">
      <button class="nav-btn" id="prev-btn" title="이전 (◀ / PageUp)">이전</button>
      <button class="nav-btn active-run" id="play-btn" title="자동 슬라이드쇼 시작 (Space)">시작</button>
      <button class="nav-btn" id="next-btn" title="다음 (▶ / PageDown / Space)">다음</button>
    </div>
    <div class="control-right">
      <select class="theme-select" id="theme-select-box">
        ${currentTheme.isCustom ? `<option value="${config.themeId}" selected>${safeThemeName}</option>` : ''}
        <option value="studio-bw" ${config.themeId === 'studio-bw' ? 'selected' : ''}>Black & White</option>
        <option value="studio-spring" ${config.themeId === 'studio-spring' ? 'selected' : ''}>Spring (봄)</option>
        <option value="studio-summer" ${config.themeId === 'studio-summer' ? 'selected' : ''}>Summer (여름)</option>
        <option value="studio-autumn" ${config.themeId === 'studio-autumn' ? 'selected' : ''}>Autumn (가을)</option>
        <option value="studio-winter" ${config.themeId === 'studio-winter' ? 'selected' : ''}>Winter (겨울)</option>
        <option value="sejong-editorial" ${config.themeId === 'sejong-editorial' ? 'selected' : ''}>세종 에디토리얼 화이트</option>
        <option value="calm-monochrome" ${config.themeId === 'calm-monochrome' ? 'selected' : ''}>세종 모노크롬 다크</option>
        <option value="sumi-azure" ${config.themeId === 'sumi-azure' ? 'selected' : ''}>수미 블랙 & 럭셔리 블루</option>
        <option value="deep-mission" ${config.themeId === 'deep-mission' ? 'selected' : ''}>경건한 사역 테마</option>
        <option value="sacred-ivory" ${config.themeId === 'sacred-ivory' ? 'selected' : ''}>클래식 크림 테마</option>
        <option value="cosmic-slate" ${config.themeId === 'cosmic-slate' ? 'selected' : ''}>우주적 슬레이트</option>
        <option value="swiss-light" ${config.themeId === 'swiss-light' ? 'selected' : ''}>스위스 미니멀</option>
        <option value="dark-obsidian" ${config.themeId === 'dark-obsidian' ? 'selected' : ''}>다크 옵시디언 테마</option>
        <option value="modern-business" ${config.themeId === 'modern-business' ? 'selected' : ''}>모던 비즈니스</option>
      </select>
      <button class="nav-btn" id="notes-btn" title="발표자 메모 토글 (N)" style="border-color: rgba(142,197,252,0.35); color: #8EC5FC;">N 발표자 메모</button>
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
