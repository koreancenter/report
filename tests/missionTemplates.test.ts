import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseMarkdownToSlides } from '../src/parser.ts';
import { generateSingleHtmlCode } from '../src/exporter.ts';
import { EDITORIAL_LAYOUTS } from '../src/constants/layouts.ts';
import { PREDEFINED_SLIDE_LAYOUTS, reformatSlideMarkdown } from '../src/data/slideLayouts.ts';
import {
  MISSION_DECK_TEMPLATES,
  MISSION_TEMPLATE_GROUPS,
} from '../src/data/missionDeckTemplates.ts';
import { analyzeSlideContent } from '../src/utils/slideContentAnalyzer.ts';

const MISSION_LAYOUT_IDS = [
  'scripture',
  'prayer',
  'field-report',
  'stewardship',
  'testimony',
  'partnership',
] as const;

describe('mission and ministry layouts & deck templates', () => {
  it('registers all six mission layouts in both EDITORIAL_LAYOUTS and PREDEFINED_SLIDE_LAYOUTS', () => {
    for (const id of MISSION_LAYOUT_IDS) {
      const preset = EDITORIAL_LAYOUTS.find((l) => l.id === id);
      const def = PREDEFINED_SLIDE_LAYOUTS.find((l) => l.id === id);
      assert.ok(preset, `Missing EDITORIAL_LAYOUTS entry for ${id}`);
      assert.ok(def, `Missing PREDEFINED_SLIDE_LAYOUTS entry for ${id}`);
      assert.equal(def.category, 'mission');

      const [parsed] = parseMarkdownToSlides(preset.sample);
      assert.equal(parsed.type, id, `Sample for ${id} should parse to type "${id}"`);
    }
  });

  it('parses Korean layout aliases for mission slides', () => {
    const cases: [string, string][] = [
      ['<!-- layout: 말씀 -->\n# 주제 말씀', 'scripture'],
      ['<!-- layout: 중보기도 -->\n# 기도 제목', 'prayer'],
      ['<!-- layout: 현장보고 -->\n# 현장 보고', 'field-report'],
      ['<!-- layout: 재정 -->\n# 재정 결산', 'stewardship'],
      ['<!-- layout: 간증 -->\n# 간증', 'testimony'],
      ['<!-- layout: 동역 -->\n# 동역 안내', 'partnership'],
    ];

    for (const [md, expected] of cases) {
      const [slide] = parseMarkdownToSlides(md);
      assert.equal(slide.type, expected);
    }
  });

  it('preserves mission layouts in analyzeSlideContent and reformats losslessly', () => {
    for (const id of MISSION_LAYOUT_IDS) {
      const preset = EDITORIAL_LAYOUTS.find((l) => l.id === id)!;
      const [slide] = parseMarkdownToSlides(preset.sample);
      const analysis = analyzeSlideContent(slide, 1, 5);
      assert.equal(analysis.recommendedLayout, id);
      assert.equal(analysis.shouldRecommendSwitch, false);

      const reformatted = reformatSlideMarkdown(slide, id);
      const [roundTripped] = parseMarkdownToSlides(reformatted);
      assert.equal(roundTripped.type, id);
      assert.equal(roundTripped.title, slide.title);
    }
  });

  it('validates all ten complete mission deck templates parse accurately and use local images', () => {
    assert.equal(MISSION_DECK_TEMPLATES.length, 10);

    const validGroupIds = new Set(
      MISSION_TEMPLATE_GROUPS.filter((g) => g.id !== 'all').map((g) => g.id)
    );
    const seenIds = new Set<string>();
    const imagePattern = /!\[[^\]]*]\((\/assets\/mission\/[^)]+)\)/g;

    for (const tpl of MISSION_DECK_TEMPLATES) {
      assert.ok(!seenIds.has(tpl.id), `Duplicate template id: ${tpl.id}`);
      seenIds.add(tpl.id);
      assert.ok(
        validGroupIds.has(tpl.categoryGroup),
        `Invalid categoryGroup "${tpl.categoryGroup}" in ${tpl.id}`
      );
      assert.ok(
        tpl.featuredLayouts.length > 0,
        `Template ${tpl.id} should list featuredLayouts`
      );

      const slides = parseMarkdownToSlides(tpl.markdown);
      assert.equal(
        slides.length,
        tpl.slideCount,
        `Template ${tpl.id} slideCount mismatch (got ${slides.length})`
      );
      assert.ok(
        !tpl.markdown.includes('images.unsplash.com'),
        `Template ${tpl.id} should not rely on external Unsplash URLs`
      );

      const imageMatches = [...tpl.markdown.matchAll(imagePattern)];
      for (const match of imageMatches) {
        const assetPath = path.join(process.cwd(), 'public', match[1]);
        assert.ok(
          fs.existsSync(assetPath),
          `Missing local asset "${match[1]}" referenced in template ${tpl.id}`
        );
      }

      const html = generateSingleHtmlCode(
        slides,
        {
          themeId: 'sejong-editorial',
          transition: 'fade',
          includeNavigation: true,
          slideIndicator: true,
        },
        tpl.title
      );
      assert.ok(html.includes(tpl.title));
      for (const slide of slides) {
        assert.ok(html.includes(slide.title), `Export missing slide title "${slide.title}" in ${tpl.id}`);
      }
    }
  });
});
