import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeRegExpLiteral,
  splitMarkdownIntoSlideSegments,
  findMatchesInDeck,
  findAndReplaceInDeck,
} from '../src/utils/deckSearchUtils.ts';

describe('deckSearchUtils', () => {
  it('escapes regex metacharacters safely', () => {
    assert.equal(escapeRegExpLiteral('a+b*(c)?[d]'), 'a\\+b\\*\\(c\\)\\?\\[d\\]');
    assert.equal(escapeRegExpLiteral('$100.00'), '\\$100\\.00');
  });

  it('splits slides by standalone --- while ignoring delimiters inside fenced code blocks', () => {
    const md = [
      '# Cover',
      'Welcome',
      '---',
      '# Code Example',
      '```yaml',
      '---',
      'title: keep-inside',
      '---',
      '```',
      '---',
      '# Closing',
      'Thank you',
    ].join('\n');

    const segments = splitMarkdownIntoSlideSegments(md);
    assert.equal(segments.length, 3);
    assert.equal(segments[0].title, 'Cover');
    assert.equal(segments[1].title, 'Code Example');
    assert.match(segments[1].raw, /title: keep-inside/);
    assert.equal(segments[2].title, 'Closing');
  });

  it('finds matches respecting case sensitivity and escaping special characters', () => {
    const md = ['# One', 'K-WAVE Mission (2026) and k-wave.', '---', '# Two', 'K-WAVE'].join('\n');

    const insensitive = findMatchesInDeck(md, 'k-wave', { caseSensitive: false });
    assert.equal(insensitive.totalMatches, 3);
    assert.equal(insensitive.matches.length, 2);

    const sensitive = findMatchesInDeck(md, 'K-WAVE', { caseSensitive: true });
    assert.equal(sensitive.totalMatches, 2);
    assert.equal(sensitive.matches[0].matchCount, 1);
    assert.equal(sensitive.matches[1].matchCount, 1);

    const special = findMatchesInDeck(md, '(2026)', { caseSensitive: true });
    assert.equal(special.totalMatches, 1);
    assert.equal(special.matches[0].slideIdx, 0);
  });

  it('replaces matches on current slide only vs across entire deck', () => {
    const md = '# Slide 1\nalpha beta alpha\n---\n# Slide 2\nalpha gamma';

    const currentOnly = findAndReplaceInDeck(md, 'alpha', 'OMEGA', {
      targetSlideIdx: 0,
    });
    assert.equal(currentOnly.replacedCount, 2);
    assert.equal(currentOnly.affectedSlides, 1);
    assert.equal(
      currentOnly.updatedMarkdown,
      '# Slide 1\nOMEGA beta OMEGA\n---\n# Slide 2\nalpha gamma'
    );

    const replaceAll = findAndReplaceInDeck(md, 'alpha', '$&!', {
      targetSlideIdx: null,
    });
    assert.equal(replaceAll.replacedCount, 3);
    assert.equal(replaceAll.affectedSlides, 2);
    assert.equal(
      replaceAll.updatedMarkdown,
      '# Slide 1\n$&! beta $&!\n---\n# Slide 2\n$&! gamma'
    );
  });
});
