import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  findSlideRangeInMarkdown,
  parseDiagramEntries,
  compareAlphanumericValues,
} from '../src/utils/slideUtils.ts';

describe('slideUtils', () => {
  it('computes accurate character ranges for slides in markdown', () => {
    const md = '# Slide 1\nBody A\n---\n# Slide 2\nBody B\n---\n# Slide 3\nBody C';

    const r0 = findSlideRangeInMarkdown(md, 0);
    const r1 = findSlideRangeInMarkdown(md, 1);
    const r2 = findSlideRangeInMarkdown(md, 2);

    assert.equal(md.slice(r0.start, r0.end), '# Slide 1\nBody A');
    assert.equal(md.slice(r1.start, r1.end), '# Slide 2\nBody B');
    assert.equal(md.slice(r2.start, r2.end), '# Slide 3\nBody C');
  });

  it('parses diagram entries from colon, em-dash, and heading structures', () => {
    const entries = parseDiagramEntries(
      ['2024 : 출범', '2025 — 확장', '단독 항목', '웹사이트 : https://kwavemission.org'],
      []
    );
    assert.equal(entries.length, 4);
    assert.equal(entries[0].label, '2024');
    assert.equal(entries[0].body, '출범');
    assert.equal(entries[1].label, '2025');
    assert.equal(entries[1].body, '확장');
    assert.equal(entries[2].label, '단독 항목');
    assert.equal(entries[2].body, '');
    assert.equal(entries[3].label, '웹사이트');
    assert.equal(entries[3].body, 'https://kwavemission.org');

    const headingEntries = parseDiagramEntries([], [
      '### 1단계',
      '- 설계 및 검증',
      '### 2단계',
      '- 배포 및 운영',
    ]);
    assert.equal(headingEntries.length, 2);
    assert.equal(headingEntries[0].label, '1단계');
    assert.equal(headingEntries[0].body, '설계 및 검증');
    assert.equal(headingEntries[1].label, '2단계');
    assert.equal(headingEntries[1].body, '배포 및 운영');
  });

  it('compares numeric and formatted alphanumeric table values naturally', () => {
    assert.ok(compareAlphanumericValues('2', '10') < 0);
    assert.ok(compareAlphanumericValues('1,200명', '900명') > 0);
    assert.equal(compareAlphanumericValues('Report', 'report'), 0);
  });
});
