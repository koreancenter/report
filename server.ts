import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

// Safe directory resolution across both ESM and CommonJS bundle
const getRootDir = () => {
  if (typeof process !== "undefined" && process.cwd) {
    return process.cwd();
  }
  return ".";
};
const appRootDir = getRootDir();

// Published files directory
const publishedDir = path.join(appRootDir, "published");
if (!fs.existsSync(publishedDir)) {
  fs.mkdirSync(publishedDir, { recursive: true });
}

/**
 * Bounded In-Memory LRU Cache to prevent memory leaks and Out-of-Memory (DoS)
 * Keeps a maximum of 50 active items with O(1) eviction
 */
class LruHtmlCache {
  private cache = new Map<string, { html: string; timestamp: number }>();
  private readonly maxItems: number;

  constructor(maxItems = 50) {
    this.maxItems = maxItems;
  }

  get(key: string): string | undefined {
    const item = this.cache.get(key);
    if (!item) return undefined;
    // Re-insert to refresh position for LRU
    this.cache.delete(key);
    this.cache.set(key, item);
    return item.html;
  }

  set(key: string, html: string): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxItems) {
      // Evict oldest (first key in iteration)
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(key, { html, timestamp: Date.now() });
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  delete(key: string): void {
    this.cache.delete(key);
  }
}

const publishedCache = new LruHtmlCache(50);

// Reserved path segments that must NOT be treated as slide slugs
const RESERVED_SLUGS = new Set([
  "api", "src", "dist", "public", "functions", "node_modules",
  "favicon", "index", "robots", "sitemap", "assets", "published",
  "manifest", "build", "package", "server", "admin", "static", "view",
  "app", "editor", "settings", "health", "null", "undefined"
]);

/**
 * Cryptographic PIN utilities using PBKDF2 (100,000 iterations, SHA-256)
 * aligned with client-side vaultCrypto.ts standards.
 */
const PIN_PBKDF2_ITERATIONS = 100000;
const PIN_PBKDF2_PREFIX = `pbkdf2_sha256_${PIN_PBKDF2_ITERATIONS}:`;

function hashPinWithSalt(pin: string, salt: string): string {
  const derived = crypto
    .pbkdf2Sync(pin, `reportm_publish_pin:${salt}`, PIN_PBKDF2_ITERATIONS, 32, "sha256")
    .toString("hex");
  return `${PIN_PBKDF2_PREFIX}${derived}`;
}

function hashLegacySha256(pin: string, salt: string): string {
  return crypto.createHash("sha256").update(`${salt}:${pin}`).digest("hex");
}

function timingSafeHexEqual(hexA: string, hexB: string): boolean {
  if (!hexA || !hexB || hexA.length !== hexB.length) return false;
  const bufA = Buffer.from(hexA, "hex");
  const bufB = Buffer.from(hexB, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPinSafe(providedPin: string, storedSalt: string, storedHash: string): boolean {
  if (!providedPin || !storedSalt || !storedHash) return false;
  if (storedHash.startsWith(PIN_PBKDF2_PREFIX)) {
    const computedFull = hashPinWithSalt(providedPin, storedSalt);
    return timingSafeHexEqual(
      computedFull.slice(PIN_PBKDF2_PREFIX.length),
      storedHash.slice(PIN_PBKDF2_PREFIX.length)
    );
  }
  // Support migrating previously stored salted SHA-256 hashes (no plaintext)
  return timingSafeHexEqual(hashLegacySha256(providedPin, storedSalt), storedHash);
}

/**
 * Strips dangerous script injections and event handlers to prevent Stored XSS
 */
function sanitizePublishedHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== "string") return "";
  return rawHtml
    // Strip malicious script injections
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    // Strip dangerous iframe / embed tags
    .replace(/<(applet|embed|object|base)\b[^>]*>/gi, "")
    .replace(/<\/(applet|embed|object|base)>/gi, "")
    // Strip javascript: URIs
    .replace(/href\s*=\s*["']?javascript:[^"'>]*/gi, 'href="#"')
    .replace(/src\s*=\s*["']?javascript:[^"'>]*/gi, 'src=""')
    // Strip inline event listeners (onerror, onload, onclick, etc)
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

function escapeServerHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface PublicOgInput {
  title: string;
  description: string;
  siteName: string;
}

function sanitizePublicOg(raw: unknown): PublicOgInput | null {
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

function buildOgMetaTagsHtml(og: PublicOgInput | null, ogImageUrl?: string): string {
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

function injectOgMetaIntoHtml(html: string, og: PublicOgInput | null, ogImageUrl?: string): string {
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

function parseValidatedOgImage(rawDataUrl: unknown): { ext: "jpg" | "png"; buffer: Buffer } | null {
  if (typeof rawDataUrl !== "string") return null;
  const match = rawDataUrl.match(/^data:image\/(jpeg|jpg|png);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const ext: "jpg" | "png" = match[1] === "png" ? "png" : "jpg";
  const b64 = match[2];
  // Max ~1.5MB decoded
  if (b64.length > 2_200_000) return null;
  const buffer = Buffer.from(b64, "base64");
  if (buffer.length < 32 || buffer.length > 1_572_864) return null;
  // Verify image magic bytes
  if (ext === "jpg") {
    if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) return null;
  } else {
    if (
      buffer[0] !== 0x89 ||
      buffer[1] !== 0x50 ||
      buffer[2] !== 0x4e ||
      buffer[3] !== 0x47
    ) {
      return null;
    }
  }
  return { ext, buffer };
}

/**
 * Validates a client-encrypted Report M envelope and re-wraps it inside a
 * server-controlled decryption HTML shell so arbitrary scripts are never stored.
 * Supports optional PUBLIC OpenGraph metadata so KakaoTalk displays a safe preview
 * while the entire report body stays AES-256-GCM encrypted.
 */
function tryRewrapEncryptedEnvelope(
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

function renderNotFoundHtml(slug: string): string {
  const safeSlug = slug.replace(/[^\w-]/g, "");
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

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Lightweight in-memory rate-limiter for /api/publish (max 10 requests per minute per IP)
  const publishRateLimitMap = new Map<string, { count: number; resetTime: number }>();
  function checkPublishRateLimit(ip: string): boolean {
    const now = Date.now();
    const windowMs = 60 * 1000;
    const maxRequests = 10;
    const record = publishRateLimitMap.get(ip);
    if (!record || now > record.resetTime) {
      publishRateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
      return true;
    }
    if (record.count >= maxRequests) {
      return false;
    }
    record.count += 1;
    return true;
  }

  // Periodic cleanup of expired rate limit entries
  setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of publishRateLimitMap.entries()) {
      if (now > record.resetTime) {
        publishRateLimitMap.delete(ip);
      }
    }
  }, 5 * 60 * 1000);

  app.set("trust proxy", 1);

  // Global security headers (avoid X-Frame-Options globally for preview iframe compatibility)
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ extended: true, limit: "15mb" }));

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      app: "Report M — K-WAVE MISSION",
      timestamp: new Date().toISOString(),
      engine: "Offline Markdown Core & Single-HTML Publisher"
    });
  });

  // 1-Click Publish API endpoint: /api/publish
  app.post("/api/publish", (req, res) => {
    try {
      // 1. Rate Limiting Check (Max 10 req/min per IP)
      const clientIp = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket.remoteAddress || "unknown";
      if (!checkPublishRateLimit(clientIp)) {
        return res.status(429).json({
          success: false,
          error: "요청 횟수 제한(분당 10회)을 초과했습니다. 잠시 후 다시 시도해주세요."
        });
      }

      const { slug, htmlContent, pin, publicOg: rawPublicOg, ogImageBase64 } = req.body || {};

      if (!slug || typeof slug !== "string") {
        return res.status(400).json({ success: false, error: "슬러그(slug)를 입력해주세요." });
      }

      const cleanSlug = slug.trim().toLowerCase();
      const slugRegex = /^[a-zA-Z0-9-]{3,40}$/;
      if (!slugRegex.test(cleanSlug)) {
        return res.status(400).json({
          success: false,
          error: "슬러그는 3자 이상 40자 이하의 영문, 숫자, 하이픈(-)만 사용할 수 있습니다."
        });
      }

      if (RESERVED_SLUGS.has(cleanSlug)) {
        return res.status(400).json({
          success: false,
          error: `'${cleanSlug}'는 시스템 예약어로 슬러그로 사용할 수 없습니다.`
        });
      }

      if (!htmlContent || typeof htmlContent !== "string") {
        return res.status(400).json({ success: false, error: "배포할 HTML 콘텐츠가 누락되었습니다." });
      }

      // 2. Slug Hijacking Protection: Check manifest.json and existing files
      const manifestPath = path.join(publishedDir, "manifest.json");
      let manifest: Record<string, any> = {};
      try {
        if (fs.existsSync(manifestPath)) {
          manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
        }
      } catch (_) {}

      const publishedPath = path.join(publishedDir, `${cleanSlug}.html`);
      const existingEntry = manifest[cleanSlug];
      const fileExistsOnDisk = fs.existsSync(publishedPath);

      if (existingEntry || fileExistsOnDisk) {
        // If it exists, verify ownership via PIN
        if (!existingEntry || !existingEntry.hasPin) {
          return res.status(403).json({
            success: false,
            error: "이미 사용 중인 슬러그입니다. 다른 슬러그를 입력하세요."
          });
        }

        const providedPin = typeof pin === "string" ? pin.trim() : "";
        
        let isValid = false;
        if (existingEntry.pinSalt && existingEntry.pinHash) {
          isValid = verifyPinSafe(providedPin, existingEntry.pinSalt, existingEntry.pinHash);
        }

        if (!isValid) {
          return res.status(403).json({
            success: false,
            error: "슬러그 소유권 확인 실패: PIN 번호가 일치하지 않거나 권한이 없습니다."
          });
        }
      }

      // Optional validated PUBLIC OpenGraph metadata & thumbnail (for KakaoTalk link cards)
      const publicOg = sanitizePublicOg(rawPublicOg);
      const parsedOgImg = parseValidatedOgImage(ogImageBase64);
      const distPublishedDir = path.join(appRootDir, "dist", "published");
      let ogImageUrl: string | undefined;
      let ogLocalImageUrl: string | undefined;
      let ogExt: "jpg" | "png" | undefined;

      if (parsedOgImg) {
        ogExt = parsedOgImg.ext;
        const resolvedBaseDir = path.resolve(publishedDir);
        const ogFilePath = path.resolve(publishedDir, `${cleanSlug}.og.${parsedOgImg.ext}`);
        if (ogFilePath.startsWith(resolvedBaseDir + path.sep)) {
          fs.writeFileSync(ogFilePath, parsedOgImg.buffer);
          try {
            if (!fs.existsSync(distPublishedDir)) {
              fs.mkdirSync(distPublishedDir, { recursive: true });
            }
            const resolvedDistDir = path.resolve(distPublishedDir);
            const distOgPath = path.resolve(distPublishedDir, `${cleanSlug}.og.${parsedOgImg.ext}`);
            if (distOgPath.startsWith(resolvedDistDir + path.sep)) {
              fs.writeFileSync(distOgPath, parsedOgImg.buffer);
            }
          } catch (_) {}
          const cacheBust = Date.now();
          ogLocalImageUrl = `/${cleanSlug}/og.${parsedOgImg.ext}?v=${cacheBust}`;
          const proto = ((req.headers["x-forwarded-proto"] as string) || req.protocol || "https").split(",")[0].trim();
          const host = ((req.headers["x-forwarded-host"] as string) || req.headers.host || "").split(",")[0].trim();
          if (host && (proto === "https" || proto === "http")) {
            ogImageUrl = `${proto}://${host}/${cleanSlug}/og.${parsedOgImg.ext}?v=${cacheBust}`;
          } else {
            ogImageUrl = `https://kwavemission.org/${cleanSlug}/og.${parsedOgImg.ext}?v=${cacheBust}`;
          }
        }
      }

      // Re-wrap verified encrypted envelope safely (with optional public OG), or sanitize unencrypted HTML
      const encryptedRewrapped = tryRewrapEncryptedEnvelope(htmlContent, publicOg, ogImageUrl);
      const sanitizedHtml = encryptedRewrapped
        ? encryptedRewrapped
        : injectOgMetaIntoHtml(sanitizePublishedHtml(htmlContent), publicOg, ogImageUrl);

      // Save to primary storage directory
      fs.writeFileSync(publishedPath, sanitizedHtml, "utf-8");

      // Save to dist/published directory as well for production bundle parity
      try {
        if (!fs.existsSync(distPublishedDir)) {
          fs.mkdirSync(distPublishedDir, { recursive: true });
        }
        fs.writeFileSync(path.join(distPublishedDir, `${cleanSlug}.html`), sanitizedHtml, "utf-8");
      } catch (_) {}

      // Cache in memory with bounded LRU eviction
      publishedCache.set(cleanSlug, sanitizedHtml);

      // Save metadata entry in manifest with salted cryptographic hash (Zero Plaintext PIN)
      try {
        const pinString = pin ? String(pin).trim() : "";
        let pinSalt: string | undefined;
        let pinHash: string | undefined;

        if (pinString) {
          pinSalt = crypto.randomBytes(16).toString("hex");
          pinHash = hashPinWithSalt(pinString, pinSalt);
        }

        manifest[cleanSlug] = {
          slug: cleanSlug,
          url: `https://kwavemission.org/${cleanSlug}`,
          publishedAt: new Date().toISOString(),
          hasPin: Boolean(pinString),
          pinSalt,
          pinHash,
          hasPublicOg: Boolean(publicOg),
          ogExt,
        };
        fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
      } catch (_) {}

      console.log(`[Cloudflare Publisher] Successfully published report: ${cleanSlug} -> https://kwavemission.org/${cleanSlug}`);

      return res.json({
        success: true,
        slug: cleanSlug,
        url: `https://kwavemission.org/${cleanSlug}`,
        localUrl: `/${cleanSlug}`,
        ogImageUrl: ogLocalImageUrl || ogImageUrl || null,
      });
    } catch (err: any) {
      console.error("[Cloudflare Publisher] Error during publish:", err);
      return res.status(500).json({
        success: false,
        error: err?.message || "서버 배포 처리 중 오류가 발생했습니다."
      });
    }
  });

  // Public OG Thumbnail Route for KakaoTalk crawler: /:slug/og.(jpg|png)
  app.get("/:slug/og.:ext(jpg|png)", (req, res, next) => {
    const slug = (req.params.slug || "").toLowerCase();
    const ext = req.params.ext === "png" ? "png" : "jpg";
    if (!/^[a-zA-Z0-9-]{3,40}$/.test(slug) || RESERVED_SLUGS.has(slug)) {
      return next();
    }

    const primaryDir = path.resolve(publishedDir);
    const primaryPath = path.resolve(publishedDir, `${slug}.og.${ext}`);
    const distDir = path.resolve(appRootDir, "dist", "published");
    const distPath = path.resolve(distDir, `${slug}.og.${ext}`);

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.setHeader("Content-Type", ext === "png" ? "image/png" : "image/jpeg");

    if (primaryPath.startsWith(primaryDir + path.sep) && fs.existsSync(primaryPath)) {
      return res.sendFile(primaryPath);
    }
    if (distPath.startsWith(distDir + path.sep) && fs.existsSync(distPath)) {
      return res.sendFile(distPath);
    }
    return res.status(404).end();
  });

  // Public Viewer Route Handling: /:slug
  app.get("/:slug", (req, res, next) => {
    const slug = req.params.slug;
    if (!slug) return next();

    // If it contains a dot, starts with @, or is a reserved system path, pass to Vite/static server
    if (slug.includes(".") || slug.startsWith("@") || RESERVED_SLUGS.has(slug.toLowerCase())) {
      return next();
    }

    const slugRegex = /^[a-zA-Z0-9-]{3,40}$/;
    if (!slugRegex.test(slug)) {
      return next();
    }

    // Strict security headers on HTML delivery
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; frame-ancestors 'self';"
    );

    const cleanSlug = slug.toLowerCase();
    const filePath = path.join(publishedDir, `${cleanSlug}.html`);
    const distFilePath = path.join(appRootDir, "dist", "published", `${cleanSlug}.html`);

    const sendResolvedHtml = (html: string) => {
      if (html.includes('name="robots" content="noindex')) {
        res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
      }
      return res.type("html").send(html);
    };

    // Check memory cache first (0ms)
    const cachedHtml = publishedCache.get(cleanSlug);
    if (cachedHtml) {
      return sendResolvedHtml(cachedHtml);
    }

    // Check disk storage and warm cache
    if (fs.existsSync(filePath)) {
      const diskHtml = fs.readFileSync(filePath, "utf-8");
      publishedCache.set(cleanSlug, diskHtml);
      return sendResolvedHtml(diskHtml);
    }
    if (fs.existsSync(distFilePath)) {
      const diskHtml = fs.readFileSync(distFilePath, "utf-8");
      publishedCache.set(cleanSlug, diskHtml);
      return sendResolvedHtml(diskHtml);
    }

    // Fallback: Elegant 404 page for nonexistent mission report
    return res.status(404).type("html").send(renderNotFoundHtml(cleanSlug));
  });

  // Vite middleware for dev / static serving for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(appRootDir, "dist");
    app.use(express.static(distPath, {
      maxAge: "1d",
      etag: true,
    }));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Report M] Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
