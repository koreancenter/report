/**
 * Luxury Minimalism Security & Sanitization Utilities
 * Prevents Stored XSS, HTML Injections, and Malicious Script Executions.
 */

const HTML_ENTITY_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/**
 * Escapes dangerous characters to safe HTML entities
 */
export function escapeHtml(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str.replace(/[&<>"']/g, match => HTML_ENTITY_MAP[match] || match);
}

/**
 * Strips dangerous HTML tags and event handlers from HTML content
 */
export function sanitizeDangerousHtml(html: string): string {
  if (!html || typeof html !== 'string') return '';

  return html
    // Remove all <script> blocks and tags
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Remove dangerous objects and embeds
    .replace(/<(applet|embed|object|base)\b[^>]*>/gi, '')
    .replace(/<\/(applet|embed|object|base)>/gi, '')
    // Remove inline javascript: URIs
    .replace(/href\s*=\s*["']?javascript:[^"'>]*/gi, 'href="#"')
    .replace(/src\s*=\s*["']?javascript:[^"'>]*/gi, 'src=""')
    // Remove all on* event handler attributes (e.g. onerror, onload, onclick)
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

/**
 * Safely renders markdown inline elements (bold, italic, inline-code)
 * while strictly escaping raw HTML tags from user input.
 */
export function safeMarkdownInline(text: string): string {
  if (!text) return '';
  
  // 1. First escape all raw HTML characters to prevent XSS
  let safe = escapeHtml(text);

  // 2. Allow safe inline code (`code`)
  safe = safe.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');

  // 3. Allow safe bold (**text** or __text__)
  safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  safe = safe.replace(/__([^_]+)__/g, '<strong>$1</strong>');

  // 4. Allow safe italic (*text* or _text_)
  safe = safe.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  safe = safe.replace(/_([^_]+)_/g, '<em>$1</em>');

  return safe;
}
