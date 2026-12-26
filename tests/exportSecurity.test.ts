import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeExportHtml,
  formatHtmlText,
  buildObjectTransformCss,
} from '../src/utils/exportRenderers.ts';

describe('exportRenderers security and formatting', () => {
  it('escapes HTML special characters and preserves line breaks', () => {
    const raw = `<script>alert("x" & 'y')</script>\nLine 2`;
    assert.equal(
      escapeExportHtml(raw),
      '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;<br>Line 2'
    );
  });

  it('formats inline markdown syntax into styled HTML tags', () => {
    const html = formatHtmlText('**굵게** *기울임* ~~취소~~ `code`');
    assert.match(html, /<strong[^>]*>굵게<\/strong>/);
    assert.match(html, /<em[^>]*>기울임<\/em>/);
    assert.match(html, /<del[^>]*>취소<\/del>/);
    assert.match(html, /<code[^>]*>code<\/code>/);
  });

  it('builds safe transform CSS from object layout coordinates', () => {
    const css = buildObjectTransformCss({ dx: 24, dy: -12, width: 420 });
    assert.match(css, /translate3d\(24px, -12px, 0\)/);
    assert.match(css, /width:\s*420px/);
    assert.equal(buildObjectTransformCss(undefined), '');
  });
});
