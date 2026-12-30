import { Parser } from "htmlparser2";

/**
 * Shared publishing validation, HTML sanitization, OpenGraph helpers,
 * encrypted envelope gate shell, and editorial 404 page.
 *
 * Designed to run identically in Node.js (Express server.ts) and
 * Cloudflare Workers / Pages Functions without DOM or Node-only dependencies.
 */

export const SLUG_REGEX = /^[a-zA-Z0-9-]{3,40}$/;

export const RESERVED_SLUGS = new Set([
  "api", "src", "dist", "public", "functions", "node_modules",
  "favicon", "index", "robots", "sitemap", "assets", "published",
  "manifest", "build", "package", "server", "admin", "static", "view",
  "app", "editor", "settings", "health", "null", "undefined",
]);

export const PIN_PBKDF2_ITERATIONS = 100000;
export const PIN_PBKDF2_PREFIX = `pbkdf2_sha256_${PIN_PBKDF2_ITERATIONS}:`;

export const PUBLISHED_HTML_CSP =
  "default-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self';";

export const PUBLISHED_HTML_SECURITY_HEADERS: Record<string, string> = {
  "Content-Type": "text/html; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": PUBLISHED_HTML_CSP,
};

export interface SlugValidationResult {
  ok: boolean;
  cleanSlug: string;
  error?: string;
}

export function validatePublishSlug(rawSlug: unknown): SlugValidationResult {
  if (!rawSlug || typeof rawSlug !== "string") {
    return { ok: false, cleanSlug: "", error: "슬러그(slug)를 입력해주세요." };
  }
  const cleanSlug = rawSlug.trim().toLowerCase();
  if (!SLUG_REGEX.test(cleanSlug)) {
    return {
      ok: false,
      cleanSlug,
      error: "슬러그는 3자 이상 40자 이하의 영문, 숫자, 하이픈(-)만 사용할 수 있습니다.",
    };
  }
  if (RESERVED_SLUGS.has(cleanSlug)) {
    return {
      ok: false,
      cleanSlug,
      error: `'${cleanSlug}'는 시스템 예약어로 슬러그로 사용할 수 없습니다.`,
    };
  }
  return { ok: true, cleanSlug };
}

export function constantTimeStringEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function escapeServerHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface PublicOgInput {
  title: string;
  description: string;
  siteName: string;
}

export function sanitizePublicOg(raw: unknown): PublicOgInput | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === "string" ? obj.title.trim().slice(0, 80) : "";
  const description = typeof obj.description === "string" ? obj.description.trim().slice(0, 180) : "";
  const siteName = typeof obj.siteName === "string" ? obj.siteName.trim().slice(0, 40) : "Report M";
  if (!title && !description) return null;
  return {
    title: title || "현장 소식 브리핑",
    description,
    siteName: siteName || "Report M",
  };
}

export function buildOgMetaTagsHtml(og: PublicOgInput | null, ogImageUrl?: string): string {
  if (!og && !ogImageUrl) return "";
  const tags: string[] = [
    `<meta property="og:type" content="article" />`,
    `<meta property="og:locale" content="ko_KR" />`,
  ];
  if (og) {
    const safeTitle = escapeServerHtmlText(og.title);
    const safeDesc = escapeServerHtmlText(og.description);
    const safeSite = escapeServerHtmlText(og.siteName);
    tags.push(`<meta property="og:site_name" content="${safeSite}" />`);
    tags.push(`<meta property="og:title" content="${safeTitle}" />`);
    tags.push(`<meta name="twitter:title" content="${safeTitle}" />`);
    if (safeDesc) {
      tags.push(`<meta property="og:description" content="${safeDesc}" />`);
      tags.push(`<meta name="description" content="${safeDesc}" />`);
      tags.push(`<meta name="twitter:description" content="${safeDesc}" />`);
    }
  }
  if (ogImageUrl) {
    const safeImg = escapeServerHtmlText(ogImageUrl);
    tags.push(`<meta property="og:image" content="${safeImg}" />`);
    tags.push(`<meta property="og:image:width" content="1200" />`);
    tags.push(`<meta property="og:image:height" content="630" />`);
    tags.push(`<meta name="twitter:card" content="summary_large_image" />`);
    tags.push(`<meta name="twitter:image" content="${safeImg}" />`);
  } else {
    tags.push(`<meta name="twitter:card" content="summary" />`);
  }
  return tags.join("\n  ");
}

export function injectOgMetaIntoHtml(
  html: string,
  og: PublicOgInput | null,
  ogImageUrl?: string
): string {
  const ogTags = buildOgMetaTagsHtml(og, ogImageUrl);
  if (!ogTags) return html;
  let cleaned = html
    .replace(/<meta\s+property=["']og:[^"']+["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']twitter:[^"']+["'][^>]*>/gi, "");
  if (og?.title) {
    cleaned = cleaned.replace(
      /<title>[\s\S]*?<\/title>/i,
      `<title>${escapeServerHtmlText(og.title)}</title>`
    );
  }
  if (/<\/head>/i.test(cleaned)) {
    return cleaned.replace(/<\/head>/i, `  ${ogTags}\n</head>`);
  }
  return cleaned;
}

// ---------------------------------------------------------------------------
// Allowlist-based HTML parser sanitizer (htmlparser2 — zero DOM dependency)
// ---------------------------------------------------------------------------

const DROPPED_SUBTREE_TAGS = new Set([
  "script",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "applet",
  "noembed",
  "noframes",
  "noscript",
  "template",
  "xmp",
  "plaintext",
]);

const ALLOWED_TAGS = new Set([
  // Document structure
  "html", "head", "body", "title", "meta", "style",
  // Landmarks & layout
  "div", "span", "section", "article", "main", "header", "footer", "nav", "aside",
  // Headings & text
  "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "wbr",
  "strong", "b", "em", "i", "u", "s", "del", "ins", "mark", "small", "sub", "sup",
  "blockquote", "q", "cite", "abbr", "code", "pre", "kbd", "samp", "time", "address",
  // Lists
  "ul", "ol", "li", "dl", "dt", "dd",
  // Links & media
  "a", "figure", "figcaption", "img", "picture", "source",
  // Tables
  "table", "caption", "colgroup", "col", "thead", "tbody", "tfoot", "tr", "th", "td",
  // Interactive disclosure (safe static HTML)
  "details", "summary",
  // SVG presentation elements (no script/foreignObject/animate/set/use-external)
  "svg", "g", "defs", "clippath", "mask", "pattern", "lineargradient", "radialgradient",
  "stop", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon",
  "text", "tspan", "title", "desc", "symbol",
]);

const VOID_TAGS = new Set(["meta", "br", "hr", "wbr", "img", "source", "col"]);

const URL_ATTRIBUTES = new Set(["href", "src", "poster", "xlink:href"]);

const FORBIDDEN_ATTR_NAMES = new Set([
  "srcdoc", "formaction", "action", "ping", "xlink:actuate", "dynsrc", "lowsrc", "background",
]);

const SAFE_IMAGE_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

function isSafeAttributeName(name: string): boolean {
  const lower = name.toLowerCase();
  if (lower.startsWith("on")) return false;
  if (FORBIDDEN_ATTR_NAMES.has(lower)) return false;
  // Allow standard safe ASCII attribute names, aria-*, data-*, and xml/svg hyphenated/colon names
  return /^[a-z][a-z0-9_:-]*$/.test(lower);
}

function sanitizeUrlValue(attrName: string, rawValue: string): string | null {
  // Strip ASCII control characters and leading/trailing whitespace used in scheme bypasses
  const normalized = rawValue.replace(/[\u0000-\u001f\u007f]+/g, "").trim();
  if (!normalized) return "";
  if (normalized.startsWith("#") || (normalized.startsWith("/") && !normalized.startsWith("//"))) {
    return normalized;
  }
  const lower = normalized.toLowerCase();
  if (attrName === "src" || attrName === "poster") {
    if (SAFE_IMAGE_DATA_URL_REGEX.test(normalized)) {
      return normalized.replace(/\s+/g, "");
    }
    if (lower.startsWith("https:") || lower.startsWith("http:") || lower.startsWith("blob:")) {
      return normalized;
    }
    return null;
  }
  // href / xlink:href
  if (attrName === "xlink:href") {
    return normalized.startsWith("#") ? normalized : null;
  }
  if (
    lower.startsWith("https:") ||
    lower.startsWith("http:") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("tel:")
  ) {
    return normalized;
  }
  // Reject javascript:, vbscript:, data:, file:, etc.
  if (/^[a-z][a-z0-9+.-]*:/i.test(normalized)) {
    return null;
  }
  // Relative path without scheme
  return normalized;
}

function sanitizeCssValue(css: string): string {
  if (!css) return "";
  return css
    // Prevent closing the enclosing <style> element
    .replace(/<\/\s*style/gi, "")
    // Remove @import rules and legacy IE/Mozilla active CSS vectors
    .replace(/@import\b[^;]*;?/gi, "")
    .replace(/expression\s*\([^)]*\)/gi, "none")
    .replace(/-moz-binding\s*:[^;}"']*/gi, "")
    .replace(/behavior\s*:[^;}"']*/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/vbscript\s*:/gi, "")
    // Allow only fragment urls (#id) and raster base64 data URLs inside CSS url(...)
    .replace(/url\s*\(\s*(['"]?)([\s\S]*?)\1\s*\)/gi, (_m, _q, inner: string) => {
      const trimmed = String(inner || "").replace(/[\u0000-\u001f\u007f]+/g, "").trim();
      if (trimmed.startsWith("#")) return `url("${trimmed}")`;
      if (SAFE_IMAGE_DATA_URL_REGEX.test(trimmed)) {
        return `url("${trimmed.replace(/\s+/g, "")}")`;
      }
      if (/^https?:\/\//i.test(trimmed) || (trimmed.startsWith("/") && !trimmed.startsWith("//"))) {
        return `url("${escapeServerHtmlText(trimmed)}")`;
      }
      return "none";
    });
}

function escapeAttrValue(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Sanitizes untrusted published HTML using a real streaming HTML parser (`htmlparser2`)
 * with strict tag/attribute/URL/CSS allowlists. Safe for both Node.js and Cloudflare Workers.
 */
export function sanitizePublishedHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== "string") return "";

  const output: string[] = [];
  let dropDepth = 0;
  let insideStyle = false;
  let insideTitle = false;
  let hasDoctype = false;

  const parser = new Parser(
    {
      onprocessinginstruction(name, data) {
        if (dropDepth > 0) return;
        if (name.toLowerCase() === "!doctype" && !hasDoctype) {
          hasDoctype = true;
          output.push("<!DOCTYPE html>");
        } else if (data && /^!doctype\b/i.test(data) && !hasDoctype) {
          hasDoctype = true;
          output.push("<!DOCTYPE html>");
        }
      },
      onopentag(rawName, attribs) {
        const tag = rawName.toLowerCase();
        if (DROPPED_SUBTREE_TAGS.has(tag)) {
          dropDepth += 1;
          return;
        }
        if (dropDepth > 0) return;
        if (!ALLOWED_TAGS.has(tag)) return;

        // Block dangerous <meta http-equiv="refresh|set-cookie|content-security-policy">
        if (tag === "meta") {
          const httpEquiv = Object.keys(attribs).find((k) => k.toLowerCase() === "http-equiv");
          if (httpEquiv) {
            const val = (attribs[httpEquiv] || "").trim().toLowerCase();
            if (val === "refresh" || val === "set-cookie" || val === "content-security-policy") {
              return;
            }
          }
        }

        const serializedAttrs: string[] = [];
        let isTargetBlank = false;
        let hasRel = false;

        for (const [attrName, attrValue] of Object.entries(attribs)) {
          const lowerAttr = attrName.toLowerCase();
          if (!isSafeAttributeName(lowerAttr)) continue;

          if (URL_ATTRIBUTES.has(lowerAttr)) {
            const safeUrl = sanitizeUrlValue(lowerAttr, attrValue);
            if (safeUrl === null) {
              serializedAttrs.push(`${lowerAttr}="${lowerAttr === "href" ? "#" : ""}"`);
            } else {
              serializedAttrs.push(`${lowerAttr}="${escapeAttrValue(safeUrl)}"`);
            }
            continue;
          }

          if (lowerAttr === "style") {
            const safeStyle = sanitizeCssValue(attrValue);
            if (safeStyle.trim()) {
              serializedAttrs.push(`style="${escapeAttrValue(safeStyle)}"`);
            }
            continue;
          }

          if (lowerAttr === "target" && attrValue.trim().toLowerCase() === "_blank") {
            isTargetBlank = true;
          }
          if (lowerAttr === "rel") {
            hasRel = true;
            serializedAttrs.push(`rel="noopener noreferrer nofollow"`);
            continue;
          }

          serializedAttrs.push(`${lowerAttr}="${escapeAttrValue(attrValue)}"`);
        }

        if (tag === "a" && isTargetBlank && !hasRel) {
          serializedAttrs.push(`rel="noopener noreferrer nofollow"`);
        }

        const attrStr = serializedAttrs.length > 0 ? ` ${serializedAttrs.join(" ")}` : "";
        if (VOID_TAGS.has(tag)) {
          output.push(`<${tag}${attrStr} />`);
        } else {
          output.push(`<${tag}${attrStr}>`);
          if (tag === "style") insideStyle = true;
          if (tag === "title") insideTitle = true;
        }
      },
      ontext(text) {
        if (dropDepth > 0) return;
        if (insideStyle) {
          output.push(sanitizeCssValue(text));
        } else if (insideTitle) {
          output.push(escapeServerHtmlText(text));
        } else {
          output.push(escapeServerHtmlText(text));
        }
      },
      onclosetag(rawName) {
        const tag = rawName.toLowerCase();
        if (DROPPED_SUBTREE_TAGS.has(tag)) {
          if (dropDepth > 0) dropDepth -= 1;
          return;
        }
        if (dropDepth > 0) return;
        if (!ALLOWED_TAGS.has(tag) || VOID_TAGS.has(tag)) return;
        if (tag === "style") insideStyle = false;
        if (tag === "title") insideTitle = false;
        output.push(`</${tag}>`);
      },
    },
    {
      decodeEntities: true,
      lowerCaseTags: false,
      lowerCaseAttributeNames: false,
      recognizeSelfClosing: true,
    }
  );

  parser.write(rawHtml);
  parser.end();

  return output.join("");
}

/**
 * Validates a client-encrypted Report M envelope and re-wraps it inside a
 * server-controlled decryption HTML shell so arbitrary scripts are never stored.
 */
export function tryRewrapEncryptedEnvelope(
  rawHtml: string,
  publicOg: PublicOgInput | null = null,
  ogImageUrl?: string
): string | null {
  if (!rawHtml || typeof rawHtml !== "string") return null;
  const match = rawHtml.match(
    /<script\s+type=["']application\/json["']\s+id=["']rm-encrypted-payload["']>([\s\S]*?)<\/script>/i
  );
  if (!match) return null;

  try {
    const parsed = JSON.parse(match[1]) as {
      v?: unknown;
      iter?: unknown;
      salt?: unknown;
      iv?: unknown;
      ct?: unknown;
      hint?: unknown;
    };

    const b64Regex = /^[A-Za-z0-9+/=]+$/;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.v !== 1 ||
      typeof parsed.iter !== "number" ||
      !Number.isInteger(parsed.iter) ||
      parsed.iter < 100000 ||
      parsed.iter > 1000000 ||
      typeof parsed.salt !== "string" ||
      parsed.salt.length < 16 ||
      parsed.salt.length > 128 ||
      !b64Regex.test(parsed.salt) ||
      typeof parsed.iv !== "string" ||
      parsed.iv.length < 12 ||
      parsed.iv.length > 64 ||
      !b64Regex.test(parsed.iv) ||
      typeof parsed.ct !== "string" ||
      parsed.ct.length < 16 ||
      !b64Regex.test(parsed.ct)
    ) {
      return null;
    }

    const cleanHint =
      typeof parsed.hint === "string" && parsed.hint.trim()
        ? parsed.hint.trim().slice(0, 120)
        : "";
    const safeHintHtml = cleanHint ? escapeServerHtmlText(cleanHint) : "";

    const trustedPayloadJson = JSON.stringify({
      v: 1,
      iter: parsed.iter,
      salt: parsed.salt,
      iv: parsed.iv,
      ct: parsed.ct,
    });

    const gateTitleText = publicOg?.title
      ? escapeServerHtmlText(publicOg.title)
      : "보호된 보고서 열람 인증";
    const gateDescText = publicOg?.description
      ? escapeServerHtmlText(publicOg.description)
      : "이 문서는 보안을 위해 전체 내용이 암호화되어 있습니다. 전달받으신 열람 비밀번호를 입력하시면 브라우저에서 즉시 복호화되어 열립니다.";
    const ogTagsHtml = buildOgMetaTagsHtml(publicOg, ogImageUrl);

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />
  <title>${gateTitleText}</title>
  ${ogTagsHtml}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 24px;
      min-height: 100vh;
      background: #FBF9F5;
      color: #1C1917;
      font-family: "Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      -webkit-font-smoothing: antialiased;
    }
    .gate-card {
      width: 100%;
      max-width: 440px;
      background: #FFFFFF;
      border: 1px solid rgba(28, 25, 23, 0.24);
      border-radius: 2px;
      box-shadow: 0 20px 44px -18px rgba(28, 25, 23, 0.14);
      overflow: hidden;
    }
    .gate-header {
      padding: 22px 24px 18px;
      background: #F4EFE6;
      border-bottom: 1px solid rgba(28, 25, 23, 0.14);
    }
    .gate-kicker {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #6B6258;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .gate-title {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: #1C1917;
    }
    .gate-body { padding: 24px; }
    .gate-desc {
      margin: 0 0 18px;
      font-size: 14px;
      line-height: 1.65;
      color: #443D37;
    }
    .gate-hint {
      margin: 0 0 16px;
      padding: 10px 12px;
      background: #FBF9F5;
      border: 1px solid rgba(28, 25, 23, 0.16);
      border-radius: 2px;
      font-size: 12.5px;
      line-height: 1.5;
      color: #443D37;
    }
    .gate-hint strong {
      color: #1C1917;
      font-weight: 600;
      margin-right: 6px;
    }
    .input-wrap {
      position: relative;
      display: flex;
      align-items: stretch;
      border: 1px solid rgba(28, 25, 23, 0.25);
      border-radius: 2px;
      background: #FFFFFF;
      margin-bottom: 12px;
    }
    .input-wrap:focus-within { border-color: #1C1917; }
    .pass-input {
      flex: 1;
      min-width: 0;
      background: transparent;
      border: 0;
      outline: 0;
      padding: 12px 14px;
      font-size: 15px;
      color: #1C1917;
      letter-spacing: 0.08em;
    }
    .pass-input::placeholder {
      letter-spacing: normal;
      color: #8A8075;
      font-size: 13px;
    }
    .toggle-btn {
      background: transparent;
      border: 0;
      border-left: 1px solid rgba(28, 25, 23, 0.14);
      color: #6B6258;
      padding: 0 14px;
      font-size: 12.5px;
      font-weight: 500;
      cursor: pointer;
    }
    .toggle-btn:hover {
      color: #1C1917;
      background: #F4EFE6;
    }
    .submit-btn {
      width: 100%;
      padding: 12px 16px;
      border: 0;
      border-radius: 2px;
      background: #1C1917;
      color: #FBF9F5;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.01em;
      cursor: pointer;
      transition: opacity 0.15s ease;
    }
    .submit-btn:hover:not(:disabled) { opacity: 0.9; }
    .submit-btn:disabled { opacity: 0.55; cursor: wait; }
    .gate-error {
      display: none;
      margin-top: 12px;
      padding: 10px 12px;
      border-radius: 2px;
      border: 1px solid rgba(154, 52, 18, 0.35);
      background: rgba(154, 52, 18, 0.06);
      color: #9A3412;
      font-size: 12.5px;
      line-height: 1.5;
    }
    .gate-footer {
      padding: 12px 24px;
      background: #F4EFE6;
      border-top: 1px solid rgba(28, 25, 23, 0.12);
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      color: #6B6258;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
  </style>
</head>
<body>
  <main class="gate-card" role="main" aria-labelledby="gate-heading">
    <div class="gate-header">
      <div class="gate-kicker">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="1"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
        <span>AES-256-GCM END-TO-END LOCKED</span>
      </div>
      <h1 class="gate-title" id="gate-heading">${gateTitleText}</h1>
    </div>
    <div class="gate-body">
      <p class="gate-desc">
        ${gateDescText}
      </p>
      ${safeHintHtml ? `<div class="gate-hint"><strong>힌트</strong><span>${safeHintHtml}</span></div>` : ""}
      <form id="unlock-form" autocomplete="off">
        <div class="input-wrap">
          <input id="passcode-input" class="pass-input" type="password" placeholder="열람 비밀번호를 입력하세요" required autofocus />
          <button type="button" id="toggle-visibility" class="toggle-btn">보기</button>
        </div>
        <button type="submit" id="unlock-submit" class="submit-btn">암호 해제 및 문서 열기</button>
        <div id="gate-error" class="gate-error" role="alert"></div>
      </form>
    </div>
    <div class="gate-footer">
      <span>Zero-Knowledge Client Decryption</span>
      <span>PBKDF2 · SHA-256</span>
    </div>
  </main>
  <script type="application/json" id="rm-encrypted-payload">${trustedPayloadJson}</script>
  <script>
    (function () {
      var form = document.getElementById('unlock-form');
      var input = document.getElementById('passcode-input');
      var toggleBtn = document.getElementById('toggle-visibility');
      var submitBtn = document.getElementById('unlock-submit');
      var errorBox = document.getElementById('gate-error');
      var payloadEl = document.getElementById('rm-encrypted-payload');
      function showError(msg) { errorBox.textContent = msg; errorBox.style.display = 'block'; }
      function clearError() { errorBox.textContent = ''; errorBox.style.display = 'none'; }
      function base64ToUint8(b64) {
        var bin = atob(b64);
        var len = bin.length;
        var out = new Uint8Array(len);
        for (var i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
        return out;
      }
      toggleBtn.addEventListener('click', function () {
        var isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        toggleBtn.textContent = isHidden ? '숨김' : '보기';
        input.focus();
      });
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        clearError();
        var passcode = (input.value || '').trim();
        if (!passcode) { showError('비밀번호를 입력해 주세요.'); return; }
        if (!window.crypto || !window.crypto.subtle) {
          showError('현재 브라우저 환경(비보안 HTTP 등)에서는 복호화 엔진을 사용할 수 없습니다. HTTPS 환경에서 열어 주세요.');
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = '브라우저에서 복호화 중...';
        try {
          var payload = JSON.parse(payloadEl.textContent || '{}');
          var salt = base64ToUint8(payload.salt);
          var iv = base64ToUint8(payload.iv);
          var ct = base64ToUint8(payload.ct);
          var iterations = payload.iter || 100000;
          var enc = new TextEncoder();
          var baseKey = await window.crypto.subtle.importKey('raw', enc.encode(passcode), { name: 'PBKDF2' }, false, ['deriveKey']);
          var aesKey = await window.crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt: salt, iterations: iterations, hash: 'SHA-256' },
            baseKey,
            { name: 'AES-GCM', length: 256 },
            false,
            ['decrypt']
          );
          var plainBuffer = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, aesKey, ct);
          var decryptedHtml = new TextDecoder('utf-8').decode(plainBuffer);
          document.open();
          document.write(decryptedHtml);
          document.close();
        } catch (err) {
          showError('비밀번호가 올바르지 않거나 문서가 손상되었습니다. 대소문자와 공백을 확인해 주세요.');
          submitBtn.disabled = false;
          submitBtn.textContent = '암호 해제 및 문서 열기';
          input.select();
        }
      });
    })();
  </script>
</body>
</html>`;
  } catch {
    return null;
  }
}

export function renderNotFoundHtml(slug: string): string {
  const safeSlug = escapeServerHtmlText(slug.replace(/[^\w-]/g, ""));
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow" />
  <title>존재하지 않는 선교 보고서입니다 — Report M · kwavemission.org</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background-color: #FBF9F5;
      color: #1C1917;
      font-family: "Pretendard", -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      width: 100%;
      max-width: 480px;
      padding: 40px 36px;
      background: #FFFFFF;
      border: 1px solid rgba(28, 25, 23, 0.24);
      border-radius: 2px;
      box-shadow: 0 20px 44px -18px rgba(28, 25, 23, 0.14);
    }
    .kicker {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.16em;
      color: #6B6258;
      text-transform: uppercase;
      padding-bottom: 14px;
      margin-bottom: 18px;
      border-bottom: 1px solid rgba(28, 25, 23, 0.14);
    }
    h1 {
      font-size: 24px;
      font-weight: 700;
      margin: 0 0 12px;
      color: #1C1917;
      letter-spacing: -0.025em;
    }
    p {
      font-size: 14.5px;
      line-height: 1.7;
      color: #443D37;
      margin: 0 0 28px;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      color: #1C1917;
      background: #F4EFE6;
      padding: 2px 6px;
      border-radius: 2px;
      font-size: 13px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #1C1917;
      color: #FBF9F5;
      text-decoration: none;
      font-weight: 600;
      font-size: 13.5px;
      padding: 11px 22px;
      border-radius: 2px;
      transition: opacity 0.15s ease;
    }
    .btn:hover { opacity: 0.88; }
  </style>
</head>
<body>
  <main class="card">
    <div class="kicker">Report M · 404 Not Found</div>
    <h1>존재하지 않는 선교 보고서입니다</h1>
    <p>
      요청하신 웹 주소(<code>kwavemission.org/${safeSlug}</code>)의 보고서를 찾을 수 없습니다.<br>
      주소를 다시 확인하시거나 작성자에게 최신 링크를 문의해 주세요.
    </p>
    <a href="/" class="btn">Report M 홈으로 이동</a>
  </main>
</body>
</html>`;
}
