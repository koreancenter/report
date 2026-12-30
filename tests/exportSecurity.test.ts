import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeExportHtml,
  formatHtmlText,
  buildObjectTransformCss,
} from '../src/utils/exportRenderers.ts';
import {
  sanitizePublishedHtml,
  validatePublishSlug,
  renderNotFoundHtml,
} from '../shared/publishUtils.ts';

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

describe('shared publishUtils sanitizer and validation', () => {
  it('strips script tags, event handlers, dangerous tags, and javascript/data URLs', () => {
    const dirty = `<!DOCTYPE html><html><head><meta http-equiv="refresh" content="0;url=https://evil.example"><style>@import url("https://evil.example/a.css"); body { color: #111; background: url("javascript:alert(1)"); }</style></head><body><script>alert(1)</script><iframe src="https://evil.example"></iframe><img src="x" onerror=alert(1) /><a href="&#x6a;avascript:alert(2)" target="_blank">link</a><a href="https://kwavemission.org" onclick="alert(3)">ok</a><p>안전한 본문</p></body></html>`;
    const clean = sanitizePublishedHtml(dirty);

    assert.doesNotMatch(clean, /<script/i);
    assert.doesNotMatch(clean, /<iframe/i);
    assert.doesNotMatch(clean, /onerror/i);
    assert.doesNotMatch(clean, /onclick/i);
    assert.doesNotMatch(clean, /javascript:/i);
    assert.doesNotMatch(clean, /@import/i);
    assert.doesNotMatch(clean, /http-equiv="refresh"/i);
    assert.match(clean, /color:\s*#111/);
    assert.match(clean, /href="https:\/\/kwavemission\.org"/);
    assert.match(clean, /rel="noopener noreferrer nofollow"/);
    assert.match(clean, /안전한 본문/);
  });

  it('validates slugs and blocks reserved paths', () => {
    assert.equal(validatePublishSlug('Mission-2026').ok, true);
    assert.equal(validatePublishSlug('Mission-2026').cleanSlug, 'mission-2026');
    assert.equal(validatePublishSlug('api').ok, false);
    assert.equal(validatePublishSlug('ab').ok, false);
    assert.equal(validatePublishSlug('../secret').ok, false);
  });

  it('renders escaped editorial 404 HTML', () => {
    const html = renderNotFoundHtml('unknown-<report>');
    assert.doesNotMatch(html, /<report>/);
    assert.match(html, /Report M · 404 Not Found/);
  });
});

