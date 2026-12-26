// Cloudflare Pages Function: /functions/api/publish.ts

interface Env {
  MISSION_REPORTS?: any; // Cloudflare KV or R2 bucket binding
}

const RESERVED_SLUGS = new Set([
  "api", "src", "dist", "public", "functions", "node_modules",
  "favicon", "index", "robots", "sitemap", "assets", "published",
  "manifest", "build", "package", "server", "admin", "static", "view",
  "app", "editor", "settings", "health", "null", "undefined"
]);

/**
 * Strips dangerous script injections and event handlers to prevent Stored XSS
 */
function sanitizeHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== "string") return "";
  return rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<(applet|embed|object|base)\b[^>]*>/gi, "")
    .replace(/<\/(applet|embed|object|base)>/gi, "")
    .replace(/href\s*=\s*["']?javascript:[^"'>]*/gi, 'href="#"')
    .replace(/src\s*=\s*["']?javascript:[^"'>]*/gi, 'src=""')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

function escapeCfHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface CfPublicOg {
  title: string;
  description: string;
  siteName: string;
}

function sanitizeCfPublicOg(raw: unknown): CfPublicOg | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === "string" ? obj.title.trim().slice(0, 80) : "";
  const description = typeof obj.description === "string" ? obj.description.trim().slice(0, 180) : "";
  const siteName = typeof obj.siteName === "string" ? obj.siteName.trim().slice(0, 40) : "Report M";
  if (!title && !description) return null;
  return { title: title || "현장 소식 브리핑", description, siteName: siteName || "Report M" };
}

function buildCfOgTags(og: CfPublicOg | null): string {
  if (!og) return "";
  const t = escapeCfHtmlText(og.title);
  const d = escapeCfHtmlText(og.description);
  const s = escapeCfHtmlText(og.siteName);
  return [
    `<meta property="og:type" content="article" />`,
    `<meta property="og:locale" content="ko_KR" />`,
    `<meta property="og:site_name" content="${s}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta name="twitter:title" content="${t}" />`,
    d ? `<meta property="og:description" content="${d}" />` : "",
    d ? `<meta name="description" content="${d}" />` : "",
    d ? `<meta name="twitter:description" content="${d}" />` : "",
  ].filter(Boolean).join("\n  ");
}

function tryRewrapEncryptedEnvelope(rawHtml: string, publicOg: CfPublicOg | null = null): string | null {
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
    const safeHintHtml = cleanHint ? escapeCfHtmlText(cleanHint) : "";

    const trustedPayloadJson = JSON.stringify({
      v: 1,
      iter: parsed.iter,
      salt: parsed.salt,
      iv: parsed.iv,
      ct: parsed.ct,
    });

    const gateTitleText = publicOg?.title ? escapeCfHtmlText(publicOg.title) : "보호된 보고서 열람 인증";
    const gateDescText = publicOg?.description
      ? escapeCfHtmlText(publicOg.description)
      : "이 문서는 보안을 위해 전체 내용이 암호화되어 있습니다. 전달받으신 열람 비밀번호를 입력하시면 브라우저에서 즉시 복호화되어 열립니다.";
    const ogTagsHtml = buildCfOgTags(publicOg);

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
    html, body { margin: 0; padding: 24px; min-height: 100vh; background: #FBF9F5; color: #1C1917; font-family: "Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", sans-serif; display: flex; align-items: center; justify-content: center; -webkit-font-smoothing: antialiased; }
    .gate-card { width: 100%; max-width: 440px; background: #FFFFFF; border: 1px solid rgba(28,25,23,0.24); border-radius: 2px; box-shadow: 0 20px 44px -18px rgba(28,25,23,0.14); overflow: hidden; }
    .gate-header { padding: 22px 24px 18px; background: #F4EFE6; border-bottom: 1px solid rgba(28,25,23,0.14); }
    .gate-kicker { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: #6B6258; margin-bottom: 8px; }
    .gate-title { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.025em; color: #1C1917; }
    .gate-body { padding: 24px; }
    .gate-desc { margin: 0 0 18px; font-size: 14px; line-height: 1.65; color: #443D37; }
    .gate-hint { margin: 0 0 16px; padding: 10px 12px; background: #FBF9F5; border: 1px solid rgba(28,25,23,0.16); border-radius: 2px; font-size: 12.5px; line-height: 1.5; color: #443D37; }
    .gate-hint strong { color: #1C1917; font-weight: 600; margin-right: 6px; }
    .input-wrap { display: flex; align-items: stretch; border: 1px solid rgba(28,25,23,0.25); border-radius: 2px; background: #FFFFFF; margin-bottom: 12px; }
    .input-wrap:focus-within { border-color: #1C1917; }
    .pass-input { flex: 1; min-width: 0; background: transparent; border: 0; outline: 0; padding: 12px 14px; font-size: 15px; color: #1C1917; letter-spacing: 0.08em; }
    .pass-input::placeholder { letter-spacing: normal; color: #8A8075; font-size: 13px; }
    .toggle-btn { background: transparent; border: 0; border-left: 1px solid rgba(28,25,23,0.14); color: #6B6258; padding: 0 14px; font-size: 12.5px; font-weight: 500; cursor: pointer; }
    .toggle-btn:hover { color: #1C1917; background: #F4EFE6; }
    .submit-btn { width: 100%; padding: 12px 16px; border: 0; border-radius: 2px; background: #1C1917; color: #FBF9F5; font-size: 14px; font-weight: 600; cursor: pointer; }
    .submit-btn:disabled { opacity: 0.55; cursor: wait; }
    .gate-error { display: none; margin-top: 12px; padding: 10px 12px; border-radius: 2px; border: 1px solid rgba(154,52,18,0.35); background: rgba(154,52,18,0.06); color: #9A3412; font-size: 12.5px; line-height: 1.5; }
    .gate-footer { padding: 12px 24px; background: #F4EFE6; border-top: 1px solid rgba(28,25,23,0.12); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; color: #6B6258; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <main class="gate-card" role="main" aria-labelledby="gate-heading">
    <div class="gate-header">
      <div class="gate-kicker">AES-256-GCM END-TO-END LOCKED</div>
      <h1 class="gate-title" id="gate-heading">${gateTitleText}</h1>
    </div>
    <div class="gate-body">
      <p class="gate-desc">${gateDescText}</p>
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
        var out = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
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
          showError('HTTPS 환경에서만 복호화 엔진을 사용할 수 있습니다.');
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = '브라우저에서 복호화 중...';
        try {
          var payload = JSON.parse(payloadEl.textContent || '{}');
          var salt = base64ToUint8(payload.salt);
          var iv = base64ToUint8(payload.iv);
          var ct = base64ToUint8(payload.ct);
          var enc = new TextEncoder();
          var baseKey = await window.crypto.subtle.importKey('raw', enc.encode(passcode), { name: 'PBKDF2' }, false, ['deriveKey']);
          var aesKey = await window.crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: payload.iter || 100000, hash: 'SHA-256' }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
          var plainBuffer = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, aesKey, ct);
          var decryptedHtml = new TextDecoder('utf-8').decode(plainBuffer);
          document.open();
          document.write(decryptedHtml);
          document.close();
        } catch (err) {
          showError('비밀번호가 올바르지 않거나 문서가 손상되었습니다.');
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

const PIN_PBKDF2_ITERATIONS = 100000;
const PIN_PBKDF2_PREFIX = `pbkdf2_sha256_${PIN_PBKDF2_ITERATIONS}:`;

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * PBKDF2-SHA256 (100,000 iterations) hash using Web Crypto API
 */
async function hashPinWithSalt(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(pin),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode(`reportm_publish_pin:${salt}`),
      iterations: PIN_PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    256
  );
  const hashHex = Array.from(new Uint8Array(derivedBits))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
  return `${PIN_PBKDF2_PREFIX}${hashHex}`;
}

async function hashLegacySha256(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const hashBuf = await crypto.subtle.digest("SHA-256", enc.encode(`${salt}:${pin}`));
  return Array.from(new Uint8Array(hashBuf))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    const { request, env } = context;
    const body = await request.json() as {
      slug?: string;
      htmlContent?: string;
      pin?: string;
      publicOg?: unknown;
    };
    const { slug, htmlContent, pin, publicOg: rawPublicOg } = body;

    if (!slug || typeof slug !== "string") {
      return new Response(JSON.stringify({ success: false, error: "슬러그(slug)를 입력해주세요." }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const cleanSlug = slug.trim().toLowerCase();
    const slugRegex = /^[a-zA-Z0-9-]{3,40}$/;
    if (!slugRegex.test(cleanSlug)) {
      return new Response(JSON.stringify({
        success: false,
        error: "슬러그는 3자 이상 40자 이하의 영문, 숫자, 하이픈(-)만 사용할 수 있습니다."
      }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    if (RESERVED_SLUGS.has(cleanSlug)) {
      return new Response(JSON.stringify({
        success: false,
        error: `'${cleanSlug}'는 시스템 예약어로 슬러그로 사용할 수 없습니다.`
      }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    if (!htmlContent || typeof htmlContent !== "string") {
      return new Response(JSON.stringify({ success: false, error: "배포할 HTML 콘텐츠가 누락되었습니다." }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const providedPin = typeof pin === "string" ? pin.trim() : "";
    const publicOg = sanitizeCfPublicOg(rawPublicOg);
    const sanitizedHtml = tryRewrapEncryptedEnvelope(htmlContent, publicOg) || sanitizeHtml(htmlContent);

    // If Cloudflare KV or R2 binding is configured, perform ownership verification
    if (env.MISSION_REPORTS) {
      if (typeof env.MISSION_REPORTS.getWithMetadata === "function") {
        const existing = await env.MISSION_REPORTS.getWithMetadata(cleanSlug);
        if (existing && existing.value) {
          const meta = existing.metadata as { pinSalt?: string; pinHash?: string; hasPin?: boolean } | null;
          if (!meta || !meta.hasPin) {
            return new Response(JSON.stringify({
              success: false,
              error: "이미 등록된 슬러그입니다. 다른 슬러그를 입력하세요."
            }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }

          if (meta.pinSalt && meta.pinHash) {
            const isValid = meta.pinHash.startsWith(PIN_PBKDF2_PREFIX)
              ? constantTimeEqual(await hashPinWithSalt(providedPin, meta.pinSalt), meta.pinHash)
              : constantTimeEqual(await hashLegacySha256(providedPin, meta.pinSalt), meta.pinHash);
            if (!isValid) {
              return new Response(JSON.stringify({
                success: false,
                error: "슬러그 소유권 확인 실패: PIN 번호가 일치하지 않거나 권한이 없습니다."
              }), {
                status: 403,
                headers: { "Content-Type": "application/json" }
              });
            }
          }
        }
      }

      // Prepare metadata with salted hash
      let pinSalt: string | undefined;
      let pinHash: string | undefined;
      if (providedPin) {
        const saltArray = new Uint8Array(16);
        crypto.getRandomValues(saltArray);
        pinSalt = Array.from(saltArray, b => b.toString(16).padStart(2, "0")).join("");
        pinHash = await hashPinWithSalt(providedPin, pinSalt);
      }

      if (typeof env.MISSION_REPORTS.put === "function") {
        await env.MISSION_REPORTS.put(cleanSlug, sanitizedHtml, {
          metadata: {
            publishedAt: new Date().toISOString(),
            hasPin: Boolean(providedPin),
            pinSalt,
            pinHash
          }
        });
      }
    }

    return new Response(JSON.stringify({
      success: true,
      slug: cleanSlug,
      url: `https://kwavemission.org/${cleanSlug}`,
      localUrl: `/${cleanSlug}`
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({
      success: false,
      error: err?.message || "Cloudflare Pages Function 배포 처리 중 오류가 발생했습니다."
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};
