import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import {
  PIN_PBKDF2_ITERATIONS,
  PIN_PBKDF2_PREFIX,
  PUBLISHED_HTML_CSP,
  RESERVED_SLUGS,
  SLUG_REGEX,
  validatePublishSlug,
  sanitizePublishedHtml,
  sanitizePublicOg,
  injectOgMetaIntoHtml,
  tryRewrapEncryptedEnvelope,
  renderNotFoundHtml,
} from "./shared/publishUtils.ts";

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

/**
 * Cryptographic PIN utilities using PBKDF2 (100,000 iterations, SHA-256)
 * aligned with client-side vaultCrypto.ts standards.
 */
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

// HTML sanitization, OpenGraph helpers, encrypted gate shell, and 404 template
// are imported from ./shared/publishUtils.ts (shared with Cloudflare Pages Functions).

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

      const slugCheck = validatePublishSlug(slug);
      if (!slugCheck.ok) {
        return res.status(400).json({
          success: false,
          error: slugCheck.error,
        });
      }
      const cleanSlug = slugCheck.cleanSlug;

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

      const resolvedPublishedDir = path.resolve(publishedDir);
      const publishedPath = path.resolve(publishedDir, `${cleanSlug}.html`);
      if (!publishedPath.startsWith(resolvedPublishedDir + path.sep)) {
        return res.status(400).json({ success: false, error: "잘못된 슬러그 경로입니다." });
      }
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

    if (!SLUG_REGEX.test(slug)) {
      return next();
    }

    // Strict security headers on HTML delivery
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Content-Security-Policy", PUBLISHED_HTML_CSP);

    const cleanSlug = slug.toLowerCase();
    const resolvedPrimaryDir = path.resolve(publishedDir);
    const filePath = path.resolve(publishedDir, `${cleanSlug}.html`);
    const resolvedDistDir = path.resolve(appRootDir, "dist", "published");
    const distFilePath = path.resolve(resolvedDistDir, `${cleanSlug}.html`);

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
    if (filePath.startsWith(resolvedPrimaryDir + path.sep) && fs.existsSync(filePath)) {
      const diskHtml = fs.readFileSync(filePath, "utf-8");
      publishedCache.set(cleanSlug, diskHtml);
      return sendResolvedHtml(diskHtml);
    }
    if (distFilePath.startsWith(resolvedDistDir + path.sep) && fs.existsSync(distFilePath)) {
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
