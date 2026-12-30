import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SlideData } from '../src/types.ts';
import {
  getSmartLayoutCandidates,
  buildSmartLayoutPreviewSlide,
} from '../src/utils/smartLayoutRecommender.ts';

function makeBaseSlide(overrides: Partial<SlideData> = {}): SlideData {
  return {
    id: 1,
    type: 'list',
    layoutPreset: 'list',
    title: '상반기 사역 요약',
    subtitle: '2026 동남아시아 현장 보고',
    items: ['현지 제자 양육 3기 수료', '어린이 도서관 개관', '청년 기도 모임 정례화', '지역 교회 협력 협약'],
    content: [],
    rawText: '',
    ...overrides,
  };
}

describe('smartLayoutRecommender', () => {
  it('excludes current layout and omits empty chart/table/big-number/gallery shells', () => {
    const slide = makeBaseSlide();
    const candidates = getSmartLayoutCandidates(slide);
    const ids = candidates.map((c) => c.id);

    assert.ok(candidates.length >= 3);
    assert.ok(!ids.includes('list'));
    assert.ok(!ids.includes('chart'));
    assert.ok(!ids.includes('schedule-table'));
    assert.ok(!ids.includes('big-number'));
    assert.ok(!ids.includes('gallery'));
    assert.ok(!ids.includes('image-full'));
  });

  it('prioritizes gallery and visual-split when multiple images are present', () => {
    const slide = makeBaseSlide({
      type: 'content-focus',
      layoutPreset: 'content-focus',
      images: [
        { url: 'data:image/png;base64,AAA', caption: '사진 1' },
        { url: 'data:image/png;base64,BBB', caption: '사진 2' },
      ],
    });
    const ids = getSmartLayoutCandidates(slide).map((c) => c.id);
    assert.ok(ids.includes('gallery'));
    assert.ok(ids.includes('visual-split'));
    assert.equal(ids[0], 'gallery');
  });

  it('includes chart, schedule-table, and big-number only when real data exists', () => {
    const chartSlide = makeBaseSlide({
      type: 'list',
      chart: {
        type: 'bar',
        dataPoints: [
          { label: '1분기', value: 12 },
          { label: '2분기', value: 24 },
        ],
      },
    });
    assert.ok(getSmartLayoutCandidates(chartSlide).some((c) => c.id === 'chart'));

    const tableSlide = makeBaseSlide({
      type: 'list',
      table: { headers: ['구분', '내용'], rows: [['1월', '기도회']] },
    });
    assert.ok(getSmartLayoutCandidates(tableSlide).some((c) => c.id === 'schedule-table'));

    const statSlide = makeBaseSlide({
      type: 'list',
      bigStatValue: '1,480',
      bigStatUnit: '명',
      bigStatLabel: '수료 인원',
    });
    assert.ok(getSmartLayoutCandidates(statSlide).some((c) => c.id === 'big-number'));
  });

  it('never mutates original snapshot and preserves styles, background image, and avoids dummy data', () => {
    const original = makeBaseSlide({
      type: 'content-focus',
      layoutPreset: 'content-focus',
      bodyParagraphs: ['첫 번째 본문 문단입니다.'],
      items: ['기도 제목 1', '기도 제목 2'],
      fontSize: 'xl',
      align: 'center',
      background: 'warm-parchment',
      backgroundOpacity: 85,
      backgroundImage: 'data:image/png;base64,IMGDATA',
      backgroundImageFit: 'contain',
      backgroundImageOpacity: 60,
      backgroundImageBrightness: 115,
      backgroundImageContrast: 110,
      backgroundImageBlur: 4,
      backgroundImageGrayscale: true,
      backgroundImageScale: 120,
      speakerNotes: '발표자 메모',
    });
    const beforeJson = JSON.stringify(original);

    const p1 = buildSmartLayoutPreviewSlide(original, 'quote');
    const p2 = buildSmartLayoutPreviewSlide(original, 'two-column');
    const p3 = buildSmartLayoutPreviewSlide(original, 'chart');

    // Original must remain untouched across repeated conversions
    assert.equal(JSON.stringify(original), beforeJson);

    // Layout changed, styles preserved 100%
    assert.equal(p1.layoutPreset, 'quote');
    assert.equal(p2.layoutPreset, 'two-column');
    for (const p of [p1, p2, p3]) {
      assert.equal(p.fontSize, 'xl');
      assert.equal(p.align, 'center');
      assert.equal(p.background, 'warm-parchment');
      assert.equal(p.backgroundOpacity, 85);
      assert.equal(p.backgroundImage, 'data:image/png;base64,IMGDATA');
      assert.equal(p.backgroundImageFit, 'contain');
      assert.equal(p.backgroundImageOpacity, 60);
      assert.equal(p.backgroundImageBrightness, 115);
      assert.equal(p.backgroundImageContrast, 110);
      assert.equal(p.backgroundImageBlur, 4);
      assert.equal(p.backgroundImageGrayscale, true);
      assert.equal(p.backgroundImageScale, 120);
      assert.equal(p.speakerNotes, '발표자 메모');
      // Never inject synthetic chart/table/big-number data
      assert.equal(p.chart, undefined);
      assert.equal(p.table, undefined);
      assert.equal(p.bigStatValue, '');
    }
  });
});
