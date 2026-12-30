// Cloudflare Pages Function: /functions/api/publish.ts
import {
  PIN_PBKDF2_ITERATIONS,
  PIN_PBKDF2_PREFIX,
  constantTimeStringEqual,
  validatePublishSlug,
  sanitizePublishedHtml,
  sanitizePublicOg,
  injectOgMetaIntoHtml,
  tryRewrapEncryptedEnvelope,
} from "../../shared/publishUtils";

interface Env {
  MISSION_REPORTS?: any; // Cloudflare KV or R2 bucket binding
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
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${PIN_PBKDF2_PREFIX}${hashHex}`;
}

async function hashLegacySha256(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const hashBuf = await crypto.subtle.digest("SHA-256", enc.encode(`${salt}:${pin}`));
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    const { request, env } = context;
    const body = (await request.json()) as {
      slug?: string;
      htmlContent?: string;
      pin?: string;
      publicOg?: unknown;
    };
    const { slug, htmlContent, pin, publicOg: rawPublicOg } = body;

    const slugCheck = validatePublishSlug(slug);
    if (!slugCheck.ok) {
      return new Response(
        JSON.stringify({ success: false, error: slugCheck.error }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
    const cleanSlug = slugCheck.cleanSlug;

    if (!htmlContent || typeof htmlContent !== "string") {
      return new Response(
        JSON.stringify({ success: false, error: "배포할 HTML 콘텐츠가 누락되었습니다." }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const providedPin = typeof pin === "string" ? pin.trim() : "";
    const publicOg = sanitizePublicOg(rawPublicOg);
    const encryptedRewrapped = tryRewrapEncryptedEnvelope(htmlContent, publicOg);
    const sanitizedHtml = encryptedRewrapped
      ? encryptedRewrapped
      : injectOgMetaIntoHtml(sanitizePublishedHtml(htmlContent), publicOg);

    // If Cloudflare KV or R2 binding is configured, perform ownership verification
    if (env.MISSION_REPORTS) {
      if (typeof env.MISSION_REPORTS.getWithMetadata === "function") {
        const existing = await env.MISSION_REPORTS.getWithMetadata(cleanSlug);
        if (existing && existing.value) {
          const meta = existing.metadata as {
            pinSalt?: string;
            pinHash?: string;
            hasPin?: boolean;
          } | null;
          if (!meta || !meta.hasPin) {
            return new Response(
              JSON.stringify({
                success: false,
                error: "이미 등록된 슬러그입니다. 다른 슬러그를 입력하세요.",
              }),
              {
                status: 403,
                headers: { "Content-Type": "application/json" },
              }
            );
          }

          if (meta.pinSalt && meta.pinHash) {
            const isValid = meta.pinHash.startsWith(PIN_PBKDF2_PREFIX)
              ? constantTimeStringEqual(await hashPinWithSalt(providedPin, meta.pinSalt), meta.pinHash)
              : constantTimeStringEqual(await hashLegacySha256(providedPin, meta.pinSalt), meta.pinHash);
            if (!isValid) {
              return new Response(
                JSON.stringify({
                  success: false,
                  error: "슬러그 소유권 확인 실패: PIN 번호가 일치하지 않거나 권한이 없습니다.",
                }),
                {
                  status: 403,
                  headers: { "Content-Type": "application/json" },
                }
              );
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
        pinSalt = Array.from(saltArray, (b) => b.toString(16).padStart(2, "0")).join("");
        pinHash = await hashPinWithSalt(providedPin, pinSalt);
      }

      if (typeof env.MISSION_REPORTS.put === "function") {
        await env.MISSION_REPORTS.put(cleanSlug, sanitizedHtml, {
          metadata: {
            publishedAt: new Date().toISOString(),
            hasPin: Boolean(providedPin),
            pinSalt,
            pinHash,
          },
        });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        slug: cleanSlug,
        url: `https://kwavemission.org/${cleanSlug}`,
        localUrl: `/${cleanSlug}`,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: err?.message || "Cloudflare Pages Function 배포 처리 중 오류가 발생했습니다.",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
};
