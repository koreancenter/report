import express from "express";
import path from "path";
import fs from "fs";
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

// In-memory cache for zero-latency response
const publishedCache = new Map<string, { html: string; timestamp: number }>();

// Reserved path segments that must NOT be treated as slide slugs
const RESERVED_SLUGS = new Set([
  "api", "src", "dist", "public", "functions", "node_modules",
  "favicon", "index", "robots", "sitemap", "assets"
]);

function renderNotFoundHtml(slug: string): string {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>존재하지 않는 선교 보고서입니다 — kwavemission.org</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background-color: #0c0d10;
      color: #f3efe6;
      font-family: -apple-system, BlinkMacSystemFont, "Pretendard", "Noto Sans KR", sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      text-align: center;
    }
    .card {
      max-width: 500px;
      margin: 20px;
      padding: 48px 36px;
      background: #141519;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      box-shadow: 0 30px 90px rgba(0, 0, 0, 0.85);
    }
    .badge {
      display: inline-block;
      font-family: monospace;
      font-size: 11px;
      letter-spacing: 0.18em;
      color: #c8a97e;
      background: rgba(200, 169, 126, 0.12);
      border: 1px solid rgba(200, 169, 126, 0.25);
      padding: 5px 14px;
      border-radius: 9999px;
      margin-bottom: 24px;
      text-transform: uppercase;
    }
    h1 {
      font-size: 26px;
      font-weight: 700;
      margin: 0 0 14px;
      color: #ffffff;
      letter-spacing: -0.02em;
    }
    p {
      font-size: 14px;
      line-height: 1.65;
      color: #a8a29e;
      margin: 0 0 32px;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      color: #c8a97e;
      background: rgba(255, 255, 255, 0.06);
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 13px;
    }
    .actions {
      display: flex;
      gap: 12px;
      justify-content: center;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #c8a97e;
      color: #0e0f12;
      text-decoration: none;
      font-weight: 600;
      font-size: 13px;
      padding: 12px 24px;
      border-radius: 10px;
      transition: all 0.2s ease;
      box-shadow: 0 4px 20px rgba(200, 169, 126, 0.25);
    }
    .btn:hover {
      background: #d8bda0;
      transform: translateY(-1px);
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">MISSION REPORT · 404 NOT FOUND</div>
    <h1>존재하지 않는 선교 보고서입니다</h1>
    <p>
      요청하신 웹 주소(<code>kwavemission.org/${slug}</code>)의 선교 보고서를 찾을 수 없습니다.<br>
      주소가 올바른지 확인하시거나, 보고서 작성자에게 최신 링크를 문의해 주세요.
    </p>
    <div class="actions">
      <a href="/" class="btn">스튜디오 홈으로 이동</a>
    </div>
  </div>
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

  // Global security headers
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.use(express.json({ limit: "25mb" }));
  app.use(express.urlencoded({ extended: true, limit: "25mb" }));

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      app: "RetroSlide Studio & Mission Cloud",
      timestamp: new Date().toISOString(),
      engine: "Offline Markdown Core & Cloudflare 1-Click Publisher"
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

      const { slug, htmlContent, pin } = req.body || {};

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
        // If it exists and a PIN was originally set, require the matching PIN to overwrite.
        // If no PIN was set or it mismatches, return 403 Forbidden.
        if (!existingEntry || !existingEntry.hasPin) {
          return res.status(403).json({
            success: false,
            error: "이미 사용 중인 슬러그입니다. 다른 슬러그를 입력하세요."
          });
        }

        const providedPin = typeof pin === "string" ? pin.trim() : "";
        const storedPin = typeof existingEntry.pin === "string" ? existingEntry.pin.trim() : "";

        if (!providedPin || !storedPin || providedPin !== storedPin) {
          return res.status(403).json({
            success: false,
            error: "이미 사용 중인 슬러그입니다. 다른 슬러그를 입력하세요."
          });
        }
      }

      // Save to primary storage directory
      fs.writeFileSync(publishedPath, htmlContent, "utf-8");

      // Save to dist/published directory as well for production bundle parity
      const distPublishedDir = path.join(appRootDir, "dist", "published");
      try {
        if (!fs.existsSync(distPublishedDir)) {
          fs.mkdirSync(distPublishedDir, { recursive: true });
        }
        fs.writeFileSync(path.join(distPublishedDir, `${cleanSlug}.html`), htmlContent, "utf-8");
      } catch (_) {}

      // Cache in memory
      publishedCache.set(cleanSlug, { html: htmlContent, timestamp: Date.now() });

      // Save metadata entry in manifest with PIN security state
      try {
        manifest[cleanSlug] = {
          slug: cleanSlug,
          url: `https://kwavemission.org/${cleanSlug}`,
          publishedAt: new Date().toISOString(),
          hasPin: Boolean(pin),
          pin: pin ? String(pin).trim() : undefined
        };
        fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
      } catch (_) {}

      console.log(`[Cloudflare Publisher] Successfully published report: ${cleanSlug} -> https://kwavemission.org/${cleanSlug}`);

      return res.json({
        success: true,
        slug: cleanSlug,
        url: `https://kwavemission.org/${cleanSlug}`,
        localUrl: `/${cleanSlug}`
      });
    } catch (err: any) {
      console.error("[Cloudflare Publisher] Error during publish:", err);
      return res.status(500).json({
        success: false,
        error: err?.message || "서버 배포 처리 중 오류가 발생했습니다."
      });
    }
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

    // Set strict security headers on HTML delivery
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

    const cleanSlug = slug.toLowerCase();
    const filePath = path.join(publishedDir, `${cleanSlug}.html`);
    const distFilePath = path.join(appRootDir, "dist", "published", `${cleanSlug}.html`);

    // Check memory cache first (0ms)
    if (publishedCache.has(cleanSlug)) {
      return res.type("html").send(publishedCache.get(cleanSlug)!.html);
    }

    // Check disk storage
    if (fs.existsSync(filePath)) {
      return res.sendFile(filePath);
    }
    if (fs.existsSync(distFilePath)) {
      return res.sendFile(distFilePath);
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
    console.log(`[RetroSlide] Production-ready server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
