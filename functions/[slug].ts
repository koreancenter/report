// Cloudflare Pages Function: /functions/[slug].ts

interface Env {
  MISSION_REPORTS?: any; // Cloudflare KV or R2 bucket
}

const HTML_SECURITY_HEADERS: Record<string, string> = {
  "Content-Type": "text/html; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy":
    "default-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self';",
};

export const onRequestGet = async (context: { request: Request; env: Env; params: { slug: string } }) => {
  const { params, env } = context;
  const slug = params.slug?.toLowerCase();

  const slugRegex = /^[a-zA-Z0-9-]{3,40}$/;
  if (!slug || !slugRegex.test(slug)) {
    return new Response("Invalid slug", { status: 400 });
  }

  // Check Cloudflare KV / R2
  if (env.MISSION_REPORTS) {
    if (typeof env.MISSION_REPORTS.get === "function") {
      const storedHtml = await env.MISSION_REPORTS.get(slug);
      if (storedHtml) {
        const headers: Record<string, string> = { ...HTML_SECURITY_HEADERS };
        if (typeof storedHtml === "string" && storedHtml.includes('name="robots" content="noindex')) {
          headers["X-Robots-Tag"] = "noindex, nofollow, noarchive, nosnippet";
        }
        return new Response(storedHtml, { headers });
      }
    }
  }

  // Fallback 404
  const notFoundHtml = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>존재하지 않는 선교 보고서입니다 — kwavemission.org</title>
  <style>
    body {
      margin: 0; padding: 0; background-color: #0c0d10; color: #f3efe6;
      font-family: -apple-system, BlinkMacSystemFont, "Pretendard", "Noto Sans KR", sans-serif;
      display: flex; align-items: center; justify-content: center; min-height: 100vh; text-align: center;
    }
    .card {
      max-width: 480px; margin: 24px; padding: 48px 36px; background: #141519;
      border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 20px;
    }
    .badge {
      display: inline-block; font-family: monospace; font-size: 11px;
      color: #c8a97e; background: rgba(200, 169, 126, 0.12);
      border: 1px solid rgba(200, 169, 126, 0.25); padding: 4px 12px;
      border-radius: 9999px; margin-bottom: 24px;
    }
    h1 { font-size: 24px; margin: 0 0 12px; color: #ffffff; }
    p { font-size: 14px; line-height: 1.6; color: #a8a29e; margin: 0 0 28px; }
    code { font-family: monospace; color: #c8a97e; background: rgba(255, 255, 255, 0.05); padding: 2px 6px; border-radius: 4px; }
    .btn {
      display: inline-block; background: #c8a97e; color: #0e0f12; text-decoration: none;
      font-weight: 600; font-size: 13px; padding: 12px 28px; border-radius: 10px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">MISSION REPORT · 404 NOT FOUND</div>
    <h1>존재하지 않는 선교 보고서입니다</h1>
    <p>
      요청하신 웹 주소(<code>kwavemission.org/${slug}</code>)의 선교 보고서를 찾을 수 없습니다.<br>
      주소를 다시 확인해 주시기 바랍니다.
    </p>
    <a href="/" class="btn">스튜디오 홈으로 이동</a>
  </div>
</body>
</html>`;

  return new Response(notFoundHtml, {
    status: 404,
    headers: { ...HTML_SECURITY_HEADERS }
  });
};
