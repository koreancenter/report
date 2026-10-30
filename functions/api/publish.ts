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

/**
 * SHA-256 hash using Web Crypto API
 */
async function hashPinWithSalt(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${pin}`);
  const hashBuf = await crypto.subtle.digest("SHA-256", data);
  const hashArr = Array.from(new Uint8Array(hashBuf));
  return hashArr.map(b => b.toString(16).padStart(2, "0")).join("");
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    const { request, env } = context;
    const body = await request.json() as { slug?: string; htmlContent?: string; pin?: string };
    const { slug, htmlContent, pin } = body;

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
    const sanitizedHtml = sanitizeHtml(htmlContent);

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
            const computed = await hashPinWithSalt(providedPin, meta.pinSalt);
            if (computed !== meta.pinHash) {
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
