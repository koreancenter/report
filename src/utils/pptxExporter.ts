import PptxGenJS from 'pptxgenjs';
import { SlideData, SlideTheme } from '../types';

export interface PptxExportOptions {
  title?: string;
  accentHexOverride?: string;
  slideFontScale?: number;
  onProgress?: (message: string) => void;
  imageResolver?: (url: string) => Promise<string | null>;
}

const SLIDE_W = 13.333; // 16:9 widescreen inches
const SLIDE_H = 7.5;
const MARGIN_X = 0.72;
const MARGIN_Y = 0.56;
const CONTENT_W = SLIDE_W - MARGIN_X * 2;

const DARK_BG_CLASS_HINTS = ['bg-[#0', 'bg-[#1', 'bg-[#2', 'bg-slate-9', 'bg-zinc-9', 'bg-neutral-9', 'bg-stone-9', 'bg-black'];

export function normalizeHexColor(color: string | undefined, fallback: string): string {
  if (!color) return fallback.replace('#', '').toUpperCase();
  const trimmed = color.trim();
  const hexMatch = trimmed.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hexMatch) {
    const raw = hexMatch[1];
    if (raw.length === 3) {
      return raw
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase();
    }
    return raw.toUpperCase();
  }
  const rgbMatch = trimmed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgbMatch) {
    const r = Math.min(255, Number(rgbMatch[1])).toString(16).padStart(2, '0');
    const g = Math.min(255, Number(rgbMatch[2])).toString(16).padStart(2, '0');
    const b = Math.min(255, Number(rgbMatch[3])).toString(16).padStart(2, '0');
    return `${r}${g}${b}`.toUpperCase();
  }
  return fallback.replace('#', '').toUpperCase();
}

function hexLuminance(hex6: string): number {
  const clean = normalizeHexColor(hex6, 'FFFFFF');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function blendHex(hexA: string, hexB: string, ratio: number): string {
  const a = normalizeHexColor(hexA, 'FFFFFF');
  const b = normalizeHexColor(hexB, '000000');
  const t = Math.max(0, Math.min(1, ratio));
  const mix = (start: number) =>
    Math.round(parseInt(a.slice(start, start + 2), 16) * (1 - t) + parseInt(b.slice(start, start + 2), 16) * t)
      .toString(16)
      .padStart(2, '0');
  return `${mix(0)}${mix(2)}${mix(4)}`.toUpperCase();
}

function stripInlineMarkdown(text: string): string {
  return (text || '')
    .replace(/!\[[^\]]*]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/^>\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitColonItem(item: string): { head: string; body: string } {
  const clean = stripInlineMarkdown(item);
  const sepIdx = clean.indexOf(' : ');
  if (sepIdx > 0) {
    return {
      head: clean.slice(0, sepIdx).trim(),
      body: clean.slice(sepIdx + 3).trim(),
    };
  }
  const simpleIdx = clean.indexOf(':');
  if (simpleIdx > 0 && simpleIdx < 32 && !clean.slice(0, simpleIdx).includes('http')) {
    return {
      head: clean.slice(0, simpleIdx).trim(),
      body: clean.slice(simpleIdx + 1).trim(),
    };
  }
  return { head: '', body: clean };
}

function resolveThemePalette(theme: SlideTheme, accentHexOverride?: string) {
  const isDarkHint = DARK_BG_CLASS_HINTS.some((hint) => (theme.bg || '').includes(hint));
  const bg = normalizeHexColor(theme.previewColors?.bg, isDarkHint ? '111318' : 'FAF8F4');
  const isDark = hexLuminance(bg) < 0.35;
  const text = normalizeHexColor(theme.previewColors?.text, isDark ? 'F5F2EC' : '161618');
  const accent = normalizeHexColor(
    accentHexOverride || theme.accentHex || theme.previewColors?.accent,
    isDark ? 'D4A373' : 'B81D24'
  );
  const muted = blendHex(text, bg, isDark ? 0.35 : 0.42);
  const surface = normalizeHexColor(
    theme.previewColors?.card,
    blendHex(bg, text, isDark ? 0.08 : 0.04)
  );
  const rule = blendHex(bg, text, isDark ? 0.18 : 0.14);
  return { bg, text, accent, muted, surface, rule, isDark };
}

function pickPptFont(theme: SlideTheme): string {
  const raw = (theme.fontFamily || '').toLowerCase();
  if (raw.includes('myeongjo') || raw.includes('batang') || raw.includes('serif') || raw.includes('playfair')) {
    return 'Batang';
  }
  return 'Malgun Gothic';
}

export async function defaultBrowserImageResolver(url: string): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:image/')) return url;
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;

  try {
    const resolvedUrl = url.startsWith('/') ? `${window.location.origin}${url}` : url;
    const response = await fetch(resolvedUrl);
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) return null;

    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(typeof reader.result === 'string' ? reader.result : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function addSlideHeader(
  pptSlide: PptxGenJS.Slide,
  slide: SlideData,
  palette: ReturnType<typeof resolveThemePalette>,
  fontFace: string,
  fontScale: number,
  kicker?: string
) {
  let cursorY = MARGIN_Y;
  if (kicker) {
    pptSlide.addText(kicker.toUpperCase(), {
      x: MARGIN_X,
      y: cursorY,
      w: CONTENT_W,
      h: 0.28,
      fontFace,
      fontSize: Math.round(10 * fontScale),
      bold: true,
      color: palette.accent,
      charSpacing: 1.5,
      margin: 0,
    });
    cursorY += 0.28;
  }

  pptSlide.addText(stripInlineMarkdown(slide.title) || '제목 없는 슬라이드', {
    x: MARGIN_X,
    y: cursorY,
    w: CONTENT_W,
    h: 0.72,
    fontFace,
    fontSize: Math.round(28 * fontScale),
    bold: true,
    color: palette.text,
    valign: 'middle',
    margin: 0,
  });
  cursorY += 0.68;

  if (slide.subtitle) {
    pptSlide.addText(stripInlineMarkdown(slide.subtitle), {
      x: MARGIN_X,
      y: cursorY,
      w: CONTENT_W,
      h: 0.36,
      fontFace,
      fontSize: Math.round(14 * fontScale),
      color: palette.muted,
      margin: 0,
    });
    cursorY += 0.42;
  }

  // Hairline rule under header
  pptSlide.addShape('line', {
    x: MARGIN_X,
    y: cursorY,
    w: CONTENT_W,
    h: 0,
    line: { color: palette.rule, width: 0.75 },
  });

  return cursorY + 0.28;
}

function addBulletList(
  pptSlide: PptxGenJS.Slide,
  items: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  palette: ReturnType<typeof resolveThemePalette>,
  fontFace: string,
  fontSize: number
) {
  if (items.length === 0) return;
  const paragraphs: PptxGenJS.TextProps[] = items.map((raw, idx) => {
    const { head, body } = splitColonItem(raw);
    const suffix = idx < items.length - 1 ? '' : '';
    if (head) {
      return {
        text: `${head}  —  ${body}${suffix}`,
        options: {
          bullet: { code: '2022', color: palette.accent },
          paraSpaceAfter: 10,
          breakLine: idx < items.length - 1,
          color: palette.text,
          fontFace,
          fontSize,
        },
      };
    }
    return {
      text: body,
      options: {
        bullet: { code: '2022', color: palette.accent },
        paraSpaceAfter: 10,
        breakLine: idx < items.length - 1,
        color: palette.text,
        fontFace,
        fontSize,
      },
    };
  });

  pptSlide.addText(paragraphs, {
    x,
    y,
    w,
    h,
    valign: 'top',
    lineSpacingMultiple: 1.25,
    margin: 0,
  });
}

function addImageFrame(
  pptSlide: PptxGenJS.Slide,
  dataUrl: string,
  x: number,
  y: number,
  w: number,
  h: number,
  caption?: string,
  palette?: ReturnType<typeof resolveThemePalette>,
  fontFace?: string
) {
  pptSlide.addImage({
    data: dataUrl,
    x,
    y,
    w,
    h,
    sizing: { type: 'cover', w, h },
  });
  if (caption && palette && fontFace) {
    pptSlide.addText(stripInlineMarkdown(caption), {
      x,
      y: y + h + 0.06,
      w,
      h: 0.24,
      fontFace,
      fontSize: 9.5,
      color: palette.muted,
      margin: 0,
    });
  }
}

function extractSectionsFromBlocks(slide: SlideData): { heading: string; items: string[] }[] {
  const blocks = slide.bodyBlocks || [];
  const sections: { heading: string; items: string[] }[] = [];
  let current: { heading: string; items: string[] } | null = null;

  for (const block of blocks) {
    if (block.kind === 'heading') {
      current = { heading: stripInlineMarkdown(block.text), items: [] };
      sections.push(current);
    } else if (block.kind === 'item' || block.kind === 'text') {
      const txt = stripInlineMarkdown(block.text);
      if (!txt) continue;
      if (!current) {
        current = { heading: '', items: [] };
        sections.push(current);
      }
      current.items.push(txt);
    }
  }
  return sections.filter((s) => s.heading || s.items.length > 0);
}

export async function buildPptxFromSlides(
  slides: SlideData[],
  theme: SlideTheme,
  options: PptxExportOptions = {}
): Promise<PptxGenJS> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = options.title || slides[0]?.title || 'Report M Presentation';
  pptx.author = 'Report M';
  pptx.subject = options.title || 'Mission & Ministry Report';

  const palette = resolveThemePalette(theme, options.accentHexOverride);
  const fontFace = pickPptFont(theme);
  const scale = Math.max(0.8, Math.min(1.25, options.slideFontScale ?? 1));
  const resolver = options.imageResolver ?? defaultBrowserImageResolver;

  // Pre-resolve unique image URLs cleanly
  const uniqueUrls = new Set<string>();
  for (const slide of slides) {
    for (const img of slide.images || []) {
      if (img.url) uniqueUrls.add(img.url);
    }
  }
  const resolvedImages = new Map<string, string>();
  const urlList = Array.from(uniqueUrls);
  for (let i = 0; i < urlList.length; i++) {
    const u = urlList[i];
    const dataUrl = await resolver(u);
    if (dataUrl) resolvedImages.set(u, dataUrl);
  }

  for (let idx = 0; idx < slides.length; idx++) {
    const slide = slides[idx];
    options.onProgress?.(`PowerPoint 슬라이드 구성 중... (${idx + 1}/${slides.length})`);

    const pptSlide = pptx.addSlide();
    pptSlide.background = { color: palette.bg };

    const imgs = (slide.images || [])
      .map((img) => ({ img, data: resolvedImages.get(img.url) }))
      .filter((entry): entry is { img: NonNullable<SlideData['images']>[number]; data: string } => Boolean(entry.data));

    const firstImg = imgs[0];
    const quoteLines = slide.content.filter((line) => line.trim().startsWith('>'));
    const bodyLines = slide.content
      .filter((line) => !line.trim().startsWith('>'))
      .map(stripInlineMarkdown)
      .filter(Boolean);

    // 1. Cover slide
    if (slide.type === 'cover') {
      if (firstImg) {
        pptSlide.addImage({
          data: firstImg.data,
          x: 0,
          y: 0,
          w: SLIDE_W,
          h: SLIDE_H,
          sizing: { type: 'cover', w: SLIDE_W, h: SLIDE_H },
        });
        pptSlide.addShape('rect', {
          x: 0,
          y: 0,
          w: SLIDE_W,
          h: SLIDE_H,
          fill: { color: '0D0E12', transparency: 46 },
          line: { type: 'none' },
        });
      }

      const coverTextColor = firstImg ? 'FFFFFF' : palette.text;
      const coverMutedColor = firstImg ? 'E2DDD5' : palette.muted;
      const align = slide.align === 'left' ? 'left' : 'center';

      pptSlide.addShape('rect', {
        x: align === 'left' ? MARGIN_X : SLIDE_W / 2 - 0.45,
        y: 2.25,
        w: 0.9,
        h: 0.05,
        fill: { color: palette.accent },
        line: { type: 'none' },
      });

      pptSlide.addText(stripInlineMarkdown(slide.title) || '제목 없는 표지', {
        x: MARGIN_X,
        y: 2.5,
        w: CONTENT_W,
        h: 1.4,
        fontFace,
        fontSize: Math.round(44 * scale),
        bold: true,
        color: coverTextColor,
        align,
        valign: 'middle',
        margin: 0,
      });

      if (slide.subtitle) {
        pptSlide.addText(stripInlineMarkdown(slide.subtitle), {
          x: MARGIN_X,
          y: 4.0,
          w: CONTENT_W,
          h: 0.72,
          fontFace,
          fontSize: Math.round(19 * scale),
          color: coverMutedColor,
          align,
          valign: 'top',
          margin: 0,
        });
      }

      if (slide.items.length > 0) {
        pptSlide.addText(
          slide.items.map(stripInlineMarkdown).join('   ·   '),
          {
            x: MARGIN_X,
            y: 6.15,
            w: CONTENT_W,
            h: 0.45,
            fontFace,
            fontSize: Math.round(12.5 * scale),
            color: coverMutedColor,
            align,
            margin: 0,
          }
        );
      }
    }
    // 2. Scripture / Quote
    else if (slide.type === 'scripture' || slide.type === 'quote') {
      const kicker = slide.type === 'scripture' ? 'SCRIPTURE' : 'QUOTE';
      pptSlide.addText(kicker, {
        x: MARGIN_X,
        y: 1.05,
        w: CONTENT_W,
        h: 0.3,
        fontFace,
        fontSize: Math.round(10.5 * scale),
        bold: true,
        color: palette.accent,
        align: 'center',
        charSpacing: 2.4,
        margin: 0,
      });

      const primaryQuote =
        quoteLines.length > 0
          ? stripInlineMarkdown(quoteLines.join(' '))
          : bodyLines[0] || stripInlineMarkdown(slide.title);

      const attribution =
        bodyLines.find((l) => l.startsWith('—') || l.startsWith('- ')) ||
        stripInlineMarkdown(slide.subtitle || '');

      pptSlide.addText(`“${primaryQuote.replace(/^[“"]|[”"]$/g, '')}”`, {
        x: 1.3,
        y: 1.65,
        w: SLIDE_W - 2.6,
        h: slide.items.length > 0 ? 2.4 : 3.2,
        fontFace,
        fontSize: Math.round((slide.type === 'scripture' ? 25 : 27) * scale),
        italic: false,
        color: palette.text,
        align: 'center',
        valign: 'middle',
        lineSpacingMultiple: 1.45,
        margin: 0,
      });

      if (attribution) {
        pptSlide.addText(attribution, {
          x: 1.3,
          y: slide.items.length > 0 ? 4.2 : 5.05,
          w: SLIDE_W - 2.6,
          h: 0.4,
          fontFace,
          fontSize: Math.round(14 * scale),
          bold: true,
          color: palette.accent,
          align: 'center',
          margin: 0,
        });
      }

      if (slide.items.length > 0) {
        pptSlide.addShape('line', {
          x: MARGIN_X,
          y: 4.9,
          w: CONTENT_W,
          h: 0,
          line: { color: palette.rule, width: 0.75 },
        });
        const colW = CONTENT_W / Math.min(slide.items.length, 3);
        slide.items.slice(0, 3).forEach((item, i) => {
          const { head, body } = splitColonItem(item);
          pptSlide.addText(
            head ? `${head}\n${body}` : body,
            {
              x: MARGIN_X + i * colW + 0.12,
              y: 5.15,
              w: colW - 0.24,
              h: 1.4,
              fontFace,
              fontSize: Math.round(12.5 * scale),
              color: palette.text,
              align: 'center',
              valign: 'top',
              lineSpacingMultiple: 1.3,
              margin: 0,
            }
          );
        });
      }
    }
    // 3. Stats grid
    else if (slide.type === 'stats') {
      const startY = addSlideHeader(pptSlide, slide, palette, fontFace, scale, 'KEY METRICS');
      const items = slide.items.slice(0, 6);
      const cols = items.length <= 2 ? Math.max(1, items.length) : items.length === 3 ? 3 : 2;
      const rows = Math.max(1, Math.ceil(items.length / cols));
      const gap = 0.28;
      const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
      const cardH = Math.min(2.1, (SLIDE_H - startY - 0.75 - gap * (rows - 1)) / rows);

      items.forEach((raw, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = MARGIN_X + col * (cardW + gap);
        const cy = startY + 0.15 + row * (cardH + gap);
        const { head, body } = splitColonItem(raw);

        pptSlide.addShape('rect', {
          x: cx,
          y: cy,
          w: cardW,
          h: cardH,
          fill: { color: palette.surface },
          line: { color: palette.rule, width: 0.75 },
        });
        pptSlide.addText(head || String(i + 1).padStart(2, '0'), {
          x: cx + 0.3,
          y: cy + 0.28,
          w: cardW - 0.6,
          h: 0.78,
          fontFace,
          fontSize: Math.round(32 * scale),
          bold: true,
          color: palette.accent,
          margin: 0,
        });
        pptSlide.addText(body, {
          x: cx + 0.3,
          y: cy + 1.08,
          w: cardW - 0.6,
          h: cardH - 1.3,
          fontFace,
          fontSize: Math.round(13.5 * scale),
          color: palette.text,
          valign: 'top',
          lineSpacingMultiple: 1.25,
          margin: 0,
        });
      });
    }
    // 4. Stewardship (Native editable table + breakdown items)
    else if (slide.type === 'stewardship') {
      const startY = addSlideHeader(pptSlide, slide, palette, fontFace, scale, 'STEWARDSHIP & FINANCE');
      const hasTable = slide.table && slide.table.headers.length > 0;
      const items = slide.items;

      if (items.length > 0) {
        addBulletList(
          pptSlide,
          items,
          MARGIN_X,
          startY + 0.05,
          hasTable ? 4.4 : CONTENT_W,
          SLIDE_H - startY - 0.8,
          palette,
          fontFace,
          Math.round(13.5 * scale)
        );
      }

      if (hasTable && slide.table) {
        const tx = items.length > 0 ? MARGIN_X + 4.75 : MARGIN_X;
        const tw = items.length > 0 ? CONTENT_W - 4.75 : CONTENT_W;
        const tableRows: PptxGenJS.TableRow[] = [
          slide.table.headers.map((h) => ({
            text: stripInlineMarkdown(h),
            options: {
              bold: true,
              color: palette.isDark ? 'FFFFFF' : 'FFFFFF',
              fill: { color: palette.accent },
              fontFace,
              fontSize: Math.round(12 * scale),
              align: 'left' as const,
            },
          })),
          ...slide.table.rows.map((row, rIdx) =>
            row.map((cell) => ({
              text: stripInlineMarkdown(cell),
              options: {
                color: palette.text,
                fill: { color: rIdx % 2 === 0 ? palette.surface : palette.bg },
                fontFace,
                fontSize: Math.round(12 * scale),
              },
            }))
          ),
        ];

        pptSlide.addTable(tableRows, {
          x: tx,
          y: startY + 0.05,
          w: tw,
          border: { pt: 0.5, color: palette.rule },
          margin: 8,
          rowH: 0.52,
        });
      }
    }
    // 5. Two-column / Partnership / Matrix
    else if (slide.type === 'two-column' || slide.type === 'partnership' || slide.type === 'matrix') {
      const kicker =
        slide.type === 'partnership'
          ? 'PARTNERSHIP & CONTACT'
          : slide.type === 'matrix'
          ? 'PRIORITY MATRIX'
          : undefined;
      const startY = addSlideHeader(pptSlide, slide, palette, fontFace, scale, kicker);
      const sections = extractSectionsFromBlocks(slide);

      if (slide.type === 'matrix' && slide.items.length >= 2) {
        const items = slide.items.slice(0, 4);
        const gap = 0.24;
        const cw = (CONTENT_W - gap) / 2;
        const ch = (SLIDE_H - startY - 0.8 - gap) / 2;
        items.forEach((raw, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const { head, body } = splitColonItem(raw);
          const cx = MARGIN_X + col * (cw + gap);
          const cy = startY + 0.08 + row * (ch + gap);
          pptSlide.addShape('rect', {
            x: cx,
            y: cy,
            w: cw,
            h: ch,
            fill: { color: palette.surface },
            line: { color: palette.rule, width: 0.75 },
          });
          pptSlide.addText(head || `Q${i + 1}`, {
            x: cx + 0.28,
            y: cy + 0.22,
            w: cw - 0.56,
            h: 0.36,
            fontFace,
            fontSize: Math.round(13 * scale),
            bold: true,
            color: palette.accent,
            margin: 0,
          });
          pptSlide.addText(body, {
            x: cx + 0.28,
            y: cy + 0.64,
            w: cw - 0.56,
            h: ch - 0.82,
            fontFace,
            fontSize: Math.round(14 * scale),
            color: palette.text,
            valign: 'top',
            lineSpacingMultiple: 1.28,
            margin: 0,
          });
        });
      } else if (sections.length > 0) {
        const colCount = Math.min(3, Math.max(1, sections.length));
        const gap = 0.36;
        const cw = (CONTENT_W - gap * (colCount - 1)) / colCount;
        sections.slice(0, 3).forEach((sec, i) => {
          const cx = MARGIN_X + i * (cw + gap);
          if (sec.heading) {
            pptSlide.addText(sec.heading, {
              x: cx,
              y: startY + 0.08,
              w: cw,
              h: 0.42,
              fontFace,
              fontSize: Math.round(16 * scale),
              bold: true,
              color: palette.accent,
              margin: 0,
            });
            pptSlide.addShape('line', {
              x: cx,
              y: startY + 0.54,
              w: cw,
              h: 0,
              line: { color: palette.rule, width: 0.75 },
            });
          }
          addBulletList(
            pptSlide,
            sec.items,
            cx,
            startY + (sec.heading ? 0.7 : 0.1),
            cw,
            SLIDE_H - startY - 1.35,
            palette,
            fontFace,
            Math.round(13.5 * scale)
          );
        });
      } else {
        addBulletList(
          pptSlide,
          slide.items,
          MARGIN_X,
          startY + 0.12,
          CONTENT_W,
          SLIDE_H - startY - 0.9,
          palette,
          fontFace,
          Math.round(14.5 * scale)
        );
      }
    }
    // 6. Timeline / Process horizontal steps
    else if (slide.type === 'timeline' || slide.type === 'process') {
      const kicker = slide.type === 'timeline' ? 'ROADMAP & TIMELINE' : 'PROCESS';
      const startY = addSlideHeader(pptSlide, slide, palette, fontFace, scale, kicker);
      const steps = slide.items.slice(0, 5);
      const count = Math.max(1, steps.length);
      const gap = 0.28;
      const cw = (CONTENT_W - gap * (count - 1)) / count;
      const midY = startY + 0.9;

      pptSlide.addShape('line', {
        x: MARGIN_X,
        y: midY,
        w: CONTENT_W,
        h: 0,
        line: { color: palette.rule, width: 1.2 },
      });

      steps.forEach((raw, i) => {
        const { head, body } = splitColonItem(raw);
        const cx = MARGIN_X + i * (cw + gap);
        pptSlide.addShape('ellipse', {
          x: cx + 0.04,
          y: midY - 0.1,
          w: 0.2,
          h: 0.2,
          fill: { color: palette.accent },
          line: { type: 'none' },
        });
        pptSlide.addText(head || String(i + 1).padStart(2, '0'), {
          x: cx,
          y: midY + 0.28,
          w: cw,
          h: 0.42,
          fontFace,
          fontSize: Math.round(16 * scale),
          bold: true,
          color: palette.accent,
          margin: 0,
        });
        pptSlide.addText(body, {
          x: cx,
          y: midY + 0.78,
          w: cw,
          h: 2.2,
          fontFace,
          fontSize: Math.round(13.5 * scale),
          color: palette.text,
          valign: 'top',
          lineSpacingMultiple: 1.32,
          margin: 0,
        });
      });
    }
    // 7. Gallery / Lookbook (multiple photos)
    else if (slide.type === 'gallery' || slide.type === 'lookbook') {
      const startY = addSlideHeader(
        pptSlide,
        slide,
        palette,
        fontFace,
        scale,
        slide.type === 'lookbook' ? 'HIGHLIGHTS' : 'PHOTO ARCHIVE'
      );
      const displayImgs = imgs.slice(0, 3);
      if (displayImgs.length > 0) {
        const gap = 0.26;
        const iw = (CONTENT_W - gap * (displayImgs.length - 1)) / displayImgs.length;
        const ih = slide.items.length > 0 ? 3.2 : 4.2;
        displayImgs.forEach((entry, i) => {
          const ix = MARGIN_X + i * (iw + gap);
          addImageFrame(
            pptSlide,
            entry.data,
            ix,
            startY + 0.1,
            iw,
            ih,
            entry.img.caption || entry.img.alt,
            palette,
            fontFace
          );
        });
        if (slide.items.length > 0) {
          addBulletList(
            pptSlide,
            slide.items.slice(0, 4),
            MARGIN_X,
            startY + ih + 0.56,
            CONTENT_W,
            SLIDE_H - (startY + ih + 0.9),
            palette,
            fontFace,
            Math.round(12.5 * scale)
          );
        }
      } else {
        addBulletList(
          pptSlide,
          slide.items,
          MARGIN_X,
          startY + 0.12,
          CONTENT_W,
          SLIDE_H - startY - 0.85,
          palette,
          fontFace,
          Math.round(14.5 * scale)
        );
      }
    }
    // 8. Field Report / Testimony / Visual Split / Split / Prayer / Content Focus / List / Fallback
    else {
      const kickerMap: Partial<Record<SlideData['type'], string>> = {
        'field-report': 'FIELD REPORT',
        testimony: 'TESTIMONY',
        prayer: 'PRAYER REQUESTS',
      };
      const startY = addSlideHeader(pptSlide, slide, palette, fontFace, scale, kickerMap[slide.type]);

      if (firstImg) {
        const imgW = slide.type === 'testimony' ? 4.25 : 5.4;
        const imgH = SLIDE_H - startY - 0.9;
        addImageFrame(
          pptSlide,
          firstImg.data,
          MARGIN_X,
          startY + 0.1,
          imgW,
          Math.min(4.4, imgH),
          firstImg.img.caption || firstImg.img.alt,
          palette,
          fontFace
        );

        const textX = MARGIN_X + imgW + 0.48;
        const textW = CONTENT_W - imgW - 0.48;
        let ty = startY + 0.1;

        if (quoteLines.length > 0) {
          pptSlide.addText(`“${stripInlineMarkdown(quoteLines.join(' ')).replace(/^[“"]|[”"]$/g, '')}”`, {
            x: textX,
            y: ty,
            w: textW,
            h: 1.35,
            fontFace,
            fontSize: Math.round(16.5 * scale),
            bold: true,
            color: palette.accent,
            valign: 'top',
            lineSpacingMultiple: 1.35,
            margin: 0,
          });
          ty += 1.5;
        }

        if (bodyLines.length > 0) {
          pptSlide.addText(bodyLines.join('\n\n'), {
            x: textX,
            y: ty,
            w: textW,
            h: slide.items.length > 0 ? 1.55 : 3.2,
            fontFace,
            fontSize: Math.round(13.5 * scale),
            color: palette.text,
            valign: 'top',
            lineSpacingMultiple: 1.35,
            margin: 0,
          });
          ty += slide.items.length > 0 ? 1.65 : 0;
        }

        if (slide.items.length > 0) {
          addBulletList(
            pptSlide,
            slide.items,
            textX,
            ty,
            textW,
            SLIDE_H - ty - 0.7,
            palette,
            fontFace,
            Math.round(13.5 * scale)
          );
        }
      } else {
        let ty = startY + 0.1;
        if (quoteLines.length > 0) {
          pptSlide.addText(`“${stripInlineMarkdown(quoteLines.join(' ')).replace(/^[“"]|[”"]$/g, '')}”`, {
            x: MARGIN_X,
            y: ty,
            w: CONTENT_W,
            h: 1.05,
            fontFace,
            fontSize: Math.round(17 * scale),
            bold: true,
            color: palette.accent,
            lineSpacingMultiple: 1.35,
            margin: 0,
          });
          ty += 1.2;
        }

        if (bodyLines.length > 0) {
          pptSlide.addText(bodyLines.join('\n\n'), {
            x: MARGIN_X,
            y: ty,
            w: CONTENT_W,
            h: slide.items.length > 0 ? 1.45 : 3.6,
            fontFace,
            fontSize: Math.round(15 * scale),
            color: palette.text,
            valign: 'top',
            lineSpacingMultiple: 1.4,
            margin: 0,
          });
          ty += slide.items.length > 0 ? 1.6 : 0;
        }

        if (slide.items.length > 0) {
          addBulletList(
            pptSlide,
            slide.items,
            MARGIN_X,
            ty,
            CONTENT_W,
            SLIDE_H - ty - 0.7,
            palette,
            fontFace,
            Math.round(15 * scale)
          );
        }
      }
    }

    // Minimal slide footer number (except cover)
    if (slide.type !== 'cover') {
      pptSlide.addText(
        `${String(idx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`,
        {
          x: SLIDE_W - MARGIN_X - 1.5,
          y: SLIDE_H - 0.44,
          w: 1.5,
          h: 0.25,
          fontFace,
          fontSize: 9.5,
          color: palette.muted,
          align: 'right',
          margin: 0,
        }
      );
    }

    // Editable Speaker Notes
    if (slide.speakerNotes && slide.speakerNotes.trim()) {
      pptSlide.addNotes(stripInlineMarkdown(slide.speakerNotes));
    }
  }

  return pptx;
}

export async function exportSlidesToPptx(
  slides: SlideData[],
  theme: SlideTheme,
  options: PptxExportOptions = {}
): Promise<string> {
  const pptx = await buildPptxFromSlides(slides, theme, options);
  const baseName = (options.title || slides[0]?.title || 'Report_M_Presentation')
    .replace(/[\s/:*?"<>|]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60) || 'Report_M_Presentation';
  const fileName = `${baseName}.pptx`;

  options.onProgress?.('PPTX 파일 다운로드 중...');
  await pptx.writeFile({ fileName });
  return fileName;
}
