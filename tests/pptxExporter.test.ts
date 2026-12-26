import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { parseMarkdownToSlides } from '../src/parser.ts';
import { SLIDE_THEMES } from '../src/exporter.ts';
import { MISSION_DECK_TEMPLATES } from '../src/data/missionDeckTemplates.ts';
import { buildPptxFromSlides, normalizeHexColor } from '../src/utils/pptxExporter.ts';

describe('editable PowerPoint (.pptx) exporter', () => {
  it('normalizes 3-digit hex, 6-digit hex, rgb strings, and fallbacks', () => {
    assert.equal(normalizeHexColor('#abc', '000000'), 'AABBCC');
    assert.equal(normalizeHexColor('1f2937', '000000'), '1F2937');
    assert.equal(normalizeHexColor('rgb(184, 29, 36)', '000000'), 'B81D24');
    assert.equal(normalizeHexColor('rgba(16, 185, 129, 0.5)', '000000'), '10B981');
    assert.equal(normalizeHexColor(undefined, '#faf8f4'), 'FAF8F4');
  });

  it('builds a valid editable OpenXML .pptx package with slides, tables, and embedded images', async () => {
    const annual = MISSION_DECK_TEMPLATES.find((t) => t.id === 'annual-mission-report')!;
    const slides = parseMarkdownToSlides(annual.markdown);
    slides[0].speakerNotes = '개회사 및 감사 인사 전달';

    const theme = SLIDE_THEMES['sejong-editorial'] || Object.values(SLIDE_THEMES)[0];
    const pptx = await buildPptxFromSlides(slides, theme, {
      title: annual.title,
      slideFontScale: 1,
      imageResolver: async (url) => {
        if (!url.startsWith('/assets/mission/')) return null;
        const diskPath = path.join(process.cwd(), 'public', url);
        if (!fs.existsSync(diskPath)) return null;
        const buf = fs.readFileSync(diskPath);
        return `data:image/jpeg;base64,${buf.toString('base64')}`;
      },
    });

    const buffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    assert.ok(buffer.byteLength > 20_000, 'Generated PPTX should be non-empty');

    const zip = await JSZip.loadAsync(buffer);
    const slideFiles = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
    assert.equal(slideFiles.length, slides.length, 'PPTX slide XML count should match parsed slides');

    const mediaFiles = Object.keys(zip.files).filter((f) => f.startsWith('ppt/media/'));
    assert.ok(mediaFiles.length >= 2, 'Local mission photos should be embedded in PPTX media/');

    // Verify native editable table XML exists for stewardship slide
    const combinedSlidesXml = (
      await Promise.all(slideFiles.map((f) => zip.file(f)!.async('string')))
    ).join('\n');
    assert.ok(combinedSlidesXml.includes('<a:tbl>'), 'Stewardship slide should export as native PPTX table');
    assert.ok(combinedSlidesXml.includes('2026 연간 선교 보고서'), 'Editable cover title missing');
    assert.ok(combinedSlidesXml.includes('마태복음'), 'Scripture text missing');

    // Verify speaker notes exported
    const noteFiles = Object.keys(zip.files).filter((f) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(f));
    assert.ok(noteFiles.length >= 1, 'Speaker notes should be included in PPTX');
    const noteXml = await zip.file(noteFiles[0])!.async('string');
    assert.ok(noteXml.includes('개회사 및 감사 인사 전달'));
  });
});
