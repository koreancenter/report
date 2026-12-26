import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTextScalesFromBlock,
  updateTextScaleInSlide,
} from '../src/utils/slideUtils.ts';
import { optimizeSlideForMissionImage } from '../src/utils/missionLayoutOptimizer.ts';
import { parseMarkdownToSlides } from '../src/parser.ts';
import { generateSingleHtmlCode } from '../src/exporter.ts';

describe('layout optimization, gallery promotion, and text scaling', () => {
  it('parses and updates text-scales directives with clamping and reset cleanup', () => {
    const baseMd = '<!-- layout: two-column -->\n# 감사와 동역 안내\n\n### 후원 및 사역 연락처\n- 정기 후원 계좌';
    assert.deepEqual(parseTextScalesFromBlock(baseMd), {});

    const scaled = updateTextScaleInSlide(baseMd, 0, 'title', 1.3);
    assert.deepEqual(parseTextScalesFromBlock(scaled), { title: 1.3 });

    const clampedHigh = updateTextScaleInSlide(scaled, 0, 'item:0', 5);
    const parsedClampedHigh = parseTextScalesFromBlock(clampedHigh);
    assert.equal(parsedClampedHigh['item:0'], 2.2);

    const clampedLow = updateTextScaleInSlide(clampedHigh, 0, 'subtitle', 0.1);
    const parsedClampedLow = parseTextScalesFromBlock(clampedLow);
    assert.equal(parsedClampedLow['subtitle'], 0.6);

    const resetToOne = updateTextScaleInSlide(clampedLow, 0, 'title', 1.0);
    assert.equal(parseTextScalesFromBlock(resetToOne)['title'], undefined);

    const removedAll = updateTextScaleInSlide(
      updateTextScaleInSlide(resetToOne, 0, 'item:0', null),
      0,
      'subtitle',
      null
    );
    assert.ok(!removedAll.includes('text-scales:'));
  });

  it('promotes slides with an existing image to gallery instead of lookbook when adding a second image', () => {
    const md = [
      '<!-- layout: split -->',
      '# 메콩강 비전센터 및 예배당 건축',
      '![예배당 건축](https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1600&q=80)',
      '- 원주민 성도들의 자발적인 봉사와 기도로 기초 완성',
    ].join('\n');

    const [slide] = parseMarkdownToSlides(md);
    const result = optimizeSlideForMissionImage(slide, {
      url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1600&q=80',
      alt: '두 번째 현장 사진',
    });

    assert.equal(result.recommendedLayout, 'gallery');
    assert.ok(result.updatedBlockMarkdown.includes('layout: gallery'));
    assert.ok(result.updatedBlockMarkdown.includes('![두 번째 현장 사진]('));
    assert.ok(!result.updatedBlockMarkdown.includes('layout: lookbook'));
  });

  it('preserves heading-grouped bullets in bodyBlocks and parses text-scales comments', () => {
    const md = [
      '<!-- layout: two-column -->',
      '<!-- text-scales: {"title": 1.25, "item:0": 1.1} -->',
      '# 감사와 동역 안내',
      '## THANK YOU & MISSION PARTNERSHIP',
      '',
      '### 후원 및 사역 연락처',
      '- 정기 후원 계좌: 선교은행 100-2026-778899',
      '- 기도 편지 신청: missionary-mekong@field-vision.org',
      '',
      '### 파송의 약속',
      '- 빌립보서 1:6 말씀을 붙듭니다.',
      '- 동역 교회에 깊이 감사드립니다.',
    ].join('\n');

    const [slide] = parseMarkdownToSlides(md);
    assert.equal(slide.type, 'two-column');
    assert.deepEqual(slide.textScales, { title: 1.25, 'item:0': 1.1 });
    assert.ok(slide.bodyBlocks && slide.bodyBlocks.length === 6);
    assert.equal(slide.bodyBlocks[0].kind, 'heading');
    assert.equal(slide.bodyBlocks[1].kind, 'item');
    assert.equal(slide.bodyBlocks[3].kind, 'heading');
    assert.equal(slide.bodyBlocks[4].kind, 'item');
  });

  it('exports all two-column bullet entries and applies global + per-element font scaling in HTML', () => {
    const md = [
      '<!-- layout: two-column -->',
      '<!-- text-scales: {"title": 1.25} -->',
      '# 감사와 동역 안내',
      '',
      '### 후원 및 사역 연락처',
      '- 정기 후원 계좌: 선교은행 100-2026-778899',
      '- 기도 편지 신청: missionary-mekong@field-vision.org',
      '',
      '### 파송의 약속',
      '- 빌립보서 1:6 말씀을 붙듭니다.',
      '- 동역 교회에 깊이 감사드립니다.',
    ].join('\n');

    const slides = parseMarkdownToSlides(md);
    const html = generateSingleHtmlCode(
      slides,
      {
        themeId: 'sejong-editorial',
        transition: 'fade',
        includeNavigation: true,
        slideIndicator: true,
      },
      'Test Deck',
      undefined,
      undefined,
      1.1
    );

    assert.ok(html.includes('후원 및 사역 연락처'));
    assert.ok(html.includes('정기 후원 계좌: 선교은행 100-2026-778899'));
    assert.ok(html.includes('기도 편지 신청: missionary-mekong@field-vision.org'));
    assert.ok(html.includes('파송의 약속'));
    assert.ok(html.includes('빌립보서 1:6 말씀을 붙듭니다.'));
    assert.ok(html.includes('동역 교회에 깊이 감사드립니다.'));
    // 64 * 1.1 * 1.25 = 88px
    assert.ok(html.includes('font-size: 88px;'));
  });
});
