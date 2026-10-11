// Cloudflare Pages Function: /functions/api/publish.ts

interface Env {
  MISSION_REPORTS?: any; // Cloudflare KV or R2 bucket binding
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

    if (!htmlContent || typeof htmlContent !== "string") {
      return new Response(JSON.stringify({ success: false, error: "배포할 HTML 콘텐츠가 누락되었습니다." }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    // If Cloudflare KV or R2 binding is configured
    if (env.MISSION_REPORTS) {
      if (typeof env.MISSION_REPORTS.put === "function") {
        await env.MISSION_REPORTS.put(cleanSlug, htmlContent, {
          metadata: { publishedAt: new Date().toISOString(), hasPin: Boolean(pin) }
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
